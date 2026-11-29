import { useState } from 'react';
import { ArrowLeft, ListOrdered, Shuffle, RotateCcw, Flag } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { tituloRonda } from '../lib/util.js';
import { Aviso, AvisoManual } from './Avisos.jsx';

/* Un cruce del cuadro. Los marcadores se capturan aquí y se guardan con el botón. */
function Cruce({ match, r, ronda, span, i, s, readOnly }) {
  const T = useTorneo();
  const { toast } = useUI();
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const j1 = match.p1 ? T.jugadorDe(s, match.p1) : null;
  const j2 = match.p2 ? T.jugadorDe(s, match.p2) : null;
  const g1 = match.played && match.winnerId === match.p1;
  const g2 = match.played && match.winnerId === match.p2;
  const puedeJugar = j1 && j2 && !match.played && !readOnly;
  const rowStart = i * span + 1;

  const guardar = () => {
    const x = parseInt(a, 10), y = parseInt(b, 10);
    if (Number.isNaN(x) || Number.isNaN(y) || x === y) { toast('Ingresa un marcador válido (sin empates).', 'error'); return; }
    T.resultadoBracket(r, match.id, x, y);
  };

  const slot = (j, gano, num) => (
    <div className={`jugador-slot ${gano ? 'ganador' : ''} ${!j ? 'vacio' : ''}`}>
      <span>{j ? j.name : 'Por definir'}</span>
      {match.bye && j ? <span className="badge-bye">Bye</span>
        : match.played ? <input type="number" className="mini-score" disabled value={num === 1 ? match.s1 ?? '' : match.s2 ?? ''} readOnly />
        : (puedeJugar ? <input type="number" min="0" className="mini-score" value={num === 1 ? a : b} onChange={(e) => (num === 1 ? setA(e.target.value) : setB(e.target.value))} />
          : (j1 && j2 && readOnly ? <span style={{ opacity: 0.4 }}>—</span> : null))}
    </div>
  );

  return (
    <div className={`bracket-match ${match.played ? 'definido' : ''}`} style={{ gridColumn: r * 2 + 1, gridRow: `${rowStart}/${rowStart + span}` }}>
      {slot(j1, g1, 1)}
      {slot(j2, g2, 2)}
      {puedeJugar && <div style={{ padding: '0.4rem 0.7rem' }}><button className="btn-primary" style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }} onClick={guardar}>Guardar</button></div>}
      {match.played && !match.bye && !readOnly && (
        <div style={{ padding: '0.3rem 0.7rem' }}><button className="btn-icon" style={{ width: '100%', borderRadius: '0.5rem' }} onClick={() => T.borrarResultadoBracket(r, match.id)} title="Editar resultado"><RotateCcw size={13} /></button></div>
      )}
    </div>
  );
}

