/* Tema claro u oscuro, recordado en este dispositivo */
import { useSyncExternalStore } from 'react';

const KEY = 'tt_tema';
const oyentes = new Set();
let oscuro = false;
try { oscuro = localStorage.getItem(KEY) === 'oscuro'; } catch { /* sin almacenamiento */ }

const aplicar = () => { document.documentElement.toggleAttribute('data-oscuro', oscuro); };
if (typeof document !== 'undefined') aplicar();

function alternar() {
  oscuro = !oscuro;
  try { localStorage.setItem(KEY, oscuro ? 'oscuro' : 'claro'); } catch { /* ignorar */ }
  aplicar();
  oyentes.forEach((f) => f());
}

export function useTema() {
  const valor = useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => oscuro);
  return [valor, alternar];
}
