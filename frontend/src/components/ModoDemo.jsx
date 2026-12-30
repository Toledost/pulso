import { useState } from 'react';
import { api } from '../api/cliente.js';
import { useSesion } from '../context/Sesion.jsx';
import { Aviso, Boton, Modal } from './ui.jsx';

export function FranjaDemo() {
  const { demo, usuario } = useSesion();
  const [abierta, setAbierta] = useState(false);
  if (!demo) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 bg-slate-800 px-4 py-1.5 text-xs font-medium text-white">
      <span>Modo demostración: los datos no son reales</span>
      {(usuario?.rol === 'superadmin' || usuario?.rol === 'admin') && (
        <button type="button" onClick={() => setAbierta(true)} className="underline hover:no-underline">
          Pasar a los datos reales
        </button>
      )}
      {abierta && <ModalModo aDemo={false} onCerrar={() => setAbierta(false)} />}
    </div>
  );
}

export function OpcionesDemo() {
  const { demo } = useSesion();
  const [abierta, setAbierta] = useState(false);
  const cerrar = () => setAbierta(false);
  return (
    <>
      <Boton variante="suave" onClick={() => setAbierta(true)}>
        {demo ? 'Reiniciar la demo' : 'Probar con datos de demostración'}
      </Boton>
      {abierta && !demo && <ModalModo aDemo onCerrar={cerrar} />}
      {abierta && demo && <ModalReiniciarDemo onCerrar={cerrar} />}
    </>
  );
}

function ModalReiniciarDemo({ onCerrar }) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function reiniciar() {
    setCargando(true);
    setError(null);
    try {
      await api.post('/modo/demo/reiniciar');
      location.reload();
    } catch (e) {
      setError(e.message);
      setCargando(false);
    }
  }

  return (
    <Modal titulo="Reiniciar la demo" onCerrar={() => !cargando && onCerrar()}>
      <div className="space-y-4 text-sm text-slate-600">
        <p>
          Se borran todos los datos de la demo (turnos, pacientes, médicos, agendas) y vuelve como nueva.
          Los usuarios y sus claves quedan igual. Los datos reales no se tocan.
        </p>
        {error && <Aviso error>{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <Boton variante="suave" onClick={onCerrar} disabled={cargando}>Cancelar</Boton>
          <Boton variante="peligro" onClick={reiniciar} disabled={cargando}>
            {cargando ? 'Reiniciando…' : 'Reiniciar la demo'}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}

function ModalModo({ aDemo, onCerrar }) {
  const [cambiando, setCambiando] = useState(false);
  const [error, setError] = useState(null);

  async function cambiar() {
    setCambiando(true);
    setError(null);
    try {
      await api.post('/modo', { demo: aDemo });
      await esperarModo(aDemo);
      location.reload();
    } catch (e) {
      setError(e.message);
      setCambiando(false);
    }
  }

  return (
    <Modal titulo={aDemo ? 'Probar con datos de demostración' : 'Pasar a los datos reales'} onCerrar={() => !cambiando && onCerrar()}>
      <div className="space-y-4 text-sm text-slate-600">
        {cambiando ? (
          <Aviso ok>Pulso se está reiniciando. Esta página se recarga sola…</Aviso>
        ) : (
          <>
            {aDemo ? (
              <p>
                Vas a ver una clínica de ejemplo para practicar. Lo que cargues ahí no se mezcla con tus datos, que quedan guardados.
              </p>
            ) : (
              <p>A partir de ahora, lo que cargues es de verdad. Lo que hiciste en la demo queda aparte y no se mezcla.</p>
            )}
            <p>Pulso se reinicia en unos segundos y hay que volver a entrar.</p>
            {error && <Aviso error>{error}</Aviso>}
            <div className="flex justify-end gap-2">
              <Boton variante="suave" onClick={onCerrar}>Cancelar</Boton>
              <Boton onClick={cambiar}>{aDemo ? 'Ir a la demo' : 'Pasar a los datos reales'}</Boton>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

async function esperarModo(demo) {
  const limite = Date.now() + 60_000;
  while (Date.now() < limite) {
    await new Promise(ok => setTimeout(ok, 1000));
    const estado = await api.get('/auth/estado').catch(() => null);
    if (estado?.demo === demo) return;
  }
  throw new Error('Pulso no volvió a abrirse. Abrilo con el ícono del escritorio.');
}
