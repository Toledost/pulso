import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/medicos.js';

export function crearRutasMedicos(db) {
  const r = Router();

  r.get('/', requiere('superadmin', 'admin', 'secretaria', 'medico'), (req, res) => {
    res.json(svc.listar(db));
  });

  r.get('/:id', requiere('superadmin', 'admin', 'secretaria'), (req, res) => {
    res.json(svc.obtener(db, req.params.id));
  });

  r.post('/', requiere('superadmin', 'admin'), (req, res) => {
    res.status(201).json(svc.crear(db, req.body));
  });

  r.put('/:id', requiere('superadmin', 'admin'), (req, res) => {
    res.json(svc.actualizar(db, req.params.id, req.body));
  });

  return r;
}
