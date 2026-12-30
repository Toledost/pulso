// Arma salida/Instalar-Pulso.exe con Node.js bundleado.
// Requiere Inno Setup 6: winget install JRSoftware.InnoSetup
import { execSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NODE_VERSION = '22.22.0';
const RAIZ = path.resolve(fileURLToPath(import.meta.url), '../..');
const ARMADO = path.join(RAIZ, 'salida', 'armado');
const SALIDA = path.join(RAIZ, 'salida');

function buscarIscc() {
  const candidatos = [
    'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe',
    'C:\\Program Files\\Inno Setup 6\\ISCC.exe',
  ];
  for (const c of candidatos) if (fs.existsSync(c)) return c;
  throw new Error('No se encontro Inno Setup 6. Instalar con: winget install JRSoftware.InnoSetup');
}

function descargar(url, destino) {
  return new Promise((resolve, reject) => {
    const archivo = fs.createWriteStream(destino);
    const seguir = (u) =>
      https.get(u, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) return seguir(res.headers.location);
        if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} al descargar ${u}`));
        res.pipe(archivo);
        archivo.on('finish', () => archivo.close(resolve));
      }).on('error', reject);
    seguir(url);
  });
}

async function verificarSha256(rutaArchivo, version) {
  const nombre = path.basename(rutaArchivo);
  const sumsUrl = `https://nodejs.org/dist/v${version}/SHASUMS256.txt`;
  const tmpSums = rutaArchivo + '.sums';
  await descargar(sumsUrl, tmpSums);
  const linea = fs.readFileSync(tmpSums, 'utf8').split('\n').find((l) => l.includes(nombre));
  fs.unlinkSync(tmpSums);
  if (!linea) throw new Error(`No se encontro el hash para ${nombre}`);
  const esperado = linea.split(/\s+/)[0];
  const hash = crypto.createHash('sha256').update(fs.readFileSync(rutaArchivo)).digest('hex');
  if (hash !== esperado) throw new Error(`SHA256 no coincide para ${nombre}`);
}

function correr(cmd, cwd) {
  const r = spawnSync(cmd, { shell: true, cwd, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`Fallo: ${cmd}`);
}

async function main() {
  const iscc = buscarIscc();
  const pkg = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'));
  const version = pkg.version;

  // Verificar cambios sin commitear
  const gitStatus = execSync('git status --porcelain', { cwd: RAIZ }).toString().trim();
  if (gitStatus) console.warn('\nATENCION: Hay cambios sin commitear.\n');

  // Preparar carpeta de armado
  console.log('\nPreparando archivos...');
  if (fs.existsSync(ARMADO)) fs.rmSync(ARMADO, { recursive: true });
  fs.mkdirSync(ARMADO, { recursive: true });
  fs.mkdirSync(SALIDA, { recursive: true });

  // Copiar solo archivos en git
  const archivos = execSync('git ls-files', { cwd: RAIZ }).toString().trim().split('\n');
  for (const archivo of archivos) {
    const origen = path.join(RAIZ, archivo);
    const destino = path.join(ARMADO, archivo);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.copyFileSync(origen, destino);
  }

  // Compilar
  console.log('\nInstalando dependencias...');
  correr('npm ci --no-fund --no-audit', ARMADO);
  console.log('\nCompilando frontend...');
  correr('npm run build', ARMADO);
  console.log('\nInstalando solo prod en backend...');
  correr('npm ci --omit=dev --no-fund --no-audit -w backend', ARMADO);

  // Descargar Node.js
  const nodeZip = path.join(SALIDA, `node-v${NODE_VERSION}-win-x64.zip`);
  const nodeDir = path.join(ARMADO, 'node');
  if (!fs.existsSync(nodeZip)) {
    console.log(`\nDescargando Node.js v${NODE_VERSION}...`);
    await descargar(`https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-win-x64.zip`, nodeZip);
  }
  console.log('\nVerificando Node.js...');
  await verificarSha256(nodeZip, NODE_VERSION);

  console.log('\nExtrayendo Node.js...');
  fs.mkdirSync(nodeDir, { recursive: true });
  correr(`tar -xf "${nodeZip}" -C "${nodeDir}" --strip-components=1`, RAIZ);

  // Eliminar symlinks de npm que confunden al instalador
  for (const enlace of ['npm', 'npx', 'node_modules']) {
    const ruta = path.join(nodeDir, enlace);
    if (fs.existsSync(ruta)) fs.rmSync(ruta, { recursive: true, force: true });
  }

  // Armar el exe
  console.log('\nArmando el instalador...');
  correr(
    `"${iscc}" "${path.join(RAIZ, 'instalador', 'pulso.iss')}" /DVersion=${version} /DOrigen="${ARMADO}" /DSalida="${SALIDA}"`,
    RAIZ,
  );

  // Limpiar
  fs.rmSync(ARMADO, { recursive: true });
  console.log(`\nListo: salida/Instalar-Pulso.exe (v${version})`);
}

main().catch((err) => { console.error('\n' + err.message); process.exit(1); });
