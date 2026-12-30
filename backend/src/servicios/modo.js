import fs from 'node:fs';
import { ErrorApp } from '../utils/errores.js';
import { estadoActualizacion } from './actualizacion.js';

export function cambiarModo(db, config, usuario, demo, reiniciar) {
  if (typeof demo !== 'boolean') throw new ErrorApp(400, 'Falta indicar a qué modo pasar');
  if (demo === config.demo) throw new ErrorApp(409, demo ? 'Ya estás en la demo' : 'Ya estás en los datos reales');
  if (estadoActualizacion().fase) throw new ErrorApp(409, 'Pulso se está actualizando. Esperá a que termine.');

  const previo = fs.existsSync(config.rutaEnv) ? fs.readFileSync(config.rutaEnv, 'utf8') : '';
  const linea = `DEMO=${demo}`;
  fs.writeFileSync(
    config.rutaEnv,
    /^DEMO=.*$/m.test(previo) ? previo.replace(/^DEMO=[^\r\n]*/m, linea) : `${previo.trimEnd()}\n${linea}\n`.trimStart(),
  );

  db.prepare(`INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?, 'cambio_modo', ?)`)
    .run(usuario.id, JSON.stringify({ demo }));

  reiniciar();
}

export function reiniciarDemo(db, config, usuario) {
  if (!config.demo) throw new ErrorApp(409, 'Solo se puede reiniciar la demo');

  db.transaction(() => {
    for (const tabla of [
      'wa_mensajes', 'turnos', 'slots', 'agendas',
      'medico_especialidades', 'medicos', 'pacientes', 'especialidades',
    ]) {
      db.prepare(`DELETE FROM ${tabla}`).run();
    }
  })();

  db.prepare(`INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?, 'reinicio_demo', NULL)`)
    .run(usuario.id);
}
