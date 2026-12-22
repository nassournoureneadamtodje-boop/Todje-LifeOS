<?php
require_once __DIR__.'/environment.php';

function todje_db(): PDO
{
    static $db = null;

    if ($db !== null) {
        return $db;
    }

    $directory = todje_private_path();

    $db = new PDO(
        'sqlite:' . $directory . '/todje.sqlite',
        null,
        null,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]
    );

    $db->exec('PRAGMA foreign_keys = ON');
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('PRAGMA journal_mode = WAL');

    return $db;
}
