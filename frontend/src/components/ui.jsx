import { useEffect, useRef, useState } from 'react';

export function Tarjeta({ titulo, accion, children, className = '' }) {
  return (
    <section className={`bg-white rounded-xl border border-slate-200 p-5 ${className}`}>
      {(titulo || accion) && (
        <div className="flex items-center justify-between mb-4">
          {titulo && <h2 className="text-lg font-semibold text-slate-800">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function Boton({ variante = 'primario', type = 'button', disabled, onClick, children, className = '' }) {
  const base = 'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
  const variantes = {
    primario: 'bg-blue-600 text-white hover:bg-blue-700',
    suave: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
    peligro: 'bg-red-600 text-white hover:bg-red-700',
    enlace: 'text-blue-600 hover:underline px-0 py-0',
    enlacePeligro: 'text-red-600 hover:underline px-0 py-0',
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${variantes[variante]} ${className}`}>
      {children}
    </button>
  );
}

export function Campo({ label, ayuda, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      {children}
      {ayuda && <p className="text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}

const inputBase = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';
export { inputBase };

export function Input(props) {
  return <input {...props} className={`${inputBase} ${props.className ?? ''}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${inputBase} ${props.className ?? ''}`}>
      {children}
    </select>
  );
}

export function Textarea(props) {
  return <textarea {...props} className={`${inputBase} ${props.className ?? ''} min-h-[80px]`} />;
}

export function Aviso({ error, ok, alerta, children }) {
  if (!children) return null;
  const estilos = error
    ? 'bg-red-50 border-red-200 text-red-700'
    : ok
    ? 'bg-green-50 border-green-200 text-green-700'
    : 'bg-amber-50 border-amber-200 text-amber-700';
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm ${estilos}`}>
      {children}
    </div>
  );
}

export function Modal({ abierto, onCerrar, titulo, children }) {
  const ref = useRef(null);
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    if (abierto) {
      setMontado(true);
      requestAnimationFrame(() => ref.current?.showModal());
    } else {
      ref.current?.close();
      setMontado(false);
    }
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onCancel={onCerrar}
      className="rounded-xl shadow-2xl p-0 w-full max-w-lg backdrop:bg-black/40 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between p-5 border-b border-slate-200">
        <h3 className="text-lg font-semibold">{titulo}</h3>
        <button onClick={onCerrar} className="text-slate-400 hover:text-slate-600 text-xl leading-none">&times;</button>
      </div>
      <div className="p-5 overflow-y-auto">
        {montado && children}
      </div>
    </dialog>
  );
}

export function Badge({ estado }) {
  const estilos = {
    pendiente:  'bg-amber-100 text-amber-700',
    confirmado: 'bg-green-100 text-green-700',
    cancelado:  'bg-red-100 text-red-700',
    ausente:    'bg-slate-100 text-slate-600',
    atendido:   'bg-blue-100 text-blue-700',
  };
  const labels = {
    pendiente: 'Pendiente', confirmado: 'Confirmado', cancelado: 'Cancelado',
    ausente: 'Ausente', atendido: 'Atendido',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${estilos[estado] ?? 'bg-slate-100'}`}>
      {labels[estado] ?? estado}
    </span>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-8">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}
