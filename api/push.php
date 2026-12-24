<?php
require_once __DIR__.'/../config/environment.php';

require_once __DIR__.'/../config/auth.php';

header('Content-Type: application/json');
header('Cache-Control: no-store');

function push_reply(array $data, int $status=200): void {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$user = todje_user();

if (!$user) {
    push_reply(['success'=>false],401);
}

$db = todje_db();
$id = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD']==='GET') {

    $keys = json_decode(file_get_contents(
        todje_private_path('notifications/vapid.json')
    ),true);

    push_reply([
        'success'=>true,
        'publicKey'=>$keys['publicKey'],
        'csrf'=>$_SESSION['csrf'],
        'user_id'=>$id
    ]);
}

if ($_SERVER['REQUEST_METHOD']!=='POST') {
    push_reply(['success'=>false],405);
}

if (!hash_equals(
    $_SESSION['csrf'],
    $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''
)) {
    push_reply(['success'=>false],403);
}

$input = json_decode(
    file_get_contents('php://input'),true
);

if (!is_array($input) ||
    ($input['user_id'] ?? null)!==$id) {
    push_reply(['success'=>false],400);
}

$endpoint = $input['endpoint'] ?? '';

if (!is_string($endpoint) || strlen($endpoint)>2048) {
    push_reply(['success'=>false],422);
}

if (($input['action'] ?? '')==='unsubscribe') {

    $stmt = $db->prepare("
        DELETE FROM push_subscriptions
        WHERE user_id=? AND endpoint=?
    ");

    $stmt->execute([$id,$endpoint]);

    push_reply(['success'=>true]);
}

$url = parse_url($endpoint);
$host = strtolower($url['host'] ?? '');

$allowed =
    $host==='fcm.googleapis.com' ||
    $host==='updates.push.services.mozilla.com' ||
    $host==='web.push.apple.com' ||
    str_ends_with($host,'.push.apple.com') ||
    str_ends_with($host,'.notify.windows.com');

if (!$allowed ||
    ($url['scheme'] ?? '')!=='https' ||
    isset($url['user']) ||
    isset($url['pass']) ||
    isset($url['port']) ||
    isset($url['fragment'])) {
    push_reply(['success'=>false],422);
}



if (($input['action'] ?? '') === 'status') {

    $stmt = $db->prepare("
        SELECT COUNT(*)
        FROM push_subscriptions
        WHERE user_id=? AND endpoint=? AND enabled=1
    ");

    $stmt->execute([$id,$endpoint]);

    push_reply([
        'success'=>true,
        'enabled'=>(bool)$stmt->fetchColumn()
    ]);
}

if (($input['action'] ?? '') === 'test') {

    $stmt = $db->prepare("
        SELECT * FROM push_subscriptions
        WHERE user_id=? AND endpoint=? AND enabled=1
    ");

    $stmt->execute([$id,$endpoint]);

    $device = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$device) {
        push_reply([
            'success'=>false,
            'message'=>'This device is not registered.'
        ],404);
    }

    $lastTest = (int)($_SESSION['last_push_test'] ?? 0);

    if (time() - $lastTest < 30) {
        push_reply([
            'success'=>false,
            'message'=>'Please wait 30 seconds before testing again.'
        ],429);
    }

    $_SESSION['last_push_test'] = time();

    try {

        require_once todje_private_path(
            'notifications/vendor/autoload.php'
        );

        $keys = json_decode(
            file_get_contents(
                todje_private_path('notifications/vapid.json')
            ),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        $webPush = new \Minishlink\WebPush\WebPush([
            'VAPID'=>$keys
        ]);

        $subscription =
            \Minishlink\WebPush\Subscription::create([
                'endpoint'=>$device['endpoint'],
                'publicKey'=>$device['public_key'],
                'authToken'=>$device['auth_token'],
                'contentEncoding'=>'aes128gcm'
            ]);

        $payload = json_encode([
            'title'=>'TODJE',
            'body'=>'Your activity notifications are working.',
            'tag'=>'todje-test-'.time()
        ]);

        $report = $webPush->sendOneNotification(
            $subscription,
            $payload,
            ['TTL'=>300]
        );

        if (!$report->isSuccess()) {

            if ($report->isSubscriptionExpired()) {
                $stmt = $db->prepare("
                    UPDATE push_subscriptions
                    SET enabled=0
                    WHERE id=? AND user_id=?
                ");

                $stmt->execute([$device['id'],$id]);
            }

            push_reply([
                'success'=>false,
                'message'=>'Push delivery failed. Reconnect this device.'
            ],502);
        }

        push_reply([
            'success'=>true,
            'message'=>'Test accepted by push service.'
        ]);

    } catch (Throwable $e) {

        error_log('TODJE push test failed.');

        push_reply([
            'success'=>false,
            'message'=>'Notification service unavailable.'
        ],500);
    }
}

$public = $input['keys']['p256dh'] ?? '';
$auth = $input['keys']['auth'] ?? '';

if (!is_string($public) ||
    !is_string($auth) ||
    !preg_match('/^[A-Za-z0-9_-]{87}$/D',$public) ||
    !preg_match('/^[A-Za-z0-9_-]{22}$/D',$auth)) {
    push_reply(['success'=>false],422);
}

$stmt = $db->prepare("
    INSERT INTO push_subscriptions
    (user_id,endpoint,public_key,auth_token,device_name)
    VALUES (?,?,?,?,?)
    ON CONFLICT(endpoint) DO UPDATE SET
        public_key=excluded.public_key,
        auth_token=excluded.auth_token,
        enabled=1,
        updated_at=CURRENT_TIMESTAMP
    WHERE push_subscriptions.user_id=excluded.user_id
");

$stmt->execute([
    $id,$endpoint,$public,$auth,'Todje device'
]);

if ($stmt->rowCount()!==1) {
    push_reply(['success'=>false],409);
}

push_reply(['success'=>true]);
