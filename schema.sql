-- JDuke's Part

-- Create and select the dolphin_crm database
CREATE DATABASE IF NOT EXISTS dolphin_crm;
USE dolphin_crm;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firstname VARCHAR(100) NOT NULL,
    lastname VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL, -- Stores hashed password from password_hash()
    email VARCHAR(150) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL DEFAULT 'Member', -- 'Admin' or 'Member'
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Contacts Table
CREATE TABLE IF NOT EXISTS contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(20) NOT NULL, -- e.g., Mr, Mrs, Ms, Dr, Prof
    firstname VARCHAR(100) NOT NULL,
    lastname VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telephone VARCHAR(50) NOT NULL,
    company VARCHAR(150) NOT NULL,
    type VARCHAR(30) NOT NULL, -- 'Sales Lead' or 'Support'
    assigned_to INT NOT NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 3. Notes Table
CREATE TABLE IF NOT EXISTS notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    contact_id INT NOT NULL,
    comment TEXT NOT NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Credentials for the Default Admin user below zeen:
-- Email: admin@project2.com
-- Password: password123
-- (Hash generated using PHP's password_hash('password123', PASSWORD_DEFAULT))
INSERT INTO users (firstname, lastname, email, password, role)
VALUES (
    'Admin',
    'User',
    'admin@project2.com',
    '$2y$12$0fRTtgLzLlRy6Bb8ENhe.e8n4ekWZFbL/.aj3sB.KdCli.mtA256u',
    'Admin'
);