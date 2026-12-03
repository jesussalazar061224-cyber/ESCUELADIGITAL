# Campus Conecta

Plataforma web escolar con inicio de sesión único, registro de usuarios y base de datos MySQL.
Cada usuario ve solo los menús de su rol: **Coordinador, Vinculación, Administración, Docente y Alumno**.

- **Frontend:** HTML5, CSS3 y JavaScript (ES6 + Fetch API)
- **Backend:** PHP 8.2+, sesiones y control de acceso por rol en el servidor
- **Base de datos:** SQLite para trabajar en VS Code, o MySQL / MariaDB para el hosting. Las dos usan PDO con consultas preparadas.
- **Correos:** PHPMailer por SMTP (opcional). Mientras no esté configurado, cada correo queda registrado en la tabla `correos`.

## Usarlo en Visual Studio Code (recomendado)

Así no necesitas instalar XAMPP ni MySQL: la base de datos es **SQLite**, un solo archivo (`data/campus.sqlite`) que se crea solo la primera vez que abres la página.

**Solo la primera vez:**

1. Instala PHP. Abre una terminal (PowerShell) y escribe:
   ```
   winget install PHP.PHP.8.3
   ```
   Si ya tienes XAMPP no hace falta, porque el proyecto usa su PHP (`C:\xampp\php`).
2. Cierra y vuelve a abrir VS Code para que reconozca PHP.
3. Abre la carpeta del proyecto en VS Code (**Archivo → Abrir carpeta**).
4. VS Code te sugerirá instalar las extensiones recomendadas. Acepta: **SQLite Viewer** sirve para ver las tablas de la base de datos dentro de VS Code.

**Cada vez que quieras usar la página:**

1. Presiona **Ctrl + Shift + B**. Otra forma: **Terminal → Ejecutar tarea → Iniciar Campus Conecta**.
2. Se abre el navegador en `http://localhost:8000`.
3. Para detener el servidor, presiona **Ctrl + C** en la terminal de VS Code.

**Para ver la base de datos:** en el explorador de VS Code abre `data/campus.sqlite`. SQLite Viewer muestra todas las tablas (`usuarios`, `horarios`, `pedidos`, etc.) con los datos guardados.

**Para empezar de cero:** detén el servidor y borra `data/campus.sqlite`. Se creará otra base vacía.

> No abras `index.html` con doble clic: la página necesita que PHP esté corriendo.

## Cómo arranca el sistema

La base de datos empieza **vacía**, sin usuarios ni datos de ejemplo.

1. La **primera persona** que abra la página verá la pantalla *Configuración inicial*. Con ella crea la cuenta de **Coordinación**.
2. Coordinación da de alta las cuentas de **Vinculación** y **Administración**.
3. Vinculación registra a los **docentes**, cada uno con su cuota de tutorías. También puede registrar alumnos.
4. Los **alumnos** pueden crear su propia cuenta desde *Crea tu cuenta*, en la pantalla de acceso.
5. Administración captura **materias, aulas y grupos** en *Generador de horarios → Catálogos*.

Todo lo que se hace queda guardado en MySQL: usuarios, horarios, tareas, archivos entregados, calificaciones, tutorías, tiendas, pedidos, fondos, avisos y la bitácora de auditoría.

## Alternativa: XAMPP con MySQL

1. Copia la carpeta del proyecto a `C:\xampp\htdocs\campus-conecta`.
2. En el panel de XAMPP enciende **Apache** y **MySQL**.
3. Abre `http://localhost/phpmyadmin`:
   - Pestaña **Bases de datos**: crea `campus_conecta` con cotejamiento `utf8mb4_unicode_ci`.
   - Selecciónala, entra a **Importar** y sube `schema.sql`.
4. Crea `config.local.php` con este contenido:
   ```php
   <?php return ['db' => ['driver' => 'mysql']];
   ```
   Con eso usa MySQL de XAMPP (usuario `root` sin contraseña).
5. Abre `http://localhost/campus-conecta/` y crea la cuenta de Coordinación.

> La página **no funciona** si abres `index.html` con doble clic ni en GitHub Pages: necesita un servidor con PHP y MySQL.

## Publicar en internet (hosting con cPanel, Hostinger, etc.)

En el hosting se recomienda MySQL.

1. En el panel del hosting crea una **base de datos MySQL** y un **usuario**, y asígnale todos los permisos.
2. En phpMyAdmin del hosting selecciona esa base e **importa** `schema.sql`.
3. Sube los archivos a `public_html/` por el administrador de archivos, FTP o Git.
4. Copia `config.local.example.php` como **`config.local.php`** y escribe ahí los datos reales de la base de datos (con `'driver' => 'mysql'`).
5. Activa el **SSL gratuito** (Let's Encrypt) para que la página cargue por `https://`.
6. Comprueba que la carpeta `uploads/` tenga permisos de escritura (755).

## Correos automáticos con PHPMailer (opcional)

1. Instala Composer y ejecuta `composer install` en la carpeta del proyecto. Se creará la carpeta `vendor/`.
2. En `config.local.php` pon `'enabled' => true` y los datos SMTP de Gmail (con contraseña de aplicación), Brevo o Resend.
3. Los correos se envían al publicar convocatorias, tareas, calificaciones, avisos, aprobar tiendas, hacer pedidos, etc.

## Subir el código a GitHub

```bash
git init
git add .
git commit -m "Campus Conecta con base de datos"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/campus-conecta.git
git push -u origin main
```

El `.gitignore` evita que se suban a GitHub `config.local.php` (tus contraseñas), la base de datos (`data/`), `vendor/` y los archivos entregados por los alumnos (`uploads/`).

## Estructura

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `styles.css`, `app.js` | Interfaz (pantallas, formularios, menús por rol) |
| `api.php` | Todas las acciones del sistema y la validación de permisos por rol |
| `db.php` | Conexión PDO (SQLite o MySQL) |
| `mailer.php` | Envío y registro de correos |
| `config.php` | Configuración por defecto (SQLite) |
| `config.local.example.php` | Plantilla para la configuración del hosting |
| `schema.sql` | Estructura para MySQL (se importa en phpMyAdmin) |
| `schema.sqlite.sql` | Estructura para SQLite (se aplica sola) |
| `data/` | Aquí vive `campus.sqlite` (protegida, no se descarga) |
| `router.php`, `iniciar.ps1`, `.vscode/` | Arranque desde VS Code con el servidor de PHP |
| `uploads/` | Archivos de tareas, protegidos: solo se descargan con permiso |
| `.htaccess` | Bloquea el acceso directo a archivos internos |

## Seguridad incluida

- Contraseñas guardadas con `password_hash` (bcrypt), nunca en texto plano.
- Consultas preparadas con PDO para prevenir inyección SQL.
- Cada acción valida el rol en el servidor. Si alguien intenta una acción que no es de su perfil, recibe un error 403.
- Cada rol recibe solo los datos que le corresponden. Por ejemplo, un alumno no ve los fondos ni los datos de otros alumnos.
- Cookies de sesión `HttpOnly` y `SameSite`. La sesión se regenera al iniciar.
- Los archivos subidos se limitan por tipo y tamaño (10 MB) y no se pueden abrir con un enlace directo.
- El horario sin empalmes también se garantiza con índices únicos en la base de datos.
