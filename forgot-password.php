<?php

require __DIR__.'/config/auth.php';
require_once __DIR__.'/config/mail.php';

if (todje_user()) {
    header('Location: index.php');
    exit;
}

$db = todje_db();
$message = '';
$stage = $_SESSION['recovery_stage'] ?? 'email';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $csrf = $_POST['csrf'] ?? '';

    if (!is_string($csrf) ||
        !hash_equals($_SESSION['csrf'], $csrf)) {
        http_response_code(403);
        exit('Invalid request.');
    }

    $action = $_POST['action'] ?? '';

    if ($action === 'send') {

        $email = strtolower(trim((string)($_POST['email'] ?? '')));
        $now = time();

        unset($_SESSION['recovery_user_id']);

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $message = 'Enter a valid email address.';
        } else {

            $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');

            try {
                $db->beginTransaction();

                $stmt = $db->prepare("
                    DELETE FROM recovery_requests
                    WHERE requested_at < ?
                ");
                $stmt->execute([$now-3600]);

                $stmt = $db->prepare("
                    INSERT INTO recovery_requests(identifier,requested_at)
                    SELECT ?,?
                    WHERE (
                        SELECT COUNT(*) FROM recovery_requests
                        WHERE identifier=?
                    ) < 10
                ");
                $stmt->execute([$ip,$now,$ip]);

                $allowed = $stmt->rowCount() === 1;
                $db->commit();

                if ($allowed) {

                    $stmt = $db->prepare("
                        SELECT id FROM users
                        WHERE email=? AND status IN ('active','pending')
                    ");
                    $stmt->execute([$email]);
                    $id = $stmt->fetchColumn();

                    if ($id) {

                        $_SESSION['recovery_user_id'] = (int)$id;

                        $code = (string)random_int(100000,999999);
                        $hash = password_hash($code,PASSWORD_DEFAULT);

                        $stmt = $db->prepare("
                            INSERT INTO password_resets
                            (user_id,code_hash,expires_at,attempts,
                             sent_at,window_start,send_count)
                            VALUES (?,?,?,0,?,?,1)
                            ON CONFLICT(user_id) DO UPDATE SET
                                code_hash=excluded.code_hash,
                                expires_at=excluded.expires_at,
                                attempts=0,
                                sent_at=excluded.sent_at,
                                send_count=CASE
                                    WHEN window_start<=? THEN 1
                                    ELSE send_count+1 END,
                                window_start=CASE
                                    WHEN window_start<=?
                                    THEN excluded.window_start
                                    ELSE window_start END
                            WHERE sent_at<=?
                            AND (send_count<5 OR window_start<=?)
                        ");

                        $stmt->execute([
                            $id,$hash,$now+600,$now,$now,
                            $now-3600,$now-3600,
                            $now-60,$now-3600
                        ]);

                        if ($stmt->rowCount() === 1) {
                            todje_send_email(
                                $email,
                                'Reset your Todje password',
                                '<h2>Todje</h2>
                                 <p>Your password reset code:</p>
                                 <h1 style="color:#2563eb;letter-spacing:8px">'
                                 .$code.'</h1>
                                 <p>Expires in 10 minutes.</p>
                                 <p>Ignore this email if you did not request it.</p>'
                            );
                        }
                    }
                }

            } catch (Throwable $e) {
                if ($db->inTransaction()) $db->rollBack();
                error_log('Password recovery request failed.');
            }

            $_SESSION['recovery_stage'] = 'reset';
            $stage = 'reset';

            $message = 'If the account exists, a recovery code will be sent.';
        }

    } elseif ($action === 'reset') {

        $id = (int)($_SESSION['recovery_user_id'] ?? 0);
        $code = (string)($_POST['code'] ?? '');
        $password = (string)($_POST['password'] ?? '');
        $confirm = (string)($_POST['confirm_password'] ?? '');

        if (!preg_match('/^[0-9]{6}$/D',$code)) {
            $message = 'Enter a valid six-digit code.';
        } elseif (strlen($password)<12 ||
                  strlen($password)>72 ||
                  strpos($password,chr(0))!==false) {
            $message = 'Use a password of 12 to 72 bytes.';
        } elseif ($password !== $confirm) {
            $message = 'Passwords do not match.';
        } else {

            try {
                $db->beginTransaction();

                $stmt = $db->prepare("
                    UPDATE password_resets
                    SET attempts=attempts+1
                    WHERE user_id=? AND expires_at>?
                    AND attempts<5
                ");
                $stmt->execute([$id,time()]);

                $valid = false;

                if ($stmt->rowCount() === 1) {

                    $stmt = $db->prepare("
                        SELECT code_hash FROM password_resets
                        WHERE user_id=?
                    ");
                    $stmt->execute([$id]);

                    $valid = password_verify(
                        $code,(string)$stmt->fetchColumn()
                    );
                }

                if ($valid) {

                    $stmt = $db->prepare("
                        UPDATE users
                        SET password_hash=?,updated_at=CURRENT_TIMESTAMP
                        WHERE id=? AND status IN ('active','pending')
                    ");
                    $stmt->execute([
                        password_hash($password,PASSWORD_DEFAULT),$id
                    ]);

                    if ($stmt->rowCount() !== 1) {
                        throw new RuntimeException('Account unavailable');
                    }

                    $stmt = $db->prepare("
                        UPDATE user_sessions SET revoked=1
                        WHERE user_id=?
                    ");
                    $stmt->execute([$id]);

                    $stmt = $db->prepare("
                        DELETE FROM password_resets WHERE user_id=?
                    ");
                    $stmt->execute([$id]);

                    todje_security_log($id,'PASSWORD_RESET');

                    $db->commit();

                    $_SESSION = [];
                    session_regenerate_id(true);

                    header('Location: login.php?reset=1');
                    exit;
                }

                $db->commit();
                $message = 'Invalid or expired code.';

            } catch (Throwable $e) {
                if ($db->inTransaction()) $db->rollBack();
                $message = 'Unable to reset password. Try again.';
            }
        }

    } elseif ($action === 'restart') {

        unset($_SESSION['recovery_user_id'],
              $_SESSION['recovery_stage']);

        $stage = 'email';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reset password - Todje</title>
<link rel="stylesheet" href="assets/css/auth.css?v=10">
<script src="assets/js/auth-appearance.js?v=1"></script>

<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">

<style id="todje-back-navigation">
.todje-back-arrow {
    position: fixed;
    top: max(22px, env(safe-area-inset-top));
    left: max(22px, env(safe-area-inset-left));
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f1f5f9;
    color: #0f172a;
    border-radius: 50%;
    text-decoration: none;
    z-index: 100;
    transition: background .2s, transform .2s;
}

.todje-back-arrow:hover {
    background: #e2e8f0;
}

.todje-back-arrow:active {
    transform: scale(.92);
}

.todje-back-arrow:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 4px;
}

.todje-dark .todje-back-arrow {
    background: #1e293b;
    color: #ffffff;
}

body.login-page {
    padding-top: 80px;
}
</style>
</head>
<body class="login-page">

<a class="todje-back-arrow" href="login.php"
   aria-label="Back to sign in">
    <svg width="22" height="22" viewBox="0 0 24 24"
         fill="none" stroke="currentColor"
         stroke-width="2" stroke-linecap="round"
         stroke-linejoin="round" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7"/>
    </svg>
</a>

<div class="login-card">

<a class="brand" href="home.php">
<img src="assets/icons/icon-192.png" alt="">
Todje
</a>

<h1>Reset password</h1>

<?php if ($message): ?>
<div class="auth-error">
<?= htmlspecialchars($message) ?>
</div>
<?php endif; ?>

<form method="post">

<input type="hidden" name="csrf"
value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

<?php if ($stage === 'email'): ?>

<p>Enter your registered email address.</p>

<input type="hidden" name="action" value="send">

<label>Email address</label>
<input type="email" name="email"
autocomplete="email" required>

<button class="auth-button">Send recovery code</button>

<?php else: ?>

<input type="hidden" name="action" value="reset">

<label>Verification code</label>
<input type="text" name="code"
inputmode="numeric" autocomplete="one-time-code"
pattern="[0-9]{6}" maxlength="6"
placeholder="000000" required>

<label>New password</label>
<input type="password" name="password"
autocomplete="new-password" minlength="12" required>

<label>Confirm password</label>
<input type="password" name="confirm_password"
autocomplete="new-password" minlength="12" required>

<button class="auth-button">Reset password</button>

<?php endif; ?>

</form>

<?php if ($stage === 'reset'): ?>

<form method="post" class="auth-switch">
<input type="hidden" name="csrf"
value="<?= htmlspecialchars($_SESSION['csrf']) ?>">
<button name="action" value="restart"
style="background:none;border:0;color:#4385ef;cursor:pointer">
Request another code
</button>
</form>

<?php endif; ?>

<a class="back-home" href="login.php">Back to sign in</a>

</div>
</body>
</html>
