import { useState } from 'react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { nombreTorneo } from '../lib/engine.js';
import GruposView from './GruposView.jsx';
import BracketView from './BracketView.jsx';
import ExportBar from './ExportBar.jsx';
import CampeonModal from './CampeonModal.jsx';
import ConvocatoriasPublicas from './ConvocatoriasPublicas.jsx';

/* Vista de solo lectura del torneo más reciente (rol usuario). Se refresca sola cada 15 s. */
export default function TorneoPublico() {
  const { current: s } = useTorneo();
  const [pestana, setPestana] = useState('grupos');
  const [campeon, setCampeon] = useState(false);

  if (!s) {
    return (<>
      <ConvocatoriasPublicas />
      <div className="vacio-estado panel">
        <div className="emoji">🏓</div>
        <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.6rem', color: '#fff' }}>Aún no hay torneos</h3>
        <p>Cuando el administrador realice un sorteo, el torneo aparecerá aquí automáticamente.</p>
      </div>
    </>);
  }
  const vista = pestana === 'bracket' && s.bracket ? 'bracket' : 'grupos';
  return (
    <>
      <ConvocatoriasPublicas />
      <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.8rem' }}>
        <div>
          <span className="section-eyebrow">{s.champion ? 'Torneo finalizado' : 'Torneo en curso'}</span>
          <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 'clamp(1.8rem,5vw,2.6rem)', color: '#fff', marginTop: '0.3rem' }}>{nombreTorneo(s)}</h2>
        </div>
        {s.champion && <button className="btn-gold btn-sm" onClick={() => setCampeon(true)}>🏆 Ver campeón</button>}
      </div>
      <div className="tabs-sub no-print">
        <button className={'admin-tab' + (vista === 'grupos' ? ' activa' : '')} onClick={() => setPestana('grupos')}>Fase de grupos</button>
        <button className={'admin-tab' + (vista === 'bracket' ? ' activa' : '')} disabled={!s.bracket} onClick={() => setPestana('bracket')} style={!s.bracket ? { opacity: 0.4 } : undefined}>Eliminación directa</button>
      </div>
      <div id="seccionGrupos" className={vista !== 'grupos' ? 'hidden-view' : ''}><GruposView s={s} readOnly /></div>
      <div id="seccionBracket" className={vista !== 'bracket' ? 'hidden-view' : ''}><BracketView s={s} readOnly /></div>
      <ExportBar s={s} vista={vista} />
      {campeon && <CampeonModal s={s} onClose={() => setCampeon(false)} />}
    </>
  );
}
