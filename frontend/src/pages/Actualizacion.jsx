import { useEffect, useState } from 'react';
import { api } from '../api/cliente.js';
import { Aviso, Boton, Tarjeta } from '../components/ui.jsx';
import { OpcionesDemo } from '../components/ModoDemo.jsx';

export default function Actualizacion() {
  const [estado, setEstado] = useState(null);
  const [busqueda, setBusqueda] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/actualizacion/estado').then(setEstado).catch(() => {});
  }, []);

  // Polling mientras hay una actualizacion en progreso
  useEffect(() => {
    if (!estado?.fase) return;
    const id = setInterval(async () => {
      try {
        const nuevo = await api.get('/actualizacion/estado');
        setEstado(nuevo);
        if (!nuevo.fase) clearInterval(id);
      } catch { clearInterval(id); }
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
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Actualizacion</h1>

      <Tarjeta titulo="Modo de datos" className="mb-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">Cambiar entre los datos reales y la demo.</p>
          <OpcionesDemo />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Version actual">
        <p className="text-slate-600">
          Version instalada: <span className="font-mono font-semibold">{estado?.version ?? '...'}</span>
        </p>

        {fase === 'preparando' && (
          <Aviso alerta>Descargando y compilando la actualizacion. Esto puede tardar unos minutos...</Aviso>
        )}
        {fase === 'instalando' && (
          <Aviso alerta>Instalando. El sistema va a reiniciarse automaticamente...</Aviso>
        )}
        {estado?.error && (
          <Aviso error>{estado.error}</Aviso>
        )}

        {!fase && (
          <div className="mt-4 flex flex-col gap-3">
            {busqueda && (
              busqueda.nueva
                ? <Aviso alerta>Hay una nueva version disponible: <strong>{busqueda.nueva}</strong></Aviso>
                : <Aviso ok>Ya tenes la version mas reciente.</Aviso>
            )}
            {error && <Aviso error>{error}</Aviso>}

            <div className="flex gap-3">
              <Boton variante="suave" onClick={buscar} disabled={cargando}>
                {cargando ? 'Buscando...' : 'Buscar actualizaciones'}
              </Boton>
              {busqueda?.nueva && (
                <Boton variante="primario" onClick={instalar} disabled={cargando}>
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
