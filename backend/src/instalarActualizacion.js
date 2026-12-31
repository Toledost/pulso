// Corre como proceso independiente (detached) desde servicios/actualizacion.js.
// Apaga el servidor actual, corre instalar.ps1 -DesdeApp, luego inicia el nuevo.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [, , destino, tmpDir] = process.argv;
if (!destino) { console.error('Falta el destino'); process.exit(1); }

const rutaLog = path.join(destino, 'data', 'actualizacion-instalador.log');
function log(msg) {
  const linea = `[${new Date().toLocaleString('es-AR')}] ${msg}\n`;
  try { fs.appendFileSync(rutaLog, linea); } catch {}
  console.log(msg);
}

function correr(cmd, args, cwd) {
  return spawnSync(cmd, args, { cwd, windowsHide: true, stdio: 'pipe', shell: true, encoding: 'utf8' });
}

function esperar(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  log('instalarActualizacion: iniciando');

  const nodeExe = path.join(destino, 'node', 'node.exe');
  const nodeBin = fs.existsSync(nodeExe) ? nodeExe : 'node';

  log('Deteniendo servidor actual...');
  correr(nodeBin, ['backend\\src\\lanzar.js', '--detener'], destino);
  await esperar(3000);

  log('Corriendo instalar.ps1 -DesdeApp...');
  // El ZIP se extrae como pulso-main/ dentro de tmpDir
  const codigoNuevo = path.join(tmpDir, 'pulso-main');
  const ps1 = path.join(codigoNuevo, 'instalar.ps1');
  const r = correr('powershell',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1,
     '-Carpeta', `"${destino}"`, '-DesdeApp'], codigoNuevo);

  if (r.stdout) log(r.stdout);
  if (r.stderr) log('STDERR: ' + r.stderr);

  if (r.status !== 0) {
    log(`instalar.ps1 termino con codigo ${r.status}`);
    process.exit(r.status ?? 1);
  }

  log('Instalacion ok. Iniciando servidor nuevo...');
  // Start-Process es más confiable que spawn detached en Windows para procesos que sobreviven al padre
  const r2 = correr('powershell', [
    '-NoProfile', '-WindowStyle', 'Hidden',
    '-Command', `Start-Process -FilePath "${nodeBin}" -ArgumentList "backend\\src\\lanzar.js","--sin-navegador" -WorkingDirectory "${destino}" -WindowStyle Hidden`,
  ], destino);
  if (r2.stderr) log('STDERR reinicio: ' + r2.stderr);

  log('Servidor iniciado. instalarActualizacion termina.');
}

main().catch(err => { log('ERROR: ' + err.message); process.exit(1); });
