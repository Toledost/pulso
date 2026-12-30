import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/actualizacion.js';

export function crearRutasActualizacion(db, config) {
  const r = Router();

  r.get('/estado', requiere('superadmin', 'admin'), (req, res) => {
    res.json(svc.estadoActualizacion());
  });

  r.get('/buscar', requiere('superadmin', 'admin'), async (req, res) => {
    res.json(await svc.buscarActualizacion(config, req.query.forzar === '1'));
  });

  r.post('/instalar', requiere('superadmin', 'admin'), async (req, res) => {
    res.json(await svc.actualizar(db, config, req.usuario));
  });

  return r;
}
