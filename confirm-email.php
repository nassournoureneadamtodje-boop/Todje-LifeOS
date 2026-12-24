<?php

require __DIR__.'/config/auth.php';

header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

$db = todje_db();
$message = '';
$valid = false;

$token = $_POST['token'] ?? $_GET['token'] ?? '';

if (
    is_string($token) &&
    preg_match('/^[a-f0-9]{64}$/D', $token)
) {
    $hash = hash('sha256', $token);

    $stmt = $db->prepare("
        SELECT v.user_id
        FROM email_verifications v
        JOIN users u ON u.id = v.user_id
        WHERE v.token_hash = ?
        AND v.expires_at > ?
        AND u.status = 'pending'
    ");

    $stmt->execute([$hash, time()]);
    $id = (int)$stmt->fetchColumn();

    $valid = $id > 0;

    if ($valid && $_SERVER['REQUEST_METHOD'] === 'POST') {

        $csrf = $_POST['csrf'] ?? '';

        if (
            !is_string($csrf) ||
            !hash_equals($_SESSION['csrf'], $csrf)
        ) {
            http_response_code(403);
            exit('Invalid request.');
        }

        try {
            $db->beginTransaction();

            $stmt = $db->prepare("
                DELETE FROM email_verifications
                WHERE user_id = ?
                AND token_hash = ?
                AND expires_at > ?
            ");

            $stmt->execute([$id, $hash, time()]);

            if ($stmt->rowCount() !== 1) {
                throw new RuntimeException('Invalid token.');
            }

            $stmt = $db->prepare("
                UPDATE users
                SET status = 'active'
                WHERE id = ?
                AND status = 'pending'
            ");

            $stmt->execute([$id]);

            if ($stmt->rowCount() !== 1) {
                throw new RuntimeException('Invalid account.');
            }

            todje_security_log($id, 'EMAIL_VERIFIED');

            $autoLogin =
                (int)($_SESSION['verification_user_id'] ?? 0) === $id
                && empty($_SESSION['user_id']);

            $tracking = null;

            if ($autoLogin) {

                $tracking = bin2hex(random_bytes(32));

                $stmt = $db->prepare("
                    INSERT INTO user_sessions
                    (id,user_id,created_at,last_seen,revoked)
                    VALUES (?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,0)
                ");

                $stmt->execute([$tracking, $id]);

                todje_security_log($id, 'LOGIN_SUCCESS');
            }

            $db->commit();

            if ($autoLogin) {

                session_regenerate_id(true);

                unset($_SESSION['verification_user_id']);

                $_SESSION['authenticated'] = true;
                $_SESSION['user_id'] = $id;
                $_SESSION['tracking_id'] = $tracking;
                $_SESSION['csrf'] = bin2hex(random_bytes(32));

                try {
                    todje_remember_issue($tracking, $id);
                } catch (Throwable $e) {
                    error_log('Persistent login setup failed.');
                }

                header('Location: index.php');
                exit;
            }

            header('Location: login.php?verified=1');
            exit;

        } catch (Throwable $e) {

            if ($db->inTransaction()) {
                $db->rollBack();
            }

            $message = 'Verification unavailable. Please try again.';
        }
    }
}

if (!$valid) {
    $message = 'This verification link is invalid, expired or already used. Sign in to request another email.';
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport"
content="width=device-width,initial-scale=1">
<title>Confirm email - Todje</title>
<link rel="stylesheet" href="assets/css/auth.css?v=9">
<link rel="icon" href="/assets/icons/todje-192-v3.png">
</head>

<body class="login-page">

<div class="login-card">

    <a class="brand" href="home.php">
        <img src="/assets/icons/todje-192-v3.png" alt="">
        Todje
    </a>

    <h1>Verify your email</h1>

    <?php if ($message): ?>
        <div class="auth-error">
            <?= htmlspecialchars($message) ?>
        </div>
    <?php endif; ?>

    <?php if ($valid): ?>

        <p>Confirm your email address to activate your TODJE account.</p>

        <form method="post" action="confirm-email.php">

            <input type="hidden" name="csrf"
            value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

            <input type="hidden" name="token"
            value="<?= htmlspecialchars($token) ?>">

            <button class="auth-button">
                Confirm my email
            </button>

        </form>

    <?php endif; ?>

    <a class="back-home" href="login.php">
        Back to sign in
    </a>

</div>
</body>
</html>
