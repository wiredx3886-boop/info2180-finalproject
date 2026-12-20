
# INFO2180 Final Project – Dolphin CRM

## Project Overview

Dolphin CRM is a web-based Customer Relationship Management (CRM) system developed as the final project for INFO2180 at The University of the West Indies, Mona.

The application allows users to manage customer contacts, assign contacts to team members, record customer interactions, and organize contacts by category.

## Group Members

- Josiah Smith - 620172997
- Jordan Morais Duke - 620172292
- Lidon Carter - 620173174

## Features

- User authentication and logout
- Role-based access control (Admin and Member)
- User creation and management
- Customer contact creation and viewing
- Contact filtering by type and assigned user
- Contact assignment
- Switching between Sales Lead and Support contact types
- Adding and viewing contact notes
- Dynamic content updates using AJAX

## Technologies Used

- HTML5
- CSS3
- JavaScript
- AJAX (Fetch API)
- PHP
- MySQL
- Apache (XAMPP)

## Installation and Setup

### 1. Clone the repository

Navigate to the XAMPP `htdocs` directory:

```bash
cd C:\xampp\htdocs
git clone -b CurrentState https://github.com/wiredx3886-boop/info2180-finalproject.git
cd info2180-finalproject
```

### 2. Start the server

Open the XAMPP Control Panel and start Apache and MySQL.

### 3. Configure the database

1. Open `http://localhost/phpmyadmin/`.
2. Select the Import tab.
3. Import the `schema.sql` file.
4. Verify that the `dolphin_crm` database and its tables have been created.
5. Ensure the database credentials in `config.php` match your local MySQL configuration.

### 4. Run the application

Open the following URL in your browser:

http://localhost/info2180-finalproject/

## Default Administrator Account

| Field | Value |
| --- | --- |
| Email | admin@project2.com |
| Password | password123 |

## Project Structure

```text
info2180-finalproject/
├── api/
│   ├── auth.php
│   ├── contacts.php
│   ├── notes.php
│   └── users.php
├── css/
│   └── ourstyle.css
├── js/
│   └── app.js
├── config.php
├── index.html
├── schema.sql
└── README.md
```

## Course Information

- Course: INFO2180 – Web Development
- Institution: The University of the West Indies, Mona
- Academic Year: 2026/2027
- Assignment: Project 2 – Final Group Project
