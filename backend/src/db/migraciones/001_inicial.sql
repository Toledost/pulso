CREATE TABLE IF NOT EXISTS usuarios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre        TEXT    NOT NULL,
  usuario       TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  rol           TEXT    NOT NULL CHECK(rol IN ('superadmin','admin','secretaria','medico')),
  debe_cambiar_pin INTEGER NOT NULL DEFAULT 0,
  login_activo  INTEGER NOT NULL DEFAULT 1,
  activo        INTEGER NOT NULL DEFAULT 1,
  creado_en     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')),
  actualizado_en TEXT   NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_en  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS especialidades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre      TEXT    NOT NULL UNIQUE,
  descripcion TEXT,
  activa      INTEGER NOT NULL DEFAULT 1,
  creado_en   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS medicos (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id      INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  nombre_completo TEXT    NOT NULL,
  matricula       TEXT    NOT NULL UNIQUE,
  telefono        TEXT,
  email           TEXT,
  activo          INTEGER NOT NULL DEFAULT 1,
  creado_en       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')),
  actualizado_en  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS medico_especialidades (
  medico_id       INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  especialidad_id INTEGER NOT NULL REFERENCES especialidades(id) ON DELETE CASCADE,
  PRIMARY KEY (medico_id, especialidad_id)
);

CREATE TABLE IF NOT EXISTS pacientes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre_completo   TEXT    NOT NULL,
  dni               TEXT    NOT NULL UNIQUE,
  fecha_nacimiento  TEXT,
  telefono_whatsapp TEXT,
  obra_social       TEXT,
  num_afiliado      TEXT,
  tipo_atencion     TEXT    NOT NULL DEFAULT 'consulta' CHECK(tipo_atencion IN ('consulta','estudio')),
  notas             TEXT,
  creado_en         TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')),
  actualizado_en    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS agendas (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  medico_id       INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  especialidad_id INTEGER NOT NULL REFERENCES especialidades(id),
  dia_semana      INTEGER NOT NULL CHECK(dia_semana BETWEEN 0 AND 6),
  hora_inicio     TEXT    NOT NULL,
  hora_fin        TEXT    NOT NULL,
  duracion_turno  INTEGER NOT NULL DEFAULT 20,
  activa          INTEGER NOT NULL DEFAULT 1,
  vigencia_desde  TEXT,
  vigencia_hasta  TEXT,
  creado_en       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')),
  actualizado_en  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS slots (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  agenda_id   INTEGER NOT NULL REFERENCES agendas(id) ON DELETE CASCADE,
  fecha       TEXT    NOT NULL,
  hora_inicio TEXT    NOT NULL,
  hora_fin    TEXT    NOT NULL,
  disponible  INTEGER NOT NULL DEFAULT 1,
  UNIQUE(agenda_id, fecha, hora_inicio)
);

CREATE INDEX IF NOT EXISTS idx_slots_agenda_fecha ON slots(agenda_id, fecha);
CREATE INDEX IF NOT EXISTS idx_slots_disponible   ON slots(disponible, fecha);

CREATE TABLE IF NOT EXISTS turnos (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_id         INTEGER NOT NULL UNIQUE REFERENCES slots(id),
  paciente_id     INTEGER NOT NULL REFERENCES pacientes(id),
  medico_id       INTEGER NOT NULL REFERENCES medicos(id),
  especialidad_id INTEGER NOT NULL REFERENCES especialidades(id),
  estado          TEXT    NOT NULL DEFAULT 'pendiente'
                    CHECK(estado IN ('pendiente','confirmado','cancelado','ausente','atendido')),
  motivo_consulta TEXT,
  notas_secretaria TEXT,
  creado_por_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')),
  actualizado_en  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_turnos_paciente ON turnos(paciente_id);
CREATE INDEX IF NOT EXISTS idx_turnos_medico   ON turnos(medico_id);
CREATE INDEX IF NOT EXISTS idx_turnos_estado   ON turnos(estado);

CREATE TABLE IF NOT EXISTS wa_mensajes (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  turno_id           INTEGER REFERENCES turnos(id) ON DELETE SET NULL,
  paciente_id        INTEGER REFERENCES pacientes(id) ON DELETE SET NULL,
  telefono           TEXT    NOT NULL,
  direccion          TEXT    NOT NULL CHECK(direccion IN ('saliente','entrante')),
  cuerpo             TEXT    NOT NULL,
  estado             TEXT    NOT NULL DEFAULT 'enviado'
                       CHECK(estado IN ('enviado','entregado','leido','fallido')),
  mensaje_id_externo TEXT,
  creado_en          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS auditoria (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  accion     TEXT    NOT NULL,
  tabla      TEXT,
  registro_id INTEGER,
  detalle    TEXT,
  creado_en  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
);
