import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import Modal from './Modal.jsx';
import { calcularSubcampeon } from '../lib/engine.js';
import { useTorneo } from '../context/TorneoContext.jsx';

function lanzarConfeti() {
  const fin = Date.now() + 2500;
  const colors = ['#1557d6', '#f58a1f', '#ffffff'];
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0 }, colors });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1 }, colors });
    if (Date.now() < fin) requestAnimationFrame(frame);
  })();
  confetti({ particleCount: 140, spread: 100, origin: { y: 0.5 }, colors });
}

export default function CampeonModal({ s, onClose }) {
  const { nombreDe } = useTorneo();
  useEffect(() => { try { lanzarConfeti(); } catch { /* sin canvas */ } }, []);
  const sub = calcularSubcampeon(s);
  return (
    <Modal onClose={onClose} maxWidth="480px" center>
      <div style={{ fontSize: '3.5rem', marginBottom: '0.5rem' }}>🏆</div>
      <p className="section-eyebrow" style={{ justifyContent: 'center', display: 'flex' }}>¡Campeón del torneo!</p>
      <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '2.6rem', color: 'var(--gold-ink)', marginTop: '0.5rem', letterSpacing: '0.04em' }}>{nombreDe(s, s.champion)}</h3>
      {sub && <p style={{ marginTop: '0.6rem', color: 'rgba(var(--tinta),0.85)' }}>🥈 Subcampeón: <strong>{nombreDe(s, sub)}</strong></p>}
      <p style={{ marginTop: '0.75rem', color: 'rgba(var(--tinta),0.78)', lineHeight: 1.7 }}>Enhorabuena por ganar la Gran Final. Puedes exportar el resumen del torneo desde la barra inferior.</p>
      <button className="btn-primary" style={{ marginTop: '1.5rem' }} onClick={onClose}>Cerrar</button>
    </Modal>
  );
}
