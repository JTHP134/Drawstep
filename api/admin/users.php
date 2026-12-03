<?php
// Admin only: list every account.
require __DIR__ . '/../_boot.php';
require_get();
require_staff(['admin']);

$rows = db()
    ->query(
        "SELECT id, username, email, role, is_active, created_at FROM users
     ORDER BY FIELD(role,'admin','employee','customer'), username LIMIT 500"
    )
    ->fetchAll();
$users = array_map(function ($r) {
    return [
        'id' => (int) $r['id'],
        'username' => $r['username'],
        'email' => $r['email'],
        'role' => $r['role'],
        'active' => (bool) $r['is_active'],
        'created' => $r['created_at']
    ];
}, $rows);

respond(['ok' => true, 'users' => $users, 'me' => (int) $_SESSION['uid']]);
