<?php

const TODJE_REMEMBER_COOKIE = 'todje_remember';
const TODJE_REMEMBER_DURATION = 2592000;

function todje_remember_clear(): void
{
    setcookie(TODJE_REMEMBER_COOKIE, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Strict'
    ]);

    unset($_COOKIE[TODJE_REMEMBER_COOKIE]);
}

function todje_remember_issue(
    string $trackingId,
    int $userId
): void {
    $secret = bin2hex(random_bytes(32));
    $hash = hash('sha256', $secret);
    $expires = time() + TODJE_REMEMBER_DURATION;

    $stmt = todje_db()->prepare("
        UPDATE user_sessions
        SET remember_hash = ?,
            remember_expires = ?
        WHERE id = ?
        AND user_id = ?
        AND revoked = 0
    ");

    $stmt->execute([
        $hash,
        $expires,
        $trackingId,
        $userId
    ]);

    if ($stmt->rowCount() !== 1) {
        return;
    }

    setcookie(
        TODJE_REMEMBER_COOKIE,
        $trackingId.'.'.$secret,
        [
            'expires' => $expires,
            'path' => '/',
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Strict'
        ]
    );
}

function todje_remember_restore(): void
{
    if (!empty($_SESSION['user_id'])) {
        return;
    }

    $cookie = $_COOKIE[TODJE_REMEMBER_COOKIE] ?? '';

    if ($cookie === '') {
        return;
    }

    if (!is_string($cookie) ||
        !preg_match(
            '/^[a-f0-9]{64}\.[a-f0-9]{64}$/D',
            $cookie
        )) {
        todje_remember_clear();
        return;
    }

    [$trackingId, $secret] = explode('.', $cookie, 2);

    $stmt = todje_db()->prepare("
        SELECT s.user_id, s.remember_hash
        FROM user_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.id = ?
        AND s.revoked = 0
        AND s.remember_expires > ?
        AND u.status = 'active'
    ");

    $stmt->execute([$trackingId, time()]);
    $session = $stmt->fetch();

    if (!$session ||
        !is_string($session['remember_hash']) ||
        !hash_equals(
            $session['remember_hash'],
            hash('sha256', $secret)
        )) {
        todje_remember_clear();
        return;
    }

    session_regenerate_id(true);

    $_SESSION['authenticated'] = true;
    $_SESSION['user_id'] = (int)$session['user_id'];
    $_SESSION['tracking_id'] = $trackingId;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));

    unset($_SESSION['verification_user_id'],
          $_SESSION['recovery_user_id'],
          $_SESSION['recovery_stage']);
}
