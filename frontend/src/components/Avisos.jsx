import { useTorneo } from '../context/TorneoContext.jsx';
import { categoriaPorId, rangoCategoria, etiquetaCategoriaCorta, categoriasOrdenadas } from '../lib/draw.js';
import { fechaCorta, fechaHora } from '../lib/util.js';

/* Etiqueta de categoría con color según nivel (0 = más fuerte) */
export function ChipCategoria({ id, corto }) {
  const { cats } = useTorneo();
  const cat = categoriaPorId(cats, id);
  if (!cat) return corto ? null : <span className="cat-badge cat-none">Sin categoría</span>;
  const nivel = Math.min(rangoCategoria(cats, id), 5);
  return <span className={`cat-badge cat-${nivel}`} title={cat.name}>{corto ? etiquetaCategoriaCorta(cats, id) : cat.name}</span>;
}

/* <option> de todas las categorías + «Sin categoría» */
export function OpcionesCategoria() {
  const { cats } = useTorneo();
  return (<>
    <option value="">Sin categoría</option>
    {categoriasOrdenadas(cats).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
  </>);
}

export function Aviso({ tipo = 'warn', titulo, children }) {
  return (
    <div className={`aviso aviso-${tipo}`}>
      <div className="aviso-icono">{tipo === 'warn' ? '⚠️' : 'ℹ️'}</div>
      <div className="aviso-texto"><p className="aviso-titulo">{titulo}</p><div className="aviso-cuerpo">{children}</div></div>
    </div>
  );
}

/* Bitácora de modificaciones manuales (grupos y cuadro) */
export function AvisoManual({ edits }) {
  if (!edits || !edits.length) return null;
  const ultimas = edits.slice(-6).reverse();
  return (
    <Aviso titulo="Se realizaron modificaciones manuales en este torneo">
      <ul className="aviso-lista">
        {ultimas.map((e) => <li key={e.id}><strong>{fechaHora(e.at)}</strong> · {e.type === 'grupos' ? 'Ajuste de grupos' : 'Clasificación'} — {e.detail}</li>)}
      </ul>
      {edits.length > 6 && <p style={{ marginTop: '0.3rem' }}>…y {edits.length - 6} modificación(es) anterior(es).</p>}
    </Aviso>
  );
}

/* Repetidos respecto al historial y desbalance tras el sorteo */
export function AvisosSorteo({ s }) {
  const info = s.drawInfo;
  if (!info) return null;
  const causa = s.config.avoidRepeats
    ? 'Con la cantidad de jugadores y categorías no existe otra combinación sin repetir enfrentamientos recientes.'
    : 'La opción «Evitar enfrentamientos repetidos» estaba desactivada.';
  return (<>
    {info.repeats && info.repeats.length > 0 && (
      <Aviso titulo="Enfrentamientos repetidos respecto al historial">
        <p>{causa}</p>
        <ul className="aviso-lista">
          {info.repeats.slice(0, 8).map((r, i) => {
            const e = r.encuentros[0];
            return <li key={i}><strong>{r.aName}</strong> vs <strong>{r.bName}</strong> ({r.groupName}) — ya se enfrentaron en «{e.tournamentName}» ({fechaCorta(e.date)}), {e.groupName}.</li>;
          })}
        </ul>
        {info.repeats.length > 8 && <p style={{ marginTop: '0.3rem' }}>…y {info.repeats.length - 8} más.</p>}
      </Aviso>
    )}
    {info.desbalance && info.desbalance.length > 0 && (
      <Aviso titulo="Las categorías no están repartidas de forma equilibrada">
        <ul className="aviso-lista">{info.desbalance.map((d, i) => <li key={i}>{d.categoria}: entre {d.min} y {d.max} jugadores por grupo.</li>)}</ul>
      </Aviso>
    )}
    {info.tamanoDesigual && <Aviso titulo="Los grupos tienen tamaños muy distintos"><p>La diferencia entre el grupo más grande y el más pequeño supera 1 jugador.</p></Aviso>}
  </>);
}
