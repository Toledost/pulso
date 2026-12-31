import { ErrorApp } from '../utils/errores.js';
import { id, texto } from '../utils/validar.js';
import { enviarRecordatorio } from './whatsapp.js';

export function diasDisponibles(db, medicoId, especialidadId) {
  let q = `SELECT DISTINCT s.fecha FROM slots s
    JOIN agendas a ON a.id = s.agenda_id
    WHERE s.disponible = 1 AND s.fecha >= date('now','localtime') AND s.fecha <= date('now','localtime','+60 days')`;
  const params = [];
  if (medicoId)      { q += ' AND a.medico_id = ?';      params.push(medicoId); }
  if (especialidadId){ q += ' AND a.especialidad_id = ?'; params.push(especialidadId); }
  q += ' ORDER BY s.fecha';
  return db.prepare(q).all(...params).map(r => r.fecha);
}

export function slotsPorFecha(db, fecha, medicoId, especialidadId) {
  let q = `SELECT s.*, a.medico_id, a.especialidad_id FROM slots s
    JOIN agendas a ON a.id = s.agenda_id
    WHERE s.fecha = ? AND s.disponible = 1`;
  const params = [fecha];
  if (medicoId) { q += ' AND a.medico_id = ?'; params.push(medicoId); }
  if (especialidadId) { q += ' AND a.especialidad_id = ?'; params.push(especialidadId); }
  q += ' ORDER BY s.hora_inicio';
  return db.prepare(q).all(...params);
}

export function crear(db, datos, usuarioId) {
  const slot_id = id(datos.slot_id);
  const paciente_id = id(datos.paciente_id);

  const slot = db.prepare('SELECT s.*, a.medico_id, a.especialidad_id FROM slots s JOIN agendas a ON a.id = s.agenda_id WHERE s.id = ?').get(slot_id);
  if (!slot) throw new ErrorApp(404, 'Slot no encontrado');
  if (!slot.disponible) throw new ErrorApp(409, 'El turno ya no está disponible');

  const paciente = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(paciente_id);
  if (!paciente) throw new ErrorApp(404, 'Paciente no encontrado');

  const turno = db.transaction(() => {
    db.prepare('UPDATE slots SET disponible = 0 WHERE id = ?').run(slot_id);
    const r = db.prepare(`INSERT INTO turnos (slot_id, paciente_id, medico_id, especialidad_id, motivo_consulta, notas_secretaria, creado_por_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(slot_id, paciente_id, slot.medico_id, slot.especialidad_id,
        datos.motivo_consulta ?? null, datos.notas_secretaria ?? null, usuarioId);
    return r.lastInsertRowid;
  })();

  // Enviar recordatorio por WhatsApp (mock)
  if (paciente.telefono_whatsapp) {
    const medico = db.prepare('SELECT nombre_completo FROM medicos WHERE id = ?').get(slot.medico_id);
    const especialidad = db.prepare('SELECT nombre FROM especialidades WHERE id = ?').get(slot.especialidad_id);
    enviarRecordatorio(db, {
      turnoId: turno,
      paciente,
      medico: medico?.nombre_completo ?? '',
      especialidad: especialidad?.nombre ?? '',
      fecha: slot.fecha,
      hora: slot.hora_inicio,
    });
  }

  return { id: turno };
}

export function listar(db, { fecha, medicoId, estado } = {}) {
  let q = `SELECT t.*, s.fecha, s.hora_inicio, s.hora_fin,
    p.nombre_completo as paciente, p.dni, p.obra_social, p.telefono_whatsapp,
    m.nombre_completo as medico, e.nombre as especialidad
    FROM turnos t JOIN slots s ON s.id = t.slot_id
    JOIN pacientes p ON p.id = t.paciente_id JOIN medicos m ON m.id = t.medico_id
    JOIN especialidades e ON e.id = t.especialidad_id WHERE 1=1`;
  const params = [];
  if (fecha) { q += ' AND s.fecha = ?'; params.push(fecha); }
  if (medicoId) { q += ' AND t.medico_id = ?'; params.push(medicoId); }
  if (estado) { q += ' AND t.estado = ?'; params.push(estado); }
  q += ' ORDER BY s.fecha, s.hora_inicio';
  return db.prepare(q).all(...params);
}

export function cambiarEstado(db, tId, estado) {
  id(tId);
  const estados = ['pendiente', 'confirmado', 'cancelado', 'ausente', 'atendido'];
  if (!estados.includes(estado)) throw new ErrorApp(400, 'Estado inválido');

  const t = db.prepare('SELECT t.*, s.id as slot_id FROM turnos t JOIN slots s ON s.id = t.slot_id WHERE t.id = ?').get(tId);
  if (!t) throw new ErrorApp(404, 'Turno no encontrado');

  db.transaction(() => {
    db.prepare(`UPDATE turnos SET estado = ?, actualizado_en = datetime('now','localtime') WHERE id = ?`).run(estado, tId);
    if (estado === 'cancelado') {
      db.prepare('UPDATE slots SET disponible = 1 WHERE id = ?').run(t.slot_id);
    }
  })();
  return { ok: true };
}
