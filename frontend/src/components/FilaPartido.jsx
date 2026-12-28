import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { errorDeMarcador } from '../lib/engine.js';
import { usePonerSets } from './usePonerSets.js';
import { useUI } from '../context/UIContext.jsx';

/*
  Un partido en una línea: «Ana 3 - 1 Eva». Con `onGuardar` se puede escribir el
  marcador si falta (a `sets` sets ganados), o corregirlo con el lápiz si ya está.
*/
export default function FilaPartido({ n, p1, p2, m, nota, mio, sets, onGuardar, children }) {
  const { toast } = useUI();
  const casilla = usePonerSets(sets);
  const [editando, setEditando] = useState(false);
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const escribe = onGuardar && (editando || !m.played) && m.p1 && m.p2;

  const abrir = () => { setA(String(m.s1)); setB(String(m.s2)); setEditando(true); };
  const guardar = async (e) => {
    e.preventDefault();
    const x = Number(a), y = Number(b);
    const malo = errorDeMarcador(sets, a === '' ? NaN : x, b === '' ? NaN : y);
    if (malo) { toast(malo, 'error', 6000); return; }
    if (await onGuardar(x, y) !== false) setEditando(false);
  };
  const gana = (lado) => m.played && (lado === 1 ? m.s1 > m.s2 : m.s2 > m.s1);

  return (
    <li className={'fila-partido' + (m.played ? ' jugado' : '') + (mio ? ' mio' : '')}>
      {n && <span className="orden-partido-num">{n}</span>}
      <form className="fila-partido-cruce" onSubmit={guardar}>
        <span className={'fp-nombre fp-izq' + (gana(1) ? ' gano' : '')}>{p1}</span>
        {escribe ? (
          <span className="fp-marcador">
            <input type="number" inputMode="numeric" min="0" max="99" className="score-input" value={a} onChange={casilla(setA, b)} aria-label={`Sets de ${p1}`} />
            <span>-</span>
            <input type="number" inputMode="numeric" min="0" max="99" className="score-input" value={b} onChange={casilla(setB, a)} aria-label={`Sets de ${p2}`} />
            <button type="submit" className="btn-icon" aria-label="Guardar resultado" title="Guardar resultado"><Check size={15} /></button>
            {editando && <button type="button" className="btn-icon" onClick={() => setEditando(false)} aria-label="Cancelar" title="Cancelar"><X size={15} /></button>}
          </span>
        ) : (
          <span className="fp-marcador">
            <strong>{m.played ? `${m.s1} - ${m.s2}` : 'vs'}</strong>
            {onGuardar && m.played && <button type="button" className="btn-icon no-print" onClick={abrir} aria-label={`Corregir ${p1} contra ${p2}`} title="Corregir"><Pencil size={14} /></button>}
          </span>
        )}
        <span className={'fp-nombre' + (gana(2) ? ' gano' : '')}>{p2}</span>
      </form>
      {(nota || children) && <div className="fila-partido-pie">{nota && <small>{nota}</small>}{children}</div>}
    </li>
  );
}
