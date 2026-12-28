import { Check } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { partidosPorRevisar, setsDePartido } from '../lib/engine.js';
import FilaPartido from './FilaPartido.jsx';
import { useCorregir } from './useCorregir.js';

const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : '');

/* Lo que anotaron los jugadores: el administrador confirma o corrige (solo administrador) */
export default function PorRevisar({ s }) {
  const { nombreDe, marcarRevisado, mutar } = useTorneo();
  const corregir = useCorregir(s);
  const lista = partidosPorRevisar(s);
  if (!lista.length) return null;

  return (
    <section className="panel por-revisar" aria-label="Resultados por revisar">
      <div className="por-revisar-cab">
        <div><h3 className="salon-titulo">Por revisar ({lista.length})</h3>
          <p className="hint">Resultados que anotaron los jugadores. Ya cuentan en la tabla: confirma los que estén bien y corrige con el lápiz los que no.</p></div>
        {lista.length > 1 && <button type="button" className="btn-outline btn-sm" onClick={() => { const ids = lista.map((x) => x.m.id); mutar((d) => { const deAqui = new Set(ids); [...d.groups.flatMap((g) => g.matches), ...(d.bracket ? d.bracket.rounds.flat() : [])].forEach((m) => { if (deAqui.has(m.id)) m.revisado = true; }); }); }}>Todos están bien</button>}
      </div>
      <ol className="lista-partidos">
        {lista.map(({ m, etapa, bloqueado }) => (
          <FilaPartido key={m.id} m={m} sets={setsDePartido(s, m.id)} p1={nombreDe(s, m.p1)} p2={nombreDe(s, m.p2)}
            nota={`${etapa} · anotó ${m.anotadoPor} ${hora(m.anotadoAt)}${bloqueado ? ' · grupo cerrado' : ''}`}
            onGuardar={bloqueado ? null : (x, y) => corregir(m.id, x, y)}>
            <button type="button" className="btn-outline btn-sm" onClick={() => marcarRevisado(m.id)}><Check size={14} /> Está bien</button>
          </FilaPartido>
        ))}
      </ol>
    </section>
  );
}
