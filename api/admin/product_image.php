<?php
// Staff: upload new art for a product, or remove its art.
require __DIR__ . '/../_boot.php';
$user = require_staff();
require_csrf(); // this request is a file upload, so no JSON body

$id = (int) ($_POST['id'] ?? 0);
$stmt = db()->prepare('SELECT id, name, image FROM products WHERE id = ?');
$stmt->execute([$id]);
$product = $stmt->fetch();
if (!$product) {
    fail('That product no longer exists.', 404);
}

if (!empty($_POST['remove'])) {
    delete_product_image($product['image']);
    db()
        ->prepare('UPDATE products SET image = NULL WHERE id = ?')
        ->execute([$id]);
    log_action((int) $user['id'], 'art_removed', "Removed art from #$id {$product['name']}");
    respond(['ok' => true, 'image' => null]);
}

if (empty($_FILES['image'])) {
    fail('Choose an image file first.', 422);
}
$name = save_product_image($_FILES['image']); // validates, then stores under a random name
delete_product_image($product['image']); // replace the old picture
db()
    ->prepare('UPDATE products SET image = ? WHERE id = ?')
    ->execute([$name, $id]);
log_action((int) $user['id'], 'art_changed', "Changed art for #$id {$product['name']}");

respond(['ok' => true, 'image' => $name]);
