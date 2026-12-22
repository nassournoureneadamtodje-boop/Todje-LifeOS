<?php

require_once __DIR__.'/../config/auth.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, private');

function respond($data, $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

$user = todje_user();

if (!$user) {
    respond(['error' => 'Authentication required'], 401);
}

$db = todje_db();
$userId = (int)$user['id'];
$method = $_SERVER['REQUEST_METHOD'];

try {

    if ($method === 'GET') {

        $stmt = $db->prepare(
            'SELECT payload, version, updated_at
             FROM user_data WHERE user_id = ?'
        );

        $stmt->execute([$userId]);
        $row = $stmt->fetch();

        respond([
            'success' => true,
            'user_id' => $userId,
            'csrf' => $_SESSION['csrf'],
            'exists' => (bool)$row,
            'version' => $row ? (int)$row['version'] : 0,
            'data' => $row
                ? json_decode($row['payload'])
                : null,
            'updated_at' => $row['updated_at'] ?? null
        ]);
    }

    if ($method !== 'POST') {
        respond(['error' => 'Method not allowed'], 405);
    }

    $csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (!hash_equals($_SESSION['csrf'], $csrf)) {
        respond(['error' => 'Invalid security token'], 403);
    }

    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 10485760) {
        respond(['error' => 'Data too large'], 413);
    }

    $raw = file_get_contents(
        'php://input', false, null, 0, 10485761
    );

    if (strlen($raw) > 10485760) {
        respond(['error' => 'Data too large'], 413);
    }

    $body = json_decode($raw);

    if (!is_object($body)
        || !isset($body->data, $body->version)
        || !is_object($body->data)
        || !is_int($body->version)
        || $body->version < 0) {

        respond(['error' => 'Invalid synchronization data'], 400);
    }

    foreach (['journal','tasks','study','events','goals'] as $key) {
        if (!isset($body->data->$key)
            || !is_array($body->data->$key)) {
            respond(['error' => 'Invalid record structure'], 400);
        }
    }

    $payload = json_encode(
        $body->data,
        JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
    );

    $version = $body->version;

    if ($version === 0) {

        $stmt = $db->prepare(
            'INSERT INTO user_data
             (user_id, payload, version, updated_at)
             VALUES (?, ?, 1, CURRENT_TIMESTAMP)
             ON CONFLICT(user_id) DO NOTHING'
        );

        $stmt->execute([$userId, $payload]);

    } else {

        $stmt = $db->prepare(
            'UPDATE user_data
             SET payload = ?,
                 version = version + 1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = ? AND version = ?'
        );

        $stmt->execute([
            $payload, $userId, $version
        ]);
    }

    if ($stmt->rowCount() !== 1) {
        respond([
            'error' => 'Synchronization conflict',
            'conflict' => true
        ], 409);
    }

    respond([
        'success' => true,
        'version' => $version + 1
    ]);

} catch (Throwable $e) {

    error_log($e->getMessage());

    respond([
        'error' => 'Database synchronization failed'
    ], 500);
}