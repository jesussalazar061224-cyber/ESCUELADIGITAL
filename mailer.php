<?php
declare(strict_types=1);

/**
 * Registra el correo en la tabla `correos` y, si está habilitado en config,
 * lo envía por SMTP con PHPMailer (instalado con: composer install).
 */
function enviar_correo(string $para, string $asunto, string $cuerpo = ''): void
{
    global $CFG;
    $ok = 0;
    $m = $CFG['mail'];
    if ($m['enabled'] && is_file(__DIR__ . '/vendor/autoload.php')) {
        require_once __DIR__ . '/vendor/autoload.php';
        try {
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSMTP();
            $mail->Host       = $m['host'];
            $mail->Port       = (int)$m['port'];
            $mail->SMTPAuth   = true;
            $mail->Username   = $m['user'];
            $mail->Password   = $m['pass'];
            $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
            $mail->CharSet    = 'UTF-8';
            $mail->setFrom($m['from'], $m['from_name'] ?? 'Campus Conecta');
            $mail->addAddress($para);
            $mail->Subject = $asunto;
            $mail->isHTML(true);
            $mail->Body    = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1d1519">'
                . '<h2 style="color:#6b1734;margin:0 0 12px">Campus Conecta</h2>'
                . '<p>' . htmlspecialchars($cuerpo !== '' ? $cuerpo : $asunto, ENT_QUOTES, 'UTF-8') . '</p>'
                . '<p style="color:#6e6269;font-size:13px">Este es un mensaje automático.</p></div>';
            $mail->AltBody = $cuerpo !== '' ? $cuerpo : $asunto;
            $mail->send();
            $ok = 1;
        } catch (Throwable $e) {
            error_log('Correo no enviado a ' . $para . ': ' . $e->getMessage());
        }
    }
    q('INSERT INTO correos (fecha, para, asunto, enviado) VALUES (?, ?, ?, ?)', [ahora(), $para, mb_substr($asunto, 0, 255), $ok]);
}

/** Envía un correo a todas las cuentas activas de un rol. */
function correo_rol(string $rol, string $asunto): void
{
    foreach (all('SELECT correo FROM usuarios WHERE rol = ? AND activo = 1', [$rol]) as $u) {
        enviar_correo($u['correo'], $asunto);
    }
}
