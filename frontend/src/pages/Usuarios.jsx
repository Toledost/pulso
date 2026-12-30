import { useState, useEffect } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Aviso, Modal } from '../components/ui.jsx';

export default function Usuarios() {
  const [lista, setLista] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre: '', usuario: '', password: '', rol: 'secretaria' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    const data = await api.get('/usuarios').catch(() => []);
    setLista(data);
  }

  useEffect(() => { cargar(); }, []);

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      await api.post('/usuarios', form);
      setModal(false);
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function toggle(u) {
    await api.patch(`/usuarios/${u.id}/toggle`).catch(err => alert(err.message));
    cargar();
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Usuarios</h1>
        <Boton onClick={() => { setForm({ nombre: '', usuario: '', password: '', rol: 'secretaria' }); setError(''); setModal(true); }}>+ Nuevo usuario</Boton>
      </div>

      <Tarjeta>
        <table className="w-full text-sm fichas">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-100">
              <th className="pb-2 pr-4">Nombre</th>
              <th className="pb-2 pr-4">Usuario</th>
              <th className="pb-2 pr-4">Rol</th>
              <th className="pb-2 pr-4">Estado</th>
              <th className="pb-2">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {lista.map(u => (
              <tr key={u.id}>
                <td data-t="Nombre" className="py-3 pr-4 font-medium">{u.nombre}</td>
                <td data-t="Usuario" className="py-3 pr-4">{u.usuario}</td>
                <td data-t="Rol" className="py-3 pr-4 capitalize">{u.rol}</td>
                <td data-t="Estado" className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td data-t="Acciones" className="py-3">
                  {u.rol !== 'superadmin' && (
                    <Boton variante={u.activo ? 'enlacePeligro' : 'enlace'} onClick={() => toggle(u)}>
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </Boton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>

      <Modal abierto={modal} onCerrar={() => setModal(false)} titulo="Nuevo usuario">
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {error && <Aviso error>{error}</Aviso>}
          <Campo label="Nombre completo">
            <Input required value={form.nombre} onChange={set('nombre')} autoFocus />
          </Campo>
          <Campo label="Nombre de usuario">
            <Input required value={form.usuario} onChange={set('usuario')} />
          </Campo>
          <Campo label="Contraseña">
            <Input type="password" required value={form.password} onChange={set('password')} />
          </Campo>
          <Campo label="Rol">
            <Select value={form.rol} onChange={set('rol')}>
              <option value="admin">Admin</option>
              <option value="secretaria">Secretaria</option>
              <option value="medico">Médico</option>
            </Select>
          </Campo>
          <div className="flex gap-2 justify-end">
            <Boton variante="suave" type="button" onClick={() => setModal(false)}>Cancelar</Boton>
            <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Crear usuario'}</Boton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
