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
    <div className="min-h-screen flex bg-slate-50">
      <div className="hidden lg:flex lg:w-1/2 bg-[#0f6fba] flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 20 20" fill="white" className="w-5 h-5">
              <path d="M10 2a.75.75 0 0 1 .75.75v1.5h1.5a.75.75 0 0 1 0 1.5h-1.5v1.5a.75.75 0 0 1-1.5 0v-1.5h-1.5a.75.75 0 0 1 0-1.5h1.5v-1.5A.75.75 0 0 1 10 2ZM5.5 8a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5A.75.75 0 0 1 5.5 8ZM5.5 11a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5A.75.75 0 0 1 5.5 11ZM5.5 14a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 5.5 14Z" />
            </svg>
          </div>
          <span className="text-white font-bold text-lg">{nombre_app}</span>
        </div>
        <div>
          <h2 className="text-white text-3xl font-bold leading-snug mb-4">
            Sistema de gestión<br />de turnos médicos
          </h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Administrá turnos, pacientes y profesionales desde un solo lugar. Rápido, seguro y sin conexión a internet.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8 text-center">
            <h1 className="text-2xl font-bold text-[#0f6fba]">{nombre_app}</h1>
            <p className="text-slate-500 text-sm mt-1">Sistema de turnos</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
            <h2 className="text-xl font-semibold text-slate-800 mb-1">Bienvenido</h2>
            <p className="text-sm text-slate-500 mb-6">Ingresá con tu usuario y contraseña</p>

            <form onSubmit={enviar} className="flex flex-col gap-4">
              <Campo label="Usuario">
                <Input
                  autoFocus
                  autoComplete="username"
                  value={form.usuario}
                  onChange={e => setForm(f => ({ ...f, usuario: e.target.value }))}
                  placeholder="usuario"
                />
              </Campo>
              <Campo label="Contraseña">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                />
              </Campo>
              {error && <Aviso error>{error}</Aviso>}
              <Boton type="submit" disabled={cargando} className="w-full justify-center mt-1">
                {cargando ? 'Ingresando...' : 'Ingresar'}
              </Boton>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-400">Desarrollado por @toledo.st</p>
              <p className="font-serif text-xs font-black tracking-[2px] text-slate-300 mt-0.5">[ST+NB]</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
