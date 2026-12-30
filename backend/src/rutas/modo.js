import { Router } from 'express';
import { requiere } from '../middleware/auth.js';
import { cambiarModo, reiniciarDemo } from '../servicios/modo.js';

export function crearRutasModo(db, config, instancia) {
  const r = Router();

  r.post('/', requiere('superadmin', 'admin'), (req, res) => {
    cambiarModo(db, config, req.usuario, req.body.demo, instancia.reiniciar);
    res.status(202).json({ ok: true });
  });

  r.post('/demo/reiniciar', requiere('superadmin', 'admin'), (req, res) => {
    reiniciarDemo(db, config, req.usuario);
    res.json({ ok: true });
  });

  return r;
}
