import { useState } from 'react';
import { ArrowLeftRight, ListOrdered, Shuffle, Award, Trophy } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { calcularTabla, ordenManualValido, todosLosPartidosJugados, partidosEnOrdenDeJuego } from '../lib/engine.js';
import { resumenCategorias } from '../lib/draw.js';
import FilaPartido from './FilaPartido.jsx';
import { useCorregir } from './useCorregir.js';
import { Aviso, AvisoManual, AvisosSorteo, ChipCategoria } from './Avisos.jsx';

/* PASO 2 · Fase de grupos (round-robin). `readOnly` = rol usuario */
export default function GruposView({ s, readOnly, onEditarClasificados, onAjustarGrupos, onRehacer }) {
  const T = useTorneo();
  const corregir = useCorregir(s);
  const { ctxSorteo, jugadorDe, nombreDe, setNav } = T;
  const nombre = (id) => nombreDe(s, id);
  const bloqueado = !!s.bracket || readOnly;   // con el cuadro creado (o sin permisos) los marcadores son de solo lectura
  const nClasif = s.config.classifyPerGroup;
  const listo = todosLosPartidosJugados(s);
  const hayCuadro = !!s.bracket;
  const ctx = ctxSorteo(s);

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
            {!listo && !hayCuadro && <p style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'rgba(16,34,63,0.7)' }}>Completa todos los partidos de grupo para continuar.</p>}
          </div>
        )}
      </div>

      {!readOnly && (
        <div className="no-print toolbar">
          <button className="btn-outline btn-sm" disabled={hayCuadro} onClick={onAjustarGrupos} title={hayCuadro ? 'El cuadro ya fue generado: rehaz el sorteo para cambiar los grupos' : 'Mover jugadores entre grupos'}><ArrowLeftRight size={15} /> Ajustar grupos</button>
          <button className="btn-outline btn-sm" onClick={onEditarClasificados}><ListOrdered size={15} /> Editar clasificados</button>
          <button className="btn-outline btn-sm" onClick={onRehacer}><Shuffle size={15} /> Rehacer sorteo</button>
        </div>
      )}

      <div id="panelGruposExport">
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
          const completo = group.matches.every((m) => m.played);
          const jugados = group.matches.filter((m) => m.played).length;
          const manual = ordenManualValido(group, group.manualOrder);
          const partidosOrdenados = partidosEnOrdenDeJuego(group);

          return (
            <div className="panel" style={{ marginBottom: '1.5rem' }} key={group.id}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem' }}>
                <h4 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.5rem', color: 'var(--ink)', letterSpacing: '0.04em' }}>{group.name}</h4>
                <span style={{ fontSize: '0.78rem', color: 'rgba(16,34,63,0.72)' }}>{jugados}/{group.matches.length} partidos jugados</span>
              </div>
              <div className="resumen-cats-grupo">
                {resumenCategorias(ctx, ids).map((r) => <span className="resumen-cat mini" key={String(r.id)}>{<ChipCategoria id={r.id} corto /> || null}<strong>×{r.count}</strong></span>)}
              </div>
              <div className="orden-partidos">
                <h5>Partidos del grupo, en orden de juego</h5>
                <ol className="lista-partidos">
                  {partidosOrdenados.map((match, i) => (
                    <FilaPartido key={match.id} n={i + 1} m={match} p1={nombre(match.p1)} p2={nombre(match.p2)}
                      nota={match.anotadoPor && !readOnly ? `Anotó ${match.anotadoPor}` : ''}
                      onGuardar={bloqueado ? null : (x, y) => (match.played ? corregir(match.id, x, y) : T.resultadoGrupo(group.id, match.id, x, y))} />
                  ))}
                </ol>
              </div>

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
