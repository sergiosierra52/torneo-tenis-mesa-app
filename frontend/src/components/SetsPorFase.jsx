import { FASES_SETS, OPCIONES_SETS, textoSets } from '../lib/engine.js';

/* A cuántos sets se juega cada fase (solo administrador). `fases` limita las que se muestran. */
export default function SetsPorFase({ valor, onCambio, fases = Object.keys(FASES_SETS), deshabilitado }) {
  return (
    <div className="sets-fases">
      {fases.map((fase) => (
        <label key={fase}>
          <span>{FASES_SETS[fase]}</span>
          <select value={valor?.[fase] || ''} disabled={deshabilitado} onChange={(e) => onCambio(fase, Number(e.target.value) || null)}>
            {OPCIONES_SETS.map((n) => <option key={n} value={n}>{textoSets(n)}</option>)}
            <option value="">Libre</option>
          </select>
        </label>
      ))}
    </div>
  );
}
