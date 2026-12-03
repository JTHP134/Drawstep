<?php
// Public: the products the shop displays (only the ones marked visible).
require __DIR__ . '/_boot.php';
require_get();

$rows = db()
    ->query(
        'SELECT id, game, type, name, set_name, rarity, price, stock, popularity, image
     FROM products WHERE is_active = 1 ORDER BY id'
    )
    ->fetchAll();

// Short keys match the shop's JavaScript (g, t, n, s, r, p, st, pop, img).
$products = array_map(function ($r) {
    return [
        'id' => (int) $r['id'],
        'g' => $r['game'],
        't' => $r['type'],
        'n' => $r['name'],
        's' => $r['set_name'],
        'r' => $r['rarity'],
        'p' => (float) $r['price'],
        'st' => (int) $r['stock'],
        'pop' => (int) $r['popularity'],
        'img' => $r['image']
    ];
}, $rows);

respond(['ok' => true, 'products' => $products]);
