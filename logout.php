<?php

require __DIR__.'/config/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Please log out from Todje settings.');
}

$token = $_POST['csrf'] ?? '';

if (!is_string($token) ||
    !hash_equals($_SESSION['csrf'], $token)) {
    http_response_code(403);
    exit('Invalid security token.');
}

if ($user = todje_user()) {
    todje_security_log($user['id'], 'LOGOUT');
}

if (!empty($_SESSION['tracking_id'])) {
    $stmt = todje_db()->prepare("
        UPDATE user_sessions
        SET revoked = 1
        WHERE id = ? AND user_id = ?
    ");

    $stmt->execute([
        $_SESSION['tracking_id'],
        $_SESSION['user_id'] ?? 0
    ]);
}

$_SESSION = [];

$params = session_get_cookie_params();

setcookie(session_name(), '', [
    'expires' => time() - 3600,
    'path' => $params['path'],
    'secure' => $params['secure'],
    'httponly' => true,
    'samesite' => 'Strict'
]);

todje_remember_clear();

session_destroy();

$destination = $_POST['destination'] ?? 'home';

$pages = [
    'home' => 'home.php',
    'login' => 'login.php',
    'register' => 'register.php'
];

if (!is_string($destination)) {
    $destination = 'home';
}

header('Location: '.($pages[$destination] ?? 'home.php'));
exit;
