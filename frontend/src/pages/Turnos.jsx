import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { api } from '../api/cliente.js';
import { useSesion } from '../context/Sesion.jsx';
import { Tarjeta, Boton, Badge, Spinner, Aviso, Select } from '../components/ui.jsx';

function fechaHoy() {
  return new Date().toISOString().split('T')[0];
}

export default function Turnos() {
  const { usuario } = useSesion();
  const [fecha, setFecha] = useState(fechaHoy());
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      const medicoParam = usuario.rol === 'medico' ? `&medico_id=${usuario.medicoId ?? ''}` : '';
      const data = await api.get(`/turnos?fecha=${fecha}${medicoParam}`);
      setTurnos(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => { cargar(); }, [fecha]);

  async function cambiarEstado(id, estado) {
    try {
      await api.patch(`/turnos/${id}/estado`, { estado });
      cargar();
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Turnos</h1>
        {['superadmin','admin','secretaria'].includes(usuario.rol) && (
          <Link to="/turnos/nuevo">
            <Boton>+ Nuevo turno</Boton>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        <input
          type="date"
          value={fecha}
          onChange={e => setFecha(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <Boton variante="suave" onClick={cargar}>Actualizar</Boton>
      </div>

      {error && <Aviso error>{error}</Aviso>}
      {cargando ? <Spinner /> : (
        turnos.length === 0
          ? <p className="text-slate-500 text-center py-12">No hay turnos para esta fecha</p>
          : (
            <Tarjeta>
              <table className="w-full text-sm fichas">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-100">
                    <th className="pb-2 pr-4">Hora</th>
                    <th className="pb-2 pr-4">Paciente</th>
                    <th className="pb-2 pr-4">Especialidad</th>
                    <th className="pb-2 pr-4">Médico</th>
                    <th className="pb-2 pr-4">Estado</th>
                    <th className="pb-2">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {turnos.map(t => (
                    <tr key={t.id}>
                      <td data-t="Hora" className="py-3 pr-4 font-mono font-medium">{t.hora_inicio}</td>
                      <td data-t="Paciente" className="py-3 pr-4">
                        <div>{t.paciente}</div>
                        <div className="text-xs text-slate-400">{t.dni} · {t.obra_social ?? 'Particular'}</div>
                      </td>
                      <td data-t="Especialidad" className="py-3 pr-4">{t.especialidad}</td>
                      <td data-t="Médico" className="py-3 pr-4">{t.medico}</td>
                      <td data-t="Estado" className="py-3 pr-4"><Badge estado={t.estado} /></td>
                      <td data-t="Acciones" className="py-3">
                        <div className="flex gap-2 flex-wrap">
                          {t.estado === 'pendiente' && (
                            <Boton variante="suave" onClick={() => cambiarEstado(t.id, 'confirmado')}>Confirmar</Boton>
                          )}
                          {['pendiente','confirmado'].includes(t.estado) && (
                            <Boton variante="enlacePeligro" onClick={() => cambiarEstado(t.id, 'cancelado')}>Cancelar</Boton>
                          )}
                          {t.estado === 'confirmado' && (
                            <Boton variante="suave" onClick={() => cambiarEstado(t.id, 'atendido')}>Atendido</Boton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Tarjeta>
          )
      )}
    </div>
  );
}
