import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/especialidades.js';

export function crearRutasEspecialidades(db) {
  const r = Router();

  r.get('/', requiere('superadmin', 'admin', 'secretaria', 'medico'), (req, res) => {
    res.json(svc.listar(db));
  });

  r.post('/', requiere('superadmin', 'admin'), (req, res) => {
    res.status(201).json(svc.crear(db, req.body));
  });

  r.put('/:id', requiere('superadmin', 'admin'), (req, res) => {
    res.json(svc.actualizar(db, req.params.id, req.body));
  });

  r.patch('/:id/toggle', requiere('superadmin', 'admin'), (req, res) => {
    res.json(svc.toggleActiva(db, req.params.id));
  });

  return r;
}
