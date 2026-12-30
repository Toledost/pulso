// Corre como proceso independiente (detached) desde servicios/actualizacion.js.
// Apaga el servidor actual, corre instalar.ps1 -DesdeApp, luego inicia el nuevo.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const [, , destino, tmpDir] = process.argv;
if (!destino) { console.error('Falta el destino'); process.exit(1); }

function correr(cmd, args, cwd) {
  return spawnSync(cmd, args, { cwd, windowsHide: true, stdio: 'inherit', shell: true });
}

function esperar(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  // Apagar el servidor actual antes de sobreescribir archivos
  const nodeExe = path.join(destino, 'node', 'node.exe');
  const { existsSync } = await import('node:fs');
  const nodeBin = existsSync(nodeExe) ? nodeExe : 'node';
  correr(nodeBin, ['backend\\src\\lanzar.js', '--detener'], destino);
  await esperar(3000);

  // Instalar version nueva
  const ps1 = path.join(tmpDir, 'instalar.ps1');
  const r = correr('powershell',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1,
     '-Carpeta', destino, '-DesdeApp'], tmpDir);

  if (r.status !== 0) {
    console.error(`instalar.ps1 termino con codigo ${r.status}`);
    process.exit(r.status ?? 1);
  }

  // Iniciar servidor nuevo via iniciar.bat (mismo mecanismo que el icono del escritorio)
  spawn('cmd', ['/c', 'iniciar.bat', '--sin-navegador'], {
    cwd: destino, detached: true, stdio: 'ignore',
  }).unref();
}

main().catch(err => { console.error(err); process.exit(1); });
