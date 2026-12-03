<?php
// Admin only: permanently delete a product and its picture.
require __DIR__ . '/../_boot.php';
$user = require_staff(['admin']);
$in = require_post();

$id = (int) ($in['id'] ?? 0);
$stmt = db()->prepare('SELECT name, image FROM products WHERE id = ?');
$stmt->execute([$id]);
$p = $stmt->fetch();
if (!$p) {
    fail('That product no longer exists.', 404);
}

delete_product_image($p['image']);
db()
    ->prepare('DELETE FROM products WHERE id = ?')
    ->execute([$id]);
log_action((int) $user['id'], 'product_deleted', "Deleted #$id {$p['name']}");
respond(['ok' => true]);
