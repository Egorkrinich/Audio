<?php
spl_autoload_register(function ($class_name) {
    $file = '../app/' . $class_name . '.php';
    if (file_exists($file)) require_once $file;
});
function checkUploadError(?array $file): array {
    $response = ['status' => true];

    if (!isset($file) || empty($file) || !isset($file['error'])) {
        $response['status'] = false;
        $response['message'] = 'The file was not uploaded';
        return $response;
    }
    if ($file['error'] === UPLOAD_ERR_OK) {
        return $response;
    }

    if ($file['error'] > 0) {
        $response['status'] = false;
        switch ($file['error']) {
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                $response['message'] = 'The uploaded file exceeds max file size';
            break;
            case UPLOAD_ERR_PARTIAL:
                $response['message'] = 'The file uploaded partially';
            break;
            case UPLOAD_ERR_NO_FILE:
                $response['message'] = 'The file was not uploaded';
            break;
            case UPLOAD_ERR_EXTENSION:
            case UPLOAD_ERR_NO_TMP_DIR:
                $response['message'] = 'Server error';
            break;
            case UPLOAD_ERR_CANT_WRITE:
                $response['message'] = 'Failed to write file';
            break;
        }
    }
    return $response;
}
function dispatch(array $response, int $code = 200): void {
    http_response_code($code);
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit;
}