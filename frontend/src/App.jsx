import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router';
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
import Actualizacion, { AvisoActualizacion } from './pages/Actualizacion.jsx';
import { Spinner } from './components/ui.jsx';
import { FranjaDemo } from './components/ModoDemo.jsx';

function Ico({ d, rule }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 shrink-0">
      <path fillRule={rule ?? 'nonzero'} clipRule={rule ?? 'nonzero'} d={d} />
    </svg>
  );
}

const iconos = {
  turnos:        <Ico rule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" />,
  pacientes:     <Ico d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z" />,
  agendas:       <Ico rule="evenodd" d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75Zm0 10.5a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1-.75-.75ZM2 10a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Z" />,
  medicos:       <Ico d="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM1.49 15.326a.78.78 0 0 1-.358-.442 3 3 0 0 1 4.308-3.516 6.484 6.484 0 0 0-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 0 1-2.07-.655ZM16.44 15.98a4.97 4.97 0 0 0 2.07-.654.78.78 0 0 0 .357-.442 3 3 0 0 0-4.308-3.517 6.484 6.484 0 0 1 1.907 3.96 2.32 2.32 0 0 1-.026.654ZM18 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.304 16.19a.844.844 0 0 1-.277-.71 5 5 0 0 1 9.947 0 .843.843 0 0 1-.277.71A6.975 6.975 0 0 1 10 18a6.974 6.974 0 0 1-4.696-1.81Z" />,
  especialidades:<Ico rule="evenodd" d="M9.243 3.03a1 1 0 0 1 1.514 0l6 6.5A1 1 0 0 1 16 11H4a1 1 0 0 1-.757-1.47l6-6.5ZM10 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />,
  usuarios:      <Ico rule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-5.5-2.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM10 12a5.99 5.99 0 0 0-4.793 2.39A6.483 6.483 0 0 0 10 16.5a6.483 6.483 0 0 0 4.793-2.11A5.99 5.99 0 0 0 10 12Z" />,
  actualizacion: <Ico rule="evenodd" d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z" />,
};

function NavItem({ to, label, icono }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
          isActive
            ? 'bg-[#0f6fba] text-white shadow-sm'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`
      }
    >
      {icono}
      {label}
    </NavLink>
  );
}

function Layout({ children }) {
  const { usuario, nombre_app, demo, version, salir } = useSesion();
  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <FranjaDemo />
      {['superadmin', 'admin'].includes(usuario?.rol) && <AvisoActualizacion />}
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-60 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm">
          <div className="px-5 py-5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#0f6fba] rounded-lg flex items-center justify-center shrink-0">
                <svg viewBox="0 0 20 20" fill="white" className="w-4 h-4">
                  <path fillRule="evenodd" d="M9.664 1.319a.75.75 0 0 1 .672 0 41.059 41.059 0 0 1 8.198 5.424.75.75 0 0 1-.254 1.285 31.372 31.372 0 0 0-7.86 3.83.75.75 0 0 1-.84 0 31.508 31.508 0 0 0-7.861-3.83.75.75 0 0 1-.254-1.285 41.059 41.059 0 0 1 8-5.424Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <span className="font-bold text-slate-800 text-sm leading-tight block">{nombre_app}</span>
                {demo && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">demo</span>}
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 flex flex-col gap-0.5">
            <NavItem to="/turnos"         label="Turnos"         icono={iconos.turnos} />
            <NavItem to="/pacientes"      label="Pacientes"      icono={iconos.pacientes} />
            <NavItem to="/agendas"        label="Agendas"        icono={iconos.agendas} />
            <NavItem to="/medicos"        label="Médicos"        icono={iconos.medicos} />
            <NavItem to="/especialidades" label="Especialidades" icono={iconos.especialidades} />
            {['superadmin', 'admin'].includes(usuario?.rol) && (
              <>
                <div className="my-2 border-t border-slate-100" />
                {usuario?.rol === 'superadmin' && <NavItem to="/usuarios" label="Usuarios" icono={iconos.usuarios} />}
                <NavItem to="/actualizacion" label="Actualización" icono={iconos.actualizacion} />
              </>
            )}
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold text-sm shrink-0">
                {usuario?.nombre?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{usuario?.nombre}</p>
                <p className="text-xs text-slate-500 capitalize">{usuario?.rol}</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">v{version}</span>
              <button
                onClick={salir}
                className="text-xs text-slate-500 hover:text-red-600 transition-colors font-medium"
              >
                Salir
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-auto">
          <div className="max-w-5xl mx-auto px-6 py-7">
            {children}
          </div>
        </main>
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
        <Route path="/actualizacion" element={<Protegida roles={['superadmin','admin']}><Actualizacion /></Protegida>} />
        <Route path="*" element={<Navigate to="/turnos" replace />} />
      </Routes>
    </Layout>
  );
}
