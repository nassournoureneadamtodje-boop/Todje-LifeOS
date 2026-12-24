<?php

require_once __DIR__.'/mail.php';

function todje_issue_code(int $id): bool {

    $db = todje_db();
    $now = time();

    $stmt = $db->prepare("
        SELECT email FROM users
        WHERE id=? AND status='pending'
    ");

    $stmt->execute([$id]);
    $email = $stmt->fetchColumn();

    if (!$email) return false;

    $code = (string)random_int(100000, 999999);
    $hash = password_hash($code, PASSWORD_DEFAULT);

    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);

    $stmt = $db->prepare("
        INSERT INTO email_verifications
        (user_id,code_hash,token_hash,expires_at,
         attempts,sent_at,window_start,send_count)
        VALUES (?,?,?,?,0,?,?,1)

        ON CONFLICT(user_id) DO UPDATE SET
            code_hash=excluded.code_hash,
            token_hash=excluded.token_hash,
            expires_at=excluded.expires_at,
            attempts=0,
            sent_at=excluded.sent_at,
            send_count=CASE
                WHEN window_start <= ? THEN 1
                ELSE send_count+1 END,
            window_start=CASE
                WHEN window_start <= ?
                THEN excluded.window_start
                ELSE window_start END

        WHERE sent_at <= ?
        AND (send_count < 5 OR window_start <= ?)
    ");

    $stmt->execute([
        $id, $hash, $tokenHash,
        $now+1800, $now, $now,
        $now-3600, $now-3600,
        $now-60, $now-3600
    ]);

    if ($stmt->rowCount() !== 1) return false;

    $link = 'https://todje.alwaysdata.net/confirm-email.php?token='.$token;

    $html = '
    <div style="background:#f1f5f9;padding:30px;font-family:Arial,sans-serif">
        <div style="max-width:480px;margin:auto;background:white;padding:35px;border-radius:14px">


<div style="text-align:center;margin-bottom:20px">
    <img src="https://todje.alwaysdata.net/assets/icons/todje-192-v3.png"
         width="72"
         height="72"
         alt="TODJE"
         style="display:block;margin:auto">
    <h1 style="color:#172554;text-align:center">TODJE</h1>
</div>


            <hr style="border:0;border-top:1px solid #e2e8f0">

            <h2 style="color:#172554">Verify your email address</h2>

            <p>Welcome to TODJE! Confirm your email address to activate your personal workspace.</p>

            <div style="text-align:center;margin:30px 0">
                <a disable-tracking="true" href="'.$link.'"
                   style="background:#2563eb;color:white;padding:15px 28px;border-radius:8px;text-decoration:none;font-weight:bold">
                    Verify my email
                </a>
            </div>

            <p style="text-align:center;color:#64748b">
                Alternatively, enter this verification code:
            </p>

            <h1 style="color:#2563eb;letter-spacing:8px;text-align:center">
                '.$code.'
            </h1>


<div style="text-align:center;margin:24px 0">
    <a disable-tracking="true"
       href="https://todje.alwaysdata.net/verify-email.php"
       style="color:#2563eb;text-decoration:none;font-weight:bold">
        Enter verification code
    </a>
</div>

<p style="font-size:13px;color:#64748b">
                This link and code expire in 30 minutes.
                If you did not create this account,
                please ignore this email.
            </p>

            <hr style="border:0;border-top:1px solid #e2e8f0">

            <p style="text-align:center;color:#94a3b8;font-size:12px">
                &copy; 2026 TODJE
            </p>
        </div>
    </div>';

    return todje_send_email(
        $email,
        'Verify your TODJE account',
        $html
    );
}
