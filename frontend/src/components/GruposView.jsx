import { useState } from 'react';
import { ArrowLeftRight, ListOrdered, Shuffle, Award, Trophy, Check, RotateCcw } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { calcularTabla, errorDeMarcador, setsDeFase, textoSets, ordenManualValido, todosLosPartidosJugados, partidosEnOrdenDeJuego } from '../lib/engine.js';
import { resumenCategorias } from '../lib/draw.js';
import { useUI } from '../context/UIContext.jsx';
import { usePonerSets } from './usePonerSets.js';
import SetsPorFase from './SetsPorFase.jsx';
import FilaPartido from './FilaPartido.jsx';
import { Aviso, AvisoManual, AvisosSorteo, ChipCategoria } from './Avisos.jsx';

const buscarPartido = (g, a, b) => g.matches.find((m) => (m.p1 === a && m.p2 === b) || (m.p1 === b && m.p2 === a));

/* Celda de la matriz con el marcador de un partido pendiente */
function CeldaPendiente({ group, match, rowId, sets, onSave }) {
  const { toast } = useUI();
  const casilla = usePonerSets(sets);
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const guardar = () => {
    const x = parseInt(a, 10), y = parseInt(b, 10);
    const malo = errorDeMarcador(sets, x, y);
    if (malo) { toast(malo, 'error', 6000); return; }
    const rowEsP1 = match.p1 === rowId;
    onSave(group.id, match.id, rowEsP1 ? x : y, rowEsP1 ? y : x);
  };
  return (
    <td className="celda-partido celda-pendiente">
      <div className="mini-marcador-form">
        <input type="number" min="0" className="score-input" placeholder="-" value={a} onChange={casilla(setA, b)} />
        <span className="sep-marcador">/</span>
        <input type="number" min="0" className="score-input" placeholder="-" value={b} onChange={casilla(setB, a)} />
      </div>
      <button className="btn-icon btn-guardar-celda" onClick={guardar} title="Guardar resultado"><Check size={12} /></button>
    </td>
  );
}

