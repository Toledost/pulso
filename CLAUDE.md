# Pulso

Sistema de turnos médicos para una clínica. Corre 100 % local en una PC con Windows, accedido desde otra PC o celular de la red. El usuario final es una secretaria, no un técnico.

Código, base, API e interfaz están en español rioplatense. Los turnos los carga la secretaria, no el paciente.

## Comandos

- `dev.bat` o `npm run dev`: API en :3000 + Vite en :5173 (con proxy de `/api`)
- `npm test`: tests del backend. Uno solo: `node --test --test-name-pattern="nombre" backend/test/api.test.js`
- `npm run build` y `npm start`: producción local
- `npm run publicar`: tests + build + sube versión patch (correr antes de cada push a main)
- `npm run exe`: arma `salida/Instalar-Pulso.exe` (requiere Inno Setup 6)
- `npm run probar-exe`: instala el .exe en carpeta temporal y verifica que arranque

Monorepo con npm workspaces: instalar con `npm install <paquete> -w backend` (o `-w frontend`).

## Arquitectura

- `backend/src/rutas/`: solo HTTP y permisos. La lógica y las validaciones van en `servicios/`, con funciones que reciben `db` como primer parámetro.
- `backend/src/lanzar.js`: lo que usan `iniciar.bat` y `detener.bat`. Con datos reales deja `server.js` oculto y escribe en `data/pulso.log`; en demo corre en la ventana. `instancia.js` reconoce y apaga el servidor de esa carpeta mediante `data/pulso.json`.
- `backend/src/db/`: conexión, migraciones y seeds. `iniciarDb(config)` deja la base lista. `db/crear.js` lo usa el instalador para crear las dos bases (real y demo).
- `frontend/src/components/ui.jsx`: componentes base. `Formulario` ya maneja envío y errores; `useDatos(ruta)` maneja las lecturas.
- Errores esperables: `throw new ErrorApp(status, mensaje, codigo?)`. El mensaje se le muestra tal cual al usuario.

## Invariantes (no romper)

- **Bajas lógicas.** Turnos con `estado = 'cancelado'`; pacientes y usuarios con `activo = 0`. Nunca DELETE en datos de negocio.
- **Fechas en hora local** como texto `AAAA-MM-DD HH:MM:SS` (`utils/fechas.js`). Con UTC, un turno de las 21:30 caería en el día siguiente.
- **Backups solo con `db.backup()`**, nunca `fs.copyFile`: con WAL la copia queda incompleta.
- **Migraciones:** no editar una ya publicada. Agregar `NNN_nombre.sql` en `backend/src/db/migraciones/`; se aplica sola al iniciar.
- **Sin recursos externos** en la interfaz (CDN, Google Fonts): tiene que andar sin internet.
- **`superadmin`** no ve datos del negocio: solo usuarios, backups y estado técnico.

## Reglas de negocio decididas

- Turnos los carga la secretaria (no el paciente directamente).
- Confirmación de turno: mensaje de WhatsApp (hoy mockeado), el paciente responde texto libre; "SÍ" o "1" confirma.
- Datos del paciente: nombre completo, DNI, obra social o particular, fecha de nacimiento, tipo de atención (estudio/consulta), especialidad.
- Cambiar entre demo y datos reales requiere reinicio del servidor.
- Si la clave de soporte es la de fábrica (`cambiar-esto`), el sistema obliga a cambiarla al entrar.
- El superadmin ve la pantalla de Actualización (ruta `/actualizacion`).
- Fuera del MVP: WhatsApp real (hoy mockeado), portal del paciente.

## Aprendizajes

- **`Modal`:** `autoFocus` no funciona si el contenido se monta antes de `showModal()`; el foco cae en la "×" y un Enter cierra el diálogo. Por eso los hijos se montan después.
- **Express 5:** `req.body` es `undefined` si no llega JSON (se normaliza en `app.js`), y el comodín se escribe `/{*ruta}`.
- **bcrypt:** pasar siempre por `utils/hash.js`, que baja el costo durante `node --test`. Sin eso la suite tarda unas 6 veces más.
- **Celular:** las tablas anchas usan `.fichas` (`index.css`): bajo 1024 px cada fila es una ficha, y cada `td` lleva su título en `data-t`. Probar los diálogos con el teclado abierto.
- **Los `.bat`** tienen que conservar los finales de línea CRLF (ver `.gitattributes`).
- **`.npmrc` con `ignore-scripts=true` es necesario.** `better-sqlite3` v13 ya trae su binario. Probar siempre la instalación en carpeta limpia.
- **`instalar.ps1`** va en ASCII puro (PowerShell 5.1 lee mal las tildes). Nunca toca `.env` ni `data/` existentes.
- **`cambiar-credencial`** no puede usar `requiere()`: ese middleware bloquea con 403 cuando `debe_cambiar_pin = 1`. Verificar la sesión manualmente en ese endpoint.
- **`frontend/dist`** está dos niveles arriba de `backend/src/` — no tres. `join(__dir, '..', '..', 'frontend', 'dist')`.
- **`desinstalar.ps1`** hace `Set-Location $env:USERPROFILE` antes de `Remove-Item`: sin eso PowerShell tiene la carpeta de instalación como cwd y Windows no la puede borrar.
- **Actualizar desde la app** (`servicios/actualizacion.js`): compara la `version` de `main`, descarga ZIP, compila en `%TEMP%\pulso-actualizacion` con Pulso andando, y corre el instalador de la versión nueva con `-DesdeApp`. Se niega en carpetas con `.git` (modo desarrollo).
- **`instalar.ps1 -DesdeExe`** lee los datos del Inno Setup vía variables de entorno `PULSO_*`, no como argumentos, para evitar problemas con la clave y las comillas.
- **Release automático** (`.github/workflows/publicar.yml`): cada push a `main` cuya versión no tenga release arma el `.exe`, lo prueba y lo publica. El archivo se tiene que llamar siempre `Instalar-Pulso.exe`.
- **`dev.bat`** incluye `C:\nvm4w\nodejs` en PATH explícitamente: el PATH del sistema puede tener `%NVM_SYMLINK%` sin expandir y las terminales no encontrarían `node`.

## Al terminar un cambio

Antes de subir a `main`, correr `npm run publicar` (tests, build y versión +0.0.1) y poner la versión en el commit: `feat: ...; versión 0.1.1`. La versión vive en el `package.json` de la raíz y se ve en el login y en la pantalla de Actualización. No commitear el build (`frontend/dist`): el instalador lo compila en cada PC.

Correr `npm test`; si tocaste la interfaz, también `npm run build` y probarla en el navegador. Si aprendiste algo no obvio o se decidió una regla de negocio, sumarlo acá.
