import { Routes, Route, Navigate, Link, useNavigate } from 'react-router';
import { useSesion } from './context/Sesion.jsx';
import Login from './pages/Login.jsx';
import CambiarCredencial from './pages/CambiarCredencial.jsx';
import Turnos from './pages/Turnos.jsx';
import NuevoTurno from './pages/NuevoTurno.jsx';
import Pacientes from './pages/Pacientes.jsx';
import Medicos from './pages/Medicos.jsx';
import Especialidades from './pages/Especialidades.jsx';
import Agendas from './pages/Agendas.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Actualizacion from './pages/Actualizacion.jsx';
import { Spinner } from './components/ui.jsx';
import { FranjaDemo } from './components/ModoDemo.jsx';

function NavItem({ to, label }) {
  return (
    <Link to={to} className="block px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors">
      {label}
    </Link>
  );
}

function Layout({ children }) {
  const { usuario, nombre_app, demo, version, salir } = useSesion();
  return (
    <div className="min-h-screen flex flex-col">
      <FranjaDemo />
    <div className="flex flex-1">
      <aside className="w-56 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-200">
          <span className="font-bold text-blue-600 text-lg">{nombre_app}</span>
          {demo && <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">demo</span>}
        </div>
        <nav className="flex-1 p-3 flex flex-col gap-1">
          <NavItem to="/turnos" label="Turnos" />
          <NavItem to="/pacientes" label="Pacientes" />
          <NavItem to="/agendas" label="Agendas" />
          <NavItem to="/medicos" label="Médicos" />
          <NavItem to="/especialidades" label="Especialidades" />
          {usuario?.rol === 'superadmin' && <NavItem to="/usuarios" label="Usuarios" />}
          {usuario?.rol === 'superadmin' && <NavItem to="/actualizacion" label="Actualizacion" />}
        </nav>
        <div className="p-3 border-t border-slate-200 text-xs text-slate-500">
          <p className="font-medium text-slate-700">{usuario?.nombre}</p>
          <p className="capitalize">{usuario?.rol}</p>
          <p className="mt-1">v{version}</p>
          <button onClick={salir} className="mt-2 text-red-600 hover:underline text-xs">Salir</button>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
    </div>
  );
}

function Protegida({ children, roles }) {
  const { usuario, cargando } = useSesion();
  if (cargando) return <Spinner />;
  if (!usuario) return <Navigate to="/" replace />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/turnos" replace />;
  return children;
}

export default function App() {
  const { usuario, cargando } = useSesion();

  if (cargando) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  if (!usuario) return (
    <Routes>
      <Route path="*" element={<Login />} />
    </Routes>
  );

  if (usuario.debe_cambiar_pin) return <CambiarCredencial />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/turnos" replace />} />
        <Route path="/turnos" element={<Protegida><Turnos /></Protegida>} />
        <Route path="/turnos/nuevo" element={<Protegida roles={['superadmin','admin','secretaria']}><NuevoTurno /></Protegida>} />
        <Route path="/pacientes" element={<Protegida><Pacientes /></Protegida>} />
        <Route path="/medicos" element={<Protegida><Medicos /></Protegida>} />
        <Route path="/especialidades" element={<Protegida><Especialidades /></Protegida>} />
        <Route path="/agendas" element={<Protegida><Agendas /></Protegida>} />
        <Route path="/usuarios" element={<Protegida roles={['superadmin']}><Usuarios /></Protegida>} />
        <Route path="/actualizacion" element={<Protegida roles={['superadmin']}><Actualizacion /></Protegida>} />
        <Route path="*" element={<Navigate to="/turnos" replace />} />
      </Routes>
    </Layout>
  );
}
