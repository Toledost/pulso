import { useState, useEffect } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Aviso, Modal, Badge } from '../components/ui.jsx';

export default function Especialidades() {
  const [lista, setLista] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ nombre: '', descripcion: '' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    const data = await api.get('/especialidades').catch(() => []);
    setLista(data);
  }

  useEffect(() => { cargar(); }, []);

  function abrir(e = null) {
    setForm(e ? { id: e.id, nombre: e.nombre, descripcion: e.descripcion ?? '' } : { nombre: '', descripcion: '' });
    setError('');
    setModal(e ? 'editar' : 'nuevo');
  }

  async function guardar(ev) {
    ev.preventDefault();
    setCargando(true);
    setError('');
    try {
      if (modal === 'nuevo') await api.post('/especialidades', form);
      else await api.put(`/especialidades/${form.id}`, form);
      setModal(null);
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function toggle(e) {
    await api.patch(`/especialidades/${e.id}/toggle`).catch(err => alert(err.message));
    cargar();
  }

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Especialidades</h1>
        <Boton onClick={() => abrir()}>+ Nueva</Boton>
      </div>

      <Tarjeta>
        {lista.length === 0 ? <p className="text-slate-400 text-sm">Sin especialidades registradas</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="pb-2 pr-4">Nombre</th>
                <th className="pb-2 pr-4">Estado</th>
                <th className="pb-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {lista.map(e => (
                <tr key={e.id}>
                  <td className="py-3 pr-4 font-medium">{e.nombre}</td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.activa ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {e.activa ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td className="py-3 flex gap-2">
                    <Boton variante="suave" onClick={() => abrir(e)}>Editar</Boton>
                    <Boton variante={e.activa ? 'enlacePeligro' : 'enlace'} onClick={() => toggle(e)}>
                      {e.activa ? 'Desactivar' : 'Activar'}
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>

      <Modal abierto={!!modal} onCerrar={() => setModal(null)} titulo={modal === 'nuevo' ? 'Nueva especialidad' : 'Editar especialidad'}>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {error && <Aviso error>{error}</Aviso>}
          <Campo label="Nombre">
            <Input required value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} autoFocus />
          </Campo>
          <Campo label="Descripción" ayuda="Opcional">
            <Input value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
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
