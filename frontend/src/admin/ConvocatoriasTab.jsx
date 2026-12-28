import { correoVisible } from '../lib/util.js';
import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Eye, EyeOff, Users } from 'lucide-react';
import { api } from '../lib/api.js';
import { uid } from '../lib/util.js';
import { useUI } from '../context/UIContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';

const VACIA = { nombre: '', fecha: '', hora: '', lugar: '', cupo: '16', descripcion: '', publicada: true };
const fechaBonita = (value) => new Date(value).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export default function ConvocatoriasTab() {
  const { toast } = useUI();
  const T = useTorneo();
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(VACIA);
  const [inscritos, setInscritos] = useState({});
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try { setLista(await api.get('/convocatorias/admin')); }
    catch (e) { toast(e.message, 'error'); }
    finally { setCargando(false); }
  }, [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const crear = async (e) => {
    e.preventDefault();
    try {
      const { fecha, hora, ...datos } = form;
      await api.post('/convocatorias', { ...datos, id: uid('conv'), cupo: Number(form.cupo), fecha: new Date(`${fecha}T${hora}`).toISOString() });
      setForm(VACIA); toast(form.publicada ? 'Torneo publicado; ya pueden inscribirse aunque aún no haya participantes.' : 'Borrador guardado.', 'ok'); await cargar();
    } catch (err) { toast(err.message, 'error'); }
  };

  const alternarPublicacion = async (torneo) => {
    try { await api.patch(`/convocatorias/${torneo.id}/publicacion`, { publicada: !torneo.publicada }); await cargar(); }
    catch (e) { toast(e.message, 'error'); }
  };

  const verInscritos = async (id) => {
    if (inscritos[id]) { setInscritos((actual) => ({ ...actual, [id]: null })); return; }
    try {
      const listaInscritos = await api.get(`/convocatorias/${id}/inscritos`);
      setInscritos((actual) => ({ ...actual, [id]: listaInscritos }));
    }
    catch (e) { toast(e.message, 'error'); }
  };

  const agregarAlTorneo = async (id) => {
    const filas = inscritos[id] || [];
    let agregados = 0;
    for (const fila of filas) {
      const resultado = await T.inscribir(`${fila.usuario.nombre} ${fila.usuario.apellido}`, null);
      if (resultado.ok) agregados++;
    }
    toast(agregados ? `Se agregaron ${agregados} jugador(es) a la lista para el sorteo.` : 'No hubo jugadores nuevos para agregar.', agregados ? 'ok' : 'info');
  };

  return (
    <div className="panel">
      <h3 className="adm-titulo">Crear torneo y abrir inscripciones</h3>
      <form className="convocatoria-form" onSubmit={crear}>
        <label className="campo">Nombre del torneo<input type="text" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} maxLength={160} required /></label>
        <div className="convocatoria-fecha-grid">
          <label className="campo">Fecha<input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} required /></label>
          <label className="campo">Hora<input type="time" value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })} required /></label>
          <label className="campo">Cupo de jugadores<input type="number" min="2" max="1000" value={form.cupo} onChange={(e) => setForm({ ...form, cupo: e.target.value })} required /></label>
        </div>
        <label className="campo">Lugar<input type="text" value={form.lugar} onChange={(e) => setForm({ ...form, lugar: e.target.value })} maxLength={200} /></label>
        <label className="campo">Descripción<textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} maxLength={1000} rows={3} /></label>
        <label className="chk convocatoria-publicar-check"><input type="checkbox" checked={form.publicada} onChange={(e) => setForm({ ...form, publicada: e.target.checked })} />Publicar inmediatamente para que los usuarios puedan inscribirse</label>
        <button className="btn-primary" type="submit"><CalendarPlus size={16} />{form.publicada ? 'Crear y publicar torneo' : 'Guardar borrador'}</button>
      </form>

      <h3 className="adm-titulo convocatorias-admin-titulo">Convocatorias ({lista.length})</h3>
      {cargando ? <p className="hint">Cargando…</p> : lista.length === 0 ? <p className="hint">Aún no has creado convocatorias.</p> : (
        <div className="convocatorias-lista">
          {lista.map((torneo) => (
            <article className="convocatoria-item" key={torneo.id}>
              <div className="convocatoria-info">
                <h3>{torneo.nombre}</h3>
                <p><CalendarPlus size={15} />{fechaBonita(torneo.fecha)} · {torneo.lugar || 'Lugar por confirmar'} · Inscritos {torneo.inscritos}/{torneo.cupo}</p>
                <span className={'convocatoria-estado' + (torneo.publicada ? ' publicada' : '')}>{torneo.publicada ? 'Publicada' : 'Borrador'}</span>
              </div>
              <div className="convocatoria-acciones">
                <button className="btn-outline btn-sm" type="button" onClick={() => verInscritos(torneo.id)}><Users size={15} />Inscritos</button>
                <button className="btn-primary btn-sm" type="button" onClick={() => alternarPublicacion(torneo)}>
                  {torneo.publicada ? <><EyeOff size={15} />Ocultar</> : <><Eye size={15} />Publicar</>}
                </button>
              </div>
              {inscritos[torneo.id] && (
                <div className="convocatoria-inscritos">
                  {inscritos[torneo.id].length > torneo.cupo && <p className="aviso aviso-warn">Esta convocatoria ya tiene más inscritos que el cupo configurado. No se aceptarán nuevas inscripciones.</p>}
                  {inscritos[torneo.id].length ? inscritos[torneo.id].map((fila) => <p key={fila.id}>{fila.usuario.nombre} {fila.usuario.apellido} <small>@{fila.usuario.username}{correoVisible(fila.usuario.email) && ` · ${fila.usuario.email}`}</small></p>) : <p className="hint">Aún no hay inscritos.</p>}
                  {inscritos[torneo.id].length > 0 && <button className="btn-outline btn-sm" type="button" disabled={T.t.groups.length > 0} onClick={() => agregarAlTorneo(torneo.id)} title={T.t.groups.length ? 'Solo disponible antes de realizar el sorteo' : 'Añade inscritos a la lista del torneo actual'}>Agregar inscritos al sorteo</button>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}