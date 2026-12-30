import { ErrorApp } from '../utils/errores.js';

export function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorApp) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.codigo ? { codigo: err.codigo } : {}),
    });
  }
  console.error('[error]', err);
  res.status(500).json({ error: 'Error interno del servidor' });
}
