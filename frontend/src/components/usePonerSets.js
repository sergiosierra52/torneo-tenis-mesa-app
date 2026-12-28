import { useUI } from '../context/UIContext.jsx';
import { cabeEnSets, textoSets } from '../lib/engine.js';

/* Casillas del marcador: no deja escribir más sets de los que tiene el partido (`n` = sets para ganar; null = libre) */
export function usePonerSets(n) {
  const { toast } = useUI();
  return (poner, otro) => (e) => {
    const texto = e.target.value;
    if (cabeEnSets(n, texto, otro)) { poner(texto); return; }
    toast(`Se juega ${textoSets(n)}: máximo ${n} sets por jugador y ${2 * n - 1} en total.`, 'error');
  };
}
