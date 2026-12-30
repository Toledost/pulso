import { ErrorApp } from '../utils/errores.js';
import { texto, id, telefono } from '../utils/validar.js';

export function listar(db) {
  const medicos = db.prepare(`SELECT m.*, GROUP_CONCAT(e.nombre, ', ') as especialidades_nombres
    FROM medicos m
    LEFT JOIN medico_especialidades me ON me.medico_id = m.id
    LEFT JOIN especialidades e ON e.id = me.especialidad_id
    WHERE m.activo = 1
    GROUP BY m.id ORDER BY m.nombre_completo`).all();
  const espIds = db.prepare(`SELECT medico_id, especialidad_id FROM medico_especialidades`).all();
  for (const m of medicos) {
    m.especialidad_ids = espIds.filter(r => r.medico_id === m.id).map(r => r.especialidad_id);
  }
  return medicos;
}

export function obtener(db, mId) {
  id(mId);
  const m = db.prepare('SELECT * FROM medicos WHERE id = ?').get(mId);
  if (!m) throw new ErrorApp(404, 'Médico no encontrado');
  m.especialidades = db.prepare(`
    SELECT e.id, e.nombre FROM especialidades e
    JOIN medico_especialidades me ON me.especialidad_id = e.id
    WHERE me.medico_id = ?`).all(mId);
  return m;
}

export function crear(db, datos) {
  const nombre_completo = texto(datos.nombre_completo, 'nombre completo');
  const matricula = texto(datos.matricula, 'matrícula', { max: 50 });
  const tel = datos.telefono ? telefono(datos.telefono, 'teléfono', { opcional: true }) : null;
  const email = datos.email ?? null;

  const dup = db.prepare('SELECT id FROM medicos WHERE matricula = ?').get(matricula);
  if (dup) throw new ErrorApp(409, 'Ya existe un médico con esa matrícula');

  const r = db.prepare('INSERT INTO medicos (nombre_completo, matricula, telefono, email) VALUES (?, ?, ?, ?)')
    .run(nombre_completo, matricula, tel, email);

  const mId = r.lastInsertRowid;
  if (Array.isArray(datos.especialidades)) {
    asignarEspecialidades(db, mId, datos.especialidades);
  }
  return { id: mId };
}

export function actualizar(db, mId, datos) {
  id(mId);
  const m = db.prepare('SELECT id FROM medicos WHERE id = ?').get(mId);
  if (!m) throw new ErrorApp(404, 'Médico no encontrado');

  const nombre_completo = texto(datos.nombre_completo, 'nombre completo');
  const matricula = texto(datos.matricula, 'matrícula', { max: 50 });
  const tel = datos.telefono ? telefono(datos.telefono, 'teléfono', { opcional: true }) : null;

  const dup = db.prepare('SELECT id FROM medicos WHERE matricula = ? AND id != ?').get(matricula, mId);
  if (dup) throw new ErrorApp(409, 'Ya existe un médico con esa matrícula');

  db.prepare('UPDATE medicos SET nombre_completo = ?, matricula = ?, telefono = ?, email = ?, actualizado_en = datetime(\'now\',\'localtime\') WHERE id = ?')
    .run(nombre_completo, matricula, tel, datos.email ?? null, mId);

  if (Array.isArray(datos.especialidades)) {
    asignarEspecialidades(db, mId, datos.especialidades);
  }
  return { ok: true };
}

function asignarEspecialidades(db, mId, especialidadIds) {
  db.transaction(() => {
    db.prepare('DELETE FROM medico_especialidades WHERE medico_id = ?').run(mId);
    for (const eId of especialidadIds) {
      db.prepare('INSERT INTO medico_especialidades (medico_id, especialidad_id) VALUES (?, ?)').run(mId, eId);
    }
  })();
}
