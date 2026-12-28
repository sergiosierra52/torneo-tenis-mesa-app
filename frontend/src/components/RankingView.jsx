import { useMemo, useState } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { categoriasOrdenadas } from '../lib/draw.js';
import { jugadorDeCuenta } from '../lib/engine.js';
import { calcularRanking, puestoEnRanking, MIN_PARTIDOS } from '../lib/ranking.js';
import { ChipCategoria } from './Avisos.jsx';

/* Ranking general por puntos, con filtro por categoría y sugerencia de ascenso */
export default function RankingView() {
  const { history, players, cats, actualizarJugador } = useTorneo();
  const { user, isAdmin } = useAuth();
  const { confirmar, toast } = useUI();
  const [cat, setCat] = useState('');
  const ranking = useMemo(() => calcularRanking(history, players, cats), [history, players, cats]);
  const yo = jugadorDeCuenta(ranking, user);
  const mio = yo && puestoEnRanking(ranking, yo);
  const miCat = yo && cats.find((c) => c.id === yo.categoryId);
  const lista = cat ? ranking.filter((r) => r.categoryId === cat) : ranking;

  const mover = async (r) => {
    const ok = await confirmar({
      icono: r.movimiento === 'sube' ? '⬆️' : '⬇️', titulo: `${r.name} pasa a ${r.sugerida.name}`, textoOk: 'Cambiar categoría',
      mensaje: 'Su categoría cambia desde ya. Sus puntos del ranking no se modifican.'
    });
    if (ok && await actualizarJugador(r.id, { categoryId: r.sugerida.id })) toast(`${r.name} ahora está en ${r.sugerida.name}.`, 'ok');
  };

  return (
    <section className="panel ranking">
      <span className="section-eyebrow">Ranking</span>
      <h3 className="mi-cuadro-titulo">Ranking de la aplicación</h3>
      <p className="hint">Cada victoria suma puntos, y suma más si el rival tiene más puntos que tú. Desde {MIN_PARTIDOS} partidos se indica si el nivel alcanza para cambiar de categoría.</p>
      {yo && (
        <div className="mi-puesto">
          <div><small>Tu puesto</small><strong>{mio.puesto}º</strong><span>de {mio.total} en general</span></div>
          {miCat && <div><small>En {miCat.name}</small><strong>{mio.puestoCat}º</strong><span>de {mio.totalCat}</span></div>}
          <div><small>Tus puntos</small><strong>{yo.puntos}</strong><span>{yo.pg} ganados · {yo.pp} perdidos</span></div>
        </div>
      )}
      {!yo && !isAdmin && ranking.length > 0 && <p className="hint"><strong>Todavía no tienes puesto:</strong> aparecerá cuando se guarde tu primer partido.</p>}
      <div className="tabs-sub" role="group" aria-label="Filtrar por categoría">
        <button type="button" className={'admin-tab' + (!cat ? ' activa' : '')} aria-pressed={!cat} onClick={() => setCat('')}>General</button>
        {categoriasOrdenadas(cats).map((c) => (
          <button type="button" key={c.id} className={'admin-tab' + (cat === c.id ? ' activa' : '')} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</button>
        ))}
      </div>
      {!lista.length && <p className="hint">{ranking.length ? 'Nadie de esta categoría ha jugado todavía.' : 'El ranking aparece cuando se guarde el primer resultado.'}</p>}
      <ol className="ranking-lista">
        {lista.map((r, i) => (
          <li key={r.id} className={(i < 3 ? `podio p${i + 1} ` : '') + (yo && yo.id === r.id ? 'yo' : '')}>
            <span className="ranking-pos">{i + 1}</span>
            <div className="ranking-info">
              <strong>{r.name}{yo && yo.id === r.id && ' (tú)'}</strong>
              <span><ChipCategoria id={r.categoryId} /> {r.pg} ganados · {r.pp} perdidos</span>
              {r.movimiento && (isAdmin && r.registrado
                ? <button type="button" className="link-btn" onClick={() => mover(r)}>{r.movimiento === 'sube' ? 'Subir' : 'Bajar'} a {r.sugerida.name}</button>
                : <span className={`ranking-mov ${r.movimiento}`}>{r.movimiento === 'sube' ? <ArrowUp size={13} /> : <ArrowDown size={13} />} Nivel para {r.sugerida.name}</span>)}
            </div>
            <div className="ranking-puntos"><strong>{r.puntos}</strong>
              <small className={r.cambio > 0 ? 'mas' : (r.cambio < 0 ? 'menos' : '')}>{r.cambio > 0 ? '+' : ''}{r.cambio} último torneo</small></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
