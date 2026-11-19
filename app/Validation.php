<?php

class Validation {

    private array $config = APP_CONFIG;

    public function validateTrack(array $fields, array $details = []): array {
        $config = $this->config['track'];

        $isEdit = !empty($details);

        $fields = $fields ?? [];
        $cleanFields = [];

        if (empty($fields)) {
            return [
                'success' => false,
                'message' => 'The fields cant be empty'
            ];
        }

        $errors = [];
        $warnings = [];
        foreach ($fields as $key => $value) {
            $value = trim($value ?? '');

            switch ($key) {
                case 'title':
                    if (empty($value)) {
                        $errors[$key] = "can't be empty";
                        break;
                    }
                    if ($isEdit && ($value === $details['title'])) {
                        $warnings[$key] = 'must not match with old';
                        break;
                    }

                    $length = mb_strlen($value);
                    $max_length = $config['title']['max_length'];
                    $min_length = $config['title']['min_length'];

                    if ($length > $max_length || $length < $min_length) {
                        $errors[$key] = 'does not fit length';
                        break;
                    }
                    
                    $cleanFields['title'] = $value;
                break;
                case 'artist':
                    if ($isEdit && ($value === $details['artist'])) {
                        $warnings[$key] = 'name not changed';
                        break;
                    }

                    $length = mb_strlen($value);
                    $max_length = $config['artist']['max_length'];
                    $min_length = $config['artist']['min_length'];

                    if ($length > $max_length || $length < $min_length) {
                        $warnings[$key] = 'name does not fit length';
                        $cleanFields['artist'] = 'not specified';
                        break;
                    }
                    $cleanFields['artist'] = $value ?? 'not specified';
                break;
                case 'duration':
                    if ($isEdit) break;
                    if (empty($value)) {
                        $errors[$key] = "Can't count video duration";
                        break;
                    }
                    $cleanFields['duration'] = (int) $value;
                break;
            }
        }

        if (!empty($errors)) {
            return [
                'success'  => false,
                'errors'   => $errors,
                'warnings' => $warnings
            ];
        }

        return [
            'success'  => true,
            'fields'   => $cleanFields,
            'warnings' => $warnings
        ];
    }
    public function validatePlaylist(array $fields, array $details = []): array {
        $config = $this->config['playlist'];
        $isEdit = !empty($details);

        $fields = $fields ?? [];
        $cleanFields = [];

        if (empty($fields)) {
            return [
                'success' => false,
                'message' => "The fields can't be empty"
            ];
        }

        $errors   = [];
        $warnings = [];
        foreach ($fields as $key => $value) {
            $value = trim($value ?? '');

            switch($key) {
                case 'title':
                    if (empty($value)) {
                        $errors[$key] = "can't be empty";
                        break;
                    }
                    if ($isEdit && ($value === $details['title'])) {
                        $warnings[$key] = 'must not match with old';
                        break;
                    }


                    $length = mb_strlen($value);
                    $max_length = $config['title']['max_length'];
                    $min_length = $config['title']['min_length'];

                    if ($length > $max_length || $length < $min_length) {
                        $errors[$key] = 'does not fit length';
                        break;
                    }
                    
                    $cleanFields['title'] = $value;
                break;
                case 'type':
                    if (empty($value)) {
                        $errors[$key] = "can't be empty";
                        break;
                    }
                    $value = mb_strtolower($value);

                    if ($isEdit && $value === $details['type']) {
                        $errors[$key] = "same type";
                        break;
                    }
                    if ($value !== 'private' && $value !== 'public') {
                        $errors[$key] = "invalid type";
                        break;
                    }

                    $cleanFields['type'] = $value;
                break;
            }
        }

        if (!empty($errors)) {
            return [
                'success'  => false,
                'errors'   => $errors,
                'warnings' => $warnings
            ];
        }

        return [
            'success'  => true,
            'fields'   => $cleanFields,
            'warnings' => $warnings
        ];
    }
}