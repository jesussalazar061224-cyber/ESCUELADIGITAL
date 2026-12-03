<?php
declare(strict_types=1);
/**
 * Campus Conecta · API JSON
 * Todas las acciones pasan por aquí: api.php?a=<accion>
 * El rol de cada usuario se valida en el servidor antes de ejecutar cualquier acción.
 */
require __DIR__ . '/db.php';
require __DIR__ . '/mailer.php';

session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
]);
session_start();

const TIT    = ['Sin iniciar', 'Servicio social en curso', 'Servicio social liberado', 'Trámite de titulación', 'Titulado'];
const CONV   = ['Beca', 'Programa externo', 'Evento institucional'];
const EVT    = ['Examen', 'Entrega', 'Inhábil', 'Institucional'];
const AVISO  = ['Aviso operativo', 'Mantenimiento', 'Torneo', 'Evento interno'];
const HORAS  = ['08:00', '10:00', '12:00', '14:00', '16:00'];
const EXT_OK = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'zip', 'rar', '7z', 'png', 'jpg', 'jpeg', 'c', 'cpp', 'h', 'py', 'java', 'js', 'html', 'css', 'php', 'sql', 'asm', 'ino'];

function out(array $d): never
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $m, int $code = 400): never
{
    http_response_code($code);
    out(['error' => $m]);
}

// ---------- entrada ----------
$a  = (string)($_GET['a'] ?? '');
$ct = $_SERVER['CONTENT_TYPE'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $in = $_GET;
} elseif (str_starts_with($ct, 'multipart/form-data')) {
    $in = $_POST;
} else {
    $in = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($in)) $in = [];
}

