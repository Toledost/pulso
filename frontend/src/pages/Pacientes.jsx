import { useState, useRef } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Textarea, Aviso, Modal, Spinner } from '../components/ui.jsx';

export default function Pacientes() {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const timer = useRef(null);

  function buscar(texto) {
    setQ(texto);
    clearTimeout(timer.current);
    if (texto.length < 2) { setResultados([]); return; }
    setBuscando(true);
    timer.current = setTimeout(async () => {
      const r = await api.get(`/pacientes?q=${encodeURIComponent(texto)}`).catch(() => []);
      setResultados(r);
      setBuscando(false);
    }, 300);
  }

  function abrir(p = null) {
    setForm(p ?? { nombre_completo: '', dni: '', fecha_nacimiento: '', telefono_whatsapp: '', obra_social: '', num_afiliado: '', tipo_atencion: 'consulta', notas: '' });
    setError('');
    setModal(p ? 'editar' : 'nuevo');
  }

  async function guardar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      if (modal === 'nuevo') {
        await api.post('/pacientes', form);
      } else {
        await api.put(`/pacientes/${form.id}`, form);
      }
      setModal(null);
      buscar(q);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Pacientes</h1>
        <Boton onClick={() => abrir()}>
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" /></svg>
          Nuevo paciente
        </Boton>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z" clipRule="evenodd" />
          </svg>
        </div>
        <Input
          placeholder="Buscar por nombre o DNI..."
          value={q}
          onChange={e => buscar(e.target.value)}
          autoFocus
          className="pl-9"
        />
      </div>

      {buscando && <Spinner />}

      {!buscando && q.length >= 2 && resultados.length === 0 && (
        <div className="text-center py-12 text-slate-400 text-sm">
          No se encontraron pacientes para <strong>"{q}"</strong>
        </div>
      )}

      {resultados.length > 0 && (
        <Tarjeta>
          <table className="w-full text-sm fichas">
            <thead>
              <tr className="text-left border-b border-slate-100">
                <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Paciente</th>
                <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">DNI</th>
                <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Cobertura</th>
                <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Tipo</th>
                <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {resultados.map((p, i) => (
                <tr key={p.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${i === resultados.length - 1 ? 'border-b-0' : ''}`}>
                  <td data-t="Paciente" className="py-3.5 pr-4 font-medium text-slate-800">{p.nombre_completo}</td>
                  <td data-t="DNI" className="py-3.5 pr-4 font-mono text-slate-600">{p.dni}</td>
                  <td data-t="Cobertura" className="py-3.5 pr-4 text-slate-600">{p.obra_social ?? <span className="text-slate-400">Particular</span>}</td>
                  <td data-t="Tipo" className="py-3.5 pr-4 capitalize text-slate-600">{p.tipo_atencion}</td>
                  <td data-t="Acciones" className="py-3.5">
                    <Boton variante="fantasma" onClick={() => abrir(p)}>Editar</Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      )}

      <Modal abierto={!!modal} onCerrar={() => setModal(null)} titulo={modal === 'nuevo' ? 'Nuevo paciente' : 'Editar paciente'}>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          {error && <Aviso error>{error}</Aviso>}
          <div className="grid grid-cols-2 gap-4">
            <Campo label="Nombre completo" className="col-span-2">
              <Input required value={form.nombre_completo ?? ''} onChange={set('nombre_completo')} placeholder="Apellido, Nombre" />
            </Campo>
            <Campo label="DNI">
              <Input required value={form.dni ?? ''} onChange={set('dni')} placeholder="12345678" />
            </Campo>
            <Campo label="Fecha de nacimiento">
              <Input type="date" value={form.fecha_nacimiento ?? ''} onChange={set('fecha_nacimiento')} />
            </Campo>
            <Campo label="WhatsApp" ayuda="Cód. país + número, ej. 5491112345678">
              <Input type="tel" placeholder="5491112345678" value={form.telefono_whatsapp ?? ''} onChange={set('telefono_whatsapp')} />
            </Campo>
            <Campo label="Obra social">
              <Input placeholder="Dejar vacío si es particular" value={form.obra_social ?? ''} onChange={set('obra_social')} />
            </Campo>
            <Campo label="N° afiliado">
              <Input value={form.num_afiliado ?? ''} onChange={set('num_afiliado')} />
            </Campo>
            <Campo label="Tipo de atención">
              <Select value={form.tipo_atencion ?? 'consulta'} onChange={set('tipo_atencion')}>
                <option value="consulta">Consulta</option>
                <option value="estudio">Estudio</option>
              </Select>
            </Campo>
            <Campo label="Notas" className="col-span-2">
              <Textarea value={form.notas ?? ''} onChange={set('notas')} placeholder="Observaciones, alergias, etc." />
            </Campo>
          </div>
          <div className="flex gap-2 justify-end pt-1 border-t border-slate-100">
            <Boton variante="fantasma" type="button" onClick={() => setModal(null)}>Cancelar</Boton>
            <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Guardar paciente'}</Boton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