/* PASO 3 · Cuadro de eliminación directa. `readOnly` = rol usuario */
export default function BracketView({ s, readOnly, onEditarClasificados, onRehacer, onVerGrupos }) {
  const T = useTorneo();
  const { confirmar, toast } = useUI();
  if (!s.bracket) return null;
  const rounds = s.bracket.rounds;
  const numRounds = rounds.length;
  const totalRows = s.bracket.size;
  const hayEdicionClasif = s.manualEdits.some((e) => e.type === 'clasificacion');

  const cols = [];
  for (let r = 0; r < numRounds; r++) { cols.push('220px'); if (r < numRounds - 1) cols.push('40px'); }
  cols.push('40px', '160px');

  const campeon = s.champion ? T.jugadorDe(s, s.champion) : null;
  const colTrofeo = numRounds * 2 + 1;

  const finalizar = async () => {
    if (!s.champion) {
      toast('Debes definir al campeón antes de finalizar el torneo.', 'info');
      return;
    }
    const ok = await confirmar({
      titulo: '¿Fin del torneo?',
      textoOk: 'Sí, finalizar',
      peligro: false,
      mensaje: `Se finalizará el torneo con ${campeon.name} como campeón. El resultado quedará en el historial y volverás a la pantalla principal.`
    });
    if (!ok) return;
    const resultado = await T.finalizarTorneo();
    if (resultado.ok) toast('Torneo finalizado correctamente.', 'ok');
    else toast(resultado.error, 'error');
  };

  return (
    <section>
      <div style={{ marginBottom: '2rem' }}>
        <span className="section-eyebrow">Paso 3</span>
        <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 'clamp(2rem,5vw,3rem)', color: '#fff', marginTop: '0.4rem' }}>Cuadro de eliminación directa</h2>
        <div className="accent-line" style={{ marginTop: '1rem' }} />
        <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'rgba(245,240,232,0.45)' }}>Los clasificados fueron sembrados automáticamente. Los "byes" se asignaron priorizando a los primeros puestos de grupo.</p>
      </div>

      {!readOnly && (
        <div className="no-print toolbar">
          <button className="btn-outline btn-sm" onClick={onVerGrupos}><ArrowLeft size={15} /> Ver fase de grupos</button>
          <button className="btn-outline btn-sm" onClick={onEditarClasificados}><ListOrdered size={15} /> Editar clasificados</button>
          <button className="btn-outline btn-sm" onClick={onRehacer}><Shuffle size={15} /> Rehacer sorteo</button>
          <button className="btn-primary btn-sm" onClick={finalizar} disabled={!s.champion} title={!s.champion ? 'Primero define al campeón' : 'Finalizar torneo y volver al registro'}><Flag size={15} /> Fin de torneo</button>
        </div>
      )}

      <div id="panelBracketExport" className="panel" style={{ overflow: 'hidden' }}>
        {hayEdicionClasif && (
          <Aviso titulo="Cruces actualizados por una modificación manual de clasificados">
            <p>Las posiciones finales de uno o más grupos fueron corregidas a mano y el cuadro se recalculó con esos cambios.</p>
          </Aviso>
        )}
        <AvisoManual edits={s.manualEdits} />

        <div className="scrollbar-fina" id="bracketScroll">
          <div style={{ display: 'flex', gap: 0, marginBottom: '0.5rem' }}>
            {rounds.map((_, r) => (
              <div key={r} style={{ display: 'flex' }}>
                <div className="bracket-round-title" style={{ width: 220 }}>{tituloRonda(r, numRounds)}</div>
                {r < numRounds - 1 && <div style={{ width: 40 }} />}
              </div>
            ))}
            <div style={{ width: 40 }} />
                <div className="bracket-round-title" style={{ width: 160 }}>{s.champion ? 'Campeón' : 'Gran Final'}</div>
          </div>

          <div className="bracket-grid" style={{ gridTemplateColumns: cols.join(' '), gridTemplateRows: `repeat(${totalRows}, minmax(64px, auto))` }}>
            {rounds.map((ronda, r) => ronda.map((match, i) => {
              const span = Math.pow(2, r + 1);
              const rowStart = i * span + 1;
              const out = [<Cruce key={match.id} match={match} r={r} ronda={ronda} span={span} i={i} s={s} readOnly={readOnly} />];
              if (i % 2 === 1) {
                const center0 = (i - 1) * span + 1 + span / 2;
                const center1 = rowStart + span / 2;
                out.push(
                  <div key={match.id + 'c'} className="bracket-connector" style={{ gridColumn: r * 2 + 2, gridRow: `${center0}/${center1}` }}>
                    <div className="barra" /><div className="stub-top" /><div className="stub-bottom" /><div className="stub-mid" />
                  </div>
                );
              }
              return out;
            }))}
            {campeon && (<>
              <div className="bracket-connector" style={{ gridColumn: colTrofeo - 1, gridRow: `1/${totalRows + 1}` }}><div className="stub-mid" style={{ top: '50%' }} /></div>
              <div className="trofeo-final" style={{ gridColumn: colTrofeo, gridRow: `1/${totalRows + 1}` }}>
                <div style={{ fontSize: '2.2rem' }}>🏆</div>
                <p className="section-eyebrow">Campeón</p>
                <p style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.3rem', color: 'var(--gold)' }}>{campeon.name}</p>
              </div>
            </>)}
          </div>
        </div>
      </div>
    </section>
  );
}
