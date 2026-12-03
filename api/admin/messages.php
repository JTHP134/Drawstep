<?php
// Staff: the 100 most recent messages from the Contact page.
require __DIR__ . '/../_boot.php';
require_get();
require_staff();

$rows = db()
    ->query(
        'SELECT m.id, m.name, m.email, m.topic, m.message, m.created_at, u.username
         FROM contact_messages m LEFT JOIN users u ON u.id = m.user_id
         ORDER BY m.id DESC LIMIT 100'
    )
    ->fetchAll();

respond(['ok' => true, 'messages' => $rows]);
