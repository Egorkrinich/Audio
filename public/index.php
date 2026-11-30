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
    header('Content-Type: application/json; charset=utf-8');
    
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
                        dispatch([
                            'status' => false,
                            'message' => "Fields can't be empty"
                        ]);
                    }
                    
                    $trackError = checkUploadError($_FILES['track'] ?? null);
                    if (!$trackError['status']) dispatch($trackError);
                    
                    $thumbError = checkUploadError($_FILES['thumb'] ?? null);
                    if (!$thumbError['status']) dispatch($thumbError);


                    $validateRes = $Validation->validateTrack($_POST);
                    if (!$validateRes['status'] || !empty($validateRes['errors'])) {
                        dispatch($validateRes);
                    }

                    $data = $validateRes['fields'];

                    $data['track'] = $_FILES['track'] ?? [];
                    $data['thumb'] = $_FILES['thumb'] ?? [];


                    $res = $dbTrack->uploadTrack($data);

                    dispatch($res);
                exit;
                case 'uploadFolder':
                    if (empty($_POST) || empty($_FILES)) {
                        dispatch([
                            'status' => false,
                            'message' => 'No files or request data received'
                        ]);
                    };
                    if (!isset($_POST['durations']) || empty($_POST['durations'])) {
                        dispatch([
                            'status' => false,
                            'message' => 'Track durations are missing'
                        ]);
                    }

                    $playlistId  = trim($_POST['playlist'] ?? '') ?: null;
                    $hasPlaylist = $playlistId !== 'none';

                    if (!$playlistId || ($hasPlaylist && mb_strlen($playlistId) !== APP_CONFIG['id']['length'])) {
                        dispatch([
                            'status' => false,
                            'message' => 'Undefined playlist ID' 
                        ]);
                    }


                    $dbPlaylist  = null;
                    $playlistInfo = null;

                    if ($hasPlaylist) {
                        $dbPlaylist = new Playlist();
                        $playlistInfo = $dbPlaylist->findPlaylist($playlistId);
                        
                        if (!$playlistInfo['status']) dispatch($playlistInfo);
                    }

                    $details = ['durations' => $_POST['durations']];
                    $res = $dbTrack->uploadFolder($_FILES['folder'], $details);
                    if (!$res['status']) dispatch($res);

                    if ($hasPlaylist) {
                        if (!$dbPlaylist) $dbPlaylist = new Playlist();
                        $uploadedIds = array_column($res['uploaded'], 'id');
                        $playlistRes = $dbPlaylist->addFolderToPlaylist(
                            $playlistId, [
                            'uploaded' => $uploadedIds,
                            'lastPos'  => $playlistInfo['lastPos']
                        ]);
                        dispatch([$res, $playlistRes]);
                    }

                    dispatch($res);
                exit;
                case 'editTrack':
                    if (empty($_POST) && empty($_FILES)) {
                        dispatch([
                            'status' => false, 
                            'message' => 'No changes'
                        ]);
                    }
                    $id = trim($_POST['id'] ?? '');
                    
                    if (empty($id)) {
                        dispatch([
                            'status' => false,
                            'message' => 'Undefined track'
                        ]);
                    }

                    $details = $dbTrack->getTrack($id, ['id', 'title', 'artist', 'thumb']);
                    if (!$details) {
                        dispatch([
                            'status' => false,
                            'message' => 'Undefined track'
                        ]);
                    }
                    $id = $details['id'];

                    $validateRes = $Validation->validateTrack($_POST, $details);
                    if (!$validateRes['status'] || !empty($validateRes['errors'])) {
                        dispatch([$validateRes, $_POST]);
                    }
                    $data = $validateRes['fields'];

                    if (!empty($_FILES)) { 
                        $data = array_merge($data, $_FILES);
                    }

                    $res = $dbTrack->editTrack($id, $data, $details);

                    $res['warnings'] = array_merge(
                    $res['warnings'] ?? [], 
                    $validateRes['warnings'] ?? []);

                    dispatch($res);
                exit;
                case 'deleteTrack':
                    $id = (string) trim($_POST['id'] ?? '');
                    if (empty($id)) {
                        dispatch([
                            'status' => false,
                            'message' => 'Undefined track'
                        ]);
                        exit;
                    }

                    $res = $dbTrack->deleteTrack($id);

                    dispatch($res);
                exit;


                case 'getTracks':
                    $videos = $dbTrack->getTracks();
                    
                    dispatch($videos);
                exit;
                case 'getTrack':
                    $id = trim($_GET['id'] ?? '');
                    if (!isset($id) || empty($id)) {
                        dispatch([
                            'status' => false,
                            'message' => 'Cant get track id'
                        ]);
                    }

                    $track = $dbTrack->getTrack($id);
                    dispatch($track);
                exit;
            }
        exit;
        case 'Playlist':
            $dbPlaylist = new Playlist();
            $Validation = new Validation();

            switch ($action) {
                case 'createPlaylist':
                    if (empty($_POST)) {
                        dispatch([
                            'status' => false,
                            'message' => "The fields can't be empty"
                        ]);
                    }


                    $validateRes = $Validation->validatePlaylist($_POST);
                    if (!$validateRes['status'] || !empty($validateRes['errors'])) {
                        dispatch($validateRes);
                    }
                    $data = $validateRes['fields'];

                    $res = $dbPlaylist->createPlaylist($data);


                    dispatch($res);
                exit;
                case 'addToPlaylist':
                    $raw = json_decode(file_get_contents('php://input'), true);
                    $track_id    = trim((string) ($raw['track_id'] ?? ''));
                    $playlist_id = trim((string) ($raw['playlist_id'] ?? ''));
                    if (empty($playlist_id) || empty($track_id)) {
                        dispatch([
                            'status' => false,
                            'message' => 'Id empty'
                        ]);
                    }

                    $res = $dbPlaylist->addToPlaylist([
                        'playlist_id' => $playlist_id,
                        'track_id' => $track_id
                    ]);

                    dispatch($res);
                exit;
                case 'getPlaylistsModal':
                    $playlists = $dbPlaylist->getPlaylistsModal();
                    
                    
                    
                    dispatch($playlists);
                exit;
                case 'getPlaylist':
                    $playlist = $dbPlaylist->getPlaylist($_GET['id']);
                    

                    dispatch($playlist);
                exit;
                case 'getUserPlaylists':
                    $playlists = $dbPlaylist->getUserPlaylists();
                    
                    dispatch($playlists);
                exit;
                case 'editPlaylist':
                    $id = trim($_POST['playlistId'] ?? '') ?: '';
                    if (!isset($id) || empty($id)) {
                        dispatch([
                            'status' => false, 
                            'message' => 'Undefined playlist id'
                        ]);
                    }
                    $deleted = isset($_POST['deleted']) ?
                    json_decode($_POST['deleted'], true) : [];
                    $moved = isset($_POST['moved']) ?
                    json_decode($_POST['moved'], true) : [];

                    
                    $fields = $_POST; 
                    unset($fields['moved'], $fields['deleted'], $fields['playlistId']);

                    $validateRes = $Validation->validatePlaylist($_POST);
                    if (!$validateRes['status'] || !empty($validateRes['errors'])) {
                        dispatch($validateRes);
                        exit;
                    }
                    $fields = $validateRes['fields'];

                    if (empty($fields) && empty($moved) && empty($deleted)) {
                        dispatch([
                            'status' => false,
                            'message' => 'Error 1'
                        ]);
                        exit;
                    }
                    
                    $res = $dbPlaylist->editPlaylist($id, $fields, [
                        'moved' => $moved,
                        'deleted' => $deleted
                    ]);

                    dispatch($res);
                exit;
                case 'deletePlaylist':
                    $id = trim($_GET['playlistId'] ?? '');
                    if (!isset($id) || empty($id)) {
                        dispatch([
                            'success' => false,
                            'message' => 'Undefined playlist id'
                        ]);
                    }
                    $res = $dbPlaylist->deletePlaylist($id);

                    dispatch($res);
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
        if (!isset($pageData['track']) || empty($pageData['track'])) {
            header('Location: ' . BASE_URL);
        }
        
        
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