/* PASO 2 · Fase de grupos (round-robin). `readOnly` = rol usuario */
export default function GruposView({ s, readOnly, onEditarClasificados, onAjustarGrupos, onRehacer }) {
  const T = useTorneo();
  const { ctxSorteo, jugadorDe, nombreDe, setNav } = T;
  const nombre = (id) => nombreDe(s, id);
  const bloqueado = !!s.bracket || readOnly;   // con el cuadro creado (o sin permisos) los marcadores son de solo lectura
  const nClasif = s.config.classifyPerGroup;
  const listo = todosLosPartidosJugados(s);
  const hayCuadro = !!s.bracket;
  const ctx = ctxSorteo(s);
  const sets = setsDeFase(s, 'grupos');

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <span className="section-eyebrow">Paso 2</span>
          <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--ink)', marginTop: '0.4rem' }}>Fase de grupos — Todos contra todos</h2>
          <div className="accent-line" style={{ marginTop: '1rem' }} />
        </div>
        {!readOnly && (
          <div className="no-print" style={{ textAlign: 'right' }}>
            {!hayCuadro && <button className="btn-gold" disabled={!listo} onClick={T.avanzarACuadro}><Award size={18} /> Avanzar a eliminación directa</button>}
            {hayCuadro && <button className="btn-gold" onClick={() => setNav((n) => ({ ...n, vista: 'bracket' }))}><Trophy size={18} /> Ir al cuadro de eliminación</button>}
            {!listo && !hayCuadro && <p style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'rgba(var(--tinta),0.7)' }}>Completa todos los partidos de grupo para continuar.</p>}
          </div>
        )}
      </div>

      {!readOnly && (
        <div className="no-print toolbar">
          <button className="btn-outline btn-sm" disabled={hayCuadro} onClick={onAjustarGrupos} title={hayCuadro ? 'El cuadro ya fue generado: rehaz el sorteo para cambiar los grupos' : 'Mover jugadores entre grupos'}><ArrowLeftRight size={15} /> Ajustar grupos</button>
          <button className="btn-outline btn-sm" onClick={onEditarClasificados}><ListOrdered size={15} /> Editar clasificados</button>
          <button className="btn-outline btn-sm" onClick={onRehacer}><Shuffle size={15} /> Rehacer sorteo</button>
          <SetsPorFase fases={['grupos']} valor={s.config.sets} onCambio={T.cambiarSets} deshabilitado={hayCuadro} />
        </div>
      )}

      <div id="panelGruposExport">
        {sets && <p className="nota-sets">Esta fase se juega <strong>{textoSets(sets)}</strong> sets.</p>}
        {hayCuadro && !readOnly && (
          <Aviso tipo="info" titulo="El cuadro de eliminación ya fue generado">
            <p>Los marcadores de grupo están bloqueados para no descuadrar el cuadro. Si hubo un error de captura usa «Editar clasificados»; el cuadro se actualizará solo.</p>
          </Aviso>
        )}
        <AvisosSorteo s={s} />
        <AvisoManual edits={s.manualEdits} />

        {s.groups.map((group) => {
          const ids = group.playerIds;
          const tabla = calcularTabla(group, nombre);
          const rango = {}; tabla.forEach((r, i) => { rango[r.id] = i; });
          const completo = group.matches.every((m) => m.played);
          const jugados = group.matches.filter((m) => m.played).length;
          const manual = ordenManualValido(group, group.manualOrder);
          const partidosOrdenados = partidosEnOrdenDeJuego(group);

          const Nombre = ({ id, n }) => {
            const j = jugadorDe(s, id) || { name: '(eliminado)', categoryId: null };
            const clasifica = completo && rango[id] < nClasif;
            return <><span className="num-jugador">{n}</span> {j.name} <ChipCategoria id={j.categoryId} corto /> {clasifica && <span className="badge-clasificado">Clasifica</span>}</>;
          };
          const clasifica = (id) => completo && rango[id] < nClasif;

          return (
            <div className="panel" style={{ marginBottom: '1.5rem' }} key={group.id}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem' }}>
                <h4 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.5rem', color: 'var(--ink)', letterSpacing: '0.04em' }}>{group.name}</h4>
                <span style={{ fontSize: '0.78rem', color: 'rgba(var(--tinta),0.72)' }}>{jugados}/{group.matches.length} partidos jugados</span>
              </div>
              <div className="resumen-cats-grupo">
                {resumenCategorias(ctx, ids).map((r) => <span className="resumen-cat mini" key={String(r.id)}>{<ChipCategoria id={r.id} corto /> || null}<strong>×{r.count}</strong></span>)}
              </div>
              {/* El jugador ve sus partidos en líneas; el administrador, el orden de juego y la matriz */}
              {readOnly ? (
                <div className="orden-partidos">
                  <h5>Partidos del grupo, en orden de juego</h5>
                  <ol className="lista-partidos">
                    {partidosOrdenados.map((match, i) => <FilaPartido key={match.id} n={i + 1} m={match} p1={nombre(match.p1)} p2={nombre(match.p2)} />)}
                  </ol>
                </div>
              ) : (<>
              <div className="orden-partidos">
                <h5>Orden de partidos para jugar</h5>
                <ol className="orden-partidos-lista">
                  {partidosOrdenados.map((match, i) => {
                    const p1 = jugadorDe(s, match.p1) || { name: '(eliminado)' };
                    const p2 = jugadorDe(s, match.p2) || { name: '(eliminado)' };
                    return (
                      <li key={match.id} className={`orden-partido ${match.played ? 'jugado' : ''}`}>
                        <span className="orden-partido-num">{i + 1}</span>
                        <strong>{ids.indexOf(match.p1) + 1}-{ids.indexOf(match.p2) + 1}</strong>
                        <span className="orden-partido-nombres">{p1.name} vs {p2.name}</span>
                        <span className="orden-partido-estado">{match.played ? 'Jugado' : 'Pendiente'}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'rgba(var(--tinta),0.7)', marginBottom: '0.85rem' }}>
                {bloqueado ? 'Resultados de la fase de grupos (solo lectura).' : 'Ingresa el marcador en la celda de cruce (sets fila / sets columna). Se refleja automáticamente en la celda simétrica.'}
              </p>

              <div className="matriz-scroll scrollbar-fina">
                <table className="matriz-resultados">
                  <thead><tr><th className="celda-esquina" />
                    {ids.map((id, i) => <th key={id} className={`celda-header-col ${clasifica(id) ? 'clasificado' : ''}`}><div className="rot"><Nombre id={id} n={i + 1} /></div></th>)}
                  </tr></thead>
                  <tbody>
                    {ids.map((rowId, ri) => (
                      <tr key={rowId}>
                        <th className={`celda-header-row ${clasifica(rowId) ? 'clasificado' : ''}`}><Nombre id={rowId} n={ri + 1} /></th>
                        {ids.map((colId) => {
                          if (rowId === colId) return <td key={colId} className="celda-diagonal" />;
                          const m = buscarPartido(group, rowId, colId);
                          const rowEsP1 = m.p1 === rowId;
                          const rs = rowEsP1 ? m.s1 : m.s2, cs = rowEsP1 ? m.s2 : m.s1;
                          if (m.played) {
                            return (
                              <td key={colId} className={`celda-partido celda-jugada ${rs > cs ? 'gano-fila' : 'perdio-fila'}`}>
                                <div className="marcador-jugado">{rs} <span className="sep-marcador">/</span> {cs}</div>
                                {!bloqueado && <button className="btn-icon btn-editar-celda" onClick={() => T.borrarResultadoGrupo(group.id, m.id)} title="Editar resultado"><RotateCcw size={12} /></button>}
                              </td>
                            );
                          }
                          if (bloqueado) return <td key={colId} className="celda-partido celda-pendiente"><div className="marcador-jugado" style={{ opacity: 0.3 }}>—</div></td>;
                          return <CeldaPendiente sets={sets} key={colId} group={group} match={m} rowId={rowId} onSave={T.resultadoGrupo} />;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>)}

              <h5 className="subtitulo-tabla">Posiciones del grupo</h5>
              <div className="matriz-scroll scrollbar-fina">
                <table className="tabla-posiciones">
                  <thead><tr><th>#</th><th>Jugador</th><th>Categoría</th><th>PJ</th><th>PG</th><th>PP</th><th>Pts</th><th>Dif</th></tr></thead>
                  <tbody>
                    {tabla.map((r, i) => {
                      const j = jugadorDe(s, r.id) || { name: '(eliminado)', categoryId: null };
                      const movido = r.manual && r.posAuto !== i + 1;
                      return (
                        <tr key={r.id} className={completo && i < nClasif ? 'fila-clasifica' : ''}>
                          <td className="pos">{i + 1}</td>
                          <td className="nom">{j.name}{movido && <span className="badge-manual" title={`Puesto automático: ${r.posAuto}º`}>✎ Manual</span>}</td>
                          <td className="cat"><ChipCategoria id={j.categoryId} /></td>
                          <td>{r.pj}</td><td>{r.pg}</td><td>{r.pp}</td><td className="pts">{r.pts}</td><td>{r.diff > 0 ? '+' : ''}{r.diff}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {manual && (
                <div className="nota-manual no-print">⚠️ Posiciones corregidas manualmente.{' '}
                  {!readOnly && <button type="button" className="link-btn" onClick={() => T.restablecerOrden(group.id)}>Volver al cálculo automático</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
