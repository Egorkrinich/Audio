<?php
require_once '../config.php';
require_once '../app/functions.php';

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
                $Validation = new Validation();

                switch ($action) {
                case 'uploadTrack':
                    if (empty($_POST) || empty($_FILES)) {
                        echo json_encode([
                            'success' => false,
                            'message' => "The fields can't be empty"
                        ]);
                        exit;
                    }
                    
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


                    $validateRes = $Validation->validateTrack($_POST);
                    if (!$validateRes['success'] || !empty($validateRes['errors'])) {
                        echo json_encode($validateRes);
                        exit;
                    }
                    $data = $validateRes['fields'];

                    $data['track'] = $_FILES['track'] ?? [];
                    $data['thumb'] = $_FILES['thumb'] ?? [];


                    $res = $dbTrack->uploadTrack($data);

                    echo json_encode($res);
                exit;
                case 'uploadFolder':
                    if (empty($_POST) || empty($_FILES)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Error 1'
                        ]);
                        exit;
                    };
                    if (!isset($_POST['durations']) || empty($_POST['durations'])) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Error 2'
                        ]);
                        exit;
                    }

                    
                    $playlistId = trim($_POST['playlist'] ?? '') ?: false;
                    if (!$playlistId) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Error 3' 
                        ]);
                        exit;
                    }


                    $dbPlaylist = null;
                    $hasPlaylist = $playlistId && $playlistId !== 'none';
                    
                    $playlistInfo = null;
                    if ($hasPlaylist) {
                        $dbPlaylist = new Playlist();
                        $playlistInfo = $dbPlaylist->findPlaylist($playlistId);
                        
                        if (!$playlistInfo['success']) {
                            echo json_encode($playlistInfo);
                            exit;
                        }
                    }

                    $details = ['durations' => $_POST['durations']];
                    $res = $dbTrack->uploadFolder($_FILES['folder'], $details);
                    if (!$res['success']) {
                        echo json_encode($res);
                        exit;
                    }

                    if ($hasPlaylist) {
                        if (!$dbPlaylist) $dbPlaylist = new Playlist();
                        $uploadedIds = array_column($res['uploaded'], 'id');
                        $playlistRes = $dbPlaylist->addFolderToPlaylist(
                            $playlistId, [
                            'uploaded' => $uploadedIds,
                            'lastPos'  => $playlistInfo['lastPos']
                        ]);
                        echo json_encode([$res, $playlistRes]);
                        exit;
                    }

                    echo json_encode($res);
                exit;
                case 'editTrack':
                    if (empty($_POST) && empty($_FILES)) {
                        echo json_encode([
                            'success' => false, 
                            'message' => 'No changes'
                        ]);
                        exit;
                    }
                    $id = trim($_POST['id'] ?? '');
                    
                    if (empty($id)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Undefined video'
                        ]);
                        exit;
                    }

                    $details = $dbTrack->getTrack($id, ['id', 'title', 'artist', 'thumb']);
                    if (!$details) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Undefined track'
                        ]);
                        exit;
                    }
                    $id = $details['id'];

                    $validateRes = $Validation->validateTrack($_POST, $details);
                    if (!$validateRes['success'] || !empty($validateRes['errors'])) {
                        echo json_encode([$validateRes, $_POST]);
                        exit;
                    }
                    $data = $validateRes['fields'];

                    if (!empty($_FILES)) { 
                        $data = array_merge($data, $_FILES);
                    }

                    $res = $dbTrack->editTrack($id, $data, $details);

                    $res['warnings'] = array_merge(
                    $res['warnings'] ?? [], 
                    $validateRes['warnings'] ?? []);

                    echo json_encode($res);
                exit;
                case 'deleteTrack':
                    $id = (string) trim($_POST['id'] ?? '');
                    if (empty($id)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Undefined track'
                        ]);
                        exit;
                    }

                    $res = $dbTrack->deleteTrack($id);

                    echo json_encode($res);
                exit;


                case 'getTracks':
                    $videos = $dbTrack->getTracks();
                    
                    echo json_encode($videos);
                exit;
                case 'getTrack':
                    $id = trim($_GET['id'] ?? '');
                    if (!isset($id) || empty($id)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Cant get track id'
                        ]);
                        exit;
                    }

                    $track = $dbTrack->getTrack($id);
                    echo json_encode($track);
                exit;
            }
        exit;
        case 'Playlist':
            $dbPlaylist = new Playlist();
            $Validation = new Validation();

            switch ($action) {
                case 'createPlaylist':
                    if (empty($_POST)) {
                        echo json_encode([
                            'success' => false,
                            'message' => "The fields can't be empty"
                        ]);
                        exit;
                    }


                    $validateRes = $Validation->validatePlaylist($_POST);
                    if (!$validateRes['success'] || !empty($validateRes['errors'])) {
                        echo json_encode($validateRes);
                        exit;
                    }
                    $data = $validateRes['fields'];

                    $res = $dbPlaylist->createPlaylist($data);


                    echo json_encode($res);
                exit;
                case 'addToPlaylist':
                    $raw = json_decode(file_get_contents('php://input'), true);
                    $track_id    = trim((string) ($raw['track_id'] ?? ''));
                    $playlist_id = trim((string) ($raw['playlist_id'] ?? ''));
                    if (empty($playlist_id) || empty($track_id)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Id empty'
                        ]);
                        exit;
                    }

                    $res = $dbPlaylist->addToPlaylist([
                        'playlist_id' => $playlist_id,
                        'track_id' => $track_id
                    ]);

                    echo json_encode($res);
                exit;
                case 'getPlaylistsModal':
                    $playlists = $dbPlaylist->getPlaylistsModal();
                    
                    
                    
                    echo json_encode($playlists);
                exit;
                case 'getPlaylist':
                    $playlist = $dbPlaylist->getPlaylist($_GET['id']);
                    

                    echo json_encode($playlist);
                exit;
                case 'getUserPlaylists':
                    $playlists = $dbPlaylist->getUserPlaylists();
                    
                    echo json_encode($playlists);
                exit;
                case 'editPlaylist':
                    $id = trim($_POST['playlistId'] ?? '') ?: '';
                    if (!isset($id) || empty($id)) {
                        echo json_encode([
                            'success' => false, 
                            'message' => 'Undefined playlist id'
                        ]);
                        exit;
                    }
                    $deleted = isset($_POST['deleted']) ?
                    json_decode($_POST['deleted'], true) : [];
                    $moved = isset($_POST['moved']) ?
                    json_decode($_POST['moved'], true) : [];

                    
                    $fields = $_POST; 
                    unset($fields['moved'], $fields['deleted'], $fields['playlistId']);

                    $validateRes = $Validation->validatePlaylist($_POST);
                    if (!$validateRes['success'] || !empty($validateRes['errors'])) {
                        echo json_encode($validateRes);
                        exit;
                    }
                    $fields = $validateRes['fields'];

                    if (empty($fields) && empty($moved) && empty($deleted)) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Error 1'
                        ]);
                        exit;
                    }
                    
                    $res = $dbPlaylist->editPlaylist($id, $fields, [
                        'moved' => $moved,
                        'deleted' => $deleted
                    ]);

                    echo json_encode($res);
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


$pageName = null;
$pageData = [];

switch ($path) {
    case '':
        $pageName = 'home-page';
    break;
    case 'publish':
        $dbPlaylist = new Playlist();

        $pageData['playlists'] = $dbPlaylist->getPlaylistsModal();



        $pageName = 'publish-page';
    break;
    case 'listen':        
        $dbTrack = new Track();
        $id = $_GET['track'];

        $pageData['track'] = $dbTrack->getTrack($id);
        
        
        $pageName = 'listen-page';
    break;
    case 'playlist':

        $pageName = 'playlist-page';
    break;
    default:
        header('Location: ' . BASE_URL);
    exit;
}

if ($isAjax) {
    ob_start();

    require_once '../parts/' . $pageName . '.php';

    $html = ob_get_clean();

    header("Content-Type: application/json");

    echo json_encode([
        'html' => $html,
        'data' => $pageData
        ]);
    exit;
} else {
    require_once '../parts/general/header.php';
    echo '<main class="'. $pageName .'" id="main-content">';

    require_once '../parts/' . $pageName . '.php';

    echo '</main>';
    require_once '../parts/general/footer.php';
}