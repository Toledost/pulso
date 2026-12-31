import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Aviso, Spinner, Badge } from '../components/ui.jsx';

export default function NuevoTurno() {
  const navigate = useNavigate();
  const [paso, setPaso] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [paciente, setPaciente] = useState(null);
  const [especialidades, setEspecialidades] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [espId, setEspId] = useState('');
  const [medicoId, setMedicoId] = useState('');
  const [fecha, setFecha] = useState('');
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
  const [diasDisp, setDiasDisp] = useState([]);
  const [mesVista, setMesVista] = useState(() => { const h = new Date(); return { y: h.getFullYear(), m: h.getMonth() }; });
  const [motivo, setMotivo] = useState('');
  const [notas, setNotas] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    api.get('/especialidades').then(setEspecialidades).catch(() => {});
    api.get('/medicos').then(setMedicos).catch(() => {});
  }, []);

  function buscarPaciente(q) {
    setBusqueda(q);
    clearTimeout(timer.current);
    if (q.length < 2) { setResultados([]); return; }
    timer.current = setTimeout(async () => {
      const r = await api.get(`/pacientes?q=${encodeURIComponent(q)}`).catch(() => []);
      setResultados(r);
    }, 300);
  }

  async function cargarDiasDisponibles() {
    setDiasDisp([]);
    setFecha('');
    setSlots([]);
    setSlot(null);
    try {
      const params = new URLSearchParams();
      if (medicoId) params.set('medico_id', medicoId);
      if (espId) params.set('especialidad_id', espId);
      const data = await api.get(`/turnos/dias-disponibles?${params}`);
      setDiasDisp(data);
      if (data.length > 0) setFecha(data[0]);
    } catch {}
  }

  async function cargarSlots(f) {
    const d = f ?? fecha;
    if (!d) return;
    setCargando(true);
    setSlots([]);
    setSlot(null);
    try {
      const params = new URLSearchParams({ fecha: d });
      if (medicoId) params.set('medico_id', medicoId);
      if (espId) params.set('especialidad_id', espId);
      const data = await api.get(`/turnos/slots?${params}`);
      setSlots(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => { if (paso === 2) cargarDiasDisponibles(); }, [paso, medicoId, espId]);
  useEffect(() => { if (paso === 2 && fecha) cargarSlots(); }, [fecha]);

  async function confirmar() {
    if (!slot || !paciente) return;
    setCargando(true);
    setError('');
    try {
      await api.post('/turnos', {
        slot_id: slot.id,
        paciente_id: paciente.id,
        motivo_consulta: motivo,
        notas_secretaria: notas,
      });
      navigate('/turnos');
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  const medicosFiltrados = espId
    ? medicos.filter(m => m.especialidades_nombres?.includes(especialidades.find(e => e.id == espId)?.nombre ?? ''))
    : medicos;

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Boton variante="suave" onClick={() => paso > 1 ? setPaso(p => p - 1) : navigate('/turnos')}>← Volver</Boton>
        <h1 className="text-2xl font-bold text-slate-800">Nuevo turno</h1>
      </div>

      <div className="flex gap-2 text-sm">
        {['Paciente','Horario','Confirmar'].map((s, i) => (
          <span key={s} className={`px-3 py-1 rounded-full ${paso === i+1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{i+1}. {s}</span>
        ))}
      </div>

      {error && <Aviso error>{error}</Aviso>}

      {paso === 1 && (
        <Tarjeta titulo="Buscar paciente">
          <div className="flex flex-col gap-3">
            <Input
              autoFocus
              placeholder="Nombre o DNI..."
              value={busqueda}
              onChange={e => buscarPaciente(e.target.value)}
            />
            {resultados.length > 0 && (
              <div className="border border-slate-200 rounded-lg divide-y">
                {resultados.map(p => (
                  <button key={p.id} onClick={() => { setPaciente(p); setPaso(2); }}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors">
                    <div className="font-medium">{p.nombre_completo}</div>
                    <div className="text-xs text-slate-400">{p.dni} · {p.obra_social ?? 'Particular'}</div>
                  </button>
                ))}
              </div>
            )}
            <div className="border-t pt-3">
              <p className="text-sm text-slate-500 mb-2">¿Paciente nuevo?</p>
              <NuevoPacienteInline onCreado={p => { setPaciente(p); setPaso(2); }} />
            </div>
          </div>
        </Tarjeta>
      )}

      {paso === 2 && (
        <Tarjeta titulo={`Elegir horario para ${paciente?.nombre_completo}`}>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Campo label="Especialidad">
                <Select value={espId} onChange={e => { setEspId(e.target.value); setMedicoId(''); }}>
                  <option value="">Todas</option>
                  {especialidades.filter(e => e.activa).map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </Select>
              </Campo>
              <Campo label="Médico">
                <Select value={medicoId} onChange={e => setMedicoId(e.target.value)}>
                  <option value="">Todos</option>
                  {medicosFiltrados.map(m => <option key={m.id} value={m.id}>{m.nombre_completo}</option>)}
                </Select>
              </Campo>
            </div>
            <CalendarioDisponible diasDisp={diasDisp} fecha={fecha} mesVista={mesVista} setMesVista={setMesVista}
              onSelect={d => setFecha(d)} />

            {fecha && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Horarios disponibles — {formatFecha(fecha)}
                </p>
                {cargando ? <Spinner /> : slots.length === 0
                  ? <p className="text-slate-400 text-sm py-2">Sin turnos disponibles para este día</p>
                  : (
                    <div className="grid grid-cols-4 gap-2">
                      {slots.map(s => (
                        <button key={s.id} onClick={() => setSlot(s)}
                          className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${slot?.id === s.id ? 'bg-[#0f6fba] text-white border-[#0f6fba]' : 'border-slate-200 hover:border-[#0f6fba] hover:text-[#0f6fba]'}`}>
                          {s.hora_inicio}
                        </button>
                      ))}
                    </div>
                  )
                }
              </div>
            )}
            {slot && (
              <Boton onClick={() => setPaso(3)} className="self-end">Continuar →</Boton>
            )}
          </div>
        </Tarjeta>
      )}

      {paso === 3 && (
        <Tarjeta titulo="Confirmar turno">
          <div className="flex flex-col gap-4">
            <div className="bg-slate-50 rounded-lg p-4 text-sm grid grid-cols-2 gap-2">
              <div><span className="text-slate-500">Paciente:</span> <strong>{paciente?.nombre_completo}</strong></div>
              <div><span className="text-slate-500">DNI:</span> {paciente?.dni}</div>
              <div><span className="text-slate-500">Fecha:</span> <strong>{fecha}</strong></div>
              <div><span className="text-slate-500">Hora:</span> <strong>{slot?.hora_inicio}</strong></div>
            </div>
            <Campo label="Motivo de consulta" ayuda="Opcional">
              <Input value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ej: Control anual" />
            </Campo>
            <Campo label="Notas internas" ayuda="Solo visible para el equipo">
              <Input value={notas} onChange={e => setNotas(e.target.value)} placeholder="Ej: Paciente con movilidad reducida" />
            </Campo>
            <div className="flex gap-3 justify-end">
              <Boton variante="suave" onClick={() => setPaso(2)}>← Cambiar horario</Boton>
              <Boton onClick={confirmar} disabled={cargando}>
                {cargando ? 'Guardando...' : 'Confirmar turno'}
              </Boton>
            </div>
          </div>
        </Tarjeta>
      )}
    </div>
  );
}

