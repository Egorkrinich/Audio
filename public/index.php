<?php
spl_autoload_register(function ($class_name) {
    $file = '../app/' . $class_name . '.php';
    if (file_exists($file)) require_once $file;
});

require_once '../app/functions.php';
require_once '../config.php';

session_start();
session_write_close();

$path = rtrim($_GET['route'], '/');

if (str_starts_with($path, 'API')) {
    if ($_SERVER['HTTP_SEC_FETCH_DEST'] === 'document') {
        header('Location: ' . BASE_URL);
    }
    header('Content-Type: application/json');
    
    $parts = explode('/', str_replace('API/', '', $path));
    $group = $parts[0] ?? '';
    $action = $parts[1] ?? '';

    switch ($group) {
        case 'Tracks':
            $dbTrack = new Track();

            switch ($action) {
                case 'addTrack':
                    $trackError = checkUploadError($_FILES['track'] ?? null);
                    if (!$trackError['success']) {
                        echo json_encode($trackError);
                        exit;
                    }
                    $thumbError = checkUploadError($_FILES['thumb'] ?? null);
                    if (!$thumbError['success']) {
                        echo json_encode($thumbError);
                        exit;
                    }

                    $title    = trim($_POST['title'] ?? '');
                    $artist   = trim($_POST['artist'] ?? '') ?: 'not specified';

                    $track    = $_FILES['track'];
                    $thumb    = $_FILES['thumb'];
                    $duration = $_POST['duration'] ?? '';

                    if (empty($title)) {
                        echo json_encode([
                            'success' => false, 
                            'message' => 'Title must be filled'
                        ]);
                        exit;
                    }
                    if (mb_strlen($title) > 100 || mb_strlen($title) < 3) {
                        echo json_encode([
                            'success' => false, 
                            'message' => 'Title has an invalid amount of chars.'
                        ]);
                        exit;
                    }
                    if (empty($duration)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Cant count video duration'
                        ]);
                        exit;
                    }

                    $res = $dbTrack->addTrack([
                        'title' => $title,
                        'artist' => $artist,
                        'track' => $track,
                        'thumb' => $thumb,
                        'duration' => $duration,
                    ]);            

                    
                    echo json_encode($res);
                exit;
                case 'getTracks':
                    $videos = $dbTrack->getTracks();
                    
                    echo json_encode($videos);
                exit;
            }
        exit;
    }
}

if ($path !== $_GET['route']) {
    $params = $_GET;
    unset($params['route']);

    $redirectURL = BASE_URL . $path;

    $queryString = http_build_query($params);
    if ($queryString) {
        $redirectURL .= '?' . $queryString;
    }

    header("HTTP/1.1 301 Moved Permanently");
    header("Location: " . $redirectURL);
}

$requestedWith = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
$isAjax = !empty($requestedWith) && $requestedWith === 'XMLHttpRequest';


$pageFile = null;
$pageData = [];

switch ($path) {
    case '':
        $pageFile = 'home-page.php';
    break;
    case 'publish':
        $pageFile = 'publish-page.php';
    break;
    case 'listen':        
        $dbTrack = new Track();
        $id = $_GET['track'];

        $pageData['track'] = $dbTrack->getTrack($id);
        
        $pageFile = 'listen-page.php';
    break;
    default:
        header('Location: ' . BASE_URL);
    exit;
}

if ($isAjax) {
    ob_start();

    require_once '../parts/' . $pageFile;

    $html = ob_get_clean();

    header("Content-Type: application/json");

    echo json_encode([
        'html' => $html,
        'data' => $pageData
        ]);
    exit;
} else {
    require_once '../parts/general/header.php';
    echo '<main class="content" id="page-container">';

    require_once '../parts/' . $pageFile;

    echo '</main>';
    require_once '../parts/general/footer.php';
}