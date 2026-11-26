import { useState } from 'react';
import { Eye, Trash2 } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { fechaCorta } from '../lib/util.js';
import DetalleTorneo from './DetalleTorneo.jsx';

export default function HistorialTab({ ro }) {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const [ver, setVer] = useState(null);
  const lista = [...T.history].sort((a, b) => new Date(b.finishedAt || b.createdAt) - new Date(a.finishedAt || a.createdAt));
  const nom = (t, id) => { const s = (t.playersSnapshot || []).find((p) => p.id === id); return s ? s.name : '(jugador eliminado)'; };

  const eliminar = async (t) => {
    const ok = await confirmar({ titulo: 'Eliminar del historial', textoOk: 'Eliminar', peligro: true, mensaje: `Se borrará «${t.name}» y todos sus resultados. Esta acción no se puede deshacer.` });
    if (!ok) return;
    const r = await T.eliminarTorneo(t.id);
    toast(r.ok ? 'Torneo eliminado del historial.' : r.error, r.ok ? 'ok' : 'error', r.ok ? 4200 : 6000);
  };

  if (!lista.length) {
    return <div className="panel"><h3 className="adm-titulo">Historial de torneos</h3><p className="hint">Todavía no hay torneos guardados. Cada torneo aparece aquí en cuanto se realiza el sorteo de grupos.</p></div>;
  }
  return (
    <div className="panel">
      <h3 className="adm-titulo">Historial de torneos ({lista.length})</h3>
      <div className="adm-lista">
        {lista.map((t) => {
          const fin = t.status === 'finalizado';
          const actual = !ro && t.id === T.t.tournamentId;
          return (
            <div className="adm-torneo" key={t.id}>
              <div className="adm-torneo-info">
                <p className="adm-torneo-nombre">{t.name} {actual && <span className="badge-clasificado">Actual</span>} <span className={`badge-estado ${fin ? 'fin' : 'curso'}`}>{fin ? 'Finalizado' : 'En curso'}</span></p>
                <p className="adm-torneo-meta">{fechaCorta(t.finishedAt || t.createdAt)} · {(t.playersSnapshot || []).length} jugadores · {(t.groups || []).length} grupos
                  {(t.manualEdits || []).length > 0 && <> · <span className="txt-warn">⚠ {t.manualEdits.length} edición(es) manual(es)</span></>}</p>
                {fin && <p className="adm-torneo-podio">🏆 <strong>{nom(t, t.championId)}</strong>{t.runnerUpId && <> · 🥈 {nom(t, t.runnerUpId)}</>}</p>}
              </div>
              <div className="adm-torneo-acciones">
                <button className="btn-outline btn-sm" onClick={() => setVer(t.id)}><Eye size={15} /> Ver</button>
                {!ro && <button className="btn-icon" onClick={() => eliminar(t)} title="Eliminar del historial" aria-label="Eliminar del historial"><Trash2 size={16} /></button>}
              </div>
            </div>
          );
        })}
      </div>
      {ver && <DetalleTorneo id={ver} ro={ro} onClose={() => setVer(null)} />}
    </div>
  );
}
