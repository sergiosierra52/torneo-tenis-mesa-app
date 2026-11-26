import { useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { norm } from '../lib/util.js';
import { ChipCategoria, OpcionesCategoria } from '../components/Avisos.jsx';

function estadisticas(history) {
  const st = {};
  const get = (id) => st[id] || (st[id] = { torneos: 0, titulos: 0, sub: 0 });
  history.filter((t) => t.status === 'finalizado').forEach((t) => {
    (t.playersSnapshot || []).forEach((p) => { get(p.id).torneos++; });
    if (t.championId) get(t.championId).titulos++;
    if (t.runnerUpId) get(t.runnerUpId).sub++;
  });
  return st;
}

/* Registro de jugadores: editar nombre/categoría (administrador) o solo consultar (usuario) */
export default function JugadoresTab({ ro }) {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const [filtro, setFiltro] = useState('');
  const [nuevo, setNuevo] = useState({ nombre: '', cat: '' });
  const st = estadisticas(T.history);
  const lista = [...T.players].sort((a, b) => a.name.localeCompare(b.name)).filter((p) => !filtro || norm(p.name).includes(norm(filtro)));

  const crear = async (e) => {
    e.preventDefault();
    const r = await T.crearJugadorRegistro(nuevo.nombre, nuevo.cat || null);
    if (!r.ok) { toast(r.error, 'error'); return; }
    setNuevo({ nombre: '', cat: '' }); toast('Jugador agregado al registro.', 'ok', 2200);
  };
  const eliminar = async (p) => {
    const ok = await confirmar({ titulo: `Eliminar a ${p.name}`, textoOk: 'Eliminar', peligro: true, mensaje: 'Se eliminará del registro. Los torneos del historial conservan su nombre y resultados.' });
    if (!ok) return;
    const r = await T.eliminarJugadorRegistro(p.id);
    toast(r.ok ? 'Jugador eliminado del registro.' : r.error, r.ok ? 'ok' : 'error');
  };

  return (
    <div className="panel">
      <h3 className="adm-titulo">Registro de jugadores ({T.players.length})</h3>
      <p className="hint">{ro ? 'Consulta de jugadores y sus categorías.' : 'Edita el nombre o la categoría de cualquier jugador en cualquier momento. Los cambios se guardan al instante.'}</p>
      {!ro && (
        <form className="adm-form" onSubmit={crear}>
          <input type="text" placeholder="Nombre del nuevo jugador" required autoComplete="off" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
          <select value={nuevo.cat} onChange={(e) => setNuevo({ ...nuevo, cat: e.target.value })} aria-label="Categoría"><OpcionesCategoria /></select>
          <button type="submit" className="btn-primary"><UserPlus size={18} /> Agregar</button>
        </form>
      )}
      <input type="text" placeholder="Buscar jugador…" value={filtro} onChange={(e) => setFiltro(e.target.value)} style={{ marginBottom: '1rem' }} />
      <div className="adm-lista">
        {lista.length === 0 && <p className="hint">No hay jugadores que coincidan.</p>}
        {lista.map((p) => {
          const s = st[p.id] || { torneos: 0, titulos: 0, sub: 0 };
          const enTorneo = T.t.players.some((x) => x.id === p.id);
          return (
            <div className="adm-fila-jugador" key={p.id} style={ro ? { gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) auto' } : undefined}>
              {ro ? <span style={{ fontWeight: 600 }}>{p.name}</span>
                : <input type="text" defaultValue={p.name} key={p.id + p.name} aria-label="Nombre del jugador"
                    onBlur={async (e) => { if (e.target.value.trim() !== p.name) { const ok = await T.actualizarJugador(p.id, { name: e.target.value }); if (ok) toast('Nombre actualizado.', 'ok', 1800); else e.target.value = p.name; } }}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />}
              {ro ? <span><ChipCategoria id={p.categoryId} /></span>
                : <select value={p.categoryId || ''} aria-label="Categoría" onChange={async (e) => { if (await T.actualizarJugador(p.id, { categoryId: e.target.value || null })) toast('Categoría actualizada.', 'ok', 1800); }}><OpcionesCategoria /></select>}
              <div className="adm-stats">
                <span title="Torneos finalizados">🎮 {s.torneos}</span><span title="Campeonatos">🏆 {s.titulos}</span><span title="Subcampeonatos">🥈 {s.sub}</span>
                {enTorneo && !ro && <span className="badge-clasificado" title="Inscrito en el torneo actual">En torneo</span>}
              </div>
              {!ro && <button type="button" className="btn-icon" onClick={() => eliminar(p)} title="Eliminar del registro" aria-label="Eliminar del registro"><Trash2 size={16} /></button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
