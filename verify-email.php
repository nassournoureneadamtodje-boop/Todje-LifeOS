<?php

require __DIR__.'/config/auth.php';
require_once __DIR__.'/config/verification.php';

$id = (int)($_SESSION['verification_user_id'] ?? 0);

$db = todje_db();

$stmt = $db->prepare("
    SELECT email FROM users
    WHERE id=? AND status='pending'
");

$stmt->execute([$id]);
$email = $stmt->fetchColumn();

if (!$email) {
    header('Location: login.php');
    exit;
}

$message = $_SESSION['verification_notice'] ?? '';
unset($_SESSION['verification_notice']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $csrf = $_POST['csrf'] ?? '';

    if (!is_string($csrf) ||
        !hash_equals($_SESSION['csrf'], $csrf)) {
        http_response_code(403);
        exit('Invalid request.');
    }

    if (isset($_POST['resend'])) {

        try {
            $message = todje_issue_code($id)
                ? 'A new code has been sent.'
                : 'Unable to resend. Please wait before trying again.';
        } catch (Throwable $e) {
            $message = 'Email unavailable. Try again later.';
        }

    } else {

        $code = $_POST['code'] ?? '';

        if (!is_string($code) ||
            !preg_match('/^[0-9]{6}$/D', $code)) {

            $message = 'Enter a valid six-digit code.';

        } else {

            try {
                $db->beginTransaction();

                $stmt = $db->prepare("
                    UPDATE email_verifications
                    SET attempts=attempts+1
                    WHERE user_id=?
                    AND expires_at>?
                    AND attempts<5
                ");

                $stmt->execute([$id,time()]);

                if ($stmt->rowCount() !== 1) {

                    $message = 'Code expired or attempt limit reached. Request a new code.';

                } else {

                    $stmt = $db->prepare("
                        SELECT code_hash
                        FROM email_verifications
                        WHERE user_id=?
                    ");

                    $stmt->execute([$id]);
                    $hash = $stmt->fetchColumn();

                    if (password_verify($code,$hash)) {

                        $stmt = $db->prepare("
                            UPDATE users SET status='active'
                            WHERE id=? AND status='pending'
                        ");
                        $stmt->execute([$id]);

                        $stmt = $db->prepare("
                            DELETE FROM email_verifications
                            WHERE user_id=?
                        ");
                        $stmt->execute([$id]);

                        todje_security_log($id,'EMAIL_VERIFIED');

                        $db->commit();

                        unset($_SESSION['verification_user_id']);

                        session_regenerate_id(true);
                        $_SESSION['csrf'] = bin2hex(random_bytes(32));

                        header('Location: login.php?verified=1');
                        exit;

                    } else {
                        $message = 'Incorrect verification code.';
                    }
                }

                $db->commit();

            } catch (Throwable $e) {
                if ($db->inTransaction()) $db->rollBack();
                $message = 'Verification unavailable. Try again.';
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
<title>Verify email - Todje</title>
<link rel="stylesheet" href="assets/css/auth.css?v=9">
<script src="assets/js/auth-appearance.js?v=1"></script>

<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">
</head>
<body class="login-page">

<div class="login-card">

<a class="brand" href="home.php">
<img src="assets/icons/icon-192.png" alt="">
Todje
</a>

<h1>Verify your email</h1>

<p>Enter the verification code sent to
<strong><?= htmlspecialchars($email) ?></strong>.</p>

<?php if ($message): ?>
<div class="auth-error">
<?= htmlspecialchars($message) ?>
</div>
<?php endif; ?>

<form method="post">

<input type="hidden" name="csrf"
value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

<label>Verification code</label>

<input name="code"
type="text"
inputmode="numeric"
autocomplete="one-time-code"
pattern="[0-9]{6}"
maxlength="6"
placeholder="000000"
style="text-align:center;font-size:26px;letter-spacing:10px"
required>

<button class="auth-button">Verify email</button>

</form>

<form method="post" class="auth-switch">

<input type="hidden" name="csrf"
value="<?= htmlspecialchars($_SESSION['csrf']) ?>">

<button type="submit" name="resend" value="1"
style="background:none;border:0;color:#4385ef;cursor:pointer">
Resend code
</button>

</form>

<a class="back-home" href="login.php">Back to sign in</a>

</div>
</body>
</html>