const DIAS_CORTOS = ['Do','Lu','Ma','Mi','Ju','Vi','Sá'];
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

function formatFecha(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m-1]} de ${y}`;
}

function CalendarioDisponible({ diasDisp, fecha, mesVista, setMesVista, onSelect }) {
  const { y, m } = mesVista;
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const primerDia = new Date(y, m, 1).getDay();
  const diasEnMes = new Date(y, m + 1, 0).getDate();
  const dispSet = new Set(diasDisp);

  function navMes(delta) {
    setMesVista(prev => {
      let nm = prev.m + delta, ny = prev.y;
      if (nm > 11) { nm = 0; ny++; }
      if (nm < 0)  { nm = 11; ny--; }
      return { y: ny, m: nm };
    });
  }

  const celdas = [];
  for (let i = 0; i < primerDia; i++) celdas.push(null);
  for (let d = 1; d <= diasEnMes; d++) celdas.push(d);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden max-w-xs">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200">
        <button type="button" onClick={() => navMes(-1)} className="p-0.5 rounded hover:bg-slate-200 text-slate-500 transition-colors">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd"/></svg>
        </button>
        <span className="text-xs font-semibold text-slate-700">{MESES[m]} {y}</span>
        <button type="button" onClick={() => navMes(1)} className="p-0.5 rounded hover:bg-slate-200 text-slate-500 transition-colors">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd"/></svg>
        </button>
      </div>
      <div className="p-2">
        <div className="grid grid-cols-7 mb-0.5">
          {DIAS_CORTOS.map(d => <div key={d} className="text-center text-[10px] font-medium text-slate-400 py-0.5">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {celdas.map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const iso = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            const disp = dispSet.has(iso);
            const sel = iso === fecha;
            const pasado = new Date(y, m, d) < hoy;
            return (
              <button key={iso} type="button" disabled={!disp || pasado}
                onClick={() => onSelect(iso)}
                className={`aspect-square rounded text-xs font-medium transition-colors flex items-center justify-center
                  ${sel ? 'bg-[#0f6fba] text-white'
                    : disp && !pasado ? 'bg-blue-50 text-[#0f6fba] hover:bg-blue-100 font-semibold'
                    : 'text-slate-300 cursor-default'}`}>
                {d}
              </button>
            );
          })}
        </div>
      </div>
      {diasDisp.length === 0 && (
        <p className="text-center text-xs text-slate-400 pb-3">Sin turnos disponibles en los próximos 60 días</p>
      )}
    </div>
  );
}

function NuevoPacienteInline({ onCreado }) {
  const [form, setForm] = useState({ nombre_completo: '', dni: '', fecha_nacimiento: '', telefono_whatsapp: '', obra_social: '', tipo_atencion: 'consulta' });
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      const r = await api.post('/pacientes', form);
      const p = await api.get(`/pacientes/${r.id}`);
      onCreado(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  if (!abierto) return <Boton variante="suave" onClick={() => setAbierto(true)}>+ Crear nuevo paciente</Boton>;

  return (
    <form onSubmit={guardar} className="flex flex-col gap-3 border border-slate-200 rounded-lg p-4">
      <p className="font-medium text-slate-700">Datos del paciente</p>
      {error && <Aviso error>{error}</Aviso>}
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Nombre completo" className="col-span-2">
          <Input required value={form.nombre_completo} onChange={e => setForm(f => ({...f, nombre_completo: e.target.value}))} />
        </Campo>
        <Campo label="DNI">
          <Input required value={form.dni} onChange={e => setForm(f => ({...f, dni: e.target.value}))} />
        </Campo>
        <Campo label="Fecha de nacimiento">
          <Input type="date" value={form.fecha_nacimiento} onChange={e => setForm(f => ({...f, fecha_nacimiento: e.target.value}))} />
        </Campo>
        <Campo label="WhatsApp">
          <Input type="tel" placeholder="5491112345678" value={form.telefono_whatsapp} onChange={e => setForm(f => ({...f, telefono_whatsapp: e.target.value}))} />
        </Campo>
        <Campo label="Obra social">
          <Input placeholder="Particular si está vacío" value={form.obra_social} onChange={e => setForm(f => ({...f, obra_social: e.target.value}))} />
        </Campo>
        <Campo label="Tipo de atención">
          <Select value={form.tipo_atencion} onChange={e => setForm(f => ({...f, tipo_atencion: e.target.value}))}>
            <option value="consulta">Consulta</option>
            <option value="estudio">Estudio</option>
          </Select>
        </Campo>
      </div>
      <div className="flex gap-2">
        <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Guardar paciente'}</Boton>
        <Boton variante="suave" type="button" onClick={() => setAbierto(false)}>Cancelar</Boton>
      </div>
    </form>
  );
}
