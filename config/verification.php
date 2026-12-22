<?php

require_once __DIR__.'/mail.php';

function todje_issue_code(int $id): bool {
    $db = todje_db();
    $now = time();
    $code = (string)random_int(100000, 999999);
    $hash = password_hash($code, PASSWORD_DEFAULT);

    $stmt = $db->prepare("
        INSERT INTO email_verifications
        (user_id,code_hash,expires_at,attempts,sent_at,window_start,send_count)
        VALUES (?,?,?,0,?,?,1)
        ON CONFLICT(user_id) DO UPDATE SET
            code_hash=excluded.code_hash,
            expires_at=excluded.expires_at,
            attempts=0,
            sent_at=excluded.sent_at,
            send_count=CASE
                WHEN window_start <= ? THEN 1
                ELSE send_count+1 END,
            window_start=CASE
                WHEN window_start <= ? THEN excluded.window_start
                ELSE window_start END
        WHERE sent_at <= ?
        AND (send_count < 5 OR window_start <= ?)
    ");

    $stmt->execute([
        $id,$hash,$now+600,$now,$now,
        $now-3600,$now-3600,$now-60,$now-3600
    ]);

    if ($stmt->rowCount() !== 1) return false;

    $stmt = $db->prepare("
        SELECT email FROM users
        WHERE id=? AND status='pending'
    ");
    $stmt->execute([$id]);
    $email = $stmt->fetchColumn();

    if (!$email) return false;

    return todje_send_email(
        $email,
        'Verify your Todje account',
        '<h2>Todje</h2>
         <p>Your verification code is:</p>
         <h1 style="color:#2563eb;letter-spacing:8px">'.$code.'</h1>
         <p>This code expires in 10 minutes.</p>'
    );
}
