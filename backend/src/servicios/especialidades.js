import { ErrorApp } from '../utils/errores.js';
import { texto, id } from '../utils/validar.js';

export function listar(db) {
  return db.prepare('SELECT * FROM especialidades ORDER BY nombre').all();
}

export function crear(db, datos) {
  const nombre = texto(datos.nombre, 'nombre', { max: 100 });
  const descripcion = datos.descripcion ? texto(datos.descripcion, 'descripción', { max: 300, opcional: true }) : null;

  const existe = db.prepare('SELECT id FROM especialidades WHERE nombre = ?').get(nombre);
  if (existe) throw new ErrorApp(409, 'Ya existe una especialidad con ese nombre');

  const r = db.prepare('INSERT INTO especialidades (nombre, descripcion) VALUES (?, ?)').run(nombre, descripcion);
  return { id: r.lastInsertRowid };
}

export function actualizar(db, eId, datos) {
  id(eId);
  const nombre = texto(datos.nombre, 'nombre', { max: 100 });
  const descripcion = datos.descripcion ?? null;

  const e = db.prepare('SELECT id FROM especialidades WHERE id = ?').get(eId);
  if (!e) throw new ErrorApp(404, 'Especialidad no encontrada');

  const dup = db.prepare('SELECT id FROM especialidades WHERE nombre = ? AND id != ?').get(nombre, eId);
  if (dup) throw new ErrorApp(409, 'Ya existe una especialidad con ese nombre');

  db.prepare('UPDATE especialidades SET nombre = ?, descripcion = ? WHERE id = ?').run(nombre, descripcion, eId);
  return { ok: true };
}

export function toggleActiva(db, eId) {
  id(eId);
  const e = db.prepare('SELECT activa FROM especialidades WHERE id = ?').get(eId);
  if (!e) throw new ErrorApp(404, 'Especialidad no encontrada');
  db.prepare('UPDATE especialidades SET activa = ? WHERE id = ?').run(e.activa ? 0 : 1, eId);
  return { activa: !e.activa };
}
