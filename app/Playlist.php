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
            return ['success' => false, 'message' => 'Playlist or track not found'];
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
    public function addFolderToPlaylist(string $id, array $details): array {
        try {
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

        if ($ins->rowCount() <= 0) {
            return ['success' => false];
        }
        return ['success' => true];
        } catch(PDOException $e) {
            return [
                'success' => false,
                'message' => 'Unexcepted error'
            ];
        }
    }
    public function getUserPlaylists(): array {
        $query = "SELECT
        p.id as playlist_id, p.title,

        (SELECT track_id FROM playlists_tracks 
        WHERE playlist_id = p.id ORDER BY position ASC LIMIT 1) as track_id,

        (SELECT t.thumb FROM tracks t
        JOIN playlists_tracks pt ON t.id = pt.track_id
        WHERE pt.playlist_id = p.id ORDER BY pt.position ASC LIMIT 1) as thumb

        FROM playlists p
        WHERE p.uid = :uid";
        
        $res = $this->pdo->prepare($query);
        $res->execute(['uid' => 1]);
        $playlists = $res->fetchAll(PDO::FETCH_ASSOC);

        return $playlists;
    }
    public function editPlaylist(string $id, array $fields, array $tracks): array {
        try {
        $response = ['success' => false];

        $keys = array_keys($fields);
        $info = $this->getPlaylistInfo($id, $keys);

        if (!isset($info) || empty($info)) {
            return ['success' => false, 'message' => 'Undefined playlist'];
        }



        if (!empty($fields)) {
            $placeholders = implode(',', array_map(function($k) { return "{$k} = :{$k}"; }, 
            array_keys($fields)));

            $upd = $this->pdo->prepare("UPDATE playlists SET " 
            . $placeholders ." WHERE id = :id");


            $fields['id'] = $id;
            $upd->execute($fields);

            $response['success'] = true;
            $response['updated'] = array_keys($fields);
        }


        $this->pdo->beginTransaction(); 

        if (!empty($tracks['deleted'])) {
            $placeholders = implode(', ', array_fill(0, count($tracks['deleted']), '?'));

            $del = $this->pdo->prepare("DELETE FROM playlists_tracks
            WHERE playlist_id = ? 
            AND track_id IN (" . $placeholders . ")");

            $del->execute([$id, ...$tracks['deleted']]);
            if ($del->rowCount() <= 0) {
                return [
                    'success' => false,
                    'message' => 'Failed to delete tracks'
                ];
            }
        }

        if (!empty($tracks['moved'])) {   
            $cases = [];
            $in = [];
            $params = ['playlist_id' => $id];

            foreach ($tracks['moved'] as $i => $track) {
                $cases[] = "WHEN :when_id_{$i} THEN :pos_{$i}";
                $in[] = ":in_id_{$i}";

                $params[":when_id_{$i}"] = $track['id'];
                $params[":pos_{$i}"] = (int)$track['position'];
                $params[":in_id_{$i}"] = $track['id'];
            }

            if (!empty($params)) {
                $updQuery = "UPDATE playlists_tracks
                SET position = CASE track_id "
                . implode(' ', $cases) . " END
                WHERE playlist_id = :playlist_id
                AND track_id IN (" . implode(', ', $in) .")";
                $upd = $this->pdo->prepare($updQuery);
                $upd->execute($params);

                $response['tracksMessage'] = 'Positions changed';
            }

            $response['success'] = true;
        }

        if (!empty($tracks['deleted'])) {
            $fixQuery = "UPDATE playlists_tracks pt JOIN (
            SELECT track_id, ROW_NUMBER() OVER (ORDER BY position ASC) AS new_pos
            FROM playlists_tracks WHERE playlist_id = ?
            ) sorted ON pt.track_id = sorted.track_id
            SET pt.position = sorted.new_pos
            WHERE pt.playlist_id = ? 
            AND pt.position != sorted.new_pos";

            $fix = $this->pdo->prepare($fixQuery);
            $fix->execute([$id, $id]);
        }
        




        $this->pdo->commit();
        return $response;
        } catch (PDOException $e) {
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }


    private function getPlaylistInfo(string $playlistId, array $params): array|bool {
        $rows = [];
        foreach($params as $param) {
            switch($param) {
                case "amount":
                    $rows[] = "(SELECT COUNT(*) 
                    FROM playlists_tracks WHERE playlist_id = p.id) as amount";
                break;
                default:
                    $rows[] = "p.{$param}";
                break;
            }
        }

        try {
        $resQuery = "SELECT " . implode(", ", $rows) 
        . " FROM playlists WHERE p.id = :p_id";
        $res = $this->pdo->prepare($resQuery);

        $res->execute(['p_id' => $playlistId]);
        $info = $res->fetch(PDO::FETCH_ASSOC);


        return $info;
        } catch(PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
}