<?php
// Admin only: create an employee (or another admin) account.
require __DIR__ . '/../_boot.php';
$admin = require_staff(['admin']);
$in = require_post();

$in['confirm'] = $in['password'] ?? ''; // the admin types the password once
$role = (string) ($in['role'] ?? 'employee');
[$username, $email, $password, $errors] = validate_new_account($in);
if (!in_array($role, ['employee', 'admin'], true)) {
    $errors['role'] = 'Choose employee or admin.';
}
if ($errors) {
    fail('Please fix the highlighted fields.', 422, $errors);
}

$id = create_user($username, $email, $password, $role);
log_action((int) $admin['id'], 'user_created', "Created $role account #$id $username");
respond(['ok' => true, 'id' => $id]);
