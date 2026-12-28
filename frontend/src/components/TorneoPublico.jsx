import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useTorneo } from '../context/TorneoContext.jsx';
import { nombreTorneo } from '../lib/engine.js';
import GruposView from './GruposView.jsx';
import BracketView from './BracketView.jsx';
import ExportBar from './ExportBar.jsx';
import CampeonModal from './CampeonModal.jsx';
import MiCuadro from './MiCuadro.jsx';
import SalonMesas from './SalonMesas.jsx';
import RankingView from './RankingView.jsx';
import ConvocatoriasPublicas from './ConvocatoriasPublicas.jsx';

/* Torneo más reciente (rol usuario): arriba las pestañas; en «Mesas», el coliseo con todas las mesas, donde anota sus partidos. Se refresca sola cada 15 s. */
export default function TorneoPublico() {
  const { current: s } = useTorneo();
  const [pestana, setPestana] = useState('mesas');
  const [irA, setIrA] = useState(null);
  const [campeon, setCampeon] = useState(false);
  const [abiertos, setAbiertos] = useState(0);   // próximos torneos en los que aún puede inscribirse

  useEffect(() => {
    let vivo = true;
    api.get('/convocatorias').then((l) => vivo && setAbiertos(l.filter((c) => !c.inscrito && c.inscritos < c.cupo).length)).catch(() => {});
    return () => { vivo = false; };
  }, [pestana]);

  if (!s) {
    return (<>
      <ConvocatoriasPublicas />
      <div className="vacio-estado panel">
        <div className="emoji">🏓</div>
        <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.6rem', color: 'var(--ink)' }}>Aún no hay torneos</h3>
        <p>Cuando el administrador realice un sorteo, el torneo aparecerá aquí automáticamente.</p>
      </div>
    </>);
  }
  const vista = pestana === 'bracket' && !s.bracket ? 'mesas' : pestana;
  const estado = s.champion ? 'Torneo finalizado' : 'Torneo en curso';
  const verCampeon = s.champion && <button type="button" className="btn-gold btn-sm" onClick={() => setCampeon(true)}>🏆 Ver campeón</button>;
  const pestanas = [
    ['mesas', 'Mesas'], ['grupos', 'Fase de grupos'], ['bracket', 'Eliminación directa'], ['ranking', 'Ranking'], ['proximos', 'Próximos torneos']
  ];
  return (
    <>
      <nav className="tabs-torneo no-print" aria-label="Secciones del torneo">
        {pestanas.map(([id, texto]) => (
          <button type="button" key={id} className={'admin-tab' + (vista === id ? ' activa' : '')} aria-current={vista === id ? 'page' : undefined}
            disabled={id === 'bracket' && !s.bracket} onClick={() => setPestana(id)}>
            {texto}{id === 'proximos' && abiertos > 0 && <span className="tab-num" aria-label={`${abiertos} con inscripción abierta`}>{abiertos}</span>}
          </button>
        ))}
      </nav>
      {(vista === 'grupos' || vista === 'bracket') && (
        <div className="torneo-cab">
          <div><span className="section-eyebrow">{estado}</span><h2>{nombreTorneo(s)}</h2></div>
          {verCampeon}
        </div>
      )}
      {vista === 'mesas' && (
        <SalonMesas s={s} mesaInicial={irA} onMesa={() => setIrA(null)} antetitulo={`${nombreTorneo(s)} · ${estado}`}
          resumen={<>{verCampeon}<MiCuadro s={s} onIrAMesa={setIrA} onRanking={() => setPestana('ranking')} /></>} />
      )}
      {vista === 'ranking' && <RankingView />}
      {vista === 'proximos' && <ConvocatoriasPublicas />}
      <div id="seccionGrupos" className={vista !== 'grupos' ? 'hidden-view' : ''}><GruposView s={s} readOnly /></div>
      <div id="seccionBracket" className={vista !== 'bracket' ? 'hidden-view' : ''}><BracketView s={s} readOnly /></div>
      {(vista === 'grupos' || vista === 'bracket') && <div className="export-jugador"><ExportBar s={s} vista={vista} /></div>}
      {campeon && <CampeonModal s={s} onClose={() => setCampeon(false)} />}
    </>
  );
}
