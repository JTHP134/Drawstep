<?php
// Database settings. These are the XAMPP defaults (user root, no password).
// If you set a MySQL password in XAMPP, change DB_PASS to match.
const DB_HOST = '127.0.0.1';
const DB_NAME = 'drawstep';
const DB_USER = 'root';
const DB_PASS = '';

function db() {
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false // real prepared statements
            ]
        );
    }
    return $pdo;
}
