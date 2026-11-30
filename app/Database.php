<?php
require_once '../config.php';


class Database {
    protected string $host = DB_HOST;
    protected string $name = DB_NAME;
    protected string $login = DB_USER;  
    protected string $password = DB_PASS;
    protected ?PDO $pdo;

    public function __construct() {
        $this->pdo = new PDO("mysql:host={$this->host};dbname={$this->name};port=3306;charset=utf8mb4",
        $this->login,
        $this->password);
    }
    public function initTracks() {
        $res = $this->pdo->prepare('CREATE TABLE tracks (
        id VARCHAR(25) NOT NULL PRIMARY KEY,
        uid VARCHAR(25) NOT NULL,
        thumb VARCHAR(255) NOT NULL,
        audio VARCHAR(255) NOT NULL,
        title VARCHAR(100) NOT NULL,
        artist VARCHAR(50) NOT NULL DEFAULT "not specified",
        plays BIGINT(20) UNSIGNED DEFAULT 0,
        duration INT UNSIGNED DEFAULT 0,
        hash VARCHAR(32) NOT NULL,
        created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP()
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ');
        $res->execute();
    }
    public function initPlaylist() {
        $playlistQuery = "CREATE TABLE playlists (
        id VARCHAR(25) NOT NULL,
        uid VARCHAR(25) NOT NULL,
        title VARCHAR(100) NOT NULL,
        type ENUM('public', 'private'),

        PRIMARY KEY (id),
        INDEX idx_uid (uid)

        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
        $res = $this->pdo->prepare($playlistQuery);
        $res->execute();

        $playlistBindQuery = "CREATE TABLE playlists_tracks (
        playlist_id VARCHAR(25) NOT NULL,
        track_id VARCHAR(25) NOT NULL,
        position INT NOT NULL DEFAULT 0,

        PRIMARY KEY (playlist_id, track_id),

        CONSTRAINT fk_playlist
        FOREIGN KEY (playlist_id)
        REFERENCES playlists (id) ON DELETE CASCADE,

        CONSTRAINT fk_track_in_playlist 
        FOREIGN KEY (track_id) 
        REFERENCES tracks (id) ON DELETE CASCADE

        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
        $res2 = $this->pdo->prepare($playlistBindQuery);
        $res2->execute(); 
    }



    // public function initUsers() {
    //     $query = 
    //     'CREATE TABLE users (
    //     id VARCHAR(25) NOT NULL PRIMARY KEY,
    //     username VARCHAR(30) NOT NULL DEFAULT "user",
    //     avatar VARCHAR(255) DEFAULT "assets/images/default-avatar.png",
    //     login VARCHAR(30) NOT NULL UNIQUE,
    //     hash VARCHAR(255) NOT NULL,
    //     registered TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP()
    //     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    //     ';
    //     $res = $this->pdo->prepare($query);
    //     $res->execute();
    // }


    
    protected function getMimeExt(?array $file, string $type): array {
        $fileError = checkUploadError($file ?? []);
        if (!$fileError['status']) return $fileError;

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($file['tmp_name']);

        $allowed = [
            'image' => [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/avif' => 'avif'
            ],
            'audio' => [
                'audio/mpeg' => 'mp3',
                'audio/mp3' => 'mp3',

                'audio/mp4'     => 'm4a',
                'audio/x-m4a'   => 'm4a',
                'video/mp4'     => 'm4a',

                'audio/wav' => 'wav',
                'audio/x-wav' => 'wav',
                'audio/wave' => 'wave',

                'audio/flac'    => 'flac',
                'audio/x-flac'  => 'flac',

                'audio/ogg'     => 'ogg',
                'audio/webm'    => 'webm'
            ]
        ];
        if (!array_key_exists($mimeType, $allowed[$type])) {
            return [
                'status' => false,
                'message' => 
                'Invalid file type. Only '
                . implode(', ', array_unique($allowed[$type])) .
                ' are allowed.'
            ];
        }

        return ['status' => true, 'ext' => $allowed[$type][$mimeType]];
    }
    protected function getUniqidId(string $tableName, ?bool $isUniqid = true): string {
        $id = '';

        if (!$isUniqid) {
            $id = substr(md5(uniqid('', true)), 0, APP_CONFIG['id']['length']);
            return $id;
        }

        $query = "SELECT id FROM " . $tableName . " WHERE id = :id";

        $isIdUniqid = false;
        while (!$isIdUniqid) {
            $newId = substr(md5(uniqid('', true)), 0, 25);

            $res = $this->pdo->prepare($query);
            $res->bindValue(':id', $newId);
            $res->execute();

            $result = $res->fetch(PDO::FETCH_ASSOC);

            if (!(bool)$result) {
                $isIdUniqid = true;
                $id = $newId;
                break;
            }
        }

        return $id;
    }
}