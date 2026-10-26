<?php

class Validation {

    private array $trackConfig = APP_CONFIG['track'];

    public function validateTrack(array $fields, array $details = []): array {
        $isAdd = empty($details);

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
                    if (!$isAdd && ($value === $details['title'])) {
                        $warnings[$key] = 'must not match with old';
                        break;
                    }

                    $length = mb_strlen($value);
                    $max_length = $this->trackConfig['title']['max_length'];
                    $min_length = $this->trackConfig['title']['min_length'];

                    if ($length > $max_length || $length < $min_length) {
                        $errors[$key] = 'does not fit length';
                        break;
                    }
                    
                    $cleanFields['title'] = $value;
                break;
                case 'artist':
                    if (!$isAdd && ($value === $details['artist'])) {
                        $warnings[$key] = 'The artist name not changed';
                        break;
                    }

                    $length = mb_strlen($value);
                    $max_length = $this->trackConfig['artist']['max_length'];
                    $min_length = $this->trackConfig['artist']['min_length'];

                    if ($length > $max_length || $length < $min_length) {
                        $warnings[$key] = 'The artist name does not fit format';
                        $cleanFields['artist'] = 'not specified';
                        break;
                    }
                    $cleanFields['artist'] = $value ?? 'not specified';
                break;
                case 'duration':
                    if (!$isAdd) break;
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
}