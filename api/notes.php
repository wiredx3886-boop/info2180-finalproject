<!-- LCarter -->
<?php
require_once __DIR__ . '/../config.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$contact_id = filter_var($data['contact_id'] ?? 0, FILTER_SANITIZE_NUMBER_INT);
$comment = clean_input($data['comment'] ?? '');

if (!$contact_id || empty($comment)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Please enter a note before saving.']);
    exit;
}

// Insert the new note
$stmt = $pdo->prepare(
    'INSERT INTO notes (contact_id, comment, created_by, created_at)
     VALUES (:contact_id, :comment, :created_by, NOW())'
);
$stmt->execute([
    ':contact_id' => $contact_id,
    ':comment'    => $comment,
    ':created_by' => $_SESSION['user_id']
]);

// Update the contact's updated_at timestamp as required
$upd = $pdo->prepare('UPDATE contacts SET updated_at = NOW() WHERE id = :id');
$upd->execute([':id' => $contact_id]);

echo json_encode(['success' => true, 'message' => 'Note added successfully.']);