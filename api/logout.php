<?php
// Ends the session.
require __DIR__ . '/_boot.php';

require_post();
$_SESSION = [];
$p = session_get_cookie_params();
setcookie(session_name(), '', [
    'expires' => time() - 3600,
    'path' => $p['path'],
    'httponly' => true,
    'samesite' => 'Lax'
]);
session_destroy();

respond(['ok' => true]);
