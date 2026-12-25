<?php

require __DIR__.'/config/auth.php';

if (todje_user()) {
    header('Location: index.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $email = strtolower(trim($_POST['email'] ?? ''));
    $password = $_POST['password'] ?? '';

    $db = todje_db();

    if (!hash_equals($_SESSION['csrf'], $_POST['csrf'] ?? '')) {

        $error = 'Invalid request.';

    } else {

        $identifier = hash(
            'sha256',
            $_SERVER['REMOTE_ADDR'] ?? 'unknown'
        );

        $stmt = $db->prepare("
            SELECT COUNT(*) FROM login_attempts
            WHERE identifier = ?
            AND attempted_at > datetime('now', '-15 minutes')
        ");

        $stmt->execute([$identifier]);

        if ((int)$stmt->fetchColumn() >= 10) {

            $error = 'Too many attempts. Try again in 15 minutes.';

        } else {

            $stmt = $db->prepare("
                SELECT * FROM users
                WHERE email = ? AND status IN ('active','pending')
            ");

            $stmt->execute([$email]);

            $user = $stmt->fetch();

            if ($user && password_verify(
                $password,
                $user['password_hash']
            )) {

                if ($user['status'] === 'pending') {
    session_regenerate_id(true);
    $_SESSION['verification_user_id'] = (int)$user['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    require_once __DIR__.'/config/verification.php';

    try {
        $check = $db->prepare("
            SELECT expires_at, token_hash, attempts
            FROM email_verifications
            WHERE user_id = ?
        ");

        $check->execute([(int)$user['id']]);
        $verification = $check->fetch();

        if (
            !$verification ||
            (int)$verification['expires_at'] <= time() ||
            empty($verification['token_hash']) ||
            (int)$verification['attempts'] >= 5
        ) {
            $_SESSION['verification_notice'] =
                todje_issue_code((int)$user['id'])
                ? 'A new verification email has been sent.'
                : 'Unable to send a new email. Please try resending later.';
        }

    } catch (Throwable $e) {
        $_SESSION['verification_notice'] =
            'Email temporarily unavailable. Please try again.';
    }

    header('Location: verify-email.php');
    exit;
}

session_regenerate_id(true);

                $_SESSION['authenticated'] = true;
                $_SESSION['user_id'] = (int)$user['id'];

                $_SESSION['tracking_id'] = bin2hex(random_bytes(32));

                $track = $db->prepare("
                    INSERT INTO user_sessions
                    (id, user_id, created_at, last_seen, revoked)
                    VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0)
                ");

                $track->execute([
                    $_SESSION['tracking_id'],
                    $user['id']
                ]);
                $_SESSION['csrf'] = bin2hex(random_bytes(32));

                todje_remember_issue(
                    $_SESSION['tracking_id'],
                    (int)$user['id']
                );

                todje_security_log($user['id'], 'LOGIN_SUCCESS');

                header('Location: index.php');
                exit;

            } else {

                $stmt = $db->prepare("
                    INSERT INTO login_attempts(identifier)
                    VALUES (?)
                ");

                $stmt->execute([$identifier]);

                sleep(1);

                $error = 'Incorrect email or password.';
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in - Todje</title>
<link rel="stylesheet" href="assets/css/auth.css?v=7">
<script src="assets/js/auth-appearance.js?v=1"></script>
<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">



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

    <h1 data-i18n>Sign in</h1>
    <p data-i18n>Welcome to your workspace.</p>

    <?php if ($error): ?>
        <div class="auth-error">
            <?= htmlspecialchars($error) ?>
        </div>
    <?php endif; ?>

    <form method="post">
        <input type="hidden" name="csrf"
            value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

        <label data-i18n>Email</label>
        <input type="email" name="email"
            autocomplete="username" placeholder="Enter your email" required>

        <label data-i18n>Password</label>
        <input type="password" name="password"
            autocomplete="current-password" placeholder="Enter your password" required>

        <div style="text-align:right;margin:12px 0">
    <a href="forgot-password.php"
       style="color:#4385ef;font-size:13px"
       data-i18n>Forgot password?</a>
</div>

<button class="auth-button" data-i18n>Continue</button>
    </form>

    <div class="auth-switch">
    <span data-i18n>Don't have an account?</span>
    <a href="register.php" data-i18n>Create account</a>
</div>

<a class="back-home" href="home.php" data-i18n>Back to home</a>
</div>

<script>
const password=document.querySelector('input[name="password"]');

if(password){
    const wrapper=document.createElement("div");
    wrapper.style.position="relative";

    password.parentNode.insertBefore(wrapper,password);
    wrapper.appendChild(password);

    password.style.paddingRight="44px";

    const toggle=document.createElement("button");
    toggle.type="button";
    toggle.setAttribute("aria-label","Show password");

    toggle.style.cssText=`
        position:absolute;
        right:12px;
        top:50%;
        transform:translateY(-50%);
        width:24px;
        height:24px;
        padding:0;
        border:0;
        background:transparent;
        color:#64748b;
        cursor:pointer;
    `;

    toggle.innerHTML=`<svg viewBox="0 0 24 24"
        width="19" height="19" fill="none"
        stroke="currentColor" stroke-width="1.6">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/>
        <circle cx="12" cy="12" r="3"/>
    </svg>`;

    toggle.onclick=()=>{
        const visible=password.type==="password";
        password.type=visible?"text":"password";
        toggle.setAttribute("aria-label",
            visible?"Hide password":"Show password");
    };

    wrapper.appendChild(toggle);
}
</script>
<script src="assets/js/i18n.js?v=4"></script>
<script src="assets/js/auth-language.js?v=1"></script>


</body>
</html>
