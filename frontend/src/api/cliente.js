async function llamar(metodo, ruta, cuerpo) {
  const opciones = {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  };
  if (cuerpo !== undefined) opciones.body = JSON.stringify(cuerpo);

  const res = await fetch(`/api${ruta}`, opciones);
  const datos = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (datos.codigo === 'SIN_SESION' || datos.codigo === 'DEBE_CAMBIAR_PIN') {
      window.dispatchEvent(new CustomEvent('sesion-invalida', { detail: datos }));
    }
    const err = new Error(datos.error ?? `Error ${res.status}`);
    err.codigo = datos.codigo;
    err.status = res.status;
    throw err;
  }

  return datos;
}

export const api = {
  get: (ruta) => llamar('GET', ruta),
  post: (ruta, cuerpo) => llamar('POST', ruta, cuerpo),
  put: (ruta, cuerpo) => llamar('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo) => llamar('PATCH', ruta, cuerpo),
  borrar: (ruta) => llamar('DELETE', ruta),
};

export function useDatos(ruta) {
  const [datos, setDatos] = React.useState(null);
  const [error, setError] = React.useState(null);
  const [cargando, setCargando] = React.useState(true);

  const cargar = React.useCallback(() => {
    if (!ruta) return;
    setCargando(true);
    setError(null);
    api.get(ruta)
      .then(d => { setDatos(d); setCargando(false); })
      .catch(e => { setError(e.message); setCargando(false); });
  }, [ruta]);

  React.useEffect(() => { cargar(); }, [cargar]);

  return { datos, error, cargando, recargar: cargar };
}

// Importar React para useDatos
import React from 'react';
