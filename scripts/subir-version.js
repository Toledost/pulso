// Incrementa el numero de parche en package.json raiz y package-lock.json.
// Lo llama "npm run publicar" antes de commitear.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(fileURLToPath(import.meta.url), '../..');
const rutaPkg = path.join(raiz, 'package.json');
const rutaLock = path.join(raiz, 'package-lock.json');

const pkg = JSON.parse(fs.readFileSync(rutaPkg, 'utf8'));
const partes = pkg.version.split('.').map(Number);
partes[2]++;
pkg.version = partes.join('.');
fs.writeFileSync(rutaPkg, JSON.stringify(pkg, null, 2) + '\n');

if (fs.existsSync(rutaLock)) {
  const lock = JSON.parse(fs.readFileSync(rutaLock, 'utf8'));
  lock.version = pkg.version;
  if (lock.packages?.['']) lock.packages[''].version = pkg.version;
  fs.writeFileSync(rutaLock, JSON.stringify(lock, null, 2) + '\n');
}

console.log(`Version: ${pkg.version}`);
