<!-- LCarter -->
<?php
require_once __DIR__ . '/../config.php';
require_login();

$method = $_SERVER['REQUEST_METHOD'];

// GET: Either fetch ONE contact (with its notes) OR fetch a filtered list
if ($method === 'GET') {
    // Single contact details
    if (isset($_GET['id'])) {
        $id = filter_input(INPUT_GET, 'id', FILTER_SANITIZE_NUMBER_INT);

        $stmt = $pdo->prepare(
            'SELECT c.*,
                    CONCAT(u1.firstname, " ", u1.lastname) AS assigned_to_name,
                    CONCAT(u2.firstname, " ", u2.lastname) AS created_by_name
             FROM contacts c
             JOIN users u1 ON c.assigned_to = u1.id
             JOIN users u2 ON c.created_by = u2.id
             WHERE c.id = :id'
        );
        $stmt->execute([':id' => $id]);
        $contact = $stmt->fetch();

        if (!$contact) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Contact not found.']);
            exit;
        }

        // Fetch notes for this contact with the author's name
        $notesStmt = $pdo->prepare(
            'SELECT n.*, CONCAT(u.firstname, " ", u.lastname) AS author_name
             FROM notes n
             JOIN users u ON n.created_by = u.id
             WHERE n.contact_id = :id
             ORDER BY n.created_at DESC'
        );
        $notesStmt->execute([':id' => $id]);
        $notes = $notesStmt->fetchAll();

        echo json_encode(['success' => true, 'contact' => $contact, 'notes' => $notes]);
        exit;
    }

    // Filtered list for Dashboard
    $filter = $_GET['filter'] ?? 'all';
    $sql = 'SELECT id, title, firstname, lastname, email, company, type, assigned_to FROM contacts';
    $params = [];

    if ($filter === 'sales') {
        $sql .= ' WHERE type = :type';
        $params[':type'] = 'Sales Lead';
    } elseif ($filter === 'support') {
        $sql .= ' WHERE type = :type';
        $params[':type'] = 'Support';
    } elseif ($filter === 'assigned') {
        $sql .= ' WHERE assigned_to = :uid';
        $params[':uid'] = $_SESSION['user_id'];
    }

    $sql .= ' ORDER BY updated_at DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    echo json_encode(['success' => true, 'contacts' => $stmt->fetchAll()]);
    exit;
}

// POST: Create a new contact
if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    $title       = clean_input($data['title'] ?? 'Mr');
    $firstname   = clean_input($data['firstname'] ?? '');
    $lastname    = clean_input($data['lastname'] ?? '');
    $email       = trim($data['email'] ?? '');
    $telephone   = clean_input($data['telephone'] ?? '');
    $company     = clean_input($data['company'] ?? '');
    $type        = ($data['type'] ?? 'Sales Lead') === 'Support' ? 'Support' : 'Sales Lead';
    $assigned_to = filter_var($data['assigned_to'] ?? 0, FILTER_SANITIZE_NUMBER_INT);
    $created_by  = $_SESSION['user_id'];

    if (empty($firstname) || empty($lastname) || empty($email) || empty($telephone) || empty($company) || !$assigned_to) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'All fields are required.']);
        exit;
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Please enter a valid email address.']);
        exit;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO contacts (title, firstname, lastname, email, telephone, company, type, assigned_to, created_by, created_at, updated_at)
         VALUES (:title, :firstname, :lastname, :email, :telephone, :company, :type, :assigned_to, :created_by, NOW(), NOW())'
    );
    $stmt->execute([
        ':title'       => $title,
        ':firstname'   => $firstname,
        ':lastname'    => $lastname,
        ':email'       => $email,
        ':telephone'   => $telephone,
        ':company'     => $company,
        ':type'        => $type,
        ':assigned_to' => $assigned_to,
        ':created_by'  => $created_by
    ]);

    echo json_encode(['success' => true, 'message' => 'Contact added successfully.']);
    exit;
}

// PUT: Assign contact to current user OR switch contact type (Sales Lead <-> Support)
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = filter_var($data['id'] ?? 0, FILTER_SANITIZE_NUMBER_INT);
    $action = $data['action'] ?? '';

    if (!$id) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid contact ID.']);
        exit;
    }

    if ($action === 'assign_to_me') {
        $stmt = $pdo->prepare(
            'UPDATE contacts SET assigned_to = :uid, updated_at = NOW() WHERE id = :id'
        );
        $stmt->execute([':uid' => $_SESSION['user_id'], ':id' => $id]);
        echo json_encode(['success' => true, 'message' => 'Contact assigned to you.']);
        exit;
    }

    if ($action === 'switch_type') {
        $currStmt = $pdo->prepare('SELECT type FROM contacts WHERE id = :id');
        $currStmt->execute([':id' => $id]);
        $curr = $currStmt->fetch();

        if (!$curr) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Contact not found.']);
            exit;
        }

        $newType = ($curr['type'] === 'Sales Lead') ? 'Support' : 'Sales Lead';
        $stmt = $pdo->prepare(
            'UPDATE contacts SET type = :type, updated_at = NOW() WHERE id = :id'
        );
        $stmt->execute([':type' => $newType, ':id' => $id]);
        echo json_encode(['success' => true, 'message' => "Switched to $newType.", 'new_type' => $newType]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Unknown action.']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);