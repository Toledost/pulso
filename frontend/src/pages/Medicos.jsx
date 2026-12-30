import { useState, useEffect } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Aviso, Modal } from '../components/ui.jsx';

export default function Medicos() {
  const [lista, setLista] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    const [m, e] = await Promise.all([
      api.get('/medicos').catch(() => []),
      api.get('/especialidades').catch(() => []),
    ]);
    setLista(m);
    setEspecialidades(e.filter(e => e.activa));
  }

  useEffect(() => { cargar(); }, []);

  async function abrir(m = null) {
    if (m) {
      const detalle = await api.get(`/medicos/${m.id}`).catch(() => m);
      setForm({ ...detalle, especialidades: (detalle.especialidades ?? []).map(e => e.id) });
    } else {
      setForm({ nombre_completo: '', matricula: '', telefono: '', email: '', especialidades: [] });
    }
    setError('');
    setModal(m ? 'editar' : 'nuevo');
  }

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      if (modal === 'nuevo') await api.post('/medicos', form);
      else await api.put(`/medicos/${form.id}`, form);
      setModal(null);
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  function toggleEsp(id) {
    setForm(f => ({
      ...f,
      especialidades: f.especialidades.includes(id)
        ? f.especialidades.filter(x => x !== id)
        : [...f.especialidades, id],
    }));
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Médicos</h1>
        <Boton onClick={() => abrir()}>+ Nuevo médico</Boton>
      </div>

      <Tarjeta>
        {lista.length === 0 ? <p className="text-slate-400 text-sm">Sin médicos registrados</p> : (
          <table className="w-full text-sm fichas">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="pb-2 pr-4">Nombre</th>
                <th className="pb-2 pr-4">Matrícula</th>
                <th className="pb-2 pr-4">Especialidades</th>
                <th className="pb-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {lista.map(m => (
                <tr key={m.id}>
                  <td data-t="Nombre" className="py-3 pr-4 font-medium">{m.nombre_completo}</td>
                  <td data-t="Matrícula" className="py-3 pr-4">{m.matricula}</td>
                  <td data-t="Especialidades" className="py-3 pr-4 text-slate-500">{m.especialidades_nombres ?? '—'}</td>
                  <td data-t="Acciones" className="py-3">
                    <Boton variante="suave" onClick={() => abrir(m)}>Editar</Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>

      <Modal abierto={!!modal} onCerrar={() => setModal(null)} titulo={modal === 'nuevo' ? 'Nuevo médico' : 'Editar médico'}>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {error && <Aviso error>{error}</Aviso>}
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Nombre completo" className="col-span-2">
              <Input required value={form.nombre_completo ?? ''} onChange={set('nombre_completo')} autoFocus />
            </Campo>
            <Campo label="Matrícula">
              <Input required value={form.matricula ?? ''} onChange={set('matricula')} />
            </Campo>
            <Campo label="Teléfono">
              <Input type="tel" value={form.telefono ?? ''} onChange={set('telefono')} />
            </Campo>
            <Campo label="Email" className="col-span-2">
              <Input type="email" value={form.email ?? ''} onChange={set('email')} />
            </Campo>
          </div>
          <Campo label="Especialidades">
            <div className="flex flex-wrap gap-2 mt-1">
              {especialidades.map(e => (
                <button key={e.id} type="button" onClick={() => toggleEsp(e.id)}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${(form.especialidades ?? []).includes(e.id) ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 hover:border-blue-400'}`}>
                  {e.nombre}
                </button>
              ))}
            </div>
          </Campo>
          <div className="flex gap-2 justify-end">
            <Boton variante="suave" type="button" onClick={() => setModal(null)}>Cancelar</Boton>
            <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Guardar'}</Boton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
