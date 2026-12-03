-- Campus Conecta · estructura para SQLite (se aplica sola la primera vez que se abre la página)

CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT CHECK (rol IN ('coord','vinc','admin','doc','alum')) NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  matricula TEXT NULL UNIQUE,
  grupo TEXT NULL,
  saldo REAL NOT NULL DEFAULT 0,
  ss_horas INT NOT NULL DEFAULT 0,
  ss_meta INT NOT NULL DEFAULT 480,
  ss_pendiente INT NOT NULL DEFAULT 0,
  titulacion TEXT NOT NULL DEFAULT 'Sin iniciar',
  cuota INT NOT NULL DEFAULT 0,
  tut_horas REAL NOT NULL DEFAULT 0,
  tutor_tema TEXT NULL,
  horario_pub INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE disponibilidad (
  usuario_id INTEGER NOT NULL,
  slot TEXT NOT NULL,
  PRIMARY KEY (usuario_id, slot),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE catalogos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT CHECK (tipo IN ('materia','aula','grupo')) NOT NULL,
  nombre TEXT NOT NULL,
  UNIQUE (tipo, nombre)
);

CREATE TABLE horarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  docente_id INTEGER NOT NULL,
  slot TEXT NOT NULL,
  materia TEXT NOT NULL,
  aula TEXT NOT NULL,
  grupo TEXT NOT NULL,
  UNIQUE (docente_id, slot),
  UNIQUE (slot, aula),
  UNIQUE (slot, grupo),
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE tiendas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dueno_id INTEGER NOT NULL,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  estado TEXT CHECK (estado IN ('Pendiente','Activa','Rechazada')) NOT NULL DEFAULT 'Pendiente',
  creada TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (dueno_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tienda_id INTEGER NOT NULL,
  nombre TEXT NOT NULL,
  precio REAL NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id) ON DELETE CASCADE
);

CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id INTEGER NOT NULL,
  tienda_id INTEGER NOT NULL,
  total REAL NOT NULL,
  hora TEXT NOT NULL,
  estado TEXT CHECK (estado IN ('Por recoger','Entregado')) NOT NULL DEFAULT 'Por recoger',
  creado TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id) ON DELETE CASCADE
);

CREATE TABLE pedido_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id INTEGER NOT NULL,
  producto TEXT NOT NULL,
  precio REAL NOT NULL,
  cantidad INT NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

CREATE TABLE actividades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  docente_id INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  materia TEXT NOT NULL,
  limite DATE NOT NULL,
  rubrica TEXT NOT NULL,
  creada TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE entregas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actividad_id INTEGER NOT NULL,
  alumno_id INTEGER NOT NULL,
  archivo TEXT NOT NULL,
  nombre_original TEXT NOT NULL,
  fecha TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (actividad_id, alumno_id),
  FOREIGN KEY (actividad_id) REFERENCES actividades(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE calificaciones (
  ref TEXT NOT NULL,
  docente_id INTEGER NOT NULL,
  alumno_id INTEGER NOT NULL,
  nota REAL NOT NULL,
  actualizada TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  PRIMARY KEY (ref, docente_id, alumno_id),
  FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE proyectos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  integrantes TEXT NOT NULL,
  estado TEXT CHECK (estado IN ('En desarrollo','Terminado')) NOT NULL DEFAULT 'En desarrollo',
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE tutorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tutor_id INTEGER NOT NULL,
  alumno_id INTEGER NOT NULL,
  slot TEXT NOT NULL,
  tema TEXT NOT NULL,
  estado TEXT CHECK (estado IN ('Solicitada','Validada')) NOT NULL DEFAULT 'Solicitada',
  creada TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (tutor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE convocatorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL,
  cierre DATE NOT NULL,
  estado TEXT CHECK (estado IN ('Abierta','Cerrada')) NOT NULL DEFAULT 'Abierta',
  creada TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha DATE NOT NULL,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL
);

CREATE TABLE avisos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  tipo TEXT NOT NULL,
  fecha DATE NOT NULL,
  creado TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE fondos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha DATE NOT NULL,
  concepto TEXT NOT NULL,
  tipo TEXT CHECK (tipo IN ('Ingreso','Egreso')) NOT NULL,
  monto REAL NOT NULL,
  usuario_id INTEGER NULL
);

CREATE TABLE bitacora (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  usuario_id INTEGER NULL,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL,
  accion TEXT NOT NULL
);

CREATE TABLE correos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  para TEXT NOT NULL,
  asunto TEXT NOT NULL,
  enviado INTEGER NOT NULL DEFAULT 0
);
