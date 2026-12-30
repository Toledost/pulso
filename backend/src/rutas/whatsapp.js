import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import { procesarMensajeEntrante, logsMensajes } from '../servicios/whatsapp.js';

export function crearRutasWhatsapp(db) {
  const r = Router();

  // Webhook mock: simula mensaje entrante del paciente
  r.post('/webhook', (req, res) => {
    const { telefono, cuerpo } = req.body ?? {};
    if (!telefono || !cuerpo) return res.status(400).json({ error: 'telefono y cuerpo son requeridos' });
    const resultado = procesarMensajeEntrante(db, { telefono, cuerpo });
    res.json(resultado);
  });

  r.get('/logs', requiere('superadmin', 'admin'), (req, res) => {
    res.json(logsMensajes(db, { turnoId: req.query.turno_id ? Number(req.query.turno_id) : undefined }));
  });

  return r;
}
