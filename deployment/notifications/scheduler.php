<?php

if (PHP_SAPI !== 'cli') exit;

$root = getenv('TODJE_APP_DIR');

if (!$root) {
    $root = dirname(__DIR__, 2).'/www/todje';
}

require $root.'/config/database.php';
require __DIR__.'/vendor/autoload.php';

use Minishlink\WebPush\WebPush;
use Minishlink\WebPush\Subscription;

$lock = fopen(__DIR__.'/scheduler.lock','c');

if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
    exit("Scheduler already running.\n");
}

$db = todje_db();

$keys = json_decode(
    file_get_contents(__DIR__.'/vapid.json'),
    true,
    512,
    JSON_THROW_ON_ERROR
);

$webPush = new WebPush(['VAPID'=>$keys]);

$now = time();
$sent = 0;
$failed = 0;

function scheduledItems(array $data, string $date): array {

    $items = [];

    foreach (['tasks','events'] as $kind) {
        foreach (($data[$kind] ?? []) as $i=>$item) {

            if (!is_array($item)) continue;

            if (($item['date'] ?? '') !== $date ||
                !empty($item['done'])) continue;

            $item['_key'] = $kind.':'.($item['id'] ?? $i);
            $items[] = $item;
        }
    }

    $day = (int)date('N',strtotime($date));

    foreach (($data['routines'] ?? []) as $item) {

        if (!is_array($item) || empty($item['id'])) continue;

        if ($date < ($item['createdDate'] ?? '')) continue;

        if (!empty($item['archivedDate']) &&
            $date >= $item['archivedDate']) continue;

        $repeat = $item['repeat'] ?? 'Every day';

        if ($repeat === 'Weekdays' && $day > 5) continue;
        if ($repeat === 'Weekends' && $day < 6) continue;

        $key = $item['id'].'_'.$date;

        if (!empty($data['routineLogs'][$key])) continue;

        $item['_key'] = 'routine:'.$item['id'];
        $items[] = $item;
    }

    return $items;
}

$rows = $db->query("
    SELECT s.*, d.payload, p.reminder_minutes, p.timezone
    FROM push_subscriptions s
    JOIN users u ON u.id=s.user_id
    JOIN user_data d ON d.user_id=s.user_id
    JOIN user_preferences p ON p.user_id=s.user_id
    WHERE s.enabled=1
    AND u.status='active'
")->fetchAll();

foreach ($rows as $row) {

    try {

        $zone = new DateTimeZone(
            $row['timezone'] ?: 'Africa/Kigali'
        );

        $local = new DateTimeImmutable('now',$zone);

        $dates = [
            $local->format('Y-m-d'),
            $local->modify('+1 day')->format('Y-m-d'),
            $local->modify('+2 days')->format('Y-m-d')
        ];

        $data = json_decode($row['payload'],true);

        if (!is_array($data)) continue;

        $minutes = 0;

        foreach ($dates as $date) {
            foreach (scheduledItems($data,$date) as $item) {

                $start = $item['start'] ?? '';

                if (!is_string($start) ||
                    !preg_match('/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/D',$start)) {
                    continue;
                }

                $activityTime = new DateTimeImmutable(
                    $date.' '.$start,$zone
                );

                $timestamp = $activityTime->getTimestamp();

                $due = $timestamp - ($minutes * 60);

                if ($now < $due ||
                    $now >= $due + 300) continue;

                $key = hash('sha256',$item['_key'].':'.$date);

                $stmt = $db->prepare("
                    INSERT OR IGNORE INTO notification_deliveries
                    (subscription_id,activity_key,scheduled_at)
                    VALUES (?,?,?)
                ");

                $stmt->execute([
                    $row['id'],$key,$timestamp
                ]);

                $stmt = $db->prepare("
                    UPDATE notification_deliveries
                    SET attempts=attempts+1,status='sending'
                    WHERE subscription_id=?
                    AND activity_key=?
                    AND scheduled_at=?
                    AND status IN ('pending','failed')
                    AND attempts<3
                ");

                $stmt->execute([
                    $row['id'],$key,$timestamp
                ]);

                if ($stmt->rowCount()!==1) continue;

                $status = 'failed';

                try {

                    $subscription = Subscription::create([
                        'endpoint'=>$row['endpoint'],
                        'publicKey'=>$row['public_key'],
                        'authToken'=>$row['auth_token'],
                        'contentEncoding'=>'aes128gcm'
                    ]);

                    $payload = json_encode([
                        'title'=>'TODJE',
                        'body'=>$minutes === 0
                            ? (string)($item['title'] ?? $item['name'] ?? 'Activity').' starts now.'
                            : 'Upcoming activity at '.$start,
                        'tag'=>'todje-'.$key.'-'.$timestamp
                    ]);

                    $report = $webPush->sendOneNotification(
                        $subscription,
                        $payload,
                        ['TTL'=>300]
                    );

                    if ($report->isSuccess()) {
                        $status = 'sent';
                        $sent++;
                    } else {
                        $failed++;

                        if ($report->isSubscriptionExpired()) {
                            $stmt = $db->prepare("
                                UPDATE push_subscriptions
                                SET enabled=0 WHERE id=?
                            ");
                            $stmt->execute([$row['id']]);
                        }
                    }

                } catch (Throwable $e) {
                    $failed++;
                }

                $stmt = $db->prepare("
                    UPDATE notification_deliveries
                    SET status=?,sent_at=?
                    WHERE subscription_id=?
                    AND activity_key=?
                    AND scheduled_at=?
                ");

                $stmt->execute([
                    $status,
                    $status==='sent' ? time() : null,
                    $row['id'],$key,$timestamp
                ]);
            }
        }

    } catch (Throwable $e) {
        echo "Subscription processing failed.\n";
    }
}

$stmt = $db->prepare("
    DELETE FROM notification_deliveries
    WHERE scheduled_at<?
");

$stmt->execute([$now-604800]);

echo date('Y-m-d H:i:s').
    " | Devices: ".count($rows).
    " | Sent: ".$sent.
    " | Failed: ".$failed."\n";

flock($lock,LOCK_UN);
fclose($lock);

