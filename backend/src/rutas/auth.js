import { Router } from 'express';
import { ErrorApp } from '../utils/errores.js';
import { requiere } from '../middleware/auth.js';
import * as svc from '../servicios/usuarios.js';
import { VERSION } from '../config.js';

export function crearRutasAuth(db, config) {
  const r = Router();

  r.get('/estado', (req, res) => {
    res.json({
      sesion: req.usuario ?? null,
      demo: config.demo,
      version: VERSION,
      nombre_app: config.nombreClinica,
    });
  });

  r.post('/ingresar', async (req, res) => {
    const { token, usuario } = await svc.login(db, config, req.body ?? {});
    res.cookie('pulso_sesion', token, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: config.sessionDurationHours * 60 * 60 * 1000,
    });
    res.json(usuario);
  });

  r.post('/salir', (req, res) => {
    svc.logout(db, req.cookies?.pulso_sesion);
    res.clearCookie('pulso_sesion');
    res.json({ ok: true });
  });

  r.get('/yo', requiere(), (req, res) => {
    res.json(req.usuario);
  });

  r.post('/cambiar-credencial', (req, res, next) => {
    if (!req.usuario) throw new ErrorApp(401, 'Se requiere iniciar sesión', 'SIN_SESION');
    next();
  }, async (req, res) => {
    await svc.cambiarCredencial(db, req.usuario.id, req.body.actual, req.body.nueva);
    res.json({ ok: true });
  });

  return r;
}
