import { useEffect, useRef, useState } from 'react';
import { api } from '../api/cliente.js';
import { Aviso, Boton, Modal, Tarjeta } from '../components/ui.jsx';
import { OpcionesDemo } from '../components/ModoDemo.jsx';

const ESPERA_MAXIMA = 15 * 60 * 1000;

/** Espera hasta que el servidor responda con una versión diferente. Aguanta la caída durante instalación. */
async function seguir(versionAnterior, setFase) {
  const limite = Date.now() + ESPERA_MAXIMA;
  let reiniciando = false;
  while (Date.now() < limite) {
    await new Promise(ok => setTimeout(ok, 2000));
    try {
      const e = await api.get('/actualizacion/estado');
      if (e.version !== versionAnterior) return;
      if (e.error) throw new Error(e.error);
      if (e.fase) setFase(e.fase);
      else if (reiniciando) break;
    } catch (err) {
      // 401 = servidor vivo pero sesión expiró tras reinicio → recargar
      if (err.status === 401) return;
      // otros errores con codigo (403, etc.) son inesperados
      if (err.codigo && err.status !== 401) throw err;
      reiniciando = true;
      setFase('reiniciando');
    }
  }
  throw new Error('No se pudo completar la actualización. Abrí Pulso con el ícono del escritorio y avisá a soporte.');
}

/** Franja discreta que aparece si hay una versión nueva disponible. */
export function AvisoActualizacion() {
  const [nueva, setNueva] = useState(null);
  const [abierta, setAbierta] = useState(false);

  useEffect(() => {
    api.get('/actualizacion/buscar?forzar=1').then(r => setNueva(r.nueva), () => {});
  }, []);

  if (!nueva) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-blue-50 border-b border-blue-100 px-4 py-2 text-sm text-blue-800">
      <span>Hay una versión nueva de Pulso ({nueva}).</span>
      <button type="button" onClick={() => setAbierta(true)} className="font-semibold underline hover:no-underline">
        Actualizar ahora
      </button>
      {abierta && <ModalActualizar nueva={nueva} onCerrar={() => setAbierta(false)} />}
    </div>
  );
}

function ModalActualizar({ nueva, onCerrar }) {
  const [fase, setFase] = useState(null);
  const [error, setError] = useState(null);

  async function empezar() {
    setError(null);
    setFase('preparando');
    try {
      const { version } = await api.post('/actualizacion/instalar');
      await seguir(version, setFase);
      location.reload();
    } catch (e) {
      setError(e.message);
      setFase(null);
    }
  }

  return (
    <Modal abierto titulo={`Actualizar a la versión ${nueva}`} onCerrar={() => !fase && onCerrar()}>
      {fase ? (
        <ProgresoActualizacion fase={fase} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Tarda unos minutos y al final Pulso se reinicia solo. Los datos se conservan. Si hay turnos en curso en otra PC, esperá a que terminen.
          </p>
          {error && <Aviso error>{error}</Aviso>}
          <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
            <Boton variante="fantasma" onClick={onCerrar}>Ahora no</Boton>
            <Boton onClick={empezar}>Actualizar ahora</Boton>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ProgresoActualizacion({ fase }) {
  const pasos = [
    { id: 'preparando',  label: 'Descargando y compilando' },
    { id: 'instalando',  label: 'Copiando archivos nuevos'  },
    { id: 'reiniciando', label: 'Reiniciando Pulso'         },
  ];
  const idxActual = pasos.findIndex(p => p.id === fase);

  return (
    <div className="py-2 space-y-5">
      <ol className="space-y-3">
        {pasos.map((p, i) => {
          const activo    = i === idxActual;
          const completado = i < idxActual;
          return (
            <li key={p.id} className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                completado ? 'bg-emerald-500 text-white'
                : activo   ? 'bg-[#0f6fba] text-white'
                           : 'bg-slate-100 text-slate-400'
              }`}>
                {completado
                  ? <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" /></svg>
                  : activo
                  ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : <span>{i + 1}</span>
                }
              </div>
              <span className={`text-sm ${activo ? 'font-semibold text-slate-800' : completado ? 'text-slate-500 line-through' : 'text-slate-400'}`}>
                {p.label}
              </span>
              {activo && (
                <span className="ml-auto text-xs text-slate-400 animate-pulse">en progreso…</span>
              )}
            </li>
          );
        })}
      </ol>

      {fase === 'preparando' && (
        <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
          Esto puede tardar varios minutos según la velocidad de internet. No cerrés esta ventana.
        </p>
      )}
      {fase === 'reiniciando' && (
        <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
          El servidor se está reiniciando. Esta página se va a recargar sola cuando esté listo.
        </p>
      )}
    </div>
  );
}

export default function Actualizacion() {
  const [estado, setEstado] = useState(null);
  const [busqueda, setBusqueda] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const versionRef = useRef(null);

  useEffect(() => {
    api.get('/actualizacion/estado').then(e => {
      setEstado(e);
      versionRef.current = e.version;
    }).catch(() => {});
  }, []);

  // Polling robusto: usa ref para la versión original y no cancela por error de red.
  useEffect(() => {
    if (!estado?.fase) return;
    let vivo = true;
    async function tick() {
      while (vivo) {
        await new Promise(ok => setTimeout(ok, 2000));
        if (!vivo) break;
        try {
          const nuevo = await api.get('/actualizacion/estado');
          if (!vivo) break;
          setEstado(nuevo);
          if (nuevo.version !== versionRef.current) { location.reload(); break; }
          if (!nuevo.fase) break;
        } catch {
          // servidor caído — seguir esperando
          if (!vivo) break;
          setEstado(prev => prev?.fase === 'instalando' ? { ...prev, fase: 'reiniciando' } : prev);
        }
      }
    }
    tick();
    return () => { vivo = false; };
  }, [!!estado?.fase]);

  async function buscar() {
    setError('');
    setCargando(true);
    try {
      const r = await api.get('/actualizacion/buscar?forzar=1');
      setBusqueda(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  async function instalar() {
    setError('');
    setCargando(true);
    try {
      const r = await api.post('/actualizacion/instalar');
      versionRef.current = r.version;
      setEstado(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  const fase = estado?.fase;

  return (
    <div className="max-w-lg flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-slate-800">Sistema</h1>

      <Tarjeta titulo="Modo de datos">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">Cambiar entre los datos reales y la demo.</p>
          <OpcionesDemo />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Versión instalada">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-slate-500">Pulso</span>
          <span className="font-mono font-semibold text-slate-800">{estado?.version ?? '...'}</span>
        </div>

        {fase && <ProgresoActualizacion fase={fase === 'instalando' ? 'instalando' : fase} />}
        {estado?.error && !fase && <Aviso error>{estado.error}</Aviso>}

        {!fase && (
          <div className="flex flex-col gap-3 mt-2">
            {busqueda && (
              busqueda.nueva
                ? <Aviso alerta>Hay una nueva versión disponible: <strong>{busqueda.nueva}</strong></Aviso>
                : <Aviso ok>Ya tenés la versión más reciente.</Aviso>
            )}
            {error && <Aviso error>{error}</Aviso>}
            <div className="flex gap-3">
              <Boton variante="fantasma" onClick={buscar} disabled={cargando}>
                {cargando ? 'Buscando…' : 'Buscar actualizaciones'}
              </Boton>
              {busqueda?.nueva && (
                <Boton onClick={instalar} disabled={cargando}>
                  Actualizar a {busqueda.nueva}
                </Boton>
              )}
            </div>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
