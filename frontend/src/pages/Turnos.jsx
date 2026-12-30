import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { api } from '../api/cliente.js';
import { useSesion } from '../context/Sesion.jsx';
import { Tarjeta, Boton, Badge, Spinner, Aviso } from '../components/ui.jsx';

function fechaHoy() {
  return new Date().toISOString().split('T')[0];
}

function formatearFecha(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${parseInt(d)} ${meses[parseInt(m) - 1]} ${y}`;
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

  const resumen = {
    pendiente:  turnos.filter(t => t.estado === 'pendiente').length,
    confirmado: turnos.filter(t => t.estado === 'confirmado').length,
    atendido:   turnos.filter(t => t.estado === 'atendido').length,
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Turnos</h1>
          <p className="text-sm text-slate-500 mt-0.5">{formatearFecha(fecha)}</p>
        </div>
        {['superadmin','admin','secretaria'].includes(usuario.rol) && (
          <Link to="/turnos/nuevo">
            <Boton>
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" /></svg>
              Nuevo turno
            </Boton>
          </Link>
        )}
      </div>

      {turnos.length > 0 && !cargando && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Pendientes',  valor: resumen.pendiente,  color: 'border-l-amber-400' },
            { label: 'Confirmados', valor: resumen.confirmado, color: 'border-l-emerald-400' },
            { label: 'Atendidos',   valor: resumen.atendido,   color: 'border-l-blue-400' },
          ].map(({ label, valor, color }) => (
            <div key={label} className={`bg-white rounded-xl border border-slate-200 border-l-4 ${color} px-4 py-3 shadow-sm`}>
              <p className="text-2xl font-bold text-slate-800">{valor}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          type="date"
          value={fecha}
          onChange={e => setFecha(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0f6fba]/30 focus:border-[#0f6fba] transition-colors"
        />
        <Boton variante="fantasma" onClick={cargar}>
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z" clipRule="evenodd" /></svg>
          Actualizar
        </Boton>
      </div>

      {error && <Aviso error>{error}</Aviso>}

      {cargando ? <Spinner /> : (
        turnos.length === 0
          ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm py-16 flex flex-col items-center gap-3 text-slate-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10 opacity-40">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
              </svg>
              <p className="text-sm font-medium">Sin turnos para esta fecha</p>
            </div>
          )
          : (
            <Tarjeta>
              <table className="w-full text-sm fichas">
                <thead>
                  <tr className="text-left border-b border-slate-100">
                    <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Hora</th>
                    <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Paciente</th>
                    <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Especialidad</th>
                    <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Médico</th>
                    <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Estado</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {turnos.map((t, i) => (
                    <tr key={t.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${i === turnos.length - 1 ? 'border-b-0' : ''}`}>
                      <td data-t="Hora" className="py-3.5 pr-4 font-mono font-semibold text-slate-700 text-sm">{t.hora_inicio}</td>
                      <td data-t="Paciente" className="py-3.5 pr-4">
                        <div className="font-medium text-slate-800">{t.paciente}</div>
                        <div className="text-xs text-slate-400 mt-0.5">DNI {t.dni} · {t.obra_social ?? 'Particular'}</div>
                      </td>
                      <td data-t="Especialidad" className="py-3.5 pr-4 text-slate-600">{t.especialidad}</td>
                      <td data-t="Médico" className="py-3.5 pr-4 text-slate-600">{t.medico}</td>
                      <td data-t="Estado" className="py-3.5 pr-4"><Badge estado={t.estado} /></td>
                      <td data-t="Acciones" className="py-3.5">
                        <div className="flex gap-2 flex-wrap items-center">
                          {t.estado === 'pendiente' && (
                            <Boton variante="suave" onClick={() => cambiarEstado(t.id, 'confirmado')}>Confirmar</Boton>
                          )}
                          {t.estado === 'confirmado' && (
                            <Boton variante="suave" onClick={() => cambiarEstado(t.id, 'atendido')}>Atendido</Boton>
                          )}
                          {['pendiente','confirmado'].includes(t.estado) && (
                            <Boton variante="enlacePeligro" onClick={() => cambiarEstado(t.id, 'cancelado')}>Cancelar</Boton>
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
