<?php
require_once __DIR__.'/environment.php';

function todje_send_email(
    string $recipient,
    string $subject,
    string $html
): bool {

    $config = json_decode(
        file_get_contents(todje_private_path('mail-config.json')),
        true,
        512,
        JSON_THROW_ON_ERROR
    );

    $payload = [
        'sender' => [
            'name' => $config['sender_name'],
            'email' => $config['sender_email']
        ],
        'to' => [
            ['email' => $recipient]
        ],
        'subject' => $subject,
        'htmlContent' => $html
    ];

    $curl = curl_init('https://api.brevo.com/v3/smtp/email');

    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => [
            'accept: application/json',
            'content-type: application/json',
            'api-key: '.$config['api_key']
        ],
        CURLOPT_POSTFIELDS => json_encode($payload)
    ]);

    $response = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);

    if ($response === false) {
        error_log('Brevo connection error: '.curl_error($curl));
    } elseif ($status < 200 || $status >= 300) {
        error_log('Brevo HTTP error: '.$status.' - '.str_replace($config['api_key'], '[REDACTED]', (string)$response));
    }

    curl_close($curl);

    return $response !== false &&
           $status >= 200 &&
           $status < 300;
}
