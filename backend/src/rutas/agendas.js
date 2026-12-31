import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/agendas.js';

export function crearRutasAgendas(db) {
  const r = Router();

  r.get('/', requiere('superadmin', 'admin', 'secretaria', 'medico'), (req, res) => {
    res.json(svc.listar(db, req.query.medico_id ? Number(req.query.medico_id) : null));
  });

  r.post('/', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.status(201).json(svc.crear(db, req.body));
  });

  r.put('/:id', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.actualizar(db, req.params.id, req.body));
  });

  r.delete('/:id', requiere('superadmin', 'admin'), (req, res) => {
    res.json(svc.desactivar(db, req.params.id));
  });

  r.post('/:id/generar-slots', requiere('superadmin', 'admin'), (req, res) => {
    const n = svc.generarSlots(db, Number(req.params.id));
    res.json({ slots_generados: n });
  });

  return r;
}
