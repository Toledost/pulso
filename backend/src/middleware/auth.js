import { createHash, randomBytes } from 'crypto';
import { ErrorApp } from '../utils/errores.js';

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function cargarUsuario(db) {
  return (req, res, next) => {
    const cookie = req.cookies?.pulso_sesion;
    if (!cookie) return next();

    const hash = tokenHash(cookie);
    const sesion = db.prepare(`
      SELECT s.*, u.id as uid, u.nombre, u.usuario, u.rol, u.debe_cambiar_pin, u.activo
      FROM sesiones s
      JOIN usuarios u ON u.id = s.usuario_id
      WHERE s.token_hash = ? AND s.expira_en > strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime')
    `).get(hash);

    if (sesion && sesion.activo) {
      req.usuario = {
        id: sesion.uid,
        nombre: sesion.nombre,
        usuario: sesion.usuario,
        rol: sesion.rol,
        debe_cambiar_pin: sesion.debe_cambiar_pin === 1,
      };
    }
    next();
  };
}

export function requiere(...roles) {
  return (req, res, next) => {
    if (!req.usuario) throw new ErrorApp(401, 'Se requiere iniciar sesión', 'SIN_SESION');
    if (req.usuario.debe_cambiar_pin) throw new ErrorApp(403, 'Debe cambiar su contraseña', 'DEBE_CAMBIAR_PIN');
    if (roles.length && !roles.includes(req.usuario.rol)) {
      throw new ErrorApp(403, 'No tiene permisos para esta acción', 'SIN_PERMISO');
    }
    next();
  };
}

export function esLocal(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) {
    throw new ErrorApp(403, 'Solo disponible desde la PC del servidor', 'SOLO_LOCAL');
  }
  next();
}

export function generarToken() {
  return randomBytes(32).toString('hex');
}

export { tokenHash };
