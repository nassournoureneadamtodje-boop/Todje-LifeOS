<?php

function todje_private_path(string $file = ''): string
{
    $directory = getenv('TODJE_PRIVATE_DIR');

    if (!$directory) {
        $directory = dirname(__DIR__, 3)
                   . DIRECTORY_SEPARATOR
                   . 'todje-private';
    }

    $directory = realpath($directory);

    if ($directory === false || !is_dir($directory)) {
        throw new RuntimeException(
            'Private storage is not configured.'
        );
    }

    return $directory .
        ($file !== '' ? DIRECTORY_SEPARATOR . $file : '');
}
