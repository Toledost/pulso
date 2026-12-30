import { exec } from 'node:child_process';
import { iniciarDb } from './db/conexion.js';
import { cargarConfig, RAIZ } from './config.js';
import { crearApp } from './app.js';
import { registrarInstancia } from './instancia.js';

const config = cargarConfig();

iniciarDb(config).then(db => {
  const instancia = {
    ...registrarInstancia(config),
    reiniciar: () => exec('start "Pulso" cmd /c .\\iniciar.bat --sin-navegador', { cwd: RAIZ, windowsHide: true }),
  };
  const app = crearApp({ db, config, instancia });
  app.listen(config.puerto, config.host, () => {
    console.log(`[pulso] Servidor corriendo en http://${config.host}:${config.puerto}`);
    console.log(`[pulso] Modo: ${config.demo ? 'DEMO' : 'REAL'}`);
  });
  process.on('SIGTERM', () => { instancia.borrar(); process.exit(0); });
  process.on('SIGINT',  () => { instancia.borrar(); process.exit(0); });
}).catch(err => {
  console.error('[pulso] Error al iniciar:', err);
  process.exit(1);
});
