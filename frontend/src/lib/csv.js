/* Descargas y CSV (separador ";" y BOM UTF-8: Excel en español lo abre directo) */
import { fechaCorta, norm } from './util.js';
import { calcularTabla } from './engine.js';
import { listarEnfrentamientos } from './draw.js';

export function descargarArchivo(nombre, contenido, mime) {
  const url = URL.createObjectURL(new Blob([contenido], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'torneo';

export function aCSV(filas) {
  const celda = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\uFEFF' + filas.map(f => f.map(celda).join(';')).join('\r\n');
}

const nombreEn = (t, id, reg) => { const s = (t.playersSnapshot || []).find(p => p.id === id); return s ? s.name : (reg(id) || '(jugador eliminado)'); };
const catEn = (t, id) => { const s = (t.playersSnapshot || []).find(p => p.id === id); return s ? (s.categoryName || 'Sin categoría') : ''; };

export function filasPartidos(t, history, reg) {
  const filas = [['Torneo', 'Fecha', 'Fase', 'Grupo / Ronda', 'Jugador 1', 'Categoría 1', 'Sets J1', 'Sets J2', 'Jugador 2', 'Categoría 2', 'Ganador']];
  listarEnfrentamientos([t], reg).reverse().forEach(m => filas.push([t.name, fechaCorta(m.date), m.fase === 'grupos' ? 'Fase de grupos' : 'Eliminación directa', m.detalle,
    m.n1, catEn(t, m.p1), m.s1, m.s2, m.n2, catEn(t, m.p2), m.s1 > m.s2 ? m.n1 : m.n2]));
  return filas;
}

export function filasPosiciones(t, reg) {
  const filas = [['Torneo', 'Grupo', 'Posición', 'Jugador', 'Categoría', 'PJ', 'PG', 'PP', 'Puntos', 'Diferencia', 'Corregido manualmente']];
  (t.groups || []).forEach(g => calcularTabla(g, id => nombreEn(t, id, reg)).forEach((r, i) =>
    filas.push([t.name, g.name, i + 1, nombreEn(t, r.id, reg), catEn(t, r.id), r.pj, r.pg, r.pp, r.pts, r.diff, r.manual && r.posAuto !== i + 1 ? 'Sí' : 'No'])));
  return filas;
}

export function filasHistorial(history, reg) {
  const filas = [['Torneo', 'Fecha', 'Estado', 'Jugadores', 'Grupos', 'Campeón', 'Subcampeón', 'Ediciones manuales']];
  [...history].sort((a, b) => new Date(b.finishedAt || b.createdAt) - new Date(a.finishedAt || a.createdAt)).forEach(t => filas.push([
    t.name, fechaCorta(t.finishedAt || t.createdAt), t.status === 'finalizado' ? 'Finalizado' : 'En curso',
    (t.playersSnapshot || []).length, (t.groups || []).length,
    t.championId ? nombreEn(t, t.championId, reg) : '', t.runnerUpId ? nombreEn(t, t.runnerUpId, reg) : '', (t.manualEdits || []).length]));
  return filas;
}

export function filasEnfrentamientos(history, reg) {
  const filas = [['Torneo', 'Fecha', 'Fase', 'Grupo / Ronda', 'Jugador 1', 'Sets J1', 'Sets J2', 'Jugador 2', 'Ganador']];
  listarEnfrentamientos(history, reg).forEach(m => filas.push([m.tournamentName, fechaCorta(m.date), m.fase === 'grupos' ? 'Fase de grupos' : 'Eliminación directa', m.detalle, m.n1, m.s1, m.s2, m.n2, m.s1 > m.s2 ? m.n1 : m.n2]));
  return filas;
}
