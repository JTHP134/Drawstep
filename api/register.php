<?php
// Creates a new customer account.
require __DIR__ . '/_boot.php';

$in = require_post();
[$username, $email, $password, $errors] = validate_new_account($in);
if ($errors) {
    fail('Please fix the highlighted fields.', 422, $errors);
}
create_user($username, $email, $password, 'customer'); // everyone who registers is a customer

respond(['ok' => true]);
