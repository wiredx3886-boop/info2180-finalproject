<!-- LCarter -->
<?php
require_once __DIR__ . '/../config.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET: List users
// Pass ?dropdown=1 to allow any logged-in user to populate "Assigned To" on New Contact form
if ($method === 'GET') {
    if (isset($_GET['dropdown']) && $_GET['dropdown'] === '1') {
        require_login();
        $stmt = $pdo->query('SELECT id, firstname, lastname FROM users ORDER BY firstname ASC');
        echo json_encode(['success' => true, 'users' => $stmt->fetchAll()]);
        exit;
    }

    // Viewing the full Users table is Admin only
    require_admin();
    $stmt = $pdo->query('SELECT id, firstname, lastname, email, role, created_at FROM users ORDER BY created_at DESC');
    echo json_encode(['success' => true, 'users' => $stmt->fetchAll()]);
    exit;
}

// POST: Create a new user (Admin only)
if ($method === 'POST') {
    require_admin();
    $data = json_decode(file_get_contents('php://input'), true);

    $firstname = clean_input($data['firstname'] ?? '');
    $lastname  = clean_input($data['lastname'] ?? '');
    $email     = trim($data['email'] ?? '');
    $password  = $data['password'] ?? '';
    $role      = ($data['role'] ?? 'Member') === 'Admin' ? 'Admin' : 'Member';

    // Validate required fields
    if (empty($firstname) || empty($lastname) || empty($email) || empty($password)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'All fields are required.']);
        exit;
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Please enter a valid email address.']);
        exit;
    }

    // Regex required by assignment: min 8 chars, at least 1 letter, 1 capital letter, 1 number
    $passwordRegex = '/^(?=.*[A-Za-z])(?=.*[A-Z])(?=.*\d).{8,}$/';
    if (!preg_match($passwordRegex, $password)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Password must be at least 8 characters long and include a letter, a capital letter, and a number.'
        ]);
        exit;
    }

    // Check if email already exists
    $check = $pdo->prepare('SELECT id FROM users WHERE email = :email');
    $check->execute([':email' => $email]);
    if ($check->fetch()) {
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'A user with that email already exists.']);
        exit;
    }

    // Hash the password before storing it
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare(
        'INSERT INTO users (firstname, lastname, email, password, role, created_at)
         VALUES (:firstname, :lastname, :email, :password, :role, NOW())'
    );
    $stmt->execute([
        ':firstname' => $firstname,
        ':lastname'  => $lastname,
        ':email'     => $email,
        ':password'  => $hashedPassword,
        ':role'      => $role
    ]);

    echo json_encode(['success' => true, 'message' => 'New user added successfully.']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);