import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RAIZ, VERSION } from '../config.js';
import { ErrorApp } from '../utils/errores.js';

const URL_VERSION = 'https://raw.githubusercontent.com/Toledost/pulso/main/package.json';
const URL_ZIP     = 'https://github.com/Toledost/pulso/archive/refs/heads/main.zip';
const SYSTEM32    = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
const VIGENCIA    = 60 * 60 * 1000;

let consulta = { hora: 0, nueva: null };
const estado  = { fase: null, error: null };

export const estadoActualizacion = () => ({ version: VERSION, ...estado });

export function esMasNueva(a, b) {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  const i = x.findIndex((n, j) => n !== y[j]);
  return i >= 0 && x[i] > y[i];
}

export async function buscarActualizacion(config, forzar = false) {
  if (!forzar && Date.now() - consulta.hora < VIGENCIA) {
    return { version: VERSION, nueva: consulta.nueva };
  }
  let publicada;
  try {
    const res = await fetch(URL_VERSION, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
    publicada = (await res.json()).version;
  } catch {
    // sin internet
  }
  if (!/^\d+\.\d+\.\d+$/.test(publicada)) {
    throw new ErrorApp(503, 'No se pudo verificar actualizaciones. Revisar la conexión a internet.');
  }
  consulta = { hora: Date.now(), nueva: esMasNueva(publicada, VERSION) ? publicada : null };
  return { version: VERSION, nueva: consulta.nueva };
}

export async function actualizar(db, config, usuario) {
  if (config.desarrollo) throw new ErrorApp(409, 'En desarrollo usá git pull.');
  if (estado.fase)       throw new ErrorApp(409, 'Ya hay una actualización en progreso.');

  const { nueva } = await buscarActualizacion(config, true);
  if (!nueva) throw new ErrorApp(409, 'Ya tenés la versión más reciente.');

  db.prepare(`INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?, 'actualizacion_inicio', ?)`)
    .run(usuario.id, JSON.stringify({ version_actual: VERSION, version_nueva: nueva }));

  Object.assign(estado, { fase: 'preparando', error: null });
  preparar(config, nueva).catch(err => {
    console.error('[actualizacion] Error:', err);
    Object.assign(estado, { fase: null, error: 'No se pudo actualizar. Pulso sigue funcionando con la versión anterior; probá de nuevo más tarde.' });
  });

  return estadoActualizacion();
}

async function preparar(config, versionNueva) {
  // realpath: con nombres cortos (USUARI~1) npm no encuentra los archivos.
  const temporal = path.join(fs.realpathSync.native(os.tmpdir()), 'pulso-actualizacion');
  const rutaLog  = path.join(RAIZ, 'data', 'actualizacion.log');
  const log      = fs.openSync(rutaLog, 'w');

  try {
    fs.rmSync(temporal, { recursive: true, force: true });
    fs.mkdirSync(temporal, { recursive: true });

    const zip = path.join(temporal, 'pulso.zip');
    console.log('[actualizacion] Descargando...');
    const res = await fetch(URL_ZIP, { signal: AbortSignal.timeout(5 * 60_000) });
    if (!res.ok) throw new Error(`La descarga respondió ${res.status}`);
    fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));

    await correr(path.join(SYSTEM32, 'tar.exe'), ['-xf', zip, '-C', temporal], { log });

    const codigo = path.join(temporal, 'pulso-main');
    const { version } = JSON.parse(fs.readFileSync(path.join(codigo, 'package.json'), 'utf8'));
    if (!esMasNueva(version, VERSION)) throw new Error(`El ZIP trae la versión ${version}`);

    // npm junto al node en uso (puede ser el bundleado en el .exe, fuera del PATH del sistema)
    const env = { ...process.env };
    const claveRuta = Object.keys(env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
    env[claveRuta] = `${path.dirname(process.execPath)};${env[claveRuta] ?? ''}`;

    console.log('[actualizacion] Compilando...');
    await correr('npm', ['install', '--no-fund', '--no-audit'], { log, env, cwd: codigo, shell: true });
    await correr('npm', ['run', 'build'],                        { log, env, cwd: codigo, shell: true });

    Object.assign(estado, { fase: 'instalando', error: null });
    console.log('[actualizacion] Instalando...');

    // detached: tiene que seguir vivo cuando apague este servidor.
    // El instalador abre su propio log; no le pasamos el fd nuestro (se cierra en finally).
    const instalador = path.join(import.meta.dirname, '..', 'instalarActualizacion.js');
    const hijo = spawn(process.execPath, [instalador, RAIZ, temporal], {
      cwd: RAIZ, env, detached: true, windowsHide: true, stdio: 'ignore',
    });
    hijo.unref();

    // Si el instalador hizo su trabajo, este proceso ya no existe.
    await new Promise(r => setTimeout(r, 60_000));
    throw new Error('El instalador terminó sin reiniciar Pulso');
  } finally {
    fs.closeSync(log);
  }
}

function correr(programa, args, { log, ...opciones }) {
  return new Promise((ok, fallo) => {
    const hijo = spawn(programa, args, {
      ...opciones,
      windowsHide: true,
      stdio: ['ignore', log, log],
    });
    hijo.on('error', fallo);
    hijo.on('exit', codigo => codigo === 0 ? ok() : fallo(new Error(`${programa} terminó con código ${codigo}`)));
  });
}
