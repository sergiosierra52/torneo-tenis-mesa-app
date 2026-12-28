import { useState } from 'react';
import Modal from './Modal.jsx';
import { ChipCategoria } from './Avisos.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import * as E from '../lib/engine.js';
import { resumenCategorias } from '../lib/draw.js';

/* Mover jugadores entre grupos después del sorteo */
export default function EditorGrupos({ onClose }) {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const s = T.t;
  const nf = T.nombreFn(s);
  const [draft, setDraft] = useState(() => Object.fromEntries(s.groups.map((g) => [g.id, g.playerIds.slice()])));

  const mover = (pid, destino) => {
    if (!destino) return;
    const nuevo = {};
    Object.keys(draft).forEach((gid) => { nuevo[gid] = draft[gid].filter((x) => x !== pid); });
    nuevo[destino].push(pid);
    setDraft(nuevo);
  };

  const plan = E.planAjusteDeGrupos(s, draft, nf);
  const analisis = T.analizarProvisional(draft);
  const pequenos = s.groups.filter((g) => draft[g.id].length < 2);
  const ctx = T.ctxSorteo(s);

  const aplicar = async () => {
    if (plan.perdidos) {
      const ok = await confirmar({ titulo: 'Se perderán resultados', textoOk: 'Mover de todos modos', peligro: true,
        mensaje: `Al mover jugadores se descartarán ${plan.perdidos} resultado(s) de partidos que ya no se jugarán en el mismo grupo.` });
      if (!ok) return;
    }
    T.aplicarAjusteGrupos(draft);
    onClose();
    toast('⚠ Ajuste manual de grupos aplicado. Los partidos se regeneraron.', 'warn', 6000);
  };

  return (
    <Modal wide onClose={onClose} title="Ajustar grupos manualmente">
      <p className="hint">Mueve jugadores de un grupo a otro con el selector «Mover a…». Los partidos se regeneran automáticamente y se conservan los resultados entre jugadores que siguen juntos.</p>
      <div className="editor-grupos-grid">
        {s.groups.map((g) => (
          <div className="editor-grupo" key={g.id}>
            <h5 className="editor-grupo-titulo">{g.name} <small>({draft[g.id].length})</small></h5>
            <div className="resumen-cats-grupo">
              {resumenCategorias(ctx, draft[g.id]).map((r) => <span className="resumen-cat mini" key={String(r.id)}><ChipCategoria id={r.id} corto /><strong>×{r.count}</strong></span>)}
            </div>
            {draft[g.id].map((pid) => {
              const j = T.jugadorDe(s, pid) || { categoryId: null };
              return (
                <div className="fila-mover" key={pid}>
                  <span className="fila-mover-nombre">{nf(pid)}</span><ChipCategoria id={j.categoryId} corto />
                  <select value="" onChange={(e) => mover(pid, e.target.value)} aria-label="Mover a otro grupo">
                    <option value="">Mover a…</option>
                    {s.groups.filter((o) => o.id !== g.id).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="resumen-editor">
        {plan.movimientos.length ? (<>
          <p><strong>{plan.movimientos.length}</strong> movimiento(s) pendiente(s).</p>
          {(pequenos.length || analisis.repeats.length || analisis.desbalance.length || analisis.tamanoDesigual || plan.perdidos) ? (
            <ul className="aviso-lista">
              {pequenos.length > 0 && <li className="txt-error">{pequenos.map((g) => g.name).join(', ')}: cada grupo necesita al menos 2 jugadores.</li>}
              {analisis.repeats.length > 0 && <li>{analisis.repeats.length} enfrentamiento(s) repetido(s) respecto al historial reciente.</li>}
              {analisis.desbalance.map((d, i) => <li key={i}>{d.categoria} desigual ({d.min}–{d.max} por grupo).</li>)}
              {analisis.tamanoDesigual && <li>Los grupos difieren en más de 1 jugador.</li>}
              {plan.perdidos > 0 && <li className="txt-error">Se perderán {plan.perdidos} resultado(s) ya registrados.</li>}
            </ul>
          ) : <p style={{ color: 'var(--verde-ink)' }}>Distribución equilibrada.</p>}
        </>) : <p>Sin cambios pendientes. Usa «Mover a…» en cada jugador.</p>}
      </div>
      <div className="modal-acciones">
        <button className="btn-primary" disabled={!plan.movimientos.length || pequenos.length > 0} onClick={aplicar}>Aplicar cambios</button>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
