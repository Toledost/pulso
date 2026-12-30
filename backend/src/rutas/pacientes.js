import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/pacientes.js';

export function crearRutasPacientes(db) {
  const r = Router();

  r.get('/', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.buscar(db, req.query.q));
  });

  r.get('/:id', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.obtener(db, req.params.id));
  });

  r.get('/:id/historial', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.historial(db, req.params.id));
  });

  r.post('/', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.status(201).json(svc.crear(db, req.body));
  });

  r.put('/:id', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.actualizar(db, req.params.id, req.body));
  });

  return r;
}
