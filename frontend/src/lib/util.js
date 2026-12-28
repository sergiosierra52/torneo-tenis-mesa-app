/* Utilidades generales */
export const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Las cuentas creadas solo con nombre llevan un correo interno que no se muestra. */
export const correoVisible = (email) => (String(email || '').endsWith('@jugador.local') ? '' : email || '');

export const fechaCorta = (iso) => iso ? new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fechaHora = (iso) => iso ? new Date(iso).toLocaleString('es', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const nombreDeGrupo = (i) => 'Grupo ' + (i < 26 ? String.fromCharCode(65 + i) : (i + 1));

export function tituloRonda(r, numRondas) {
  const resta = numRondas - r;
  return resta === 1 ? 'Final' : (resta === 2 ? 'Semifinal' : `Ronda ${r + 1}`);
}

export function barajar(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const NOMBRES_POSICION = ['Primer clasificado', 'Segundo clasificado', 'Tercer clasificado', 'Cuarto clasificado'];
