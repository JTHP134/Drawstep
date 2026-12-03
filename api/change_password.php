<?php
// Lets a logged-in user change their own password.
require __DIR__ . '/_boot.php';

if (empty($_SESSION['uid'])) {
    fail('Please log in.', 401);
}
$in = require_post();
$current = (string) ($in['current'] ?? '');
$new = (string) ($in['password'] ?? '');

$stmt = db()->prepare('SELECT password_hash FROM users WHERE id = ? AND is_active = 1');
$stmt->execute([$_SESSION['uid']]);
$row = $stmt->fetch();
if (!$row || !password_verify($current, $row['password_hash'])) {
    fail('Please fix the highlighted fields.', 422, [
        'current' => 'Your current password is not correct.'
    ]);
}
if ($msg = valid_password($new)) {
    fail('Please fix the highlighted fields.', 422, ['password' => $msg]);
}
if ($new !== (string) ($in['confirm'] ?? '')) {
    fail('Please fix the highlighted fields.', 422, ['confirm' => 'The passwords do not match.']);
}

db()
    ->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    ->execute([password_hash($new, PASSWORD_DEFAULT), $_SESSION['uid']]);
log_action((int) $_SESSION['uid'], 'password_changed', 'Changed own password');
session_regenerate_id(true);
respond(['ok' => true]);
