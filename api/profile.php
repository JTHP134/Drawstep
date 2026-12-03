<?php
// Logged-in users: their own account details.
require __DIR__ . '/_boot.php';
require_get();

$u = require_login();
respond([
    'ok' => true,
    'profile' => [
        'username' => $u['username'],
        'email' => $u['email'],
        'role' => $u['role'],
        'created' => $u['created_at']
    ]
]);
