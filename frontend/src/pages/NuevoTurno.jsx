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
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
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

  async function cargarSlots() {
    if (!fecha) return;
    setCargando(true);
    setSlots([]);
    setSlot(null);
    try {
      const params = new URLSearchParams({ fecha });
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

  useEffect(() => { if (paso === 2) cargarSlots(); }, [paso, fecha, medicoId, espId]);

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
            <Campo label="Fecha">
              <Input type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
            </Campo>

            {cargando ? <Spinner /> : slots.length === 0
              ? <p className="text-slate-400 text-sm text-center py-4">Sin turnos disponibles para esta fecha</p>
              : (
                <div className="grid grid-cols-4 gap-2">
                  {slots.map(s => (
                    <button key={s.id} onClick={() => setSlot(s)}
                      className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${slot?.id === s.id ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 hover:border-blue-400'}`}>
                      {s.hora_inicio}
                    </button>
                  ))}
                </div>
              )
            }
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
