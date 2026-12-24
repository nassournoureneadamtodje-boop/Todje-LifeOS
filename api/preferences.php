<?php

require_once __DIR__.'/../config/auth.php';

header('Content-Type: application/json');
header('Cache-Control: no-store');

function pref_reply($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$user = todje_user();

if (!$user) {
    pref_reply(['success'=>false], 401);
}

$db = todje_db();
$id = $user['id'];

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {

    $stmt = $db->prepare("
        SELECT language, appearance, time_format,
               notifications,
        CASE WHEN reminder_minutes IN (0,5,10,15,30,60,300,480,600,1440)
        THEN reminder_minutes ELSE 0 END AS reminder_minutes,
        initialized
        FROM user_preferences WHERE user_id = ?
    ");

    $stmt->execute([$id]);

    pref_reply([
        'success'=>true,
        'csrf'=>$_SESSION['csrf'],
        'preferences'=>$stmt->fetch()
    ]);
}

if ($method !== 'POST') {
    pref_reply(['success'=>false],405);
}

if (!hash_equals(
    $_SESSION['csrf'],
    $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''
)) {
    pref_reply(['success'=>false],403);
}

$input = json_decode(file_get_contents('php://input'),true);

if (!is_array($input) || !$input) {
    pref_reply(['success'=>false],400);
}

$allowed = [
    'language'=>['en','fr','ar'],
    'appearance'=>['light','dark'],
    'time_format'=>['12','24'],
    'notifications'=>[0,1],
    'reminder_minutes'=>[0,5,10,15,30,60,300,480,600,1440]
];

$fields = [];
$values = [];

foreach ($input as $key=>$value) {

    if (!isset($allowed[$key]) ||
        !in_array($value,$allowed[$key],true)) {
        pref_reply(['success'=>false],422);
    }

    $fields[] = $key.' = ?';
    $values[] = $value;
}

$fields[] = 'initialized = 1';
$values[] = $id;

$stmt = $db->prepare(
    "UPDATE user_preferences SET ".
    implode(', ', $fields).
    " WHERE user_id = ?"
);

$stmt->execute($values);

pref_reply(['success'=>true]);

