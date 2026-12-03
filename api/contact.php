<?php
// Public: saves a message from the Contact page.
require __DIR__ . '/_boot.php';

$in = require_post();
$name = trim((string) ($in['name'] ?? ''));
$email = strtolower(trim((string) ($in['email'] ?? '')));
$topic = (string) ($in['topic'] ?? '');
$message = trim((string) ($in['message'] ?? ''));

$errors = [];
if (!valid_text($name, 60)) {
    $errors['name'] = 'Enter your name (up to 60 characters, without < or >).';
}
if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Enter a valid email address.';
}
if (!in_array($topic, ['order', 'product', 'trade', 'other'], true)) {
    $errors['topic'] = 'Choose a topic.';
}
$length = preg_match_all('/./su', $message);
if ($length < 10 || $length > 1000) {
    $errors['message'] = 'Write between 10 and 1000 characters.';
} elseif (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', $message)) {
    $errors['message'] = 'The message contains characters that are not allowed.';
}
if ($errors) {
    fail('Please fix the highlighted fields.', 422, $errors);
}

// Simple spam brake: at most 5 messages from one visitor in 10 minutes.
$now = time();
$recent = array_filter($_SESSION['contact_times'] ?? [], function ($t) use ($now) {
    return $t > $now - 600;
});
if (count($recent) >= 5) {
    fail('You have sent several messages already. Please wait a few minutes and try again.', 429);
}
$recent[] = $now;
$_SESSION['contact_times'] = array_values($recent);

db()
    ->prepare(
        'INSERT INTO contact_messages (name, email, topic, message, user_id) VALUES (?, ?, ?, ?, ?)'
    )
    ->execute([$name, $email, $topic, $message, $_SESSION['uid'] ?? null]);

respond(['ok' => true]);
