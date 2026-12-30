import { useState, useEffect } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Aviso, Modal } from '../components/ui.jsx';

const DIAS = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

export default function Agendas() {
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
    setForm(a ?? { medico_id: '', especialidad_id: '', dia_semana: 1, hora_inicio: '08:00', hora_fin: '12:00', duracion_turno: 20, vigencia_desde: '', vigencia_hasta: '' });
    setError('');
    setModal(a ? 'editar' : 'nuevo');
  }

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      if (modal === 'nuevo') await api.post('/agendas', form);
      else await api.put(`/agendas/${form.id}`, form);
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
    : especialidades;;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Agendas</h1>
        <Boton onClick={() => abrir()}>+ Nueva agenda</Boton>
      </div>

      <Tarjeta>
        {lista.length === 0 ? <p className="text-slate-400 text-sm">Sin agendas configuradas</p> : (
          <table className="w-full text-sm fichas">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="pb-2 pr-4">Médico</th>
                <th className="pb-2 pr-4">Especialidad</th>
                <th className="pb-2 pr-4">Día</th>
                <th className="pb-2 pr-4">Horario</th>
                <th className="pb-2 pr-4">Duración</th>
                <th className="pb-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {lista.map(a => (
                <tr key={a.id} className={a.activa ? '' : 'opacity-50'}>
                  <td data-t="Médico" className="py-3 pr-4 font-medium">{a.medico}</td>
                  <td data-t="Especialidad" className="py-3 pr-4">{a.especialidad}</td>
                  <td data-t="Día" className="py-3 pr-4">{DIAS[a.dia_semana]}</td>
                  <td data-t="Horario" className="py-3 pr-4">{a.hora_inicio} – {a.hora_fin}</td>
                  <td data-t="Duración" className="py-3 pr-4">{a.duracion_turno} min</td>
                  <td data-t="Acciones" className="py-3">
                    <Boton variante="suave" onClick={() => abrir(a)}>Editar</Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>

      <Modal abierto={!!modal} onCerrar={() => setModal(null)} titulo={modal === 'nuevo' ? 'Nueva agenda' : 'Editar agenda'}>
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
            <Campo label="Día de la semana" className="col-span-2">
              <Select value={form.dia_semana ?? 1} onChange={set('dia_semana')}>
                {DIAS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </Select>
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
