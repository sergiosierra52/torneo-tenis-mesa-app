import { useState } from 'react';
import Modal from './Modal.jsx';
import { Aviso } from './Avisos.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import * as E from '../lib/engine.js';
import { NOMBRES_POSICION } from '../lib/util.js';

/* Corrige las posiciones finales (1º, 2º, 3º, 4º…) de cada grupo; actualiza el cuadro solo */
export default function EditorClasificados({ onClose }) {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const s = T.t;
  const nf = T.nombreFn(s);
  const [draft, setDraft] = useState(() => Object.fromEntries(s.groups.map((g) => [g.id, E.calcularTabla(g, nf).map((r) => r.id)])));
  const plan = E.planEdicionClasificacion(s, draft, nf);

  const cambiar = (gid, i, nuevoId) => {
    const arr = [...draft[gid]];
    const j = arr.indexOf(nuevoId);
    if (j >= 0) [arr[i], arr[j]] = [arr[j], arr[i]];      // intercambio: nadie queda repetido
    setDraft({ ...draft, [gid]: arr });
  };
  const restablecer = () => setDraft(Object.fromEntries(s.groups.map((g) => [g.id, E.ordenAutomaticoDeGrupo(g, nf)])));

  const aplicar = async () => {
    if (!plan.cambios.length) { toast('No hay cambios que aplicar.', 'info'); onClose(); return; }
    if (s.bracket) {
      const perdidos = E.resultadosPerdidosPorPlan(s, plan, nf);
      const ok = await confirmar({
        titulo: 'Modificar clasificados', textoOk: 'Aplicar cambios', peligro: perdidos > 0,
        mensaje: 'Se registrará una modificación manual:\n• ' + plan.cambios.join('\n• ') +
          '\n\nLos cruces de eliminación directa se actualizarán automáticamente.' +
          (perdidos ? `\n⚠ ${perdidos} resultado(s) del cuadro se perderán porque cambian los rivales.` : '\nLos resultados del cuadro que no cambian de rivales se conservan.')
      });
      if (!ok) return;
    }
    T.aplicarClasificacion(plan);
    onClose();
    toast(s.bracket ? '⚠ Modificación manual aplicada: los cruces de eliminación directa fueron actualizados.' : '⚠ Modificación manual aplicada: las posiciones del grupo fueron corregidas.', 'warn', 6500);
  };

  return (
    <Modal wide onClose={onClose} title="Editar clasificados">
      <p className="hint">Corrige las posiciones finales de cada grupo (primer, segundo, tercer y cuarto clasificado…). Si eliges un jugador que ya ocupa otro puesto, ambos se intercambian.</p>
      <Aviso titulo="Modificación manual"><p>Al aplicar quedará registrado que las posiciones se modificaron a mano y los cruces de eliminación directa se actualizarán automáticamente.</p></Aviso>
      <div className="editor-grupos-grid">
        {s.groups.map((g) => {
          const stats = {}; E.calcularTabla({ ...g, manualOrder: null }, nf).forEach((r) => { stats[r.id] = r; });
          const orden = draft[g.id];
          const difiere = orden.some((id, i) => id !== E.ordenAutomaticoDeGrupo(g, nf)[i]);
          return (
            <div className="editor-grupo" key={g.id}>
              <h5 className="editor-grupo-titulo">{g.name} {difiere && <span className="badge-manual">✎ Distinto al automático</span>}</h5>
              {orden.map((id, i) => (
                <div className="fila-posicion" key={i}>
                  <div className="etiqueta-pos"><span className="n">{i + 1}º</span><span>{NOMBRES_POSICION[i] || `${i + 1}º puesto`}</span>{i < s.config.classifyPerGroup && <span className="badge-clasificado">Clasifica</span>}</div>
                  <select value={id} onChange={(e) => cambiar(g.id, i, e.target.value)} aria-label={`${NOMBRES_POSICION[i] || `${i + 1}º puesto`} de ${g.name}`}>
                    {g.playerIds.map((pid) => <option key={pid} value={pid}>{nf(pid)} — {stats[pid].pts} pts · {stats[pid].pj} PJ</option>)}
                  </select>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <p className="hint" style={{ marginTop: '0.75rem' }}>{plan.cambios.length ? `${plan.cambios.length} cambio(s) pendiente(s) de aplicar.` : 'Sin cambios pendientes.'}</p>
      <div className="modal-acciones">
        <button className="btn-primary" disabled={!plan.cambios.length} onClick={aplicar}>Aplicar cambios</button>
        <button className="btn-outline" onClick={restablecer}>Restablecer a automático</button>
        <button className="btn-outline" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
