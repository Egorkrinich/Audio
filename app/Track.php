<?php
require_once 'Database.php';


class Track extends Database {
    public function addTrack(array $data): array {
        try {        
        $trackId = $this->getUniqidId('tracks');

        $trackRes = $this->getMimeExt($data['track'], 'audio');
        if (!$trackRes['success']) return $trackRes;

        $thumbRes = $this->getMimeExt($data['thumb'], 'image');
        if (!$thumbRes['success']) return $thumbRes;


        $uploadDir = __DIR__ . '/../uploads/';
        $trackDir = $uploadDir . 'tracks/';
        $thumbDir = $uploadDir . 'thumbs/';

        $trackName = $trackId . '.' . $trackRes['ext'];
        $thumbName = $trackId . '.' . $thumbRes['ext'];

        $trackHash = md5_file($data['track']['tmp_name']);

        // Check for hash uniqid

        $this->pdo->beginTransaction();

        $res = $this->pdo->prepare('INSERT INTO tracks
        (id, uid, thumb, audio, title, artist, duration, hash) VALUES
        (:id, :uid, :thumb, :audio, :title, :artist, :duration, :hash)
        ');


        $res->execute([
            'id'       => $trackId,
            'uid'      => '1',
            'thumb'    => 'uploads/thumbs/' . $thumbName,
            'audio'    => 'uploads/tracks/' . $trackName,
            'title'    => $data['title'],
            'artist'   => $data['artist'],
            'duration' => (int) $data['duration'],
            'hash'     => $trackHash
        ]);

        $trackMoved = move_uploaded_file($data['track']['tmp_name'], 
        $trackDir . $trackName);
        if (!$trackMoved) {
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Failed to save video'];
        }

        $thumbMoved = move_uploaded_file($data['thumb']['tmp_name'], 
        $thumbDir . $thumbName);

        if (!$thumbMoved) {
            if (file_exists($trackDir . $trackName)) {
                unlink($trackDir . $trackName);
            }
            if (file_exists($thumbDir . $thumbName)) {
                unlink($thumbDir . $thumbName);
            }
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Failed to save thumb'];
        }


        $this->pdo->commit();

        return ['success' => true, 'message' => 'Track added, reloading...'];
        } catch(PDOException $e) {
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function getTracks(): array {
        try {
        $query = "SELECT id, thumb, title, artist 
        FROM tracks ORDER BY RAND()";
        
        $res = $this->pdo->prepare($query);
        $res->execute();
        $tracks = $res->fetchAll(PDO::FETCH_ASSOC);

        return $tracks;
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function getTrack(string $id): array|bool {
        try {
        if (empty($id)) return false;

        $query = "SELECT * FROM tracks WHERE id = :id";

        $res = $this->pdo->prepare($query);

        $res->execute(['id' => $id]);
        $track = $res->fetch(PDO::FETCH_ASSOC);

        return $track;
        } catch (PDOException $e) {
            return false;
        } 
    }
}