function s(string $k, int $max = 255): string
{
    global $in;
    $v = trim((string)($in[$k] ?? ''));
    if ($v === '') fail('Completa todos los campos obligatorios.');
    return mb_substr($v, 0, $max);
}
function opt_s(string $k, int $max = 255): string
{
    global $in;
    return mb_substr(trim((string)($in[$k] ?? '')), 0, $max);
}
function num(string $k, float $min, float $max): float
{
    global $in;
    $v = $in[$k] ?? null;
    if (!is_numeric($v)) fail('Escribe un número válido.');
    $v = (float)$v;
    if ($v < $min || $v > $max) fail("El valor debe estar entre $min y $max.");
    return $v;
}
function id_(string $k = 'id'): int
{
    global $in;
    $v = $in[$k] ?? null;
    if (!is_numeric($v) || (int)$v < 1) fail('Identificador inválido.');
    return (int)$v;
}
function fecha(string $k): string
{
    $v = s($k, 10);
    $d = DateTime::createFromFormat('Y-m-d', $v);
    if (!$d || $d->format('Y-m-d') !== $v) fail('Fecha inválida.');
    return $v;
}
function correo_ok(string $k = 'm'): string
{
    $m = mb_strtolower(s($k, 160));
    if (!filter_var($m, FILTER_VALIDATE_EMAIL)) fail('El correo no es válido.');
    return $m;
}
function pass_ok(string $k = 'p'): string
{
    global $in;
    $p = (string)($in[$k] ?? '');
    if (strlen($p) < 8) fail('La contraseña debe tener al menos 8 caracteres.');
    if (strlen($p) > 200) fail('La contraseña es demasiado larga.');
    return $p;
}
function en(string $v, array $ok): string
{
    if (!in_array($v, $ok, true)) fail('Opción no válida.');
    return $v;
}
function slot_ok(string $s): string
{
    if (!preg_match('/^[LMXJV]-(7|8|9|1[0-4])$/', $s)) fail('Bloque horario inválido.');
    return $s;
}
function slot_txt(string $s): string
{
    [$d, $h] = explode('-', $s);
    return ['L' => 'Lun', 'M' => 'Mar', 'X' => 'Mié', 'J' => 'Jue', 'V' => 'Vie'][$d] . " $h:00";
}
function bit(string $accion): void
{
    global $me;
    q('INSERT INTO bitacora (fecha, usuario_id, nombre, rol, accion) VALUES (?, ?, ?, ?, ?)',
        [ahora(), $me['id'] ?? null, $me['nombre'] ?? 'Sistema', $me['rol'] ?? '-', mb_substr($accion, 0, 255)]);
}
function usuario(int $id, ?string $rol = null): array
{
    $u = one('SELECT * FROM usuarios WHERE id = ?', [$id]);
    if (!$u || ($rol !== null && $u['rol'] !== $rol)) fail('Usuario no encontrado.', 404);
    return $u;
}
function correo_libre(string $m, int $excepto = 0): void
{
    if (val('SELECT COUNT(*) FROM usuarios WHERE correo = ? AND id <> ?', [$m, $excepto])) fail('Ese correo ya está registrado.');
}
function en_catalogo(string $tipo, string $n): bool
{
    return (bool)val('SELECT COUNT(*) FROM catalogos WHERE tipo = ? AND nombre = ?', [$tipo, $n]);
}
function crear_usuario(string $rol, array $extra = []): int
{
    $n = s('n', 120);
    $m = correo_ok();
    $p = pass_ok();
    correo_libre($m);
    $cols = ['nombre' => $n, 'correo' => $m, 'password_hash' => password_hash($p, PASSWORD_DEFAULT), 'rol' => $rol] + $extra;
    q('INSERT INTO usuarios (' . implode(',', array_keys($cols)) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', array_values($cols));
    enviar_correo($m, 'Tu cuenta en Campus Conecta está lista', "Hola $n, ya puedes iniciar sesión con este correo.");
    return (int)db()->lastInsertId();
}

// ---------- permisos por acción (RBAC) ----------
$TODOS = ['coord', 'vinc', 'admin', 'doc', 'alum'];
$PERM = [
    'estado' => 'pub', 'login' => 'pub', 'registro' => 'pub', 'salir' => 'pub',
    'perfil' => $TODOS,
    // Coordinador
    'adm_alta' => ['coord'], 'adm_rol' => ['coord'], 'adm_toggle' => ['coord'],
    // Vinculación
    'usr_alta' => ['vinc'], 'usr_correo' => ['vinc'], 'doc_cuota' => ['vinc'],
    'conv_guardar' => ['vinc'], 'conv_toggle' => ['vinc'], 'ev_alta' => ['vinc'], 'ev_baja' => ['vinc'],
    'ss_validar' => ['vinc'], 'ss_meta' => ['vinc'], 'ss_tit' => ['vinc'],
    // Administración
    'cat_alta' => ['admin'], 'cat_baja' => ['admin'], 'hor_asignar' => ['admin'], 'hor_quitar' => ['admin'], 'hor_publicar' => ['admin'],
    'tienda_resolver' => ['admin'], 'fondo_alta' => ['admin'], 'saldo_recarga' => ['admin'], 'aviso_alta' => ['admin'], 'aviso_baja' => ['admin'],
    // Docente
    'act_alta' => ['doc'], 'nota' => ['doc'],
    // Docente y alumno
    'disp_guardar' => ['doc', 'alum'], 'tut_validar' => ['doc', 'alum'], 'descargar' => ['doc', 'alum'],
    // Alumno
    'ss_reporte' => ['alum'], 'entregar' => ['alum'], 'proy_alta' => ['alum'], 'proy_estado' => ['alum'], 'tut_agendar' => ['alum'],
    'pagar' => ['alum'], 'tienda_solicitar' => ['alum'], 'prod_alta' => ['alum'], 'prod_editar' => ['alum'], 'pedido_entregar' => ['alum'],
];

try {
    $me = null;
    if (isset($_SESSION['uid'])) {
        $me = one('SELECT * FROM usuarios WHERE id = ? AND activo = 1', [$_SESSION['uid']]);
        if (!$me) { $_SESSION = []; session_destroy(); }
    }

    if (!isset($PERM[$a])) fail('Acción desconocida.', 404);
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') fail('Solicitud no válida.', 403);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $a !== 'descargar') fail('Método no permitido.', 405);
    if ($PERM[$a] !== 'pub') {
        if (!$me) fail('Tu sesión terminó. Vuelve a iniciar sesión.', 401);
        if (!in_array($me['rol'], $PERM[$a], true)) fail('No tienes permiso para esta acción.', 403);
    }
    $yo = (int)($me['id'] ?? 0);

    switch ($a) {

    // ================= Sesión =================
    case 'estado':
        if (!$me) {
            out([
                'user'   => null,
                'setup'  => (int)val('SELECT COUNT(*) FROM usuarios') === 0,
                'grupos' => array_column(all("SELECT nombre FROM catalogos WHERE tipo = 'grupo' ORDER BY nombre"), 'nombre'),
            ]);
        }
        out(estado($me));

    case 'login':
        $m = mb_strtolower(s('m', 160));
        $p = (string)($in['p'] ?? '');
        $u = one('SELECT * FROM usuarios WHERE correo = ?', [$m]);
        if (!$u || !password_verify($p, $u['password_hash'])) { usleep(400000); fail('Correo o contraseña incorrectos.', 401); }
        if (!$u['activo']) fail('Esta cuenta fue dada de baja. Contacta a Coordinación.', 403);
        session_regenerate_id(true);
        $_SESSION['uid'] = (int)$u['id'];
        $me = $u;
        bit('Inició sesión');
        out(['ok' => true]);

    case 'registro':
        $n = s('n', 120);
        $m = correo_ok();
        $p = pass_ok();
        correo_libre($m);
        $hash = password_hash($p, PASSWORD_DEFAULT);
        if ((int)val('SELECT COUNT(*) FROM usuarios') === 0) {
            // Primera cuenta del sistema: Coordinación
            q("INSERT INTO usuarios (nombre, correo, password_hash, rol) VALUES (?, ?, ?, 'coord')", [$n, $m, $hash]);
        } else {
            // Registro público: solo alumnos
            $mat = mb_strtoupper(s('mat', 30));
            if (val('SELECT COUNT(*) FROM usuarios WHERE matricula = ?', [$mat])) fail('Esa matrícula ya está registrada.');
            $gr = opt_s('gr', 40);
            $gr = ($gr !== '' && en_catalogo('grupo', $gr)) ? $gr : null;
            q("INSERT INTO usuarios (nombre, correo, password_hash, rol, matricula, grupo) VALUES (?, ?, ?, 'alum', ?, ?)", [$n, $m, $hash, $mat, $gr]);
        }
        $id = (int)db()->lastInsertId();
        session_regenerate_id(true);
        $_SESSION['uid'] = $id;
        $me = usuario($id);
        bit('Creó su cuenta');
        enviar_correo($m, 'Bienvenida a Campus Conecta', "Hola $n, tu cuenta fue creada correctamente.");
        out(['ok' => true]);

    case 'salir':
        if ($me) bit('Cerró sesión');
        $_SESSION = [];
        session_destroy();
        out(['ok' => true]);

    case 'perfil':
        $n = s('n', 120);
        $m = correo_ok();
        correo_libre($m, $yo);
        $sets = ['nombre = ?', 'correo = ?'];
        $vals = [$n, $m];
        if ($me['rol'] === 'alum') {
            $gr = opt_s('gr', 40);
            $sets[] = 'grupo = ?';
            $vals[] = ($gr !== '' && en_catalogo('grupo', $gr)) ? $gr : null;
            $sets[] = 'tutor_tema = ?';
            $vals[] = opt_s('tema', 120) ?: null;
        }
        if (opt_s('pn', 200) !== '') {
            if (!password_verify((string)($in['pa'] ?? ''), $me['password_hash'])) fail('La contraseña actual no es correcta.');
            $sets[] = 'password_hash = ?';
            $vals[] = password_hash(pass_ok('pn'), PASSWORD_DEFAULT);
        }
        $vals[] = $yo;
        q('UPDATE usuarios SET ' . implode(', ', $sets) . ' WHERE id = ?', $vals);
        bit('Actualizó su perfil');
        out(['ok' => true]);

    // ================= Coordinador =================
    case 'adm_alta':
        $r = en(s('r', 10), ['vinc', 'admin']);
        crear_usuario($r);
        bit('Dio de alta una cuenta de ' . ($r === 'vinc' ? 'Vinculación' : 'Administración') . ': ' . s('n', 120));
        out(['ok' => true]);

    case 'adm_rol':
        $u = usuario(id_());
        if (!in_array($u['rol'], ['vinc', 'admin'], true)) fail('Solo se pueden editar cuentas administrativas.', 403);
        $r = en(s('r', 10), ['vinc', 'admin']);
        q('UPDATE usuarios SET rol = ? WHERE id = ?', [$r, $u['id']]);
        bit("Cambió el perfil de {$u['nombre']} a " . ($r === 'vinc' ? 'Vinculación' : 'Administración'));
        out(['ok' => true]);

    case 'adm_toggle':
        $u = usuario(id_());
        if (!in_array($u['rol'], ['vinc', 'admin'], true)) fail('Solo se pueden editar cuentas administrativas.', 403);
        q('UPDATE usuarios SET activo = 1 - activo WHERE id = ?', [$u['id']]);
        bit(($u['activo'] ? 'Dio de baja' : 'Reactivó') . " la cuenta de {$u['nombre']}");
        out(['ok' => true]);

    // ================= Vinculación =================
    case 'usr_alta':
        $tipo = en(s('tipo', 10), ['Alumno', 'Docente']);
        if ($tipo === 'Alumno') {
            $mat = mb_strtoupper(s('mat', 30));
            if (val('SELECT COUNT(*) FROM usuarios WHERE matricula = ?', [$mat])) fail('Esa matrícula ya está registrada.');
            $gr = opt_s('gr', 40);
            crear_usuario('alum', ['matricula' => $mat, 'grupo' => ($gr !== '' && en_catalogo('grupo', $gr)) ? $gr : null]);
        } else {
            crear_usuario('doc', ['cuota' => (int)num('q', 0, 40)]);
        }
        bit("Registró $tipo: " . s('n', 120));
        out(['ok' => true]);

    case 'usr_correo':
        $u = usuario(id_());
        en($u['rol'], ['alum', 'doc']);
        $m = correo_ok();
        correo_libre($m, (int)$u['id']);
        q('UPDATE usuarios SET correo = ? WHERE id = ?', [$m, $u['id']]);
        bit("Editó el correo de {$u['nombre']}");
        out(['ok' => true]);

    case 'doc_cuota':
        $u = usuario(id_(), 'doc');
        $c = (int)num('q', 0, 40);
        q('UPDATE usuarios SET cuota = ? WHERE id = ?', [$c, $u['id']]);
        bit("Asignó cuota de $c h de tutoría a {$u['nombre']}");
        enviar_correo($u['correo'], "Tu cuota de tutorías es de $c h por semana");
        out(['ok' => true]);

    case 'conv_guardar':
        $t = s('t', 150); $tipo = en(s('tipo', 40), CONV); $c = fecha('c');
        if (!empty($in['id'])) {
            $id = id_();
            if (!val('SELECT COUNT(*) FROM convocatorias WHERE id = ?', [$id])) fail('Convocatoria no encontrada.', 404);
            q('UPDATE convocatorias SET titulo = ?, tipo = ?, cierre = ? WHERE id = ?', [$t, $tipo, $c, $id]);
            bit("Editó la convocatoria «{$t}»");
        } else {
            q('INSERT INTO convocatorias (titulo, tipo, cierre) VALUES (?, ?, ?)', [$t, $tipo, $c]);
            bit("Publicó la convocatoria «{$t}»");
            correo_rol('alum', "Nueva convocatoria: $t");
        }
        out(['ok' => true]);

    case 'conv_toggle':
        $c = one('SELECT * FROM convocatorias WHERE id = ?', [id_()]) ?? fail('Convocatoria no encontrada.', 404);
        $nuevo = $c['estado'] === 'Abierta' ? 'Cerrada' : 'Abierta';
        q('UPDATE convocatorias SET estado = ? WHERE id = ?', [$nuevo, $c['id']]);
        bit(($nuevo === 'Abierta' ? 'Reabrió' : 'Cerró') . " la convocatoria «{$c['titulo']}»");
        if ($nuevo === 'Abierta') correo_rol('alum', "Convocatoria reabierta: {$c['titulo']}");
        out(['ok' => true]);

    case 'ev_alta':
        $f = fecha('f'); $t = s('t', 150); $tipo = en(s('tipo', 30), EVT);
        q('INSERT INTO eventos (fecha, titulo, tipo) VALUES (?, ?, ?)', [$f, $t, $tipo]);
        bit("Agregó al calendario: $t");
        correo_rol('alum', "Calendario escolar actualizado: $t");
        out(['ok' => true]);

    case 'ev_baja':
        $e = one('SELECT * FROM eventos WHERE id = ?', [id_()]) ?? fail('Fecha no encontrada.', 404);
        q('DELETE FROM eventos WHERE id = ?', [$e['id']]);
        bit("Quitó del calendario: {$e['titulo']}");
        out(['ok' => true]);

    case 'ss_validar':
        $u = usuario(id_(), 'alum');
        if ((int)$u['ss_pendiente'] < 1) fail('Ese alumno no tiene reporte pendiente.');
        $h = min((int)$u['ss_meta'], (int)$u['ss_horas'] + (int)$u['ss_pendiente']);
        $tit = $u['titulacion'];
        if ($tit === 'Sin iniciar') $tit = 'Servicio social en curso';
        if ($h >= (int)$u['ss_meta'] && $tit === 'Servicio social en curso') $tit = 'Servicio social liberado';
        q('UPDATE usuarios SET ss_horas = ?, ss_pendiente = 0, titulacion = ? WHERE id = ?', [$h, $tit, $u['id']]);
        bit("Validó reporte de servicio social de {$u['nombre']} (+{$u['ss_pendiente']} h)");
        enviar_correo($u['correo'], "Reporte de servicio social validado: llevas $h h");
        out(['ok' => true]);

    case 'ss_meta':
        $u = usuario(id_(), 'alum');
        $m = (int)num('meta', 1, 2000);
        q('UPDATE usuarios SET ss_meta = ? WHERE id = ?', [$m, $u['id']]);
        bit("Asignó meta de $m h de servicio social a {$u['nombre']}");
        out(['ok' => true]);

    case 'ss_tit':
        $u = usuario(id_(), 'alum');
        $t = en(s('tit', 40), TIT);
        q('UPDATE usuarios SET titulacion = ? WHERE id = ?', [$t, $u['id']]);
        bit("Cambió estatus de titulación de {$u['nombre']}: $t");
        enviar_correo($u['correo'], "Tu estatus de titulación cambió a: $t");
        out(['ok' => true]);

    // ================= Administración =================
    case 'cat_alta':
        $tipo = en(s('tipo', 10), ['materia', 'aula', 'grupo']);
        $n = s('nombre', 80);
        if (en_catalogo($tipo, $n)) fail('Ese registro ya existe.');
        q('INSERT INTO catalogos (tipo, nombre) VALUES (?, ?)', [$tipo, $n]);
        bit("Agregó $tipo al catálogo: $n");
        out(['ok' => true]);

    case 'cat_baja':
        $c = one('SELECT * FROM catalogos WHERE id = ?', [id_()]) ?? fail('Registro no encontrado.', 404);
        q('DELETE FROM catalogos WHERE id = ?', [$c['id']]);
        bit("Quitó {$c['tipo']} del catálogo: {$c['nombre']}");
        out(['ok' => true]);

    case 'hor_asignar':
        $d = usuario(id_('doc'), 'doc');
        $slot = slot_ok(s('slot', 5));
        $mat = s('mat', 80); $aula = s('aula', 80); $gr = s('gr', 40);
        if (!en_catalogo('materia', $mat) || !en_catalogo('aula', $aula) || !en_catalogo('grupo', $gr)) fail('Elige materia, aula y grupo de los catálogos.');
        if (!val('SELECT COUNT(*) FROM disponibilidad WHERE usuario_id = ? AND slot = ?', [$d['id'], $slot])) fail('El docente no marcó ese bloque como disponible.');
        $t = slot_txt($slot);
        if (val('SELECT COUNT(*) FROM horarios WHERE docente_id = ? AND slot = ?', [$d['id'], $slot])) fail("Empalme: el docente ya tiene clase el $t.", 409);
        if ($x = one('SELECT h.materia, u.nombre FROM horarios h JOIN usuarios u ON u.id = h.docente_id WHERE h.slot = ? AND h.aula = ?', [$slot, $aula]))
            fail("Empalme: el aula $aula ya está ocupada por {$x['nombre']} ({$x['materia']}) el $t.", 409);
        if ($x = one('SELECT materia FROM horarios WHERE slot = ? AND grupo = ?', [$slot, $gr]))
            fail("Empalme: el grupo $gr ya tiene {$x['materia']} el $t.", 409);
        if (val("SELECT COUNT(*) FROM tutorias WHERE tutor_id = ? AND slot = ? AND estado = 'Solicitada'", [$d['id'], $slot]))
            fail("El docente tiene una tutoría agendada el $t.", 409);
        q('INSERT INTO horarios (docente_id, slot, materia, aula, grupo) VALUES (?, ?, ?, ?, ?)', [$d['id'], $slot, $mat, $aula, $gr]);
        q('UPDATE usuarios SET horario_pub = 0 WHERE id = ?', [$d['id']]);
        bit("Asignó $mat a {$d['nombre']} ($t, $aula, $gr)");
        out(['ok' => true]);

    case 'hor_quitar':
        $d = usuario(id_('doc'), 'doc');
        $slot = slot_ok(s('slot', 5));
        q('DELETE FROM horarios WHERE docente_id = ? AND slot = ?', [$d['id'], $slot]);
        q('UPDATE usuarios SET horario_pub = 0 WHERE id = ?', [$d['id']]);
        bit("Quitó una clase de {$d['nombre']} (" . slot_txt($slot) . ')');
        out(['ok' => true]);

    case 'hor_publicar':
        $d = usuario(id_('doc'), 'doc');
        if (!val('SELECT COUNT(*) FROM horarios WHERE docente_id = ?', [$d['id']])) fail('Asigna al menos una materia antes de publicar.');
        q('UPDATE usuarios SET horario_pub = 1 WHERE id = ?', [$d['id']]);
        bit("Publicó el horario de {$d['nombre']}");
        enviar_correo($d['correo'], 'Tu horario oficial fue publicado');
        out(['ok' => true]);

    case 'tienda_resolver':
        $t = one('SELECT * FROM tiendas WHERE id = ?', [id_()]) ?? fail('Tienda no encontrada.', 404);
        if ($t['estado'] !== 'Pendiente') fail('Esa solicitud ya fue resuelta.');
        $ok = !empty($in['ok']);
        q('UPDATE tiendas SET estado = ? WHERE id = ?', [$ok ? 'Activa' : 'Rechazada', $t['id']]);
        $d = usuario((int)$t['dueno_id']);
        bit(($ok ? 'Aprobó' : 'Rechazó') . " la tienda «{$t['nombre']}»");
        enviar_correo($d['correo'], $ok ? "¡Tu tienda «{$t['nombre']}» fue aprobada y ya es visible!" : "Tu solicitud de tienda «{$t['nombre']}» no fue aprobada");
        out(['ok' => true]);

    case 'fondo_alta':
        $c = s('c', 150); $tipo = en(s('tipo', 10), ['Ingreso', 'Egreso']); $m = round(num('m', 0.01, 100000000), 2);
        q('INSERT INTO fondos (fecha, concepto, tipo, monto, usuario_id) VALUES (?, ?, ?, ?, ?)', [hoy(), $c, $tipo, $m, $yo]);
        bit("Registró $tipo: $c ($" . number_format($m, 2) . ')');
        out(['ok' => true]);

    case 'saldo_recarga':
        $u = usuario(id_(), 'alum');
        $m = round(num('m', 1, 10000), 2);
        q('UPDATE usuarios SET saldo = saldo + ? WHERE id = ?', [$m, $u['id']]);
        bit("Recargó $" . number_format($m, 2) . " de saldo virtual a {$u['nombre']}");
        enviar_correo($u['correo'], 'Recarga de saldo virtual: $' . number_format($m, 2));
        out(['ok' => true]);

    case 'aviso_alta':
        $t = s('t', 150); $tipo = en(s('tipo', 40), AVISO); $f = fecha('f'); $d = s('d', 1000);
        q('INSERT INTO avisos (titulo, descripcion, tipo, fecha) VALUES (?, ?, ?, ?)', [$t, $d, $tipo, $f]);
        bit("Publicó el aviso «{$t}»");
        correo_rol('alum', "Aviso del campus: $t");
        out(['ok' => true]);

    case 'aviso_baja':
        $v = one('SELECT * FROM avisos WHERE id = ?', [id_()]) ?? fail('Aviso no encontrado.', 404);
        q('DELETE FROM avisos WHERE id = ?', [$v['id']]);
        bit("Retiró el aviso «{$v['titulo']}»");
        out(['ok' => true]);

    // ================= Docente / Alumno =================
    case 'disp_guardar':
        $slots = $in['slots'] ?? [];
        if (!is_array($slots) || count($slots) > 40) fail('Disponibilidad inválida.');
        $slots = array_unique(array_map(fn($x) => slot_ok((string)$x), $slots));
        if ($me['rol'] === 'doc') {
            // Los bloques ya asignados por Administración se conservan
            $slots = array_unique(array_merge($slots, array_column(all('SELECT slot FROM horarios WHERE docente_id = ?', [$yo]), 'slot')));
        }
        db()->beginTransaction();
        q('DELETE FROM disponibilidad WHERE usuario_id = ?', [$yo]);
        foreach ($slots as $x) q('INSERT INTO disponibilidad (usuario_id, slot) VALUES (?, ?)', [$yo, $x]);
        db()->commit();
        bit('Actualizó su disponibilidad (' . count($slots) . ' bloques)');
        out(['ok' => true]);

    case 'act_alta':
        $t = s('t', 150); $mat = s('mat', 80); $lim = fecha('lim'); $rub = s('rub', 255);
        q('INSERT INTO actividades (docente_id, titulo, materia, limite, rubrica) VALUES (?, ?, ?, ?, ?)', [$yo, $t, $mat, $lim, $rub]);
        bit("Creó la actividad «{$t}»");
        correo_rol('alum', "Nueva tarea: $t (entrega $lim)");
        out(['ok' => true]);

    case 'descargar':
        $e = one('SELECT e.*, a.docente_id FROM entregas e JOIN actividades a ON a.id = e.actividad_id WHERE e.id = ?', [id_()]);
        if (!$e) fail('Entrega no encontrada.', 404);
        if ((int)$e['docente_id'] !== $yo && (int)$e['alumno_id'] !== $yo) fail('No tienes permiso para esta entrega.', 403);
        $ruta = __DIR__ . '/uploads/' . basename($e['archivo']);
        if (!is_file($ruta)) fail('El archivo ya no existe en el servidor.', 404);
        header('Content-Type: application/octet-stream');
        header('Content-Length: ' . filesize($ruta));
        header("Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($e['nombre_original']));
        header('X-Content-Type-Options: nosniff');
        readfile($ruta);
        exit;

    case 'nota':
        $ref = s('ref', 12);
        if (!preg_match('/^(P1|P2|A\d+)$/', $ref)) fail('Actividad no válida.');
        $titulo = $ref === 'P1' ? 'Primer parcial' : ($ref === 'P2' ? 'Segundo parcial' : null);
        if ($titulo === null) {
            $act = one('SELECT * FROM actividades WHERE id = ? AND docente_id = ?', [(int)substr($ref, 1), $yo]) ?? fail('Actividad no encontrada.', 404);
            $titulo = $act['titulo'];
        }
        $al = usuario(id_('al'), 'alum');
        $nota = round(num('nota', 0, 10), 1);
        if (val('SELECT COUNT(*) FROM calificaciones WHERE ref = ? AND docente_id = ? AND alumno_id = ?', [$ref, $yo, $al['id']])) {
            q('UPDATE calificaciones SET nota = ?, actualizada = ? WHERE ref = ? AND docente_id = ? AND alumno_id = ?', [$nota, ahora(), $ref, $yo, $al['id']]);
        } else {
            q('INSERT INTO calificaciones (ref, docente_id, alumno_id, nota, actualizada) VALUES (?, ?, ?, ?, ?)', [$ref, $yo, $al['id'], $nota, ahora()]);
        }
        bit("Calificó a {$al['nombre']} en «{$titulo}»: $nota");
        enviar_correo($al['correo'], "Nueva calificación en $titulo: $nota");
        out(['ok' => true]);

    case 'tut_validar':
        $t = one('SELECT * FROM tutorias WHERE id = ?', [id_()]) ?? fail('Tutoría no encontrada.', 404);
        if ((int)$t['tutor_id'] !== $yo) fail('Solo quien imparte la tutoría puede validarla.', 403);
        if ($t['estado'] !== 'Solicitada') fail('Esa tutoría ya fue validada.');
        q("UPDATE tutorias SET estado = 'Validada' WHERE id = ?", [$t['id']]);
        if ($me['rol'] === 'doc') q('UPDATE usuarios SET tut_horas = tut_horas + 1 WHERE id = ?', [$yo]);
        $al = usuario((int)$t['alumno_id']);
        bit("Validó tutoría con {$al['nombre']} (" . slot_txt($t['slot']) . ')');
        enviar_correo($al['correo'], 'Tu asesoría del ' . slot_txt($t['slot']) . ' quedó registrada');
        out(['ok' => true]);

    // ================= Alumno =================
    case 'ss_reporte':
        $h = (int)num('h', 1, 200);
        if ((int)$me['ss_pendiente'] > 0) fail('Ya tienes un reporte en revisión.');
        q('UPDATE usuarios SET ss_pendiente = ? WHERE id = ?', [$h, $yo]);
        bit("Envió reporte mensual de servicio social ($h h)");
        correo_rol('vinc', "Nuevo reporte de servicio social: {$me['nombre']} ($h h)");
        out(['ok' => true]);

    case 'entregar':
        global $CFG;
        $act = one('SELECT * FROM actividades WHERE id = ?', [id_('act')]) ?? fail('Actividad no encontrada.', 404);
        $f = $_FILES['f'] ?? null;
        if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail('No se recibió el archivo (revisa su tamaño).');
        if ($f['size'] > ($CFG['max_upload_mb'] ?? 10) * 1048576) fail('El archivo supera ' . ($CFG['max_upload_mb'] ?? 10) . ' MB.');
        $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, EXT_OK, true)) fail('Tipo de archivo no permitido.');
        $dir = __DIR__ . '/uploads';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $nombre = bin2hex(random_bytes(16)) . '.' . $ext;
        if (!move_uploaded_file($f['tmp_name'], "$dir/$nombre")) fail('No se pudo guardar el archivo.', 500);
        $orig = mb_substr(basename($f['name']), 0, 200);
        $prev = one('SELECT * FROM entregas WHERE actividad_id = ? AND alumno_id = ?', [$act['id'], $yo]);
        if ($prev) {
            @unlink("$dir/" . basename($prev['archivo']));
            q('UPDATE entregas SET archivo = ?, nombre_original = ?, fecha = ? WHERE id = ?', [$nombre, $orig, ahora(), $prev['id']]);
        } else {
            q('INSERT INTO entregas (actividad_id, alumno_id, archivo, nombre_original, fecha) VALUES (?, ?, ?, ?, ?)', [$act['id'], $yo, $nombre, $orig, ahora()]);
        }
        bit("Entregó «{$act['titulo']}»");
        enviar_correo(usuario((int)$act['docente_id'])['correo'], "Nueva entrega de {$me['nombre']}: {$act['titulo']}");
        out(['ok' => true]);

    case 'proy_alta':
        $t = s('t', 150); $m = s('m', 200);
        q('INSERT INTO proyectos (alumno_id, titulo, integrantes) VALUES (?, ?, ?)', [$yo, $t, $m]);
        bit("Creó el proyecto «{$t}»");
        out(['ok' => true]);

    case 'proy_estado':
        $p = one('SELECT * FROM proyectos WHERE id = ? AND alumno_id = ?', [id_(), $yo]) ?? fail('Proyecto no encontrado.', 404);
        $e = en(s('estado', 20), ['En desarrollo', 'Terminado']);
        q('UPDATE proyectos SET estado = ? WHERE id = ?', [$e, $p['id']]);
        bit("Cambió el estado del proyecto «{$p['titulo']}» a $e");
        out(['ok' => true]);

    case 'tut_agendar':
        $tu = usuario(id_('tutor'));
        if ((int)$tu['id'] === $yo) fail('No puedes agendar contigo mismo.');
        if (!$tu['activo']) fail('Ese tutor no está disponible.');
        $slot = slot_ok(s('slot', 5));
        $tema = s('tema', 200);
        if ($tu['rol'] === 'alum' && !$tu['tutor_tema']) fail('Ese compañero no ofrece tutorías.');
        if (!in_array($tu['rol'], ['doc', 'alum'], true)) fail('Ese usuario no imparte tutorías.');
        if (!val('SELECT COUNT(*) FROM disponibilidad WHERE usuario_id = ? AND slot = ?', [$tu['id'], $slot])) fail('Ese horario ya no está disponible.');
        if ($tu['rol'] === 'doc' && val('SELECT COUNT(*) FROM horarios WHERE docente_id = ? AND slot = ?', [$tu['id'], $slot])) fail('El docente tiene clase en ese horario.');
        if (val("SELECT COUNT(*) FROM tutorias WHERE tutor_id = ? AND slot = ? AND estado = 'Solicitada'", [$tu['id'], $slot])) fail('Ese horario ya fue apartado.');
        q('INSERT INTO tutorias (tutor_id, alumno_id, slot, tema) VALUES (?, ?, ?, ?)', [$tu['id'], $yo, $slot, $tema]);
        bit("Agendó tutoría con {$tu['nombre']} (" . slot_txt($slot) . ')');
        enviar_correo($tu['correo'], "Nueva solicitud de asesoría de {$me['nombre']}: " . slot_txt($slot));
        out(['ok' => true]);

    case 'pagar':
        $items = $in['items'] ?? [];
        if (!is_array($items) || !$items) fail('Tu carrito está vacío.');
        $hora = en(s('hora', 5), HORAS);
        $cant = [];
        foreach ($items as $it) {
            $pid = (int)($it['pid'] ?? 0); $c = (int)($it['q'] ?? 0);
            if ($pid < 1 || $c < 1 || $c > 99) fail('Cantidad no válida.');
            $cant[$pid] = ($cant[$pid] ?? 0) + $c;
        }
        $pdo = db();
        $pdo->beginTransaction();
        $al = one('SELECT * FROM usuarios WHERE id = ?' . bloqueo(), [$yo]);
        $porTienda = []; $total = 0.0;
        foreach ($cant as $pid => $c) {
            $p = one('SELECT p.*, t.estado, t.dueno_id FROM productos p JOIN tiendas t ON t.id = p.tienda_id WHERE p.id = ?' . bloqueo(), [$pid]);
            if (!$p || $p['estado'] !== 'Activa') fail('Un producto de tu carrito ya no está disponible.');
            if ((int)$p['dueno_id'] === $yo) fail('No puedes comprar en tu propia tienda.');
            if ((int)$p['stock'] < $c) fail("No hay suficientes existencias de {$p['nombre']}.");
            $porTienda[$p['tienda_id']][] = [$p, $c];
            $total += (float)$p['precio'] * $c;
        }
        $total = round($total, 2);
        if ($total > (float)$al['saldo']) fail('Saldo insuficiente: pide una recarga a Administración.');
        $avisos = [];
        foreach ($porTienda as $tid => $lista) {
            $sub = 0.0;
            foreach ($lista as [$p, $c]) $sub += (float)$p['precio'] * $c;
            q('INSERT INTO pedidos (alumno_id, tienda_id, total, hora) VALUES (?, ?, ?, ?)', [$yo, $tid, round($sub, 2), $hora]);
            $pedido = (int)$pdo->lastInsertId();
            foreach ($lista as [$p, $c]) {
                q('INSERT INTO pedido_items (pedido_id, producto, precio, cantidad) VALUES (?, ?, ?, ?)', [$pedido, $p['nombre'], $p['precio'], $c]);
                q('UPDATE productos SET stock = stock - ? WHERE id = ?', [$c, $p['id']]);
            }
            $avisos[] = [usuario((int)$lista[0][0]['dueno_id'])['correo'], "Nuevo pedido P-$pedido para las $hora"];
        }
        q('UPDATE usuarios SET saldo = saldo - ? WHERE id = ?', [$total, $yo]);
        $pdo->commit();
        foreach ($avisos as [$para, $asunto]) enviar_correo($para, $asunto);
        enviar_correo($al['correo'], 'Confirmación de pago: $' . number_format($total, 2) . ", recoge a las $hora");
        bit('Pagó un pedido por $' . number_format($total, 2));
        out(['ok' => true]);

    case 'tienda_solicitar':
        if (val("SELECT COUNT(*) FROM tiendas WHERE dueno_id = ? AND estado IN ('Pendiente','Activa')", [$yo])) fail('Ya tienes una tienda activa o en revisión.');
        $n = s('n', 100); $d = s('d', 1000); $p = s('p', 100); $pr = round(num('pr', 0.5, 100000), 2); $st = (int)num('st', 0, 100000);
        q('INSERT INTO tiendas (dueno_id, nombre, descripcion) VALUES (?, ?, ?)', [$yo, $n, $d]);
        q('INSERT INTO productos (tienda_id, nombre, precio, stock) VALUES (?, ?, ?, ?)', [(int)db()->lastInsertId(), $p, $pr, $st]);
        bit("Solicitó abrir la tienda «{$n}»");
        correo_rol('admin', "Nueva solicitud de tienda: $n");
        out(['ok' => true]);

    case 'prod_alta':
        $t = one("SELECT * FROM tiendas WHERE dueno_id = ? AND estado = 'Activa' ORDER BY id DESC LIMIT 1", [$yo]) ?? fail('No tienes una tienda activa.');
        $n = s('n', 100); $p = round(num('p', 0.5, 100000), 2); $st = (int)num('st', 0, 100000);
        q('INSERT INTO productos (tienda_id, nombre, precio, stock) VALUES (?, ?, ?, ?)', [$t['id'], $n, $p, $st]);
        bit("Agregó el producto «{$n}» a «{$t['nombre']}»");
        out(['ok' => true]);

    case 'prod_editar':
        $p = one('SELECT p.* FROM productos p JOIN tiendas t ON t.id = p.tienda_id WHERE p.id = ? AND t.dueno_id = ?', [id_(), $yo]) ?? fail('Producto no encontrado.', 404);
        $campo = en(s('campo', 10), ['precio', 'stock']);
        $v = $campo === 'precio' ? round(num('valor', 0.5, 100000), 2) : (int)num('valor', 0, 100000);
        q("UPDATE productos SET $campo = ? WHERE id = ?", [$v, $p['id']]);
        bit("Actualizó $campo de «{$p['nombre']}»");
        out(['ok' => true]);

    case 'pedido_entregar':
        $p = one("SELECT p.* FROM pedidos p JOIN tiendas t ON t.id = p.tienda_id WHERE p.id = ? AND t.dueno_id = ? AND p.estado = 'Por recoger'", [id_(), $yo])
            ?? fail('Pedido no encontrado.', 404);
        q("UPDATE pedidos SET estado = 'Entregado' WHERE id = ?", [$p['id']]);
        bit("Entregó el pedido P-{$p['id']}");
        enviar_correo(usuario((int)$p['alumno_id'])['correo'], "Tu pedido P-{$p['id']} fue entregado");
        out(['ok' => true]);
    }
    fail('Acción no implementada.', 501);

} catch (PDOException $e) {
    error_log('Campus Conecta BD: ' . $e->getMessage());
    if (db_conectada() && db()->inTransaction()) db()->rollBack();
    $msg = $e->getMessage();
    if ((string)$e->getCode() === '23000') fail('Ese registro ya existe o se empalma con otro.', 409);
    if (str_contains($msg, "doesn't exist") || str_contains($msg, 'no such table')) fail('Faltan tablas en la base de datos. Importa el archivo de estructura.', 500);
    if (str_contains($msg, 'SQLSTATE[HY000] [') || str_contains($msg, 'unable to open database')) {
        fail(es_mysql() ? 'No se pudo conectar a MySQL. Revisa config.php y que MySQL esté encendido.' : 'No se pudo abrir la base de datos SQLite. Revisa que la carpeta data/ tenga permisos de escritura.', 500);
    }
    fail('Error en la base de datos.', 500);
} catch (RuntimeException $e) {
    if ($e->getMessage() === 'SQLITE_EXT') fail('PHP no tiene activada la extensión pdo_sqlite. Inicia la página con la tarea de VS Code (iniciar.ps1) o activa extension=pdo_sqlite en php.ini.', 500);
    error_log('Campus Conecta: ' . $e->getMessage());
    fail('Error interno del servidor.', 500);
} catch (Throwable $e) {
    error_log('Campus Conecta: ' . $e->getMessage());
    fail('Error interno del servidor.', 500);
}

