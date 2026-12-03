# Campus Conecta

Plataforma web escolar responsiva con inicio de sesión único y menús según el rol del usuario:
**Coordinador, Vinculación, Administración, Docente y Alumno**.

> Prototipo de interfaz (frontend) con datos ficticios. Los cambios viven en memoria y se reinician al recargar la página.

## Cuentas de prueba

Contraseña para todas: `demo123`

| Perfil | Correo |
|---|---|
| Coordinador | coordinacion@campus.test |
| Vinculación | vinculacion@campus.test |
| Administración | administracion@campus.test |
| Docente | docente@campus.test |
| Alumno | alumno@campus.test |

## Módulos

- **Coordinador:** dashboard global, gestión de administradores, auditoría y reportes, vista supervisora (solo lectura).
- **Vinculación:** gestión de usuarios, convocatorias y becas, calendario escolar, servicio social y titulación, control de tutorías.
- **Administración:** generador de horarios sin empalmes, aprobación de tiendas, control de fondos y saldo virtual, actividades internas.
- **Docente:** disponibilidad semanal, mi horario, actividades con rúbrica, calificaciones, tutorías con validación de horas.
- **Alumno:** avisos, horario y calendario, tareas y proyectos, tutorías, tienda escolar (comprador) y mi tienda (emprendedor), perfil.

Cada evento importante simula el envío de un correo (botón **Correos** en la barra superior).

## Publicar con GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `campus-conecta`).
2. Sube los archivos de esta carpeta (`index.html`, `README.md`, `.nojekyll`):
   ```bash
   git init
   git add .
   git commit -m "Primera versión de Campus Conecta"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/campus-conecta.git
   git push -u origin main
   ```
3. En el repositorio entra a **Settings → Pages**.
4. En **Source** elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`. Guarda.
5. En uno o dos minutos la página quedará en:
   `https://TU-USUARIO.github.io/campus-conecta/`

## Tecnologías

HTML5, CSS3 y JavaScript (ES6+) sin dependencias. Tipografías de Google Fonts (Outfit e Inter).

## Siguiente etapa

Backend en PHP 8.2 + PDO + MySQL/MariaDB, control de acceso por rol en el servidor y notificaciones reales con PHPMailer.
GitHub Pages solo sirve archivos estáticos, por lo que esa versión necesitará un hosting con PHP (cPanel o VPS).
