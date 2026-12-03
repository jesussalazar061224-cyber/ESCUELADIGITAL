<?php
// Servidor de desarrollo de PHP (lo usa la tarea de VS Code):
//   php -S localhost:8000 router.php
// Bloquea los archivos internos que en Apache protege .htaccess.
$ruta = rawurldecode((string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
$privado = '#^/(data|uploads|vendor|\.vscode|\.git)(/|$)'
         . '|^/(config(\.local)?(\.example)?\.php|db\.php|mailer\.php|router\.php|schema(\.sqlite)?\.sql|composer\.(json|lock)|README\.md|iniciar\.ps1|\.gitignore|\.htaccess)$#i';
if (preg_match($privado, $ruta)) {
    http_response_code(404);
    echo 'No encontrado';
    return true;
}
return false; // el servidor entrega el archivo pedido (o ejecuta api.php)
