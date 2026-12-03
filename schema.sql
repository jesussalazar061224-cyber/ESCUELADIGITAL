-- Campus Conecta · estructura de la base de datos (MySQL 8 / MariaDB 10.4+)
-- 1) Crea una base de datos vacía (por ejemplo: campus_conecta) con cotejamiento utf8mb4_unicode_ci.
-- 2) Selecciónala en phpMyAdmin e importa este archivo.
-- El sistema inicia sin registros: la primera cuenta que se registre será la de Coordinación.

SET NAMES utf8mb4;

CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('coord','vinc','admin','doc','alum') NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  matricula VARCHAR(30) NULL UNIQUE,
  grupo VARCHAR(40) NULL,
  saldo DECIMAL(10,2) NOT NULL DEFAULT 0,
  ss_horas INT NOT NULL DEFAULT 0,
  ss_meta INT NOT NULL DEFAULT 480,
  ss_pendiente INT NOT NULL DEFAULT 0,
  titulacion VARCHAR(40) NOT NULL DEFAULT 'Sin iniciar',
  cuota INT NOT NULL DEFAULT 0,
  tut_horas DECIMAL(6,1) NOT NULL DEFAULT 0,
  tutor_tema VARCHAR(120) NULL,
  horario_pub TINYINT(1) NOT NULL DEFAULT 0,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE disponibilidad (
  usuario_id INT UNSIGNED NOT NULL,
  slot VARCHAR(5) NOT NULL,
  PRIMARY KEY (usuario_id, slot),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE catalogos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo ENUM('materia','aula','grupo') NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  UNIQUE KEY u_cat (tipo, nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE horarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  docente_id INT UNSIGNED NOT NULL,
  slot VARCHAR(5) NOT NULL,
  materia VARCHAR(80) NOT NULL,
  aula VARCHAR(80) NOT NULL,
  grupo VARCHAR(40) NOT NULL,
  UNIQUE KEY u_docente (docente_id, slot),
  UNIQUE KEY u_aula (slot, aula),
  UNIQUE KEY u_grupo (slot, grupo),
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tiendas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  dueno_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT NOT NULL,
  estado ENUM('Pendiente','Activa','Rechazada') NOT NULL DEFAULT 'Pendiente',
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (dueno_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE productos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tienda_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pedidos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT UNSIGNED NOT NULL,
  tienda_id INT UNSIGNED NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  hora VARCHAR(5) NOT NULL,
  estado ENUM('Por recoger','Entregado') NOT NULL DEFAULT 'Por recoger',
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pedido_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT UNSIGNED NOT NULL,
  producto VARCHAR(100) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  cantidad INT NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE actividades (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  docente_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  materia VARCHAR(80) NOT NULL,
  limite DATE NOT NULL,
  rubrica VARCHAR(255) NOT NULL,
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE entregas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actividad_id INT UNSIGNED NOT NULL,
  alumno_id INT UNSIGNED NOT NULL,
  archivo VARCHAR(80) NOT NULL,
  nombre_original VARCHAR(200) NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY u_entrega (actividad_id, alumno_id),
  FOREIGN KEY (actividad_id) REFERENCES actividades(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE calificaciones (
  ref VARCHAR(12) NOT NULL,
  docente_id INT UNSIGNED NOT NULL,
  alumno_id INT UNSIGNED NOT NULL,
  nota DECIMAL(4,1) NOT NULL,
  actualizada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (ref, docente_id, alumno_id),
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE proyectos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  integrantes VARCHAR(200) NOT NULL,
  estado ENUM('En desarrollo','Terminado') NOT NULL DEFAULT 'En desarrollo',
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tutorias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tutor_id INT UNSIGNED NOT NULL,
  alumno_id INT UNSIGNED NOT NULL,
  slot VARCHAR(5) NOT NULL,
  tema VARCHAR(200) NOT NULL,
  estado ENUM('Solicitada','Validada') NOT NULL DEFAULT 'Solicitada',
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tutor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE convocatorias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  tipo VARCHAR(40) NOT NULL,
  cierre DATE NOT NULL,
  estado ENUM('Abierta','Cerrada') NOT NULL DEFAULT 'Abierta',
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE eventos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fecha DATE NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  tipo VARCHAR(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE avisos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NOT NULL,
  tipo VARCHAR(40) NOT NULL,
  fecha DATE NOT NULL,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE fondos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fecha DATE NOT NULL,
  concepto VARCHAR(150) NOT NULL,
  tipo ENUM('Ingreso','Egreso') NOT NULL,
  monto DECIMAL(12,2) NOT NULL,
  usuario_id INT UNSIGNED NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE bitacora (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id INT UNSIGNED NULL,
  nombre VARCHAR(120) NOT NULL,
  rol VARCHAR(10) NOT NULL,
  accion VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE correos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  para VARCHAR(160) NOT NULL,
  asunto VARCHAR(255) NOT NULL,
  enviado TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
