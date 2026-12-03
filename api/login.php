<?php
// Logs a user in with a username or an email address.
require __DIR__ . '/_boot.php';

const MAX_ATTEMPTS = 5; // wrong passwords allowed before the account is locked
const LOCK_MINUTES = 15;

$in = require_post();
$login = trim((string) ($in['login'] ?? ''));
$password = (string) ($in['password'] ?? '');
if ($login === '' || $password === '') {
    fail('Enter your username or email and your password.', 422);
}

$pdo = db();
$stmt = $pdo->prepare(
    'SELECT id, username, password_hash, role, is_active, failed_attempts,
            (locked_until IS NOT NULL AND locked_until > NOW()) AS is_locked
     FROM users WHERE username = ? OR email = ? LIMIT 1'
);
$stmt->execute([$login, strtolower($login)]);
$user = $stmt->fetch();

if ($user && $user['is_locked']) {
    fail('Too many failed attempts. Try again in ' . LOCK_MINUTES . ' minutes.', 429);
}

$valid = $user && password_verify($password, $user['password_hash']);

if (!$valid) {
    if ($user) {
        $count = (int) $user['failed_attempts'] + 1;
        if ($count >= MAX_ATTEMPTS) {
            $pdo->prepare(
                'UPDATE users SET failed_attempts = 0, locked_until = DATE_ADD(NOW(), INTERVAL ' .
                    LOCK_MINUTES .
                    ' MINUTE) WHERE id = ?'
            )->execute([$user['id']]);
        } else {
            $pdo->prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')->execute([
                $count,
                $user['id']
            ]);
        }
    } else {
        password_hash($password, PASSWORD_DEFAULT); // spend similar time so unknown users are not obvious
    }
    // One message for both cases, so it never reveals which accounts exist.
    fail('Incorrect username, email or password.', 401);
}

if (!$user['is_active']) {
    fail('This account has been deactivated. Please contact an administrator.', 403);
}

// Success: reset the counter, upgrade the hash if needed and start a fresh session.
$pdo->prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')->execute([
    $user['id']
]);
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([
        password_hash($password, PASSWORD_DEFAULT),
        $user['id']
    ]);
}

session_regenerate_id(true); // blocks session fixation
$_SESSION['uid'] = (int) $user['id'];
$_SESSION['username'] = $user['username'];
$_SESSION['role'] = $user['role'];
$_SESSION['csrf'] = bin2hex(random_bytes(32));

respond([
    'ok' => true,
    'user' => ['username' => $user['username'], 'role' => $user['role']],
    'csrf' => $_SESSION['csrf']
]);
