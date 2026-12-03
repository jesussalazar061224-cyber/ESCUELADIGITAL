# Inicia Campus Conecta con el servidor integrado de PHP.
# La base de datos SQLite (data/campus.sqlite) se crea sola la primera vez.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$cmd = Get-Command php -ErrorAction SilentlyContinue
if ($cmd) { $php = $cmd.Source }
elseif (Test-Path 'C:\xampp\php\php.exe') { $php = 'C:\xampp\php\php.exe' }
else {
    Write-Host ''
    Write-Host 'No se encontró PHP en este equipo.' -ForegroundColor Yellow
    Write-Host 'Instálalo con este comando en una terminal y luego cierra y vuelve a abrir VS Code:'
    Write-Host '    winget install PHP.PHP.8.3' -ForegroundColor Cyan
    exit 1
}

# Si php es un acceso directo (winget), busca la carpeta real para cargar las extensiones
$item = Get-Item $php
if ($item.LinkType -and $item.Target) { $php = @($item.Target)[0] }
$ext = Join-Path (Split-Path $php) 'ext'

$opciones = @()
$modulos = (& $php -m) -join "`n"
foreach ($m in @('pdo_sqlite', 'mbstring')) {
    if ($modulos -notmatch "(?im)^$m\s*$") { $opciones += @('-d', "extension=$m") }
}
if ($opciones.Count -gt 0) { $opciones = @('-d', "extension_dir=$ext") + $opciones }

Write-Host ''
Write-Host 'Campus Conecta funcionando en http://localhost:8000' -ForegroundColor Green
Write-Host 'Para detenerlo presiona Ctrl + C en esta terminal.'
Write-Host ''
Start-Process 'http://localhost:8000'
& $php @opciones -S localhost:8000 router.php
