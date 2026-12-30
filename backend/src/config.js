import fs from 'node:fs';
import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
export const PASSWORD_POR_DEFECTO = 'cambiar-esto';

const RUTA_ENV = path.join(RAIZ, '.env');

export function cargarConfig() {
  if (fs.existsSync(RUTA_ENV)) process.loadEnvFile(RUTA_ENV);

  const env = process.env;
  const demo = env.DEMO === 'true';
  const dirDatos = path.join(RAIZ, 'data');

  return {
    host: env.HOST ?? '0.0.0.0',
    puerto: Number(env.PORT ?? 3000),
    port: Number(env.PORT ?? 3000),
    demo,
    rutaEnv: RUTA_ENV,
    rutaDb: path.join(dirDatos, demo ? 'demo.db' : 'pulso.db'),
    dirBackups: path.join(dirDatos, 'backups'),
    dirBackupsExtra: env.BACKUP_DIR_EXTRA?.trim() || null,
    desarrollo: fs.existsSync(path.join(RAIZ, '.git')),
    nombreClinica: env.NOMBRE_CLINICA?.trim() || 'Pulso',
    soporteUsuario: env.SOPORTE_USUARIO ?? 'soporte',
    soportePassword: env.SOPORTE_PASSWORD ?? PASSWORD_POR_DEFECTO,
    sessionDurationHours: Number(env.SESSION_DURATION_HOURS ?? 12),
  };
}
