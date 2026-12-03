<?php
// Admin only: the 100 most recent actions by staff.
require __DIR__ . '/../_boot.php';
require_get();
require_staff(['admin']);

$rows = db()
    ->query(
        'SELECT l.action, l.detail, l.created_at, u.username
     FROM activity_log l LEFT JOIN users u ON u.id = l.user_id
     ORDER BY l.id DESC LIMIT 100'
    )
    ->fetchAll();
respond(['ok' => true, 'log' => $rows]);
