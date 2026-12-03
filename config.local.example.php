<?php
// Copia este archivo como config.local.php y pon aquí los datos reales de tu hosting.
// Solo escribe lo que cambia respecto a config.php.
return [
    'db' => [
        'driver' => 'mysql',
        'host' => 'localhost',
        'name' => 'u123456789_campus',
        'user' => 'u123456789_admin',
        'pass' => 'TU_CONTRASEÑA_DE_BD',
    ],
    'mail' => [
        'enabled' => true,
        'host'    => 'smtp-relay.brevo.com',
        'port'    => 587,
        'user'    => 'tu-usuario-smtp',
        'pass'    => 'tu-clave-smtp',
        'from'    => 'avisos@tu-dominio.com',
    ],
];
