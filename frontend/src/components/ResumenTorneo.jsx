import { useTorneo } from '../context/TorneoContext.jsx';
import { calcularSubcampeon, obtenerClasificados, todosLosPartidosJugados } from '../lib/engine.js';
import { calcularRanking } from '../lib/ranking.js';

/* Cómo quedó: quiénes pasan a eliminación y, al terminar, podio y cambios de categoría */
export default function ResumenTorneo({ s }) {
  const { nombreDe, history, players, cats } = useTorneo();
  if (!s.bracket && !todosLosPartidosJugados(s)) return null;
  const nombre = (id) => nombreDe(s, id);
  const pasan = obtenerClasificados(s, nombre);
  const sub = s.champion && calcularSubcampeon(s);
  const deAqui = new Set(s.players.map((p) => p.id));
  const cambios = s.champion ? calcularRanking(history, players, cats).filter((r) => deAqui.has(r.id) && r.movimiento) : [];
  const grupo = (tipo) => cambios.filter((r) => r.movimiento === tipo);

  return (
    <section className="panel resumen-torneo" aria-label="Cómo quedó">
      <h3 className="salon-titulo">Cómo quedó</h3>
      {s.champion && <p className="resumen-podio"><strong>🏆 {nombre(s.champion)}</strong>{sub && <span>Subcampeón: {nombre(sub)}</span>}</p>}
      <h4 className="subtitulo-tabla">Pasan a eliminación directa ({pasan.length})</h4>
      <ul className="resumen-lista">{pasan.map((r) => <li key={r.id}><strong>{nombre(r.id)}</strong><small>{r.groupName}</small></li>)}</ul>
      {s.champion && (<>
        <h4 className="subtitulo-tabla">Cambios de categoría</h4>
        {!cambios.length && <p className="hint">Por ahora nadie tiene los puntos para cambiar de categoría.</p>}
        <ul className="resumen-lista">
          {grupo('sube').map((r) => <li key={r.id} className="sube"><strong>{r.name}</strong><small>Sube a {r.sugerida.name}</small></li>)}
          {grupo('baja').map((r) => <li key={r.id} className="baja"><strong>{r.name}</strong><small>Baja a {r.sugerida.name}</small></li>)}
        </ul>
        {cambios.length > 0 && <p className="hint">Son sugerencias según el ranking; el administrador las aplica en Administración → Ranking.</p>}
      </>)}
    </section>
  );
}
