import { ErrorApp } from '../utils/errores.js';
import { entero, id, opcion } from '../utils/validar.js';
import { horaAMinutos, minutosAHora } from '../utils/dominio.js';

export function listar(db, medicoId) {
  const q = medicoId
    ? db.prepare(`SELECT a.*, m.nombre_completo as medico, e.nombre as especialidad
        FROM agendas a JOIN medicos m ON m.id = a.medico_id JOIN especialidades e ON e.id = a.especialidad_id
        WHERE a.medico_id = ? ORDER BY a.dia_semana, a.hora_inicio`).all(medicoId)
    : db.prepare(`SELECT a.*, m.nombre_completo as medico, e.nombre as especialidad
        FROM agendas a JOIN medicos m ON m.id = a.medico_id JOIN especialidades e ON e.id = a.especialidad_id
        WHERE a.activa = 1 ORDER BY m.nombre_completo, a.dia_semana, a.hora_inicio`).all();
  return q;
}

export function crear(db, datos) {
  const medico_id = id(datos.medico_id);
  const especialidad_id = id(datos.especialidad_id);
  const dia_semana = entero(datos.dia_semana, 'día de semana', { min: 0, max: 6 });
  const duracion_turno = entero(datos.duracion_turno, 'duración de turno', { min: 5, max: 120 });
  const hora_inicio = validarHora(datos.hora_inicio, 'hora de inicio');
  const hora_fin = validarHora(datos.hora_fin, 'hora de fin');

  if (horaAMinutos(hora_inicio) >= horaAMinutos(hora_fin)) {
    throw new ErrorApp(400, 'La hora de inicio debe ser anterior a la hora de fin');
  }

  const solapada = db.prepare(`SELECT id FROM agendas
    WHERE medico_id = ? AND dia_semana = ? AND activa = 1
    AND hora_inicio < ? AND hora_fin > ?`).get(medico_id, dia_semana, hora_fin, hora_inicio);
  if (solapada) throw new ErrorApp(409, 'Ya existe una agenda para ese médico en ese día con horario superpuesto.');

  const r = db.prepare(`INSERT INTO agendas (medico_id, especialidad_id, dia_semana, hora_inicio, hora_fin, duracion_turno, vigencia_desde, vigencia_hasta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(medico_id, especialidad_id, dia_semana, hora_inicio, hora_fin, duracion_turno,
    datos.vigencia_desde ?? null, datos.vigencia_hasta ?? null);

  const aId = r.lastInsertRowid;
  generarSlots(db, aId);
  return { id: aId };
}

export function desactivar(db, aId) {
  id(aId);
  const a = db.prepare('SELECT id FROM agendas WHERE id = ?').get(aId);
  if (!a) throw new ErrorApp(404, 'Agenda no encontrada');
  db.prepare(`UPDATE agendas SET activa = 0, actualizado_en = datetime('now','localtime') WHERE id = ?`).run(aId);
  // Liberar slots futuros sin turno asignado
  db.prepare(`DELETE FROM slots WHERE agenda_id = ? AND disponible = 1 AND fecha >= date('now','localtime')`).run(aId);
  return { ok: true };
}

export function actualizar(db, aId, datos) {
  id(aId);
  const a = db.prepare('SELECT id FROM agendas WHERE id = ?').get(aId);
  if (!a) throw new ErrorApp(404, 'Agenda no encontrada');

  const hora_inicio = validarHora(datos.hora_inicio, 'hora de inicio');
  const hora_fin = validarHora(datos.hora_fin, 'hora de fin');
  const duracion_turno = entero(datos.duracion_turno, 'duración de turno', { min: 5, max: 120 });

  if (horaAMinutos(hora_inicio) >= horaAMinutos(hora_fin)) {
    throw new ErrorApp(400, 'La hora de inicio debe ser anterior a la hora de fin');
  }

  db.prepare(`UPDATE agendas SET hora_inicio=?, hora_fin=?, duracion_turno=?, activa=?, vigencia_desde=?, vigencia_hasta=?,
    actualizado_en=datetime('now','localtime') WHERE id=?`).run(hora_inicio, hora_fin, duracion_turno,
    datos.activa ?? 1, datos.vigencia_desde ?? null, datos.vigencia_hasta ?? null, aId);

  // Regenerar slots futuros (mantiene los que ya tienen turnos)
  db.prepare(`DELETE FROM slots WHERE agenda_id = ? AND disponible = 1 AND fecha >= date('now','localtime')`).run(aId);
  generarSlots(db, aId);
  return { ok: true };
}

export function generarSlots(db, aId) {
  const agenda = db.prepare('SELECT * FROM agendas WHERE id = ?').get(aId);
  if (!agenda || !agenda.activa) return 0;

  const hoy = new Date();
  const hasta = new Date(hoy.getFullYear(), hoy.getMonth() + 2, 0); // fin del mes siguiente

  let insertados = 0;
  const insert = db.prepare('INSERT OR IGNORE INTO slots (agenda_id, fecha, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)');

  const batch = db.transaction(() => {
    const cursor = new Date(hoy);
    cursor.setHours(0, 0, 0, 0);

    while (cursor <= hasta) {
      if (cursor.getDay() === agenda.dia_semana) {
        const fechaStr = fechaLocal(cursor);

        if (agenda.vigencia_desde && fechaStr < agenda.vigencia_desde) { cursor.setDate(cursor.getDate() + 1); continue; }
        if (agenda.vigencia_hasta && fechaStr > agenda.vigencia_hasta) { cursor.setDate(cursor.getDate() + 1); continue; }

        let minCursor = horaAMinutos(agenda.hora_inicio);
        const minFin = horaAMinutos(agenda.hora_fin);

        while (minCursor + agenda.duracion_turno <= minFin) {
          const hi = minutosAHora(minCursor);
          const hf = minutosAHora(minCursor + agenda.duracion_turno);
          const r = insert.run(aId, fechaStr, hi, hf);
          insertados += r.changes;
          minCursor += agenda.duracion_turno;
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  });

  batch();
  return insertados;
}

function fechaLocal(d) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function validarHora(valor, nombre) {
  if (!/^\d{2}:\d{2}$/.test(valor)) throw new ErrorApp(400, `${nombre} debe tener formato HH:MM`);
  return valor;
}
