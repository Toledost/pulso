// Corre como proceso independiente (detached) desde servicios/actualizacion.js.
// Lanza instalar.ps1 -DesdeApp en el destino con el codigo nuevo del tmpDir,
// luego reinicia el servidor.
import { spawn } from 'node:child_process';
import path from 'node:path';

const [, , destino, tmpDir] = process.argv;
if (!destino) { console.error('Falta el destino'); process.exit(1); }

const ps1 = path.join(tmpDir, 'instalar.ps1');

const hijo = spawn(
  'powershell',
  ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1,
   '-Carpeta', destino, '-DesdeApp'],
  { windowsHide: true, stdio: 'inherit' },
);

hijo.on('exit', (code) => {
  if (code !== 0) {
    console.error(`instalar.ps1 termino con codigo ${code}`);
    process.exit(code);
  }
  process.exit(0);
});
