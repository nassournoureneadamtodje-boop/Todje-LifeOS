<?php

require_once __DIR__.'/database.php';
require_once __DIR__.'/remember.php';

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) &&
                $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Strict',
    'path' => '/'
]);

session_start();

todje_remember_restore();

header('Cache-Control: no-store, private');

$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

function todje_user(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $stmt = todje_db()->prepare("
        SELECT id, email, full_name
        FROM users
        WHERE id = ? AND status = 'active'
    ");

    $stmt->execute([$_SESSION['user_id']]);

    $user = $stmt->fetch();

    if (!$user || empty($_SESSION['tracking_id'])) {
        return null;
    }

    $check = todje_db()->prepare("
        UPDATE user_sessions
        SET last_seen = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
        AND revoked = 0
        AND (
            (remember_expires IS NULL
             AND last_seen > datetime('now', '-7 days'))
            OR remember_expires > CAST(strftime('%s','now') AS INTEGER)
        )
    ");

    $check->execute([
        $_SESSION['tracking_id'],
        $user['id']
    ]);

    if ($check->rowCount() !== 1) {
        return null;
    }

    return $user;
}

function todje_security_log($userId, $action): void
{
    $stmt = todje_db()->prepare("
        INSERT INTO security_logs(user_id, action)
        VALUES (?, ?)
    ");

    $stmt->execute([$userId, $action]);
}

if (!empty($_SESSION['authenticated']) && !todje_user()) {
    unset($_SESSION['authenticated'],
          $_SESSION['user_id'],
          $_SESSION['tracking_id']);

    todje_remember_clear();
}
