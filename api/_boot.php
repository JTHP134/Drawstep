<?php
// Shared setup for every API file: session, JSON helpers and CSRF protection.
declare(strict_types=1);
require __DIR__ . '/../config/db.php';

ini_set('display_errors', '0'); // keep warnings out of the JSON; they go to the PHP error log
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true, // JavaScript cannot read the session cookie
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS'])
]);
session_start();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(array $data, int $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit();
}

function fail(string $message, int $status = 400, array $fields = []) {
    respond(['ok' => false, 'error' => $message, 'fields' => (object) $fields], $status);
}

set_exception_handler(function ($e) {
    error_log((string) $e);
    fail(
        'Server error. Check that Apache and MySQL are running and that sql/schema.sql has been imported.',
        500
    );
});

function csrf_token(): string {
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

// Every state-changing request must be a POST that carries the CSRF token.
function require_csrf() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Use POST.', 405);
    }
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!hash_equals($_SESSION['csrf'] ?? '', $sent)) {
        fail('Your session expired. Reload the page and try again.', 403);
    }
}

// Same check, then read the JSON body.
function require_post(): array {
    require_csrf();
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}

function require_get() {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        fail('Use GET.', 405);
    }
}

// ---------- Roles ----------
// Looks the user up in the database on EVERY call, so a demoted or deactivated
// employee loses access immediately, even if their session is still open.
function require_staff(array $roles = ['employee', 'admin']): array {
    if (empty($_SESSION['uid'])) {
        fail('Please log in.', 401);
    }
    $stmt = db()->prepare('SELECT id, username, role, is_active FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['uid']]);
    $u = $stmt->fetch();
    if (!$u || !$u['is_active'] || !in_array($u['role'], $roles, true)) {
        fail('You do not have permission to do that.', 403);
    }
    return $u;
}

// Any logged-in, active account (customer, employee or admin). Checked in the database every time.
function require_login(): array {
    if (empty($_SESSION['uid'])) {
        fail('Please log in.', 401);
    }
    $stmt = db()->prepare(
        'SELECT id, username, email, role, created_at FROM users WHERE id = ? AND is_active = 1'
    );
    $stmt->execute([$_SESSION['uid']]);
    $u = $stmt->fetch();
    if (!$u) {
        fail('Please log in.', 401);
    }
    return $u;
}

// ---------- Activity log ----------
function log_action(int $uid, string $action, string $detail = '') {
    if (!preg_match('/^.{0,255}/su', $detail, $m)) {
        $m = [''];
    }
    db()
        ->prepare('INSERT INTO activity_log (user_id, action, detail) VALUES (?, ?, ?)')
        ->execute([$uid, $action, $m[0]]);
}

// ---------- Shared validation ----------
const GAME_CODES = ['ygo', 'cfv', 'sve', 'ws'];
const TYPE_CODES = ['single', 'pack', 'box'];
const RARITIES = ['Common', 'Uncommon', 'Rare', 'Mythic'];
const ROLES = ['customer', 'employee', 'admin'];

// Plain text only: no < or > and no control characters (blocks HTML injection).
function valid_text(string $v, int $max): bool {
    return (bool) preg_match('/^[^<>\x00-\x1F]{1,' . $max . '}$/u', $v);
}

function valid_password(string $p): ?string {
    if (strlen($p) < 8) {
        return 'Use at least 8 characters.';
    }
    if (strlen($p) > 72) {
        return 'Use 72 characters or fewer.';
    } // bcrypt only reads 72 bytes
    return null;
}

// Checks username, email and password. Returns [username, email, password, errors].
function validate_new_account(array $in): array {
    $username = trim((string) ($in['username'] ?? ''));
    $email = strtolower(trim((string) ($in['email'] ?? '')));
    $password = (string) ($in['password'] ?? '');
    $errors = [];
    if (!preg_match('/^[A-Za-z0-9_]{3,30}$/', $username)) {
        $errors['username'] = 'Use 3 to 30 letters, numbers or underscores.';
    }
    if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Enter a valid email address.';
    }
    if ($msg = valid_password($password)) {
        $errors['password'] = $msg;
    }
    if ($password !== (string) ($in['confirm'] ?? '')) {
        $errors['confirm'] = 'The passwords do not match.';
    }
    return [$username, $email, $password, $errors];
}

function create_user(
    string $username,
    string $email,
    string $password,
    string $role = 'customer'
): int {
    try {
        db()
            ->prepare(
                'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)'
            )
            ->execute([$username, $email, password_hash($password, PASSWORD_DEFAULT), $role]);
        return (int) db()->lastInsertId();
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            // duplicate username or email
            fail('That username or email is already registered.', 409);
        }
        throw $e;
    }
}

// ---------- Product images ----------
const UPLOAD_DIR = __DIR__ . '/../uploads/products';

// Checks an uploaded picture and saves it under a random name. Returns the file name.
function save_product_image(array $f): string {
    if (
        $f['error'] === UPLOAD_ERR_INI_SIZE ||
        $f['error'] === UPLOAD_ERR_FORM_SIZE ||
        $f['size'] > 2 * 1024 * 1024
    ) {
        fail('The image is larger than 2 MB.', 422);
    }
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        fail('The upload failed. Please try again.', 422);
    }
    $info = @getimagesize($f['tmp_name']); // reads the real image header, not the file name
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    if (!$info || !isset($types[$info[2]])) {
        fail('Use a JPG, PNG or WebP image.', 422);
    }
    if ($info[0] < 50 || $info[1] < 50 || $info[0] > 4000 || $info[1] > 4000) {
        fail('The image must be between 50 and 4000 pixels on each side.', 422);
    }
    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0755, true);
    }
    $name = bin2hex(random_bytes(12)) . '.' . $types[$info[2]]; // never use the visitor's file name
    if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . '/' . $name)) {
        throw new RuntimeException('Could not save the uploaded image.');
    }
    return $name;
}

function delete_product_image($name) {
    if (is_string($name) && preg_match('/^[a-f0-9]{24}\.(jpg|png|webp)$/', $name)) {
        $path = UPLOAD_DIR . '/' . $name;
        if (is_file($path)) {
            @unlink($path);
        }
    }
}
