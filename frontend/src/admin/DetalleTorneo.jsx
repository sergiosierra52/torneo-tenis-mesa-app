import { useState } from 'react';
import { FileSpreadsheet, ListOrdered, Braces } from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { Aviso } from '../components/Avisos.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { calcularTabla } from '../lib/engine.js';
import { fechaHora, tituloRonda } from '../lib/util.js';
import { aCSV, descargarArchivo, filasPartidos, filasPosiciones, slug } from '../lib/csv.js';

/* Detalle de un torneo del historial: podio, grupos con posiciones, cuadro y bitácora manual */
export default function DetalleTorneo({ id, ro, onClose }) {
  const T = useTorneo();
  const t = T.history.find((x) => x.id === id);
  const [nombre, setNombre] = useState(t ? t.name : '');
  if (!t) return null;
  const reg = (pid) => (T.players.find((p) => p.id === pid) || {}).name;
  const nom = (pid) => { const s = (t.playersSnapshot || []).find((p) => p.id === pid); return s ? s.name : (reg(pid) || '(jugador eliminado)'); };
  const cat = (pid) => { const s = (t.playersSnapshot || []).find((p) => p.id === pid); return s ? (s.categoryName || 'Sin categoría') : ''; };
  const nClasif = (t.config && t.config.classifyPerGroup) || 2;

  return (
    <Modal wide onClose={onClose} title="Detalle del torneo">
      <label className="adm-label-nombre">Nombre del torneo
        <input type="text" value={nombre} disabled={ro} onChange={(e) => setNombre(e.target.value)} onBlur={() => nombre.trim() && nombre.trim() !== t.name && T.renombrarTorneo(t.id, nombre)} />
      </label>
      <p className="hint">{t.status === 'finalizado' ? 'Finalizado' : 'En curso'} · {fechaHora(t.finishedAt || t.createdAt)} · {(t.playersSnapshot || []).length} jugadores</p>

      {t.championId && (
        <div className="det-podio">
          <div>🏆<small>Campeón</small><strong>{nom(t.championId)}</strong></div>
          {t.runnerUpId && <div>🥈<small>Subcampeón</small><strong>{nom(t.runnerUpId)}</strong></div>}
        </div>
      )}

      {(t.manualEdits || []).length > 0 && (
        <Aviso titulo="Modificaciones manuales de este torneo">
          <ul className="aviso-lista">{t.manualEdits.map((e) => <li key={e.id}><strong>{fechaHora(e.at)}</strong> · {e.type === 'grupos' ? 'Ajuste de grupos' : 'Clasificación'} — {e.detail}</li>)}</ul>
        </Aviso>
      )}

      <h4 className="adm-subtitulo">Fase de grupos</h4>
      {(t.groups || []).map((g) => {
        const tabla = calcularTabla(g, nom);
        const jugados = (g.matches || []).filter((m) => m.played);
        return (
          <div className="editor-grupo" key={g.id}>
            <h5 className="editor-grupo-titulo">{g.name}</h5>
            <div className="matriz-scroll scrollbar-fina">
              <table className="tabla-posiciones">
                <thead><tr><th>#</th><th>Jugador</th><th>Categoría</th><th>PJ</th><th>PG</th><th>PP</th><th>Pts</th><th>Dif</th></tr></thead>
                <tbody>{tabla.map((r, i) => (
                  <tr key={r.id} className={i < nClasif ? 'fila-clasifica' : ''}>
                    <td className="pos">{i + 1}</td>
                    <td className="nom">{nom(r.id)}{r.manual && r.posAuto !== i + 1 && <span className="badge-manual">✎ Manual</span>}</td>
                    <td className="cat"><span className="cat-badge cat-none">{cat(r.id)}</span></td>
                    <td>{r.pj}</td><td>{r.pg}</td><td>{r.pp}</td><td className="pts">{r.pts}</td><td>{r.diff > 0 ? '+' : ''}{r.diff}</td>
                  </tr>))}</tbody>
              </table>
            </div>
            <div className="det-partidos">
              {jugados.length ? jugados.map((m) => <span className="det-partido" key={m.id}>{nom(m.p1)} <b>{m.s1}–{m.s2}</b> {nom(m.p2)}</span>) : <small className="hint">Sin partidos jugados.</small>}
            </div>
          </div>
        );
      })}

      {t.bracket && (<>
        <h4 className="adm-subtitulo">Eliminación directa</h4>
        {t.bracket.rounds.map((ronda, r) => (
          <div className="det-ronda" key={r}>
            <p className="det-ronda-titulo">{tituloRonda(r, t.bracket.rounds.length)}</p>
            {ronda.map((m) => {
              if (!m.p1 && !m.p2) return null;
              if (m.bye) return <span className="det-partido" key={m.id}>{nom(m.p1 || m.p2)} <b>Bye</b></span>;
              if (!m.p1 || !m.p2) return null;
              return <span className={`det-partido ${m.played ? '' : 'pendiente'}`} key={m.id}>{nom(m.p1)} <b>{m.played ? `${m.s1}–${m.s2}` : 'vs'}</b> {nom(m.p2)}</span>;
            })}
          </div>
        ))}
      </>)}

      <div className="det-acciones">
        <button className="btn-outline btn-sm" onClick={() => descargarArchivo(`partidos-${slug(t.name)}.csv`, aCSV(filasPartidos(t, T.history, reg)), 'text/csv;charset=utf-8')}><FileSpreadsheet size={15} /> Partidos (CSV)</button>
        <button className="btn-outline btn-sm" onClick={() => descargarArchivo(`posiciones-${slug(t.name)}.csv`, aCSV(filasPosiciones(t, reg)), 'text/csv;charset=utf-8')}><ListOrdered size={15} /> Posiciones (CSV)</button>
        <button className="btn-outline btn-sm" onClick={() => descargarArchivo(`torneo-${slug(t.name)}.json`, JSON.stringify(t, null, 2), 'application/json')}><Braces size={15} /> JSON</button>
      </div>
    </Modal>
  );
}
