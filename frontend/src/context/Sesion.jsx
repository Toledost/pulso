import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/cliente.js';

const CtxSesion = createContext(null);

export function ProveedorSesion({ children }) {
  const [estado, setEstado] = useState({ cargando: true, usuario: null, demo: false, version: '', nombre_app: 'Pulso' });
  const navigate = useNavigate();

  const actualizar = useCallback(async () => {
    try {
      const d = await api.get('/auth/estado');
      setEstado({ cargando: false, usuario: d.sesion, demo: d.demo, version: d.version, nombre_app: d.nombre_app ?? 'Pulso' });
    } catch {
      setEstado(e => ({ ...e, cargando: false, usuario: null }));
    }
  }, []);

  useEffect(() => {
    actualizar();
    const handler = () => { actualizar(); navigate('/'); };
    window.addEventListener('sesion-invalida', handler);
    return () => window.removeEventListener('sesion-invalida', handler);
  }, [actualizar, navigate]);

  const salir = useCallback(async () => {
    await api.post('/auth/salir').catch(() => {});
    setEstado(e => ({ ...e, usuario: null }));
    navigate('/');
  }, [navigate]);

  return (
    <CtxSesion.Provider value={{ ...estado, actualizar, salir }}>
      {children}
    </CtxSesion.Provider>
  );
}

export function useSesion() {
  return useContext(CtxSesion);
}
