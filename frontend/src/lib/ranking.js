/* =========================================================
   RANKING DE LA APLICACIÓN (funciones puras)
   Puntos tipo Elo calculados con todos los partidos guardados. Ganarle a
   alguien con más puntos suma más; perder contra alguien con menos resta más.
   Cada jugador empieza con los puntos de la categoría que tenía en su primer
   torneo y, según sus puntos, se sugiere si puede subir o bajar.
   ========================================================= */
import { categoriasOrdenadas, rangoCategoria } from './draw.js';

export const PUNTOS_BASE = 1000;       // arranque de la categoría más baja
export const PUNTOS_POR_CATEGORIA = 200;
const K = 32;                          // máximo de puntos en juego por partido
export const MIN_PARTIDOS = 5;         // antes de sugerir un cambio de categoría

/** Puntos con los que arranca una categoría (0 = la más fuerte). */
export const puntosDeRango = (rango, total) =>
  PUNTOS_BASE + Math.max(0, total - 1 - rango) * PUNTOS_POR_CATEGORIA;

function partidosJugados(t) {
  const deGrupo = (t.groups || []).flatMap((g) => g.matches);
  const deCuadro = t.bracket ? t.bracket.rounds.flat().filter((m) => !m.bye) : [];
  return [...deGrupo, ...deCuadro].filter((m) => m.played && m.p1 && m.p2 && m.s1 !== m.s2);
}

/** Puesto de un jugador en el ranking: { puesto, total, puestoCat, totalCat }. */
export function puestoEnRanking(ranking, fila) {
  const cat = ranking.filter((r) => r.categoryId === fila.categoryId);
  return { puesto: ranking.indexOf(fila) + 1, total: ranking.length, puestoCat: cat.indexOf(fila) + 1, totalCat: cat.length };
}

/**
 * [{ id, name, categoryId, puntos, pj, pg, pp, cambio, sugerida, movimiento }]
 * de mayor a menor. `cambio` = puntos ganados o perdidos en su último torneo;
 * `movimiento` = 'sube' | 'baja' | null y `sugerida` la categoría destino.
 */
export function calcularRanking(history, players, cats) {
  const orden = categoriasOrdenadas(cats);
  const total = orden.length;
  const filas = new Map();
  const torneos = [...history].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  torneos.forEach((t) => {
    const foto = new Map((t.playersSnapshot || []).map((p) => [p.id, p]));
    const antes = new Map();
    const fila = (id) => {
      if (!filas.has(id)) {
        const p = foto.get(id);
        filas.set(id, { id, name: p ? p.name : '(jugador eliminado)', categoryId: p ? p.categoryId : null,
          puntos: puntosDeRango(rangoCategoria(cats, p && p.categoryId), total), pj: 0, pg: 0, pp: 0, cambio: 0 });
      }
      const f = filas.get(id);
      if (!antes.has(id)) antes.set(id, f.puntos);
      return f;
    };
    partidosJugados(t).forEach((m) => {
      const a = fila(m.p1), b = fila(m.p2);
      const ganaA = m.s1 > m.s2;
      const esperado = 1 / (1 + 10 ** ((b.puntos - a.puntos) / 400));
      const delta = K * ((ganaA ? 1 : 0) - esperado);
      a.puntos += delta; b.puntos -= delta;
      a.pj++; b.pj++;
      if (ganaA) { a.pg++; b.pp++; } else { b.pg++; a.pp++; }
    });
    antes.forEach((p, id) => { const f = filas.get(id); f.cambio = f.puntos - p; });
  });

  const registro = new Map(players.map((p) => [p.id, p]));
  return [...filas.values()].map((f) => {
    const r = registro.get(f.id);
    const categoryId = r ? r.categoryId : f.categoryId;
    const puntos = Math.round(f.puntos);
    let sugerida = null, movimiento = null;
    if (total && f.pj >= MIN_PARTIDOS) {
      const actual = rangoCategoria(cats, categoryId);
      const nivel = total - 1 - Math.min(total - 1, Math.max(0, Math.round((puntos - PUNTOS_BASE) / PUNTOS_POR_CATEGORIA)));
      if (actual < total && nivel !== actual) {
        // De a una categoría por vez
        movimiento = nivel < actual ? 'sube' : 'baja';
        sugerida = orden[actual + (nivel < actual ? -1 : 1)];
      }
    }
    return { ...f, name: r ? r.name : f.name, registrado: !!r, categoryId, puntos, cambio: Math.round(f.cambio), sugerida, movimiento };
  }).sort((a, b) => b.puntos - a.puntos || b.pg - a.pg || a.name.localeCompare(b.name));
}
