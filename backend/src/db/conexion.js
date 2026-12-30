import Database from 'better-sqlite3';
import { readFileSync, readdirSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { hashear } from '../utils/hash.js';

const __dir = dirname(fileURLToPath(import.meta.url));

export async function iniciarDb(config) {
  const dataDir = join(__dir, '..', '..', '..', 'data');
  mkdirSync(dataDir, { recursive: true });

  const archivo = config.demo ? 'demo.db' : 'pulso.db';
  const db = new Database(join(dataDir, archivo));

  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = FULL');
  db.pragma('foreign_keys = ON');

  await migrar(db);
  await seedear(db, config);
  if (config.demo) await seedearDemo(db);

  return db;
}

async function migrar(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY,
    aplicada_en TEXT NOT NULL
  )`);

  const aplicadas = new Set(
    db.prepare('SELECT version FROM schema_version').all().map(r => r.version)
  );

  const migDir = join(__dir, 'migraciones');
  const archivos = readdirSync(migDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const archivo of archivos) {
    const version = Number(archivo.split('_')[0]);
    if (aplicadas.has(version)) continue;

    const sql = readFileSync(join(migDir, archivo), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_version (version, aplicada_en) VALUES (?, datetime(\'now\'))')
        .run(version);
    })();
    console.log(`[db] Migración ${archivo} aplicada`);
  }
}

async function seedear(db, config) {
  const hay = db.prepare("SELECT 1 FROM usuarios WHERE rol = 'superadmin'").get();
  if (hay) return;

  const passwordPorDefecto = 'cambiar-esto';
  const hash = await hashear(config.soportePassword);
  const debeCambiar = config.soportePassword === passwordPorDefecto ? 1 : 0;

  db.prepare(`INSERT INTO usuarios (nombre, usuario, password_hash, rol, debe_cambiar_pin)
    VALUES (?, ?, ?, 'superadmin', ?)`).run('Soporte', config.soporteUsuario, hash, debeCambiar);

  // Si el instalador paso un admin inicial, crearlo
  const adminUsuario  = process.env.ADMIN_USUARIO?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const adminNombre   = process.env.ADMIN_NOMBRE?.trim() || adminUsuario;
  if (adminUsuario && adminPassword) {
    const hashAdmin = await hashear(adminPassword);
    db.prepare(`INSERT INTO usuarios (nombre, usuario, password_hash, rol, debe_cambiar_pin)
      VALUES (?, ?, ?, 'admin', 0)`).run(adminNombre, adminUsuario, hashAdmin);
    console.log('[db] Usuario admin inicial creado');
  }

  console.log('[db] Seed inicial aplicado');
}

async function seedearDemo(db) {
  const hay = db.prepare('SELECT COUNT(*) as n FROM especialidades').get();
  if (hay.n > 0) return;

  db.transaction(() => {
    db.prepare('INSERT INTO especialidades (nombre) VALUES (?)').run('Cardiología');
    db.prepare('INSERT INTO especialidades (nombre) VALUES (?)').run('Pediatría');
    db.prepare('INSERT INTO especialidades (nombre) VALUES (?)').run('Clínica Médica');
  })();

  console.log('[db] Seed demo aplicado');
}
