<!-- LCarter -->
<?php
require_once __DIR__ . '/../config.php';

$action = $_GET['action'] ?? '';

// 1. CHECK CURRENT SESSION (called when page loads)
if ($action === 'check' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_SESSION['user_id'])) {
        echo json_encode([
            'authenticated' => true,
            'user' => [
                'id'        => $_SESSION['user_id'],
                'firstname' => $_SESSION['firstname'],
                'lastname'  => $_SESSION['lastname'],
                'email'     => $_SESSION['email'],
                'role'      => $_SESSION['role']
            ]
        ]);
    } else {
        echo json_encode(['authenticated' => false]);
    }
    exit;
}

// 2. LOGIN
if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || empty($password)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Please enter a valid email and password.']);
        exit;
    }

    // Prepared statement protects against SQL injection
    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    // Verify submitted password against the hashed password in the database
    if ($user && password_verify($password, $user['password'])) {
        session_regenerate_id(true); // Prevent session fixation
        $_SESSION['user_id']   = $user['id'];
        $_SESSION['firstname'] = $user['firstname'];
        $_SESSION['lastname']  = $user['lastname'];
        $_SESSION['email']     = $user['email'];
        $_SESSION['role']      = $user['role'];

        echo json_encode([
            'success' => true,
            'user' => [
                'id'        => $user['id'],
                'firstname' => $user['firstname'],
                'lastname'  => $user['lastname'],
                'email'     => $user['email'],
                'role'      => $user['role']
            ]
        ]);
    } else {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
    }
    exit;
}

// 3. LOGOUT
if ($action === 'logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $_SESSION = [];
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out successfully.']);
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'message' => 'Invalid request.']);