<?php
// Cavite State University - Silang Campus
// Smart Campus Navigation & Information System
// Direct entry point for Apache / XAMPP web server

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

// Ensure database connection is ready
CampusDB::getConnection();

// Include main responsive frontend application
include __DIR__ . DIRECTORY_SEPARATOR . 'index.html';