function db_conectada(): bool
{
    try { db(); return true; } catch (Throwable) { return false; }
}

// ---------- datos visibles según el rol ----------
function estado(array $me): array
{
    $r = $me['rol'];
    $id = (int)$me['id'];
    $staff = in_array($r, ['coord', 'vinc', 'admin'], true);
    $str = fn($v) => $v === null ? null : (string)$v;

    $disp = [];
    foreach (all('SELECT usuario_id, slot FROM disponibilidad') as $d) $disp[$d['usuario_id']][] = $d['slot'];

    $S = [
        'user'  => ['id' => (string)$id, 'n' => $me['nombre'], 'mail' => $me['correo'], 'rol' => $r],
        'me'    => ['disp' => $disp[$id] ?? [], 'tema' => (string)($me['tutor_tema'] ?? ''), 'gr' => (string)($me['grupo'] ?? '')],
        'setup' => false, 'users' => [], 'doc' => [], 'al' => [], 'pares' => [], 'pub' => [],
    ];
    foreach (all('SELECT * FROM usuarios ORDER BY nombre') as $u) {
        $uid = (string)$u['id'];
        $self = (int)$u['id'] === $id;
        if ($u['rol'] === 'doc') {
            if (!$u['activo']) continue;
            $S['doc'][] = ['id' => $uid, 'n' => $u['nombre'], 'mail' => ($staff || $self) ? $u['correo'] : '', 'cuota' => (int)$u['cuota'],
                'hechas' => (float)$u['tut_horas'], 'disp' => $disp[$u['id']] ?? []];
            $S['pub'][$uid] = (bool)$u['horario_pub'];
        } elseif ($u['rol'] === 'alum') {
            if (!$u['activo']) continue;
            $S['al'][] = ($staff || $r === 'doc' || $self)
                ? ['id' => $uid, 'n' => $u['nombre'], 'mat' => (string)$u['matricula'], 'mail' => $u['correo'], 'gr' => (string)($u['grupo'] ?? ''),
                   'saldo' => (float)$u['saldo'], 'ss' => (int)$u['ss_horas'], 'meta' => (int)$u['ss_meta'], 'pend' => (int)$u['ss_pendiente'], 'tit' => $u['titulacion']]
                : ['id' => $uid, 'n' => $u['nombre']];
            if ($u['tutor_tema']) $S['pares'][] = ['id' => $uid, 'n' => $u['nombre'], 'tema' => $u['tutor_tema'], 'slots' => $disp[$u['id']] ?? []];
        } elseif ($r === 'coord') {
            $S['users'][] = ['id' => $uid, 'n' => $u['nombre'], 'mail' => $u['correo'], 'rol' => $u['rol'], 'activo' => (bool)$u['activo']];
        }
    }

    $S['cat'] = array_map(fn($c) => ['id' => (string)$c['id'], 'tipo' => $c['tipo'], 'n' => $c['nombre']], all('SELECT * FROM catalogos ORDER BY nombre'));
    $S['hor'] = array_map(fn($h) => ['id' => (string)$h['id'], 'doc' => (string)$h['docente_id'], 'slot' => $h['slot'], 'mat' => $h['materia'], 'aula' => $h['aula'], 'gr' => $h['grupo']],
        all('SELECT * FROM horarios'));

    $ts = $staff ? all('SELECT * FROM tiendas ORDER BY id') : all("SELECT * FROM tiendas WHERE estado = 'Activa' OR dueno_id = ? ORDER BY id", [$id]);
    $prods = [];
    foreach (all('SELECT * FROM productos ORDER BY id') as $p) $prods[$p['tienda_id']][] = ['id' => (string)$p['id'], 'n' => $p['nombre'], 'p' => (float)$p['precio'], 'st' => (int)$p['stock']];
    $S['tiendas'] = array_map(fn($t) => ['id' => (string)$t['id'], 'n' => $t['nombre'], 'due' => (string)$t['dueno_id'], 'desc' => $t['descripcion'],
        'estado' => $t['estado'], 'prods' => $prods[$t['id']] ?? []], $ts);

    $ps = in_array($r, ['coord', 'admin'], true) ? all('SELECT * FROM pedidos ORDER BY id DESC')
        : ($r === 'alum' ? all('SELECT p.* FROM pedidos p JOIN tiendas t ON t.id = p.tienda_id WHERE p.alumno_id = ? OR t.dueno_id = ? ORDER BY p.id DESC', [$id, $id]) : []);
    $items = [];
    if ($ps) {
        $ids = implode(',', array_map(fn($p) => (int)$p['id'], $ps));
        foreach (all("SELECT * FROM pedido_items WHERE pedido_id IN ($ids)") as $i) $items[$i['pedido_id']][] = ['n' => $i['producto'], 'p' => (float)$i['precio'], 'q' => (int)$i['cantidad']];
    }
    $S['ped'] = array_map(fn($p) => ['id' => 'P-' . $p['id'], 'pid' => (string)$p['id'], 'al' => (string)$p['alumno_id'], 'tienda' => (string)$p['tienda_id'],
        'items' => $items[$p['id']] ?? [], 'total' => (float)$p['total'], 'hora' => $p['hora'], 'estado' => $p['estado']], $ps);

    $acts = $r === 'doc' ? all('SELECT * FROM actividades WHERE docente_id = ? ORDER BY limite', [$id]) : all('SELECT * FROM actividades ORDER BY limite');
    $ent = []; $files = [];
    foreach (all('SELECT id, actividad_id, alumno_id, nombre_original, fecha FROM entregas') as $e) {
        $own = (int)$e['alumno_id'] === $id;
        if ($r === 'doc' || $staff || $own) $ent[$e['actividad_id']][] = (string)$e['alumno_id'];
        if ($r === 'doc' || $own) $files[$e['actividad_id']][] = ['id' => (string)$e['id'], 'al' => (string)$e['alumno_id'], 'n' => $e['nombre_original'], 'f' => fmt($e['fecha'])];
    }
    $S['act'] = array_map(fn($k) => ['id' => (string)$k['id'], 't' => $k['titulo'], 'mat' => $k['materia'], 'doc' => (string)$k['docente_id'], 'lim' => $k['limite'],
        'rub' => $k['rubrica'], 'ent' => $ent[$k['id']] ?? [], 'files' => $files[$k['id']] ?? []], $acts);

    $notas = $r === 'doc' ? all('SELECT * FROM calificaciones WHERE docente_id = ?', [$id]) : ($r === 'alum' ? all('SELECT * FROM calificaciones WHERE alumno_id = ?', [$id]) : []);
    $S['notas'] = array_map(fn($n) => ['ref' => $n['ref'], 'doc' => (string)$n['docente_id'], 'al' => (string)$n['alumno_id'], 'nota' => (float)$n['nota']], $notas);

    $pr = $r === 'alum' ? all('SELECT * FROM proyectos WHERE alumno_id = ? ORDER BY id', [$id]) : ($r === 'coord' ? all('SELECT * FROM proyectos ORDER BY id') : []);
    $S['proy'] = array_map(fn($p) => ['id' => (string)$p['id'], 't' => $p['titulo'], 'm' => $p['integrantes'], 'estado' => $p['estado']], $pr);

    $tq = in_array($r, ['coord', 'vinc'], true) ? all('SELECT * FROM tutorias ORDER BY id DESC') : all('SELECT * FROM tutorias WHERE tutor_id = ? OR alumno_id = ? ORDER BY id DESC', [$id, $id]);
    $S['tut'] = array_map(fn($t) => ['id' => (string)$t['id'], 'tutor' => (string)$t['tutor_id'], 'al' => (string)$t['alumno_id'], 'slot' => $t['slot'], 'tema' => $t['tema'], 'estado' => $t['estado']], $tq);
    $S['ocup'] = $r === 'alum' ? array_map(fn($o) => ['tutor' => (string)$o['tutor_id'], 'slot' => $o['slot']], all("SELECT tutor_id, slot FROM tutorias WHERE estado = 'Solicitada'")) : [];

    $S['conv'] = array_map(fn($c) => ['id' => (string)$c['id'], 't' => $c['titulo'], 'tipo' => $c['tipo'], 'cierre' => $c['cierre'], 'estado' => $c['estado']], all('SELECT * FROM convocatorias ORDER BY cierre'));
    $S['ev'] = array_map(fn($e) => ['id' => (string)$e['id'], 'f' => $e['fecha'], 't' => $e['titulo'], 'tipo' => $e['tipo']], all('SELECT * FROM eventos ORDER BY fecha'));
    $S['avisos'] = array_map(fn($v) => ['id' => (string)$v['id'], 't' => $v['titulo'], 'd' => $v['descripcion'], 'tipo' => $v['tipo'], 'f' => $v['fecha']], all('SELECT * FROM avisos ORDER BY fecha'));
    $S['fondos'] = in_array($r, ['coord', 'admin'], true)
        ? array_map(fn($f) => ['id' => (string)$f['id'], 'f' => $f['fecha'], 'c' => $f['concepto'], 'tipo' => $f['tipo'], 'm' => (float)$f['monto']], all('SELECT * FROM fondos ORDER BY fecha, id'))
        : [];
    $S['log'] = $r === 'coord'
        ? array_map(fn($l) => ['t' => fmt($l['fecha']), 'u' => $l['nombre'], 'rol' => $l['rol'], 'a' => $l['accion']],
            all('SELECT nombre, rol, accion, fecha FROM bitacora ORDER BY id DESC LIMIT 300'))
        : [];
    $mq = $r === 'coord'
        ? all('SELECT para, asunto, enviado, fecha FROM correos ORDER BY id DESC LIMIT 100')
        : all('SELECT para, asunto, enviado, fecha FROM correos WHERE para = ? ORDER BY id DESC LIMIT 50', [$me['correo']]);
    $S['mails'] = array_map(fn($m) => ['to' => $m['para'], 's' => $m['asunto'], 't' => fmt($m['fecha']), 'ok' => (bool)$m['enviado']], $mq);
    return $S;
}
