export function ahora() {
  const d = new Date();
  return formatearFechaHora(d);
}

export function formatearFechaHora(d) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function fechaHoy() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function sumarHoras(fechaHoraTexto, horas) {
  const d = new Date(fechaHoraTexto.replace(' ', 'T'));
  d.setHours(d.getHours() + horas);
  return formatearFechaHora(d);
}
