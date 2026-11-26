<?php
require_once 'Database.php';


class Playlist extends Database {
    public function createPlaylist(array $data): array {
        try {
        $id = $this->getUniqidId('playlists');
        $uid = 1;

        $res = $this->pdo->prepare("INSERT 
        INTO playlists (id, uid, title, type) 
        VALUES (:id, :uid, :title, :type)");

        $res->execute([
            'id' => $id,
            'uid' => $uid,
            'title' => $data['title'],
            'type' => $data['type']
        ]);


        return ['success' => true, 'message' => 'Playlist created, reloading...'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function getPlaylistsModal(): array|bool {
        $uid = 1;
        
        $res = $this->pdo->prepare("SELECT id, title 
        FROM playlists WHERE uid = :uid");
        $res->execute(['uid' => $uid]);
        $playlists = $res->fetchAll(PDO::FETCH_ASSOC);

        return $playlists;
    }
    public function addToPlaylist(array $data) {
        try {
        $uid = 1;

        $check = $this->pdo->prepare("SELECT 
            p.id AS p_exists, 
            t.id AS t_exists,
            (SELECT IFNULL(MAX(position), 0) 
            FROM playlists_tracks
            WHERE playlist_id = p.id) AS last_pos,

            (SELECT COUNT(*) FROM playlists_tracks
            WHERE playlist_id = p.id AND track_id = t.id) AS already_exists

            FROM playlists p
            CROSS JOIN tracks t
            WHERE p.id = :p_id AND t.id = :t_id AND p.uid = :uid
            LIMIT 1;"
        );

        $check->execute([
            'p_id' => $data['playlist_id'],
            't_id' => $data['track_id'],
            'uid' => $uid
        ]);
        $isExist = $check->fetch();

        if (!$isExist) {
            return ['success' => false, 'message' => 'Playlist or video not found'];
        }
        if ($isExist['already_exists'] > 0) {
            return ['success' => false, 'message' => 'Already in playlist'];
        }
        $newPos = (int)$isExist['last_pos'] + 1;

        $res = $this->pdo->prepare("INSERT INTO playlists_tracks
            (playlist_id, track_id, position) 
            VALUES (:p_id, :t_id, :pos)"
        );
        $res->execute([
            'p_id' => $data['playlist_id'], 
            't_id' => $data['track_id'],
            'pos' => $newPos
        ]);

        
        return ['success' => true, 'message' => 'Added to playlist'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected Error'];
        }
    }
    public function getPlaylist(string $playlistId) {
        try {
        $detailsRes = $this->pdo->prepare("SELECT
        id, title, type,
        (SELECT COUNT(*) FROM playlists_tracks WHERE playlist_id = id) as amount
        FROM playlists
        WHERE id = :id");
        $detailsRes->execute(['id' => $playlistId]);
        $details = $detailsRes->fetch(PDO::FETCH_ASSOC);

        if (!$details) {
            return ['success' => false, 'message' => 'Undefined playlist'];
        }     
        $res = $this->pdo->prepare("SELECT
        t.id, t.thumb, t.audio, t.duration, 
        t.title, t.artist, pt.position
        
        FROM playlists_tracks pt
        JOIN tracks t ON t.id = pt.track_id
        WHERE pt.playlist_id = :p_id
        ORDER BY pt.position ASC");

        $res->execute(['p_id' => $playlistId]);
        $tracks = $res->fetchAll(PDO::FETCH_ASSOC);

        return ['details' => $details, 'tracks' => $tracks];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function findPlaylist(string $id) {
        $res = $this->pdo->prepare("SELECT
        id,
        (SELECT IFNULL(MAX(position), 0) 
        FROM playlists_tracks 
        WHERE playlist_id = id) AS last_pos
        FROM playlists
        WHERE id = :id");
        $res->execute(['id' => $id]);

        $details = $res->fetch(PDO::FETCH_ASSOC);
        if (!$details) {
            return [
                'success' => false,
                'message' => 'Undefined playlist or access denied'
            ];
        }

        return [
            'success' => true,
            'id' => $id,
            'lastPos' => $details['last_pos'],
        ];
    }
    public function addToPlaylistFolder(string $id, array $details): array {
        $rows = [];
        $params = [];

        $position = $details['lastPos'] + 1;
        $index = 1;
        foreach ($details['uploaded'] as $uploadedId) {
            $rows[] = "(:p{$index}, :t{$index}, :pos{$index})";
            

            $params["p{$index}"]   = $id;
            $params["t{$index}"]   = $uploadedId;
            $params["pos{$index}"] = $position;

            $position++;
            $index++;
        }
        $ins = $this->pdo->prepare("INSERT INTO playlists_tracks 
        (playlist_id, track_id, position)
        VALUES " . implode(', ', $rows));
        $ins->execute($params);

        if (!$ins->rowCount()) {
            return ['success' => false];
        }
        return ['success' => true];
    }
}