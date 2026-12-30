import { useState } from 'react';
import { useSesion } from '../context/Sesion.jsx';
import { api } from '../api/cliente.js';
import { Boton, Campo, Input, Aviso } from '../components/ui.jsx';

export default function Login() {
  const { actualizar, nombre_app } = useSesion();
  const [form, setForm] = useState({ usuario: '', password: '' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      await api.post('/auth/ingresar', form);
      await actualizar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-blue-600 mb-1">{nombre_app}</h1>
        <p className="text-slate-500 text-sm mb-6">Sistema de turnos</p>
        <form onSubmit={enviar} className="flex flex-col gap-4">
          <Campo label="Usuario">
            <Input
              autoFocus
              value={form.usuario}
              onChange={e => setForm(f => ({ ...f, usuario: e.target.value }))}
              placeholder="usuario"
            />
          </Campo>
          <Campo label="Contraseña">
            <Input
              type="password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="••••••••"
            />
          </Campo>
          {error && <Aviso error>{error}</Aviso>}
          <Boton type="submit" disabled={cargando} className="w-full justify-center">
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </Boton>
        </form>
      </div>
    </div>
  );
}
