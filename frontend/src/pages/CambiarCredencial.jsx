import { useState } from 'react';
import { api } from '../api/cliente.js';
import { useSesion } from '../context/Sesion.jsx';
import { Tarjeta, Boton, Campo, Input, Aviso } from '../components/ui.jsx';

export default function CambiarCredencial() {
  const { usuario, actualizar, salir } = useSesion();
  const [form, setForm] = useState({ actual: '', nueva: '', repetida: '' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    if (form.nueva !== form.repetida) {
      setError('Las contraseñas nuevas no coinciden');
      return;
    }
    if (form.nueva.length < 8) {
      setError('La contraseña nueva debe tener al menos 8 caracteres');
      return;
    }
    setCargando(true);
    setError('');
    try {
      await api.post('/auth/cambiar-credencial', { actual: form.actual, nueva: form.nueva });
      await actualizar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-sm">
        <Tarjeta titulo="Cambiar contraseña">
          <p className="text-sm text-slate-600 mb-5">
            Hola {usuario?.nombre}. Estás usando una contraseña temporal — cambiala para continuar.
          </p>
          <form onSubmit={guardar} className="flex flex-col gap-4">
            {error && <Aviso error>{error}</Aviso>}
            <Campo label="Contraseña actual">
              <Input
                type="password"
                autoFocus
                required
                value={form.actual}
                onChange={set('actual')}
              />
            </Campo>
            <Campo label="Nueva contraseña (mínimo 8 caracteres)">
              <Input
                type="password"
                required
                minLength={8}
                value={form.nueva}
                onChange={set('nueva')}
              />
            </Campo>
            <Campo label="Repetir nueva contraseña">
              <Input
                type="password"
                required
                minLength={8}
                value={form.repetida}
                onChange={set('repetida')}
              />
            </Campo>
            <Boton type="submit" disabled={cargando} className="w-full justify-center">
              {cargando ? 'Guardando...' : 'Cambiar y entrar'}
            </Boton>
          </form>
          <button onClick={salir} className="mt-4 text-sm text-slate-400 hover:underline">
            Salir
          </button>
        </Tarjeta>
      </div>
    </div>
  );
}
