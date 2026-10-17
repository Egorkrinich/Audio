<?php
mb_internal_encoding("UTF-8");
session_set_cookie_params([
    'lifetime' => 30 * 24 * 60 * 60,
    'path' => '/',
    'domain' => $_SERVER['HTTP_HOST'],
    'httponly' => true
]);
ini_set('session.gc_maxlifetime', 30 * 24 * 60 * 60);


define('BASE_URL', "http://" . $_SERVER['HTTP_HOST'] . '/Audio/');

define('DB_HOST', 'localhost');
define('DB_NAME', 'audio');
define('DB_USER', 'root');
define('DB_PASS', 'root');

define('DEFAULT_AVATAR', 'assets/images/default-avatar.png');



// ini_set('display_errors', 1); 
// ini_set('display_startup_errors', 1); 
// error_reporting(E_ALL);