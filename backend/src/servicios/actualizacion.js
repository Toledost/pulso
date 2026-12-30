import { execFile } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { RAIZ, VERSION } from '../config.js';
import { ErrorApp } from '../utils/errores.js';

const URL_VERSION = 'https://raw.githubusercontent.com/Toledost/pulso/main/package.json';
const URL_ZIP     = 'https://github.com/Toledost/pulso/archive/refs/heads/main.zip';

let cache = null;      // { version, nueva, timestamp }
let estado = { fase: null, error: null };

export function estadoActualizacion() {
  return { version: VERSION, ...estado };
}

export function esMasNueva(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return true;
    if (pa[i] < pb[i]) return false;
  }
  return false;
}

function descargar(url, destino) {
  return new Promise((resolve, reject) => {
    const archivo = fs.createWriteStream(destino);
    const seguir = (u) =>
      https.get(u, { signal: AbortSignal.timeout(300_000) }, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) return seguir(res.headers.location);
        if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} al descargar ${u}`));
        res.pipe(archivo);
        archivo.on('finish', () => archivo.close(resolve));
      }).on('error', reject);
    seguir(url);
  });
}

export async function buscarActualizacion(config, forzar = false) {
  if (!forzar && cache && Date.now() - cache.timestamp < 3600_000) {
    return { version: VERSION, nueva: cache.nueva };
  }
  try {
    const res = await fetch(URL_VERSION, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { version } = await res.json();
    cache = { nueva: esMasNueva(version, VERSION) ? version : null, timestamp: Date.now() };
    return { version: VERSION, nueva: cache.nueva };
  } catch (err) {
    throw new ErrorApp(503, 'No se pudo verificar actualizaciones. Revisar la conexion a internet.');
  }
}

export async function actualizar(db, config, usuario) {
  if (config.desarrollo) throw new ErrorApp(409, 'En desarrollo usá git pull.');
  if (estado.fase) throw new ErrorApp(409, 'Ya hay una actualizacion en progreso.');

  const { nueva } = await buscarActualizacion(config, true);
  if (!nueva) throw new ErrorApp(409, 'Ya tenés la version mas reciente.');

  db.prepare(`INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?, 'actualizacion_inicio', ?)`)
    .run(usuario.id, JSON.stringify({ version_actual: VERSION, version_nueva: nueva }));

  estado = { fase: 'preparando', error: null };
  preparar(config, nueva).catch((err) => {
    estado = { fase: null, error: err.message };
    console.error('[actualizacion] Error:', err);
  });

  return estadoActualizacion();
}

async function preparar(config, versionNueva) {
  const tmpDir = path.join(process.env.TEMP || process.env.TMP || 'C:\\Temp', 'pulso-actualizacion');
  const zipPath = path.join(tmpDir, 'pulso.zip');

  try {
    if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true });
    fs.mkdirSync(tmpDir, { recursive: true });

    console.log('[actualizacion] Descargando...');
    await descargar(URL_ZIP, zipPath);

    console.log('[actualizacion] Extrayendo...');
    await new Promise((res, rej) =>
      execFile('tar', ['-xf', zipPath, '-C', tmpDir, '--strip-components=1'],
        (err) => err ? rej(err) : res()),
    );

    // Verificar version
    const pkgNuevo = JSON.parse(fs.readFileSync(path.join(tmpDir, 'package.json'), 'utf8'));
    if (!esMasNueva(pkgNuevo.version, VERSION)) {
      throw new Error(`La version descargada (${pkgNuevo.version}) no es mas nueva que la actual (${VERSION}).`);
    }

    console.log('[actualizacion] Compilando...');
    await ejecutar('npm', ['install', '--no-fund', '--no-audit'], tmpDir);
    await ejecutar('npm', ['run', 'build'], tmpDir);

    estado = { fase: 'instalando', error: null };
    console.log('[actualizacion] Instalando...');

    // Lanzar instalarActualizacion.js como proceso independiente
    const instalador = path.join(import.meta.dirname, '..', 'instalarActualizacion.js');
    const hijo = (await import('node:child_process')).spawn(
      process.execPath,
      [instalador, RAIZ, tmpDir],
      { detached: true, windowsHide: true, stdio: 'ignore' },
    );
    hijo.unref();

    // Esperar a que el servidor se apague (nos van a matar)
    await esperar(30_000);
    estado = { fase: null, error: 'Tiempo de espera agotado al reiniciar.' };
  } catch (err) {
    if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
    throw err;
  }
}

function ejecutar(cmd, args, cwd) {
  return new Promise((res, rej) =>
    execFile(cmd, args, { cwd, shell: true, timeout: 300_000 }, (err) => err ? rej(err) : res()),
  );
}
