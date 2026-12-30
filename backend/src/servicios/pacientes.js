import { ErrorApp } from '../utils/errores.js';
import { texto, id, opcion, fecha, telefono } from '../utils/validar.js';

export function buscar(db, q) {
  if (!q || q.trim().length < 2) return [];
  const like = `%${q.trim()}%`;
  return db.prepare(`SELECT id, nombre_completo, dni, obra_social, tipo_atencion, telefono_whatsapp
    FROM pacientes WHERE nombre_completo LIKE ? OR dni LIKE ? LIMIT 20`).all(like, like);
}

export function obtener(db, pId) {
  id(pId);
  const p = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(pId);
  if (!p) throw new ErrorApp(404, 'Paciente no encontrado');
  return p;
}

export function crear(db, datos) {
  const nombre_completo = texto(datos.nombre_completo, 'nombre completo');
  const dni = texto(datos.dni, 'DNI', { max: 15 });
  const obra_social = datos.obra_social ? texto(datos.obra_social, 'obra social', { max: 100, opcional: true }) : null;
  const tipo_atencion = opcion(datos.tipo_atencion ?? 'consulta', 'tipo de atención', ['consulta', 'estudio']);
  const fecha_nacimiento = datos.fecha_nacimiento ? fecha(datos.fecha_nacimiento, 'fecha de nacimiento') : null;
  const tel = datos.telefono_whatsapp ? telefono(datos.telefono_whatsapp, 'teléfono WhatsApp', { opcional: true }) : null;

  const dup = db.prepare('SELECT id FROM pacientes WHERE dni = ?').get(dni);
  if (dup) throw new ErrorApp(409, 'Ya existe un paciente con ese DNI', 'DNI_DUPLICADO');

  const r = db.prepare(`INSERT INTO pacientes (nombre_completo, dni, fecha_nacimiento, telefono_whatsapp, obra_social, num_afiliado, tipo_atencion, notas)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(nombre_completo, dni, fecha_nacimiento, tel, obra_social, datos.num_afiliado ?? null, tipo_atencion, datos.notas ?? null);
  return { id: r.lastInsertRowid };
}

export function actualizar(db, pId, datos) {
  id(pId);
  const p = db.prepare('SELECT id FROM pacientes WHERE id = ?').get(pId);
  if (!p) throw new ErrorApp(404, 'Paciente no encontrado');

  const nombre_completo = texto(datos.nombre_completo, 'nombre completo');
  const dni = texto(datos.dni, 'DNI', { max: 15 });
  const dup = db.prepare('SELECT id FROM pacientes WHERE dni = ? AND id != ?').get(dni, pId);
  if (dup) throw new ErrorApp(409, 'Ya existe un paciente con ese DNI', 'DNI_DUPLICADO');

  db.prepare(`UPDATE pacientes SET nombre_completo=?, dni=?, fecha_nacimiento=?, telefono_whatsapp=?,
    obra_social=?, num_afiliado=?, tipo_atencion=?, notas=?, actualizado_en=datetime('now','localtime') WHERE id=?`)
    .run(datos.nombre_completo, dni, datos.fecha_nacimiento ?? null, datos.telefono_whatsapp ?? null,
         datos.obra_social ?? null, datos.num_afiliado ?? null, datos.tipo_atencion ?? 'consulta', datos.notas ?? null, pId);
  return { ok: true };
}

export function historial(db, pId) {
  id(pId);
  return db.prepare(`SELECT t.*, s.fecha, s.hora_inicio, s.hora_fin, m.nombre_completo as medico, e.nombre as especialidad
    FROM turnos t JOIN slots s ON s.id = t.slot_id JOIN medicos m ON m.id = t.medico_id JOIN especialidades e ON e.id = t.especialidad_id
    WHERE t.paciente_id = ? ORDER BY s.fecha DESC, s.hora_inicio DESC LIMIT 50`).all(pId);
}
