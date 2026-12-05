<?php
/**
 * Router for PHP's built-in server.
 * Apache rewrite rules from .htaccess are not applied by php -S.
 */
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$file = __DIR__ . $uri;

if ($uri !== '/' && is_file($file)) {
    return false;
}

$q = trim($uri, '/');
if ($q !== '' && substr($uri, -1) === '/') {
    $q .= '/';
}
$_GET['q'] = $q;
$_REQUEST['q'] = $q;
require __DIR__ . '/index.php';
