<?php

require __DIR__.'/config/auth.php';
require_once __DIR__.'/config/verification.php';

if (todje_user()) {
    header('Location: index.php');
    exit;
}

$error = '';
$name = '';
$email = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $name = trim((string)($_POST['full_name'] ?? ''));
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $password = (string)($_POST['password'] ?? '');
    $confirm = (string)($_POST['confirm_password'] ?? '');

    if (!hash_equals(
        $_SESSION['csrf'],
        (string)($_POST['csrf'] ?? '')
    )) {
        $error = 'Invalid request.';

    } elseif (strlen($name) < 2 || strlen($name) > 150) {
        $error = 'Enter a valid full name.';

    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)
        || strlen($email) > 254) {
        $error = 'Enter a valid email address.';

    } elseif (strlen($password) < 12
        || strlen($password) > 72
        || strpos($password, chr(0)) !== false) {
        $error = 'Password must contain 12 to 72 bytes.';

    } elseif ($password !== $confirm) {
        $error = 'Passwords do not match.';

    } else {

        $db = todje_db();

        try {

            $stmt = $db->prepare("
                SELECT id, status, password_hash
                FROM users
                WHERE email = ?
            ");

            $stmt->execute([$email]);
            $existing = $stmt->fetch();

            if ($existing) {

                $identifier = hash(
                    'sha256',
                    $_SERVER['REMOTE_ADDR'] ?? 'unknown'
                );

                $limit = $db->prepare("
                    SELECT COUNT(*) FROM login_attempts
                    WHERE identifier = ?
                    AND attempted_at > datetime('now', '-15 minutes')
                ");

                $limit->execute([$identifier]);

                if ((int)$limit->fetchColumn() >= 10) {
                    http_response_code(429);
                    exit('Too many attempts. Try again in 15 minutes.');
                }


                if ($existing['status'] === 'pending'
                    && password_verify(
                        $password,
                        $existing['password_hash']
                    )) {

                    session_regenerate_id(true);

                    $_SESSION['verification_user_id'] =
                        (int)$existing['id'];

                    $_SESSION['csrf'] =
                        bin2hex(random_bytes(32));

                    try {
                        todje_issue_code((int)$existing['id']);
                    } catch (Throwable $mailError) {
                        error_log('Verification email failed.');
                    }

                    header('Location: verify-email.php');
                    exit;
                }

                $attempt = $db->prepare("
                    INSERT INTO login_attempts(identifier)
                    VALUES (?)
                ");

                $attempt->execute([$identifier]);

                sleep(1);

                $error = 'Unable to register. Try signing in or recovering your password.';

            } else {

            $db->beginTransaction();

            $stmt = $db->prepare("
                INSERT INTO users
                (full_name, email, password_hash, status)
                VALUES (?, ?, ?, 'pending')
            ");

            $stmt->execute([
                $name,
                $email,
                password_hash($password, PASSWORD_DEFAULT)
            ]);

            $id = (int)$db->lastInsertId();

            $stmt = $db->prepare("
                INSERT INTO user_preferences
                (user_id, initialized)
                VALUES (?, 1)
            ");

            $stmt->execute([$id]);

            $payload = json_encode([
                'journal'=>[],
                'tasks'=>[],
                'study'=>[],
                'events'=>[],
                'goals'=>[],
                'routines'=>[],
                'routineLogs'=>(object)[],
                'profile'=>[
                    'name'=>$name,
                    'email'=>$email
                ]
            ], JSON_THROW_ON_ERROR);

            $stmt = $db->prepare("
                INSERT INTO user_data
                (user_id, payload, version)
                VALUES (?, ?, 1)
            ");

            $stmt->execute([$id, $payload]);

            todje_security_log($id, 'ACCOUNT_CREATED');

            $db->commit();

            $_SESSION['csrf'] = bin2hex(random_bytes(32));

            $_SESSION['verification_user_id'] = $id;

try {
    todje_issue_code($id);
} catch (Throwable $mailError) {
    error_log('Verification email failed.');
}

header('Location: verify-email.php');
            exit;

            }

        } catch (Throwable $e) {

            if ($db->inTransaction()) {
                $db->rollBack();
            }

            error_log($e->getMessage());

            $error = 'Unable to create account. Try another email.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Create account - Todje</title>
<link rel="stylesheet" href="assets/css/auth.css?v=7">
<script src="assets/js/auth-appearance.js?v=1"></script>
<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">

<style>
.todje-back-home {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #2563eb;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    margin-bottom: 24px;
    transition: opacity .2s;
}

.todje-back-home:hover {
    opacity: .7;
}

.todje-back-home span:first-child {
    font-size: 20px;
}
</style>



<style id="todje-back-navigation">
.todje-back-home {
    display: block;
    text-align: center;
    margin: 24px auto 0;
    padding: 10px;
    color: #64748b;
    font-size: 12px;
    font-weight: 400;
    text-decoration: none;
    background: transparent;
    border: none;
}

.todje-back-home:hover {
    color: #2563eb;
}

.todje-dark .todje-back-home {
    color: #94a3b8;
}
</style>
</head>

<body class="login-page">




<div class="login-card">

    


<a class="brand" href="home.php">
        <img src="assets/icons/icon-192.png" alt="">
        Todje
    </a>

    <h1 data-i18n>Create account</h1>

    <p data-i18n>Start your journey with Todje.</p>

    <?php if ($error): ?>
        <div class="auth-error">
            <?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?>
        </div>
    <?php endif; ?>

    <form method="post">

        <input type="hidden" name="csrf"
            value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

        <label data-i18n>Full name</label>
        <input type="text" name="full_name"
            autocomplete="name" maxlength="150"
            value="<?= htmlspecialchars($name, ENT_QUOTES, 'UTF-8') ?>"
            placeholder="Enter your full name" required>

        <label data-i18n>Email</label>
        <input type="email" name="email"
            autocomplete="email" maxlength="254"
            value="<?= htmlspecialchars($email, ENT_QUOTES, 'UTF-8') ?>"
            placeholder="Enter your email" required>

        <label data-i18n>Password</label>
        <input type="password" name="password"
            autocomplete="new-password" minlength="12"
            placeholder="Create a strong password" required>

        <label data-i18n>Confirm password</label>
        <input type="password" name="confirm_password"
            autocomplete="new-password"
            placeholder="Confirm your password" required>

        <button class="auth-button" data-i18n>
            Create account
        </button>

    </form>

    <div class="auth-switch">
        <span data-i18n>Already have an account?</span>
        <a href="login.php" data-i18n>Sign in</a>
    </div>
<a class="todje-back-home" href="home.php"
   data-i18n>Back to home</a>

</div>

<script src="assets/js/i18n.js?v=5"></script>
<script src="assets/js/auth-language.js?v=2"></script>



</body>
</html>
