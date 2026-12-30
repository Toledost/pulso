// Mock de WhatsApp. Reemplazar el body de enviarMensaje() con el proveedor real (Twilio, Meta Cloud API, etc.)

export function enviarMensaje(db, { telefono, cuerpo, turnoId, pacienteId }) {
  console.log(`[WhatsApp→] ${telefono}: ${cuerpo}`);
  db.prepare(`INSERT INTO wa_mensajes (turno_id, paciente_id, telefono, direccion, cuerpo) VALUES (?, ?, ?, 'saliente', ?)`)
    .run(turnoId ?? null, pacienteId ?? null, telefono, cuerpo);
}

export function enviarRecordatorio(db, { turnoId, paciente, medico, especialidad, fecha, hora }) {
  const cuerpo = `Hola ${paciente.nombre_completo}, te recordamos tu turno de *${especialidad}* con el/la Dr/a. ${medico} el día *${formatearFecha(fecha)}* a las *${hora} hs*.\n\nPara confirmar respondé *SÍ*. Para cancelar respondé *NO*.`;
  enviarMensaje(db, { telefono: paciente.telefono_whatsapp, cuerpo, turnoId, pacienteId: paciente.id });
}

export function procesarMensajeEntrante(db, { telefono, cuerpo }) {
  const texto = cuerpo.trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // Registrar mensaje entrante
  db.prepare(`INSERT INTO wa_mensajes (telefono, direccion, cuerpo) VALUES (?, 'entrante', ?)`)
    .run(telefono, cuerpo);

  if (!['SI', '1', 'S'].includes(texto)) return { accion: 'ignorado' };

  // Buscar el turno pendiente más reciente para ese teléfono
  const turno = db.prepare(`SELECT t.id FROM turnos t
    JOIN pacientes p ON p.id = t.paciente_id
    WHERE p.telefono_whatsapp = ? AND t.estado = 'pendiente'
    ORDER BY t.creado_en DESC LIMIT 1`).get(telefono);

  if (!turno) return { accion: 'sin_turno' };

  db.prepare(`UPDATE turnos SET estado = 'confirmado', actualizado_en = datetime('now','localtime') WHERE id = ?`).run(turno.id);
  console.log(`[WhatsApp] Turno ${turno.id} confirmado vía WhatsApp (${telefono})`);
  return { accion: 'confirmado', turnoId: turno.id };
}

function formatearFecha(fechaStr) {
  const [a, m, d] = fechaStr.split('-');
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  return `${parseInt(d)} de ${meses[parseInt(m)-1]} de ${a}`;
}

export function logsMensajes(db, { turnoId, pacienteId } = {}) {
  let q = 'SELECT * FROM wa_mensajes WHERE 1=1';
  const params = [];
  if (turnoId) { q += ' AND turno_id = ?'; params.push(turnoId); }
  if (pacienteId) { q += ' AND paciente_id = ?'; params.push(pacienteId); }
  q += ' ORDER BY creado_en DESC LIMIT 100';
  return db.prepare(q).all(...params);
}
