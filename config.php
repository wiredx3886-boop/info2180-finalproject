<!-- LCarter -->
<?php
// Start PHP session on every API request that includes this file
session_start();

// Return JSON responses for all AJAX calls
header('Content-Type: application/json; charset=UTF-8');

// Database credentials (default XAMPP settings; update if needed)
$host = '127.0.0.1';
$db   = 'dolphin_crm';
$user = 'root';
$pass = '';

try {
    // Use PDO with exceptions enabled for safer error handling
    $pdo = new PDO(
        "mysql:host=$host;dbname=$db;charset=utf8mb4",
        $user,
        $pass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit;
}

/**
 * Helper to sanitize text input against XSS before storing/echoing.
 */
function clean_input($value) {
    return htmlentities(trim($value ?? ''), ENT_QUOTES, 'UTF-8');
}

/**
 * Require the user to be logged in via PHP session.
 */
function require_login() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Unauthorized. Please log in.']);
        exit;
    }
}

/**
 * Require the logged-in user to have the Admin role.
 */
function require_admin() {
    require_login();
    if (($_SESSION['role'] ?? '') !== 'Admin') {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Forbidden. Admin access required.']);
        exit;
    }
}