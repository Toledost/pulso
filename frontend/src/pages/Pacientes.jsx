import { useState, useRef } from 'react';
import { api } from '../api/cliente.js';
import { Tarjeta, Boton, Campo, Input, Select, Aviso, Modal, Spinner } from '../components/ui.jsx';

export default function Pacientes() {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const timer = useRef(null);

  function buscar(texto) {
    setQ(texto);
    clearTimeout(timer.current);
    if (texto.length < 2) { setResultados([]); return; }
    timer.current = setTimeout(async () => {
      const r = await api.get(`/pacientes?q=${encodeURIComponent(texto)}`).catch(() => []);
      setResultados(r);
    }, 300);
  }

  function abrir(p = null) {
    setForm(p ?? { nombre_completo: '', dni: '', fecha_nacimiento: '', telefono_whatsapp: '', obra_social: '', tipo_atencion: 'consulta', notas: '' });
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
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Pacientes</h1>
        <Boton onClick={() => abrir()}>+ Nuevo paciente</Boton>
      </div>

      <Input placeholder="Buscar por nombre o DNI..." value={q} onChange={e => buscar(e.target.value)} autoFocus />

      {resultados.length > 0 && (
        <Tarjeta>
          <table className="w-full text-sm fichas">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="pb-2 pr-4">Nombre</th>
                <th className="pb-2 pr-4">DNI</th>
                <th className="pb-2 pr-4">Obra social</th>
                <th className="pb-2 pr-4">Tipo</th>
                <th className="pb-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {resultados.map(p => (
                <tr key={p.id}>
                  <td data-t="Nombre" className="py-3 pr-4 font-medium">{p.nombre_completo}</td>
                  <td data-t="DNI" className="py-3 pr-4">{p.dni}</td>
                  <td data-t="Obra social" className="py-3 pr-4">{p.obra_social ?? 'Particular'}</td>
                  <td data-t="Tipo" className="py-3 pr-4 capitalize">{p.tipo_atencion}</td>
                  <td data-t="Acciones" className="py-3">
                    <Boton variante="suave" onClick={() => abrir(p)}>Editar</Boton>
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
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Nombre completo" className="col-span-2">
              <Input required value={form.nombre_completo ?? ''} onChange={set('nombre_completo')} />
            </Campo>
            <Campo label="DNI">
              <Input required value={form.dni ?? ''} onChange={set('dni')} />
            </Campo>
            <Campo label="Fecha de nacimiento">
              <Input type="date" value={form.fecha_nacimiento ?? ''} onChange={set('fecha_nacimiento')} />
            </Campo>
            <Campo label="WhatsApp" ayuda="Código de país + número">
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
              <Input value={form.notas ?? ''} onChange={set('notas')} />
            </Campo>
          </div>
          <div className="flex gap-2 justify-end">
            <Boton variante="suave" type="button" onClick={() => setModal(null)}>Cancelar</Boton>
            <Boton type="submit" disabled={cargando}>{cargando ? 'Guardando...' : 'Guardar'}</Boton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
