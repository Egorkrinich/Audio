<?php
require_once 'Database.php';


class Track extends Database {
    public function uploadTrack(array $data): array {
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
    public function editTrack(string $id, array $data, array $details): array {
        $props = [];

        try {
        $response = ['success' => false, 'updated' => [], 'warnings' => []];

        $params = [];
        foreach ($data as $key => $value) {
            switch ($key) {
                case 'thumb':
                    $ext = $this->getMimeExt($value, 'image');
                    if (!$ext['success']) {
                        $response['warnings']['thumb'] = $ext['message'];
                        break;
                    }
                    $ext = $ext['ext'];

                    $dir = __DIR__ . '/../uploads/thumbs/';

                    $oldThumb = $details['thumb'];

                    $oldExt = pathinfo($oldThumb, PATHINFO_EXTENSION);

                    $newFilename = $id . '.' . $ext;

                    $newThumbPath = $dir . $newFilename;
                    $oldThumbPath = __DIR__ . '/../' . $oldThumb;
                    $isOldThumbDefault = $oldThumb === APP_PATHS['default_thumb'];

                    if (!empty($oldThumb) && ($oldExt === $ext) && !$isOldThumbDefault) {
                        if (!move_uploaded_file($value['tmp_name'], $newThumbPath . '.temp')) {
                            $this->removeFile($newThumbPath . '.temp');
                            $response['warnings']['thumb'] = 'Failed update thumb';
                            break;
                        }
                        $result = $this->AtomicFileReplace($oldThumbPath, $newThumbPath);
                        if ($result) {
                            $response['success']   = true;
                            $response['updated'][] = 'thumb';
                        }
                        break;
                    }
                    // old, new, temp and bakup thumb paths
                    $props['thumb']['oFilePath'] = $oldThumbPath;
                    $props['thumb']['nFilePath'] = $newThumbPath;
                    
                    if (move_uploaded_file($value['tmp_name'], $newThumbPath . '.temp')) {
                        $params['thumb'] = 'uploads/thumbs/' . $newFilename;
                    } else {
                        $response['warnings']['thumb'] = 'Failed update thumb';
                    }
                break;
                default:
                    $allowed_fields = ['title', 'artist'];
                    if (in_array($key, $allowed_fields)) {
                        $params[$key] = $value;
                    }
                break;
            }
        }

        $this->pdo->beginTransaction();

        if (!empty($params)) {
            $paramsString = implode(',', array_map( 
            function($k) { return "{$k} = :{$k}"; },
            array_keys($params)));

            $updateQuery = "UPDATE tracks SET " 
            . $paramsString . 
            " WHERE id = :id";
            
            $upd = $this->pdo->prepare($updateQuery);
            
            $response['updated'] = array_merge($response['updated'], array_keys($params));
            
            $params['id'] = $id;
            $upd->execute($params);
            if ($upd->rowCount() > 0) {
                $response['success'] = true;
            }

            if (isset($params['thumb'])) {
                $oldThumb = $details['thumb'];

                if ($oldThumb) {
                    $thumb = $props['thumb'];

                    $result = $this->AtomicFileReplace($thumb['oFilePath'], $thumb['nFilePath']);

                    if (!$result) {
                        $this->pdo->rollBack();
                        $response['updated']  = [];
                        $response['warnings'] = [];

                        $response['success'] = false;
                        $response['message'] = 'Failed update thumb';
                        
                        return $response;
                    }
                }
            }
        }

        $this->pdo->commit();
        return $response;
        } catch (PDOException $e) {
            $this->pdo->rollBack();
            if (isset($props['thumb'])) {
                $this->removeFile($props['thumb']['nFilePath'] . '.temp');
                $this->removeFile($props['thumb']['oFilePath'] . '.bak');
            }
            return ['success' => false, 'message' => 'Unexpected error'];
        } 
        catch (Exception $e) {
            $this->pdo->rollBack();
            if (isset($props['thumb'])) {
                $this->removeFile($props['thumb']['nFilePath'] . '.temp');
                $this->removeFile($props['thumb']['oFilePath'] . '.bak');
            }
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function deleteTrack(string $id): array {
        try {
            $select = $this->pdo->prepare('SELECT id, audio, thumb 
            FROM tracks WHERE id = :id');
            $select->execute(['id' => $id]);

            $details = $select->fetch(PDO::FETCH_ASSOC);

            if (empty($details)) {
                return [
                    'success' => false, 
                    'message' => 'Track not found'
                ];
            }

            $this->pdo->beginTransaction();

            $delete = $this->pdo->prepare('DELETE FROM tracks WHERE id = :id');
            $delete->execute(['id' => $details['id']]);

            if ($delete->rowCount() !== 1) {
                $this->pdo->rollBack();
                return [
                    'success' => false, 
                    'message' => 'Failed to delete track'
                ];
            }
            
            foreach ([$details['thumb'], $details['audio']] as $file) {
                if (str_starts_with($file, 'assets')) continue;
                $path = __DIR__ . '/../' . $file;
                $delPath = $path . '.del';

                if ($this->renameFile($path, $delPath)) {
                    $this->removeFile($delPath);
                } else {
                    $this->pdo->rollBack();
                    return [
                        'success' => false, 
                        'message' => 'Failed to delete track files'
                    ];
                }
                // For Cron delete .del files
                // if (!$this->renameFile($path, $delPath)) {
                //     $this->pdo->rollBack();
                //     $warnings[] = ['Failed to delete track files'];
                // }
            }

            
            
            $this->pdo->commit();
            return [
                'success' => true, 
                'message' => 'Track deleted successful'
            ];
        } catch (PDOException $e) {
            if ($this->pdo->inTransaction()) $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    public function uploadFolder(array $rawFiles, array $details) {
        $uploaded = [];
        $errors   = [];

        $amount = count($rawFiles['name'] ?? []);
        for ($i = 0; $i < $amount; $i++) {
            $file = [
                'name'     => $rawFiles['name'][$i],
                'type'     => $rawFiles['type'][$i],
                'tmp_name' => $rawFiles['tmp_name'][$i],
                'error'    => $rawFiles['error'][$i],
                'size'     => $rawFiles['size'][$i]
            ];

            $trackName = pathinfo($file['name'], PATHINFO_FILENAME);

            $trackInfo = [
                'title'    => $trackName,
                'duration' => $details['durations'][$i]
            ];

            $ext = $this->getMimeExt($file, 'audio');

            if (!$ext['success']) {
                $errors[$trackName] = $ext['message'];
                continue;
            }


            $trackRes = $this->uploadSingleTrack($file, $trackInfo, $ext['ext']);

            if (!$trackRes['success']) {
                $errors[$trackName] = $trackRes['message'];
                continue;
            }

                    
            $uploaded[] = [
                'name' => $trackName,
                'id' => $trackRes['trackId']
            ];
        }
        if (count($uploaded) === 0) {
            return [
                'success' => false,
                'message' => 'Failed to load folder',
                'errors'  => $errors,
            ];
        }

        return [
            'success'  => true,
            'uploaded' => $uploaded,
            'errors'   => $errors
        ];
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
    public function getTrack(string $id, array $params = []): array|bool {
        try {
        if (empty($id)) return false;
        if (empty($params)) $params[] = 'default';


        $rows = [];
        foreach ($params as $param) {
            switch ($param) {
                case 'default':
                    $rows[] = "id, thumb, audio, title, artist, plays, duration";
                break;
                default:
                    $rows[] = $param;
                break;
            }
        }

        $query = "SELECT " . implode(', ', $rows) . " FROM tracks WHERE id = :id";

        $res = $this->pdo->prepare($query);

        $res->execute(['id' => $id]);
        $track = $res->fetch(PDO::FETCH_ASSOC);

        return $track;
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Unexpected Error'];
        } 
    }


    private function uploadSingleTrack(array $file, array $details, string $ext) {     
        try {
        $trackId = $this->getUniqidId('tracks');

        $uploadDir = __DIR__ . '/../uploads/tracks/';

        $trackName = $trackId . '.' . $ext;

        $trackHash = md5_file($file['tmp_name']);

        $this->pdo->beginTransaction();

        $res = $this->pdo->prepare('INSERT INTO tracks
        (id, uid, thumb, audio, title, artist, duration, hash) VALUES
        (:id, :uid, :thumb, :audio, :title, :artist, :duration, :hash)
        ');

        $res->execute([
            'id'       => $trackId,
            'uid'      => '1',
            'thumb'    => 'assets/images/default-thumb.jpg',
            'audio'    => 'uploads/tracks/' . $trackName,
            'title'    => $details['title'],
            'artist'   => 'not specified',
            'duration' => (int) $details['duration'],
            'hash'     => $trackHash
        ]);

        $trackMoved = move_uploaded_file($file['tmp_name'], 
        $uploadDir . $trackName);
        if (!$trackMoved) {
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Failed to save video'];
        }
        
        $this->pdo->commit();
        return ['success' => true, 'trackId' => $trackId];
        } catch(PDOException $e) {
            $this->pdo->rollBack();
            return ['success' => false, 'message' => 'Unexpected error'];
        }
    }
    private function removeFile(string $path): bool {
        if (file_exists($path) && is_file($path)) {
            $result = @unlink($path);
            return $result;
        } 
        return false;
    }
    private function renameFile(string $old, string $new): bool {
        if (file_exists($old) && is_file($old)) {
            $result = rename($old, $new);
            return $result;
        }
        return false;
    }
    private function AtomicFileReplace(string $oldPath, string $newPath) {
        if (empty($oldPath) || empty($newPath)) return false;
        
        $bakPath = $oldPath . '.bak';
        $tempPath = $newPath . '.temp';

        $this->renameFile($oldPath, $bakPath);
        $result = $this->renameFile($tempPath, $newPath);
        if (!$result) {
            $this->renameFile($bakPath, $oldPath);
            return false;
        }
        $this->removeFile($bakPath); 
        return true;
    }
}