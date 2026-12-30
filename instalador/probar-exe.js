// Instala el .exe en una carpeta temporal y verifica que arranque correctamente.
// Lo llama "npm run probar-exe" y el GitHub Actions workflow.
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(fileURLToPath(import.meta.url), '../..');
const TEMP = path.join(os.tmpdir(), 'pulso-prueba');
const DIR  = path.join(TEMP, 'pulso');
const version = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
const EXE  = path.join(RAIZ, 'salida', `Instalar-Pulso-${version}.exe`);
const PUERTO = 3988;

async function esperarServidor(segundos = 60) {
  for (let i = 0; i < segundos * 4; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PUERTO}/api/auth/estado`, { signal: AbortSignal.timeout(1000) });
      if (r.ok) return await r.json();
    } catch { /* intentar de nuevo */ }
    await esperar(250);
  }
  throw new Error('El servidor no respondio en el tiempo esperado');
}

async function limpiar() {
  try {
    spawnSync(
      'node', [path.join(DIR, 'backend', 'src', 'lanzar.js'), '--detener'],
      { cwd: DIR, stdio: 'ignore', timeout: 5000 },
    );
  } catch { /* ignorar */ }
  await esperar(1000);
  for (let i = 0; i < 5; i++) {
    try { fs.rmSync(TEMP, { recursive: true, force: true }); break; }
    catch { await esperar(500); }
  }
}

async function main() {
  if (!fs.existsSync(EXE)) throw new Error(`No se encontro ${EXE}. Correr "npm run exe" primero.`);
  const pkg = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'));

  if (fs.existsSync(TEMP)) fs.rmSync(TEMP, { recursive: true, force: true });
  fs.mkdirSync(TEMP, { recursive: true });

  console.log(`\nInstalando en ${DIR}...`);
  const logExe = path.join(TEMP, 'innosetup.log');
  const r = spawnSync(
    EXE,
    ['/VERYSILENT', '/SUPPRESSMSGBOXES', `/DIR=${DIR}`,
     `/LOG=${logExe}`,
     '/CLINICA=ClinicaPrueba', '/CLAVE=solo-para-probar',
     '/DEMO=n', '/RED=n'],
    { stdio: 'inherit', timeout: 300_000 },
  );
  if (r.status !== 0) {
    for (const log of [logExe, path.join(DIR, 'data', 'instalacion.log')]) {
      if (fs.existsSync(log)) {
        console.error(`\n--- ${path.basename(log)} ---`);
        console.error(fs.readFileSync(log, 'utf8').slice(-5000));
      }
    }
    throw new Error(`El instalador termino con codigo ${r.status}`);
  }

  console.log('\nArrancando servidor de prueba...');
  const nodePath = fs.existsSync(path.join(DIR, 'node', 'node.exe'))
    ? path.join(DIR, 'node', 'node.exe')
    : process.execPath;

  const proceso = spawnSync(
    nodePath,
    [path.join(DIR, 'backend', 'src', 'lanzar.js'), '--sin-navegador'],
    { cwd: DIR, env: { ...process.env, PORT: String(PUERTO) }, detached: false, stdio: 'ignore' },
  );

  // lanzar.js en modo real es detached — esperamos que el servidor responda
  console.log('Esperando respuesta...');
  const estado = await esperarServidor();

  if (estado.version !== pkg.version) {
    throw new Error(`Version incorrecta: esperaba ${pkg.version}, obtuvo ${estado.version}`);
  }
  console.log(`\nVersion OK: ${estado.version}`);

  const html = await fetch(`http://127.0.0.1:${PUERTO}/`).then((r) => r.text());
  if (!html.includes('<div id="root">')) throw new Error('El frontend no cargo correctamente');
  console.log('Frontend OK');

  console.log('\nPrueba exitosa. Limpiando...');
  await limpiar();
  console.log('Listo.');
}

main().catch(async (err) => {
  console.error('\n' + err.message);
  // Mostrar logs si existen
  const logPulso = path.join(DIR, 'data', 'pulso.log');
  const logInst  = path.join(DIR, 'data', 'instalacion.log');
  for (const log of [logInst, logPulso]) {
    if (fs.existsSync(log)) {
      console.error(`\n--- ${log} ---`);
      console.error(fs.readFileSync(log, 'utf8').slice(-3000));
    }
  }
  await limpiar().catch(() => {});
  process.exit(1);
});
