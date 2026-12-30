import { useEffect, useState } from 'react';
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
      if (err.codigo) throw err;
      reiniciando = true;
      setFase('instalando');
    }
  }
  throw new Error('No se pudo completar la actualización. Abrí Pulso con el ícono del escritorio y avisá a soporte.');
}

/** Franja discreta que aparece si hay una versión nueva disponible. */
export function AvisoActualizacion() {
  const [nueva, setNueva] = useState(null);
  const [abierta, setAbierta] = useState(false);

  useEffect(() => {
    // Silencioso: si no hay internet no molesta
    api.get('/actualizacion/buscar').then(r => setNueva(r.nueva), () => {});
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
    <Modal titulo={`Actualizar a la versión ${nueva}`} onCerrar={() => !fase && onCerrar()}>
      {fase ? (
        <div className="space-y-3 py-2">
          <Aviso ok>
            {fase === 'preparando'
              ? 'Descargando y compilando la versión nueva. Puede tardar unos minutos…'
              : 'Instalando. Pulso se reinicia y esta página se recarga sola…'}
          </Aviso>
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-[3px] border-slate-200 border-t-[#0f6fba] rounded-full animate-spin" />
          </div>
        </div>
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

export default function Actualizacion() {
  const [estado, setEstado] = useState(null);
  const [busqueda, setBusqueda] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/actualizacion/estado').then(setEstado).catch(() => {});
  }, []);

  // Polling mientras hay una actualización en progreso.
  // No cancela al recibir un error de red: es normal que el servidor caiga al instalar.
  useEffect(() => {
    if (!estado?.fase) return;
    const id = setInterval(async () => {
      try {
        const nuevo = await api.get('/actualizacion/estado');
        setEstado(nuevo);
        if (nuevo.version !== estado.version) { clearInterval(id); location.reload(); }
        if (!nuevo.fase) clearInterval(id);
      } catch {
        // servidor caído durante instalación — seguir esperando
      }
    }, 2000);
    return () => clearInterval(id);
  }, [estado?.fase]);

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

        {fase === 'preparando' && (
          <Aviso alerta>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
              Descargando y compilando la actualización. Esto puede tardar unos minutos…
            </div>
          </Aviso>
        )}
        {fase === 'instalando' && (
          <Aviso alerta>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
              Instalando. El sistema va a reiniciarse automáticamente…
            </div>
          </Aviso>
        )}
        {estado?.error && <Aviso error>{estado.error}</Aviso>}

        {!fase && (
          <div className="flex flex-col gap-3">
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
