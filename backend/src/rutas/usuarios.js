import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/usuarios.js';

export function crearRutasUsuarios(db) {
  const r = Router();

  r.get('/', requiere('superadmin'), (req, res) => {
    res.json(svc.listarUsuarios(db));
  });

  r.post('/', requiere('superadmin'), async (req, res) => {
    res.status(201).json(await svc.crearUsuario(db, req.body));
  });

  r.patch('/:id/toggle', requiere('superadmin'), (req, res) => {
    res.json(svc.toggleUsuario(db, req.params.id));
  });

  return r;
}
