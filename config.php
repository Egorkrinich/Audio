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
define('DB_PASS', '');



define('APP_PATHS', [
    'default_avatar' => 'assets/images/default-avatar.png',
    'default_thumb' => 'assets/images/default-thumb.jpg',
    'thumbs'  => 'uploads/thumbs',
    'tracks'  => 'uploads/tracks',
    'avatars' => 'uploads/avatars'
]);
define('APP_CONFIG', [
    'id' => [
        'length' => 25
    ],
    'track' => [
        'title' => [
            'min_length' => 3,
            'max_length' => 100
        ],
        'artist' => [
            'min_length' => 2,
            'max_length' => 50
        ],
        'thumb' => [
            'allowed_type' => [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/avif' => 'avif'
            ]
        ],
        'audio' => [
            'allowed_type' => [
                'audio/mpeg' => 'mp3',
                'audio/mp3'  => 'mp3',
                
                'audio/mp4'   => 'm4a',
                'audio/x-m4a' => 'm4a',
                'video/mp4'   => 'm4a',
                
                'audio/wav'   => 'wav',
                'audio/x-wav' => 'wav',
                'audio/wave'  => 'wave',
                
                'audio/flac'   => 'flac',
                'audio/x-flac' => 'flac',
                
                'audio/ogg'  => 'ogg',
                'audio/webm' => 'webm'
            ]
        ]
    ],
    'playlist' => [
        'title' => [
            'min_length' => 2,
            'max_length' => 50,
        ]
    ]
]);



ini_set('display_errors', 1); 
ini_set('display_startup_errors', 1); 
error_reporting(E_ALL);