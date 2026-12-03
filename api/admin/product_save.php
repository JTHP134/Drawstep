<?php
// Staff: create a product, or update one when an id is sent.
require __DIR__ . '/../_boot.php';
$user = require_staff();
$in = require_post();

$id = (int) ($in['id'] ?? 0);
$name = trim((string) ($in['name'] ?? ''));
$set = trim((string) ($in['set'] ?? ''));
$game = (string) ($in['game'] ?? '');
$type = (string) ($in['type'] ?? '');
$rarity = (string) ($in['rarity'] ?? '');
$price = $in['price'] ?? null;
$stock = $in['stock'] ?? null;
$pop = $in['popularity'] ?? 50;
$active = !empty($in['active']) ? 1 : 0;

$errors = [];
if (!valid_text($name, 80)) {
    $errors['name'] =
        'Enter a name of up to 80 characters. The characters < and > are not allowed.';
}
if (!valid_text($set, 60)) {
    $errors['set'] =
        'Enter a set name of up to 60 characters. The characters < and > are not allowed.';
}
if (!in_array($game, GAME_CODES, true)) {
    $errors['game'] = 'Choose a game.';
}
if (!in_array($type, TYPE_CODES, true)) {
    $errors['type'] = 'Choose a product type.';
}
if ($type === 'single') {
    if (!in_array($rarity, RARITIES, true)) {
        $errors['rarity'] = 'Choose a rarity for a single card.';
    }
} else {
    $rarity = null; // packs and boxes have no rarity
}
if (!is_numeric($price) || $price < 0.01 || $price > 99999.99) {
    $errors['price'] = 'Enter a price from 0.01 to 99999.99.';
}
if (!is_numeric($stock) || (int) $stock != $stock || $stock < 0 || $stock > 100000) {
    $errors['stock'] = 'Enter a whole number from 0 to 100000.';
}
if (!is_numeric($pop) || (int) $pop != $pop || $pop < 0 || $pop > 100) {
    $errors['popularity'] = 'Enter a whole number from 0 to 100.';
}
if ($errors) {
    fail('Please fix the highlighted fields.', 422, $errors);
}
$price = round((float) $price, 2);
$stock = (int) $stock;
$pop = (int) $pop;

$pdo = db();
try {
    if ($id) {
        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            fail('That product no longer exists.', 404);
        }
        $pdo->prepare(
            'UPDATE products SET game=?, type=?, name=?, set_name=?, rarity=?, price=?, stock=?, popularity=?, is_active=? WHERE id=?'
        )->execute([$game, $type, $name, $set, $rarity, $price, $stock, $pop, $active, $id]);
        log_action((int) $user['id'], 'product_updated', "Updated #$id $name");
    } else {
        $pdo->prepare(
            'INSERT INTO products (game, type, name, set_name, rarity, price, stock, popularity, is_active) VALUES (?,?,?,?,?,?,?,?,?)'
        )->execute([$game, $type, $name, $set, $rarity, $price, $stock, $pop, $active]);
        $id = (int) $pdo->lastInsertId();
        log_action((int) $user['id'], 'product_created', "Added #$id $name");
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        fail('A product with the same game, type, name and set already exists.', 409);
    }
    throw $e;
}

respond(['ok' => true, 'id' => $id]);
