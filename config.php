<?php
// Configuración por defecto: SQLite en la carpeta data/ (funciona directo desde VS Code).
// Para el hosting, NO edites este archivo: crea config.local.php con solo los valores que cambian
// (ver config.local.example.php). config.local.php no se sube a GitHub.
return [
    'db' => [
        // 'sqlite' = base de datos en un archivo (ideal para VS Code, no requiere instalar MySQL).
        // 'mysql'  = MySQL/MariaDB (XAMPP o hosting). Cámbialo en config.local.php.
        'driver'  => 'sqlite',
        'sqlite'  => __DIR__ . '/data/campus.sqlite',
        // Datos para MySQL (solo se usan si driver = 'mysql')
        'host'    => 'localhost',
        'port'    => 3306,
        'name'    => 'campus_conecta',
        'user'    => 'root',
        'pass'    => '',
        'charset' => 'utf8mb4',
    ],
    'mail' => [
        // Cambia a true cuando instales PHPMailer (composer install) y tengas datos SMTP.
        // Mientras esté en false, los correos solo se registran en la tabla `correos`.
        'enabled'   => false,
        'host'      => 'smtp.gmail.com',
        'port'      => 587,
        'user'      => '',
        'pass'      => '',
        'from'      => 'no-reply@campus.test',
        'from_name' => 'Campus Conecta',
    ],
    'timezone'      => 'America/Mexico_City',
    'max_upload_mb' => 10,
];
