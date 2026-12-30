import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const archivo = (config) => path.join(path.dirname(config.rutaDb), 'pulso.json');

export function registrarInstancia(config) {
  const clave = randomBytes(24).toString('hex');
  fs.writeFileSync(archivo(config), JSON.stringify({ puerto: config.puerto, clave }));
  return { clave, borrar: () => fs.rmSync(archivo(config), { force: true }) };
}

async function pedir(config, metodo) {
  try {
    const { puerto, clave } = JSON.parse(fs.readFileSync(archivo(config), 'utf8'));
    const res = await fetch(`http://127.0.0.1:${puerto}/api/instancia`, {
      method: metodo,
      headers: { 'x-pulso-clave': clave },
      signal: AbortSignal.timeout(2000),
    });
    return res.ok ? puerto : null;
  } catch {
    return null;
  }
}

export const buscarInstancia = (config) => pedir(config, 'GET');
export const apagarInstancia = (config) => pedir(config, 'DELETE');
