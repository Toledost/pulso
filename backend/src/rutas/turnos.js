import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/turnos.js';

export function crearRutasTurnos(db) {
  const r = Router();

  r.get('/dias-disponibles', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    const { medico_id, especialidad_id } = req.query;
    res.json(svc.diasDisponibles(db, medico_id ? Number(medico_id) : null, especialidad_id ? Number(especialidad_id) : null));
  });

  r.get('/slots', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    const { fecha, medico_id, especialidad_id } = req.query;
    res.json(svc.slotsPorFecha(db, fecha, medico_id ? Number(medico_id) : null, especialidad_id ? Number(especialidad_id) : null));
  });

  r.get('/', requiere('superadmin', 'admin', 'secretaria', 'medico'), (req, res) => {
    res.json(svc.listar(db, { fecha: req.query.fecha, medicoId: req.query.medico_id ? Number(req.query.medico_id) : null, estado: req.query.estado }));
  });

  r.post('/', requiere('superadmin', 'admin', 'secretaria'), async (req, res) => {
    res.status(201).json(await svc.crear(db, req.body, req.usuario.id));
  });

  r.patch('/:id/estado', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.cambiarEstado(db, req.params.id, req.body.estado));
  });

  return r;
}
