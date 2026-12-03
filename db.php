<?php
declare(strict_types=1);

$CFG = require __DIR__ . '/config.php';
if (is_file(__DIR__ . '/config.local.php')) {
    $CFG = array_replace_recursive($CFG, require __DIR__ . '/config.local.php');
}
date_default_timezone_set($CFG['timezone'] ?? 'America/Mexico_City');

// Respaldo por si PHP no trae la extensión mbstring activada
if (!function_exists('mb_substr')) {
    function mb_substr(string $s, int $start, ?int $len = null): string
    {
        $c = preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return implode('', array_slice($c, $start, $len));
    }
    function mb_strtolower(string $s): string { return strtolower($s); }
    function mb_strtoupper(string $s): string { return strtoupper($s); }
}

function es_mysql(): bool
{
    global $CFG;
    return ($CFG['db']['driver'] ?? 'sqlite') === 'mysql';
}

function db(): PDO
{
    static $pdo = null;
    global $CFG;
    if ($pdo !== null) return $pdo;
    $c = $CFG['db'];
    $opts = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    if (es_mysql()) {
        $dsn = "mysql:host={$c['host']};port=" . ($c['port'] ?? 3306) . ";dbname={$c['name']};charset={$c['charset']}";
        $pdo = new PDO($dsn, $c['user'], $c['pass'], $opts);
        $pdo->exec("SET time_zone = '" . (new DateTime())->format('P') . "'");
        return $pdo;
    }
    // SQLite: la base de datos es un archivo y se crea sola la primera vez
    if (!extension_loaded('pdo_sqlite')) throw new RuntimeException('SQLITE_EXT');
    $file = $c['sqlite'];
    if (!is_dir(dirname($file))) mkdir(dirname($file), 0755, true);
    $pdo = new PDO('sqlite:' . $file, null, null, $opts);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 5000');
    if (!$pdo->query("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'usuarios'")->fetchColumn()) {
        $pdo->exec((string)file_get_contents(__DIR__ . '/schema.sqlite.sql'));
    }
    return $pdo;
}

/** Ejecuta una consulta preparada. */
function q(string $sql, array $p = []): PDOStatement
{
    $s = db()->prepare($sql);
    $s->execute($p);
    return $s;
}
function all(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function one(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r ?: null; }
function val(string $sql, array $p = []): mixed { return q($sql, $p)->fetchColumn(); }

function ahora(): string { return date('Y-m-d H:i:s'); }
function hoy(): string { return date('Y-m-d'); }
/** Bloqueo de filas dentro de una transacción (solo MySQL lo necesita). */
function bloqueo(): string { return es_mysql() ? ' FOR UPDATE' : ''; }
/** Fecha legible: 03/12/2026 10:23 */
function fmt(?string $f): string { return $f ? date('d/m/Y H:i', strtotime($f)) : ''; }
