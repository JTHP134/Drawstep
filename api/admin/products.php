<?php
// Staff: every product, including hidden ones.
require __DIR__ . '/../_boot.php';
require_get();
require_staff();

$rows = db()
    ->query(
        'SELECT id, game, type, name, set_name, rarity, price, stock, popularity, image, is_active FROM products ORDER BY id DESC'
    )
    ->fetchAll();
$products = array_map(function ($r) {
    return [
        'id' => (int) $r['id'],
        'game' => $r['game'],
        'type' => $r['type'],
        'name' => $r['name'],
        'set' => $r['set_name'],
        'rarity' => $r['rarity'],
        'price' => (float) $r['price'],
        'stock' => (int) $r['stock'],
        'popularity' => (int) $r['popularity'],
        'image' => $r['image'],
        'active' => (bool) $r['is_active']
    ];
}, $rows);

respond(['ok' => true, 'products' => $products]);
