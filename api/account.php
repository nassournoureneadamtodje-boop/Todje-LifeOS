<?php

require_once __DIR__.'/../config/auth.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, private');

function reply($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$user = todje_user();

if (!$user) {
    reply(['error' => 'Authentication required'], 401);
}

$db = todje_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $stmt = $db->prepare("
        SELECT action, created_at
        FROM security_logs
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 20
    ");

    $stmt->execute([$user['id']]);

    $sessions = $db->prepare("
        SELECT COUNT(*) FROM user_sessions
        WHERE user_id = ?
        AND revoked = 0
        AND (
            (remember_expires IS NULL
             AND last_seen > datetime('now', '-7 days'))
            OR remember_expires > CAST(strftime('%s','now') AS INTEGER)
        )
    ");

    $sessions->execute([$user['id']]);
    $activeSessions = (int)$sessions->fetchColumn();

    reply([
        'active_sessions' => $activeSessions,
        'success' => true,
        'email' => $user['email'],
        'csrf' => $_SESSION['csrf'],
        'history' => $stmt->fetchAll()
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(['error' => 'Method not allowed'], 405);
}

if (!hash_equals(
    $_SESSION['csrf'],
    $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''
)) {
    reply(['error' => 'Invalid security token'], 403);
}

$body = json_decode(file_get_contents('php://input'), true);

if (!is_array($body)) {
    reply(['error' => 'Invalid request'], 400);
}

if (($body['action'] ?? '') === 'revoke_other_sessions') {

    $stmt = $db->prepare("
        UPDATE user_sessions
        SET revoked = 1
        WHERE user_id = ?
        AND id != ?
        AND revoked = 0
    ");

    $stmt->execute([
        $user['id'],
        $_SESSION['tracking_id']
    ]);

    todje_security_log($user['id'], 'OTHER_SESSIONS_REVOKED');

    reply([
        'success' => true,
        'revoked' => $stmt->rowCount()
    ]);
}

if (($body['action'] ?? '') !== 'change_password') {
    reply(['error' => 'Unknown action'], 400);
}

$current = $body['current_password'] ?? '';
$new = $body['new_password'] ?? '';

if (!is_string($current) || !is_string($new)) {
    reply(['error' => 'Invalid password'], 400);
}

if (strlen($new) < 12 || strlen($new) > 72) {
    reply(['error' => 'Use between 12 and 72 bytes'], 400);
}

$stmt = $db->prepare("
    SELECT COUNT(*) FROM security_logs
    WHERE user_id = ?
    AND action = 'PASSWORD_CHANGE_FAILED'
    AND created_at > datetime('now', '-15 minutes')
");

$stmt->execute([$user['id']]);

if ((int)$stmt->fetchColumn() >= 5) {
    reply(['error' => 'Try again in 15 minutes'], 429);
}

$stmt = $db->prepare("
    SELECT password_hash FROM users WHERE id = ?
");

$stmt->execute([$user['id']]);
$hash = $stmt->fetchColumn();

if (!password_verify($current, $hash)) {
    todje_security_log($user['id'], 'PASSWORD_CHANGE_FAILED');
    reply(['error' => 'Current password is incorrect'], 400);
}

if (password_verify($new, $hash)) {
    reply(['error' => 'Choose a different password'], 400);
}

$stmt = $db->prepare("
    UPDATE users
    SET password_hash = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND password_hash = ?
");

$stmt->execute([
    password_hash($new, PASSWORD_DEFAULT),
    $user['id'],
    $hash
]);

if ($stmt->rowCount() !== 1) {
    reply(['error' => 'Password changed concurrently'], 409);
}

$revoke = $db->prepare("
    UPDATE user_sessions SET revoked = 1
    WHERE user_id = ? AND id != ?
");

$revoke->execute([
    $user['id'],
    $_SESSION['tracking_id']
]);

todje_security_log($user['id'], 'PASSWORD_CHANGED');

session_regenerate_id(true);

todje_remember_issue(
    $_SESSION['tracking_id'],
    (int)$user['id']
);

reply([
    'success' => true,
    'message' => 'Password changed successfully'
]);
