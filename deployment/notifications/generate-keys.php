<?php

require __DIR__.'/vendor/autoload.php';

try {
    $file = __DIR__.'/vapid.json';

    if (!file_exists($file)) {

        $keys = \Minishlink\WebPush\VAPID::createVapidKeys();

        $keys['subject'] =
            'mailto:nassournoureneadamtodje@gmail.com';

        if (file_put_contents(
            $file,
            json_encode($keys, JSON_PRETTY_PRINT),
            LOCK_EX
        ) === false) {
            throw new RuntimeException('Cannot save keys.');
        }
    }

    echo "SUCCESS: VAPID KEYS READY\n";

} catch (Throwable $e) {
    echo "ERROR: ".$e->getMessage()."\n";

    while ($error = openssl_error_string()) {
        echo $error."\n";
    }

    exit(1);
}
