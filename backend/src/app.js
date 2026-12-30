import express from 'express';
import { cargarUsuario } from './middleware/auth.js';
import { manejarErrores } from './middleware/errores.js';
import { crearRutasAuth } from './rutas/auth.js';
import { crearRutasEspecialidades } from './rutas/especialidades.js';
import { crearRutasMedicos } from './rutas/medicos.js';
import { crearRutasPacientes } from './rutas/pacientes.js';
import { crearRutasAgendas } from './rutas/agendas.js';
import { crearRutasTurnos } from './rutas/turnos.js';
import { crearRutasWhatsapp } from './rutas/whatsapp.js';
import { crearRutasUsuarios } from './rutas/usuarios.js';
import { crearRutasActualizacion } from './rutas/actualizacion.js';
import { crearRutasModo } from './rutas/modo.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));

export function crearApp({ db, config, instancia }) {
  const app = express();

  app.use(express.json({ limit: '200kb' }));
  app.use((req, res, next) => { req.body ??= {}; next(); });

  // Cookie parser simple
  app.use((req, res, next) => {
    const header = req.headers.cookie ?? '';
    req.cookies = Object.fromEntries(
      header.split(';').map(c => c.trim().split('=').map(decodeURIComponent))
        .filter(([k]) => k).map(([k, ...v]) => [k, v.join('=')])
    );
    next();
  });

  app.use(cargarUsuario(db));

  // API
  app.use('/api/auth', crearRutasAuth(db, config));
  app.use('/api/especialidades', crearRutasEspecialidades(db));
  app.use('/api/medicos', crearRutasMedicos(db));
  app.use('/api/pacientes', crearRutasPacientes(db));
  app.use('/api/agendas', crearRutasAgendas(db));
  app.use('/api/turnos', crearRutasTurnos(db));
  app.use('/api/whatsapp', crearRutasWhatsapp(db));
  app.use('/api/usuarios', crearRutasUsuarios(db));
  app.use('/api/actualizacion', crearRutasActualizacion(db, config));
  app.use('/api/modo', crearRutasModo(db, config, instancia));

  // Control de proceso: usado por lanzar.js --detener
  app.get('/api/instancia', (req, res) => {
    if (req.headers['x-pulso-clave'] !== instancia?.clave) return res.sendStatus(403);
    res.json({ puerto: config.puerto });
  });
  app.delete('/api/instancia', (req, res) => {
    if (req.headers['x-pulso-clave'] !== instancia?.clave) return res.sendStatus(403);
    res.json({ ok: true });
    setTimeout(() => { instancia?.borrar(); process.exit(0); }, 300);
  });

  // Frontend compilado
  const dist = join(__dir, '..', '..', 'frontend', 'dist');
  app.use(express.static(dist));
  app.get('/{*ruta}', (req, res) => {
    res.sendFile(join(dist, 'index.html'));
  });

  app.use(manejarErrores);

  return app;
}
