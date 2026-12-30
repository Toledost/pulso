import { ErrorApp } from '../utils/errores.js';
import { hashear, coincide } from '../utils/hash.js';
import { texto, opcion, id } from '../utils/validar.js';
import { sumarHoras, ahora } from '../utils/fechas.js';
import { generarToken, tokenHash } from '../middleware/auth.js';

export async function login(db, config, { usuario, password }) {
  texto(usuario, 'usuario');
  texto(password, 'contraseña');

  const u = db.prepare('SELECT * FROM usuarios WHERE usuario = ? AND activo = 1').get(usuario);
  if (!u) throw new ErrorApp(401, 'Usuario o contraseña incorrectos');

  const ok = await coincide(password, u.password_hash);
  if (!ok) throw new ErrorApp(401, 'Usuario o contraseña incorrectos');

  const token = generarToken();
  const expira = sumarHoras(ahora(), config.sessionDurationHours);

  db.prepare('INSERT INTO sesiones (token_hash, usuario_id, expira_en) VALUES (?, ?, ?)')
    .run(tokenHash(token), u.id, expira);

  return {
    token,
    usuario: { id: u.id, nombre: u.nombre, rol: u.rol, debe_cambiar_pin: u.debe_cambiar_pin === 1 },
  };
}

export function logout(db, tokenCrudo) {
  if (!tokenCrudo) return;
  db.prepare('DELETE FROM sesiones WHERE token_hash = ?').run(tokenHash(tokenCrudo));
}

export function listarUsuarios(db) {
  return db.prepare(`SELECT id, nombre, usuario, rol, activo, creado_en FROM usuarios ORDER BY nombre`).all();
}

export async function crearUsuario(db, datos) {
  const nombre = texto(datos.nombre, 'nombre');
  const usuario = texto(datos.usuario, 'usuario', { max: 50 });
  const password = texto(datos.password, 'contraseña');
  const rol = opcion(datos.rol, 'rol', ['admin', 'secretaria', 'medico']);

  const existe = db.prepare('SELECT id FROM usuarios WHERE usuario = ?').get(usuario);
  if (existe) throw new ErrorApp(409, 'Ya existe un usuario con ese nombre de usuario');

  const hash = await hashear(password);
  const r = db.prepare(`INSERT INTO usuarios (nombre, usuario, password_hash, rol) VALUES (?, ?, ?, ?)`).run(nombre, usuario, hash, rol);
  return { id: r.lastInsertRowid };
}

export async function cambiarCredencial(db, usuarioId, actual, nueva) {
  texto(actual, 'contraseña actual');
  texto(nueva, 'contraseña nueva');
  if (nueva.length < 8) throw new ErrorApp(400, 'La contraseña nueva debe tener al menos 8 caracteres');

  const u = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(usuarioId);
  if (!u) throw new ErrorApp(404, 'Usuario no encontrado');

  const ok = await coincide(actual, u.password_hash);
  if (!ok) throw new ErrorApp(401, 'La contraseña actual es incorrecta');

  const hash = await hashear(nueva);
  db.prepare(`UPDATE usuarios SET password_hash = ?, debe_cambiar_pin = 0, actualizado_en = datetime('now','localtime') WHERE id = ?`)
    .run(hash, usuarioId);
}

export function toggleUsuario(db, uId) {
  id(uId);
  const u = db.prepare('SELECT activo, rol FROM usuarios WHERE id = ?').get(uId);
  if (!u) throw new ErrorApp(404, 'Usuario no encontrado');
  if (u.rol === 'superadmin') throw new ErrorApp(403, 'No se puede desactivar al superadmin');
  db.prepare('UPDATE usuarios SET activo = ?, actualizado_en = datetime(\'now\',\'localtime\') WHERE id = ?').run(u.activo ? 0 : 1, uId);
  return { activo: !u.activo };
}
