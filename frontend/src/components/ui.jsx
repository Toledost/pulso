import { useEffect, useRef, useState } from 'react';

export function Tarjeta({ titulo, accion, children, className = '' }) {
  return (
    <section className={`bg-white rounded-xl border border-slate-200 shadow-sm p-6 ${className}`}>
      {(titulo || accion) && (
        <div className="flex items-center justify-between mb-5">
          {titulo && <h2 className="text-base font-semibold text-slate-700 tracking-tight">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function Boton({ variante = 'primario', type = 'button', disabled, onClick, children, className = '' }) {
  const base = 'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-1';
  const variantes = {
    primario:      'bg-[#0f6fba] text-white hover:bg-[#0a5a9c] focus:ring-[#0f6fba] shadow-sm',
    suave:         'bg-slate-100 text-slate-700 hover:bg-slate-200 focus:ring-slate-400',
    peligro:       'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-sm',
    enlace:        'text-[#0f6fba] hover:underline px-0 py-0 focus:ring-0',
    enlacePeligro: 'text-red-600 hover:underline px-0 py-0 focus:ring-0',
    fantasma:      'border border-slate-300 text-slate-700 hover:bg-slate-50 focus:ring-slate-400',
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${variantes[variante] ?? variantes.primario} ${className}`}>
      {children}
    </button>
  );
}

export function Campo({ label, ayuda, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</label>}
      {children}
      {ayuda && <p className="text-xs text-slate-400">{ayuda}</p>}
    </div>
  );
}

const inputBase = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f6fba]/30 focus:border-[#0f6fba] transition-colors';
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
  return <textarea {...props} className={`${inputBase} ${props.className ?? ''} min-h-[80px] resize-none`} />;
}

export function Aviso({ error, ok, alerta, children }) {
  if (!children) return null;
  const estilos = error
    ? 'bg-red-50 border-red-200 text-red-700'
    : ok
    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
    : 'bg-amber-50 border-amber-200 text-amber-700';
  const icono = error ? '✕' : ok ? '✓' : '!';
  return (
    <div className={`flex items-start gap-2.5 border rounded-lg px-4 py-3 text-sm ${estilos}`}>
      <span className="font-bold mt-0.5 shrink-0">{icono}</span>
      <span>{children}</span>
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
      className="m-auto rounded-2xl shadow-2xl p-0 w-full max-w-lg border border-slate-200 backdrop:bg-slate-900/50 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 rounded-t-2xl">
        <h3 className="text-base font-semibold text-slate-800">{titulo}</h3>
        <button
          onClick={onCerrar}
          className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors text-lg leading-none"
        >
          &times;
        </button>
      </div>
      <div className="px-6 py-5 overflow-y-auto">
        {montado && children}
      </div>
    </dialog>
  );
}

export function Badge({ estado }) {
  const estilos = {
    pendiente:  'bg-amber-50 text-amber-700 border border-amber-200',
    confirmado: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    cancelado:  'bg-red-50 text-red-600 border border-red-200',
    ausente:    'bg-slate-100 text-slate-500 border border-slate-200',
    atendido:   'bg-blue-50 text-blue-700 border border-blue-200',
  };
  const labels = {
    pendiente: 'Pendiente', confirmado: 'Confirmado', cancelado: 'Cancelado',
    ausente: 'Ausente', atendido: 'Atendido',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${estilos[estado] ?? 'bg-slate-100 text-slate-500'}`}>
      {labels[estado] ?? estado}
    </span>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-7 h-7 border-[3px] border-slate-200 border-t-[#0f6fba] rounded-full animate-spin" />
    </div>
  );
}
