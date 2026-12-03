<?php
// Logged-in users: change their own email address.
require __DIR__ . '/_boot.php';

$u = require_login();
$in = require_post();

$email = strtolower(trim((string) ($in['email'] ?? '')));
if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Please fix the highlighted fields.', 422, ['email' => 'Enter a valid email address.']);
}

try {
    db()
        ->prepare('UPDATE users SET email = ? WHERE id = ?')
        ->execute([$email, $u['id']]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        fail('That email address is already used by another account.', 409, [
            'email' => 'That email address is already in use.'
        ]);
    }
    throw $e;
}

respond(['ok' => true, 'email' => $email]);
