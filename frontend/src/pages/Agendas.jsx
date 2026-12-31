import { useState, useEffect } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Aviso, Modal } from '../components/ui.jsx';
import { useSesion } from '../context/Sesion.jsx';

const DIAS = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const DIAS_CORTO = ['Do','Lu','Ma','Mi','Ju','Vi','Sá'];
const DIAS_SEMANA = [1,2,3,4,5,6,0]; // orden lunes→domingo

export default function Agendas() {
  const { usuario } = useSesion();
  const puedeEliminar = ['superadmin', 'admin'].includes(usuario?.rol);
  const [lista, setLista] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    const [a, m, e] = await Promise.all([
      api.get('/agendas').catch(() => []),
      api.get('/medicos').catch(() => []),
      api.get('/especialidades').catch(() => []),
    ]);
    setLista(a);
    setMedicos(m);
    setEspecialidades(e.filter(x => x.activa));
  }

  useEffect(() => { cargar(); }, []);

  function abrir(a = null) {
    setForm(a
      ? { ...a, dias_semana: [a.dia_semana] }
      : { medico_id: '', especialidad_id: '', dias_semana: [1], hora_inicio: '08:00', hora_fin: '12:00', duracion_turno: 20, vigencia_desde: '', vigencia_hasta: '' });
    setError('');
    setModal(a ? 'editar' : 'nuevo');
  }

  function toggleDia(dia) {
    setForm(f => {
      const dias = f.dias_semana ?? [];
      return {
        ...f,
        dias_semana: dias.includes(dia) ? (dias.length > 1 ? dias.filter(d => d !== dia) : dias) : [...dias, dia],
      };
    });
  }

  async function desactivar(a) {
    if (!confirm(`¿Desactivar la agenda de ${a.medico} (${DIAS[a.dia_semana]})?`)) return;
    try {
      await api.borrar(`/agendas/${a.id}`);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      if (modal === 'nuevo') {
        const dias = form.dias_semana ?? [form.dia_semana];
        await Promise.all(dias.map(dia => api.post('/agendas', { ...form, dia_semana: dia })));
      } else {
        await api.put(`/agendas/${form.id}`, { ...form, dia_semana: (form.dias_semana ?? [form.dia_semana])[0] });
      }
      setModal(null);
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  function seleccionarMedico(medicoId) {
    const medico = medicos.find(m => String(m.id) === String(medicoId));
    const ids = medico?.especialidad_ids ?? [];
    const espDelMedico = especialidades.filter(e => ids.includes(e.id));
    setForm(f => ({
      ...f,
      medico_id: medicoId,
      especialidad_id: espDelMedico.length === 1 ? espDelMedico[0].id : '',
    }));
  }

  const medicoSeleccionado = medicos.find(m => String(m.id) === String(form.medico_id));
  const especialidadesDelMedico = medicoSeleccionado
    ? especialidades.filter(e => (medicoSeleccionado.especialidad_ids ?? []).includes(e.id))
    : especialidades;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Agendas</h1>
        <Boton onClick={() => abrir()}>+ Nueva agenda</Boton>
      </div>

      {lista.length === 0
        ? <Tarjeta><p className="text-slate-400 text-sm">Sin agendas configuradas</p></Tarjeta>
        : <GrupoAgendas lista={lista} puedeEliminar={puedeEliminar} onEditar={abrir} onDesactivar={desactivar} />
      }

      {error && <Aviso error>{error}</Aviso>}

      <Modal abierto={!!modal} onCerrar={() => { setModal(null); setError(''); }} titulo={modal === 'nuevo' ? 'Nueva agenda' : 'Editar agenda'}>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {error && <Aviso error>{error}</Aviso>}
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Médico">
              <Select required value={form.medico_id ?? ''} onChange={e => seleccionarMedico(e.target.value)}>
                <option value="">Seleccionar...</option>
                {medicos.map(m => <option key={m.id} value={m.id}>{m.nombre_completo}</option>)}
              </Select>
            </Campo>
            {especialidadesDelMedico.length === 1 ? (
              <Campo label="Especialidad">
                <div className="px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
                  {especialidadesDelMedico[0].nombre}
                </div>
              </Campo>
            ) : (
              <Campo label="Especialidad">
                <Select required value={form.especialidad_id ?? ''} onChange={set('especialidad_id')} disabled={!form.medico_id}>
                  <option value="">{form.medico_id ? 'Seleccionar...' : 'Primero elegí un médico'}</option>
                  {especialidadesDelMedico.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </Select>
              </Campo>
            )}
            <Campo label={modal === 'nuevo' ? 'Días de la semana' : 'Día de la semana'} className="col-span-2">
              {modal === 'nuevo' ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {DIAS_SEMANA.map(i => {
                    const sel = (form.dias_semana ?? []).includes(i);
                    return (
                      <button key={i} type="button" onClick={() => toggleDia(i)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                          sel ? 'bg-[#0f6fba] text-white border-[#0f6fba]' : 'bg-white text-slate-600 border-slate-200 hover:border-[#0f6fba] hover:text-[#0f6fba]'
                        }`}>
                        {DIAS[i].slice(0, 2)}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Select value={(form.dias_semana ?? [form.dia_semana])[0] ?? 1} onChange={e => setForm(f => ({ ...f, dias_semana: [Number(e.target.value)] }))}>
                  {DIAS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </Select>
              )}
            </Campo>
            <Campo label="Hora inicio">
              <Input type="time" required value={form.hora_inicio ?? '08:00'} onChange={set('hora_inicio')} />
            </Campo>
            <Campo label="Hora fin">
              <Input type="time" required value={form.hora_fin ?? '12:00'} onChange={set('hora_fin')} />
            </Campo>
            <Campo label="Duración del turno (min)">
              <Input type="number" min="5" max="120" required value={form.duracion_turno ?? 20} onChange={set('duracion_turno')} />
            </Campo>
            <Campo label="Estado">
              <Select value={form.activa ?? 1} onChange={set('activa')}>
                <option value={1}>Activa</option>
                <option value={0}>Inactiva</option>
              </Select>
            </Campo>
            <Campo label="Vigencia desde" ayuda="Opcional">
              <Input type="date" value={form.vigencia_desde ?? ''} onChange={set('vigencia_desde')} />
            </Campo>
            <Campo label="Vigencia hasta" ayuda="Opcional">
              <Input type="date" value={form.vigencia_hasta ?? ''} onChange={set('vigencia_hasta')} />
            </Campo>
          </div>
          <div className="flex gap-2 justify-end">
            <Boton variante="suave" type="button" onClick={() => setModal(null)}>Cancelar</Boton>
            <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Guardar'}</Boton>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function GrupoAgendas({ lista, puedeEliminar, onEditar, onDesactivar }) {
  // Agrupar por médico+especialidad, luego por horario dentro de cada grupo
  const grupos = [];
  for (const a of lista) {
    const key = `${a.medico_id}-${a.especialidad_id}`;
    let g = grupos.find(g => g.key === key);
    if (!g) { g = { key, medico: a.medico, especialidad: a.especialidad, franjas: [] }; grupos.push(g); }
    // Agrupar dentro del grupo por horario+duración
    const franja = g.franjas.find(f => f.hora_inicio === a.hora_inicio && f.hora_fin === a.hora_fin && f.duracion_turno === a.duracion_turno);
    if (franja) franja.dias.push(a);
    else g.franjas.push({ hora_inicio: a.hora_inicio, hora_fin: a.hora_fin, duracion_turno: a.duracion_turno, dias: [a] });
  }

  return (
    <div className="flex flex-col gap-3">
      {grupos.map(g => (
        <div key={g.key} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#0f6fba]/10 flex items-center justify-center shrink-0">
              <span className="text-[#0f6fba] font-bold text-sm">{g.medico[0]?.toUpperCase()}</span>
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-sm">{g.medico}</p>
              <p className="text-xs text-slate-500">{g.especialidad}</p>
            </div>
          </div>
          <div className="divide-y divide-slate-50">
            {g.franjas.map((f, fi) => (
              <div key={fi} className="px-5 py-3 flex items-center gap-4 flex-wrap">
                <div className="flex gap-1 flex-wrap">
                  {[1,2,3,4,5,6,0].map(d => {
                    const agenda = f.dias.find(a => a.dia_semana === d);
                    return agenda ? (
                      <span key={d} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${agenda.activa ? 'bg-blue-50 text-[#0f6fba] border-blue-200' : 'bg-slate-50 text-slate-400 border-slate-200 line-through'}`}>
                        {DIAS_CORTO[d]}
                      </span>
                    ) : (
                      <span key={d} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs text-slate-200 border border-transparent">{DIAS_CORTO[d]}</span>
                    );
                  })}
                </div>
                <div className="text-sm text-slate-600 font-medium">{f.hora_inicio} – {f.hora_fin}</div>
                <div className="text-xs text-slate-400">{f.duracion_turno} min por turno</div>
                <div className="ml-auto flex gap-1 flex-wrap">
                  {f.dias.map(a => (
                    <div key={a.id} className="flex gap-1">
                      <button onClick={() => onEditar(a)} className="text-xs px-2 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors">
                        {DIAS[a.dia_semana]}
                      </button>
                      {puedeEliminar && (
                        <button onClick={() => onDesactivar(a)} className="text-xs px-2 py-1 rounded border border-slate-100 text-red-400 hover:bg-red-50 hover:border-red-200 transition-colors">✕</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
