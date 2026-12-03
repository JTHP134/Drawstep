<?php
// Admin only: change an account's role, switch it on or off, or reset its password.
require __DIR__ . '/../_boot.php';
$admin = require_staff(['admin']);
$in = require_post();

$id = (int) ($in['id'] ?? 0);
$stmt = db()->prepare('SELECT id, username, role, is_active FROM users WHERE id = ?');
$stmt->execute([$id]);
$target = $stmt->fetch();
if (!$target) {
    fail('That account no longer exists.', 404);
}

// An admin cannot lock themselves out. This also guarantees at least one active admin always remains.
$isSelf = $id === (int) $admin['id'];
if (
    $isSelf &&
    (array_key_exists('role', $in) ||
        array_key_exists('active', $in) ||
        !empty($in['new_password']))
) {
    fail(
        'You cannot change your own role, status or password here. Use the My account tab for your password.',
        403
    );
}

$pdo = db();
$changes = [];
if (array_key_exists('role', $in)) {
    $role = (string) $in['role'];
    if (!in_array($role, ROLES, true)) {
        fail('Unknown role.', 422);
    }
    $pdo->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $id]);
    $changes[] = "role to $role";
}
if (array_key_exists('active', $in)) {
    $active = !empty($in['active']) ? 1 : 0;
    $pdo->prepare('UPDATE users SET is_active = ? WHERE id = ?')->execute([$active, $id]);
    $changes[] = $active ? 'reactivated' : 'deactivated';
}
if (!empty($in['new_password'])) {
    $pw = (string) $in['new_password'];
    if ($msg = valid_password($pw)) {
        fail('Please fix the highlighted fields.', 422, ['new_password' => $msg]);
    }
    $pdo->prepare(
        'UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?'
    )->execute([password_hash($pw, PASSWORD_DEFAULT), $id]);
    $changes[] = 'password reset';
}
if (!$changes) {
    fail('Nothing to change.', 422);
}

log_action((int) $admin['id'], 'user_updated', "{$target['username']}: " . implode(', ', $changes));
respond(['ok' => true]);
