<?php
// Tells the page who is logged in (and their role) and hands out the CSRF token.
require __DIR__ . '/_boot.php';

$user = null;
if (isset($_SESSION['uid'])) {
    $stmt = db()->prepare('SELECT username, role, is_active FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['uid']]);
    $row = $stmt->fetch();
    if ($row && $row['is_active']) {
        $user = ['username' => $row['username'], 'role' => $row['role']];
    } else {
        unset($_SESSION['uid'], $_SESSION['username'], $_SESSION['role']); // deleted or deactivated
    }
}

respond(['ok' => true, 'user' => $user, 'csrf' => csrf_token()]);
