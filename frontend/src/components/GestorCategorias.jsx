import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { categoriasOrdenadas } from '../lib/draw.js';

/* Crear, renombrar, reordenar y eliminar categorías. `readOnly` = solo lista. */
export default function GestorCategorias({ readOnly }) {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const [nuevo, setNuevo] = useState('');
  const lista = categoriasOrdenadas(T.cats);
  const cuenta = (id) => T.players.filter((p) => (p.categoryId || null) === id).length;

  const crear = async (e) => {
    e.preventDefault();
    const r = await T.crearCategoria(nuevo);
    if (!r.ok) { toast(r.error, 'error'); return; }
    setNuevo(''); toast('Categoría creada.', 'ok', 2200);
  };
  const renombrar = async (c, valor) => {
    if (valor.trim() === c.name) return;
    const r = await T.renombrarCategoria(c.id, valor);
    if (!r.ok) toast(r.error, 'error');
  };
  const eliminar = async (c) => {
    const n = cuenta(c.id);
    const ok = await confirmar({ titulo: `Eliminar «${c.name}»`, textoOk: 'Eliminar', peligro: true,
      mensaje: n ? `${n} jugador(es) quedarán «Sin categoría». Los torneos del historial no cambian.` : 'La categoría no tiene jugadores asignados.' });
    if (ok && await T.eliminarCategoria(c.id)) toast('Categoría eliminada.', 'ok');
  };

  return (
    <div>
      {!readOnly && (
        <form className="adm-form" onSubmit={crear}>
          <input type="text" placeholder="Nueva categoría (ej. Quinta Categoría)" required autoComplete="off" value={nuevo} onChange={(e) => setNuevo(e.target.value)} />
          <button type="submit" className="btn-primary"><Plus size={18} /> Crear</button>
        </form>
      )}
      <p className="hint">El orden indica la fuerza: la <strong>primera es la más alta</strong>. El sorteo lo usa para repartir cada categoría de forma equilibrada entre los grupos.</p>
      <div className="adm-lista">
        {lista.length === 0 && <p className="hint">No hay categorías.{!readOnly && ' Crea la primera arriba.'}</p>}
        {lista.map((c, i) => (
          <div className="fila-cat" key={c.id}>
            <span className="cat-rank">{i + 1}</span>
            {readOnly ? <span style={{ flex: 1, fontWeight: 600 }}>{c.name}</span>
              : <input type="text" defaultValue={c.name} key={c.id + c.name} aria-label="Nombre de la categoría" onBlur={(e) => renombrar(c, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />}
            <span className="cat-count">{cuenta(c.id)} jug.</span>
            {!readOnly && (<>
              <button type="button" className="btn-icon" disabled={i === 0} onClick={() => T.moverCategoria(c.id, -1)} aria-label="Subir" title="Subir">↑</button>
              <button type="button" className="btn-icon" disabled={i === lista.length - 1} onClick={() => T.moverCategoria(c.id, 1)} aria-label="Bajar" title="Bajar">↓</button>
              <button type="button" className="btn-icon" onClick={() => eliminar(c)} aria-label="Eliminar" title="Eliminar"><Trash2 size={16} /></button>
            </>)}
          </div>
        ))}
      </div>
    </div>
  );
}
