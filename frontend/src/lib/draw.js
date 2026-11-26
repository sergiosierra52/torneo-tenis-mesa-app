/* =========================================================
   CATEGORÍAS, HISTORIAL Y ALGORITMO DE SORTEO
   `ctx` = { cats, getPlayer(id) -> {name, categoryId} | null, history: registros de torneos }
   ========================================================= */
import { barajar, norm, tituloRonda } from './util.js';

/* ───────── Categorías ───────── */
export const categoriasOrdenadas = (cats) => [...cats].sort((a, b) => a.order - b.order);
export const categoriaPorId = (cats, id) => (id ? cats.find(c => c.id === id) || null : null);
export const nombreCategoria = (cats, id) => (categoriaPorId(cats, id) || { name: 'Sin categoría' }).name;
export function rangoCategoria(cats, id) {
  const l = categoriasOrdenadas(cats);
  const i = l.findIndex(c => c.id === id);
  return i >= 0 ? i : l.length;
}
export const etiquetaCategoriaCorta = (cats, id) => (categoriaPorId(cats, id) ? (rangoCategoria(cats, id) + 1) + 'ª' : '—');

/** [{id, name, count, rango}] ordenado por fuerza, para un conjunto de jugadores. */
export function resumenCategorias(ctx, ids) {
  const cuenta = new Map();
  ids.forEach(pid => {
    const j = ctx.getPlayer(pid);
    const cid = (j && j.categoryId) || null;
    cuenta.set(cid, (cuenta.get(cid) || 0) + 1);
  });
  return [...cuenta.entries()]
    .map(([id, count]) => ({ id, name: nombreCategoria(ctx.cats, id), count, rango: rangoCategoria(ctx.cats, id) }))
    .sort((a, b) => a.rango - b.rango);
}

/* ───────── Historial ───────── */
const clave = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

export function torneosFinalizadosRecientes(history, excluirId) {
  return history.filter(t => t.status === 'finalizado' && t.id !== excluirId)
    .sort((a, b) => new Date(b.finishedAt || b.createdAt) - new Date(a.finishedAt || a.createdAt));
}

/** Parejas que ya se enfrentaron en fase de grupos en los últimos N torneos (más reciente = más peso). */
export function construirMapaDeEncuentros(history, nRecientes, excluirId) {
  const torneos = torneosFinalizadosRecientes(history, excluirId).slice(0, Math.max(0, nRecientes));
  const mapa = new Map();
  torneos.forEach((t, idx) => {
    const peso = torneos.length - idx;
    (t.groups || []).forEach(g => (g.matches || []).forEach(m => {
      if (!m.played) return;
      const k = clave(m.p1, m.p2);
      let e = mapa.get(k);
      if (!e) { e = { penalty: 0, encuentros: [] }; mapa.set(k, e); }
      e.penalty += peso;
      e.encuentros.push({ tournamentId: t.id, tournamentName: t.name, date: t.finishedAt || t.createdAt, groupName: g.name, p1: m.p1, s1: m.s1, s2: m.s2 });
    }));
  });
  return mapa;
}

/** Lista plana de todos los partidos jugados del historial (grupos + eliminación). */
export function listarEnfrentamientos(history, nombreRegistro) {
  const out = [];
  history.forEach(t => {
    const nombreDe = (id) => {
      const s = (t.playersSnapshot || []).find(p => p.id === id);
      return s ? s.name : (nombreRegistro(id) || '(jugador eliminado)');
    };
    const base = { tournamentId: t.id, tournamentName: t.name, date: t.finishedAt || t.createdAt, status: t.status };
    (t.groups || []).forEach(g => (g.matches || []).forEach(m => {
      if (!m.played) return;
      out.push({ ...base, fase: 'grupos', detalle: g.name, p1: m.p1, p2: m.p2, n1: nombreDe(m.p1), n2: nombreDe(m.p2), s1: m.s1, s2: m.s2 });
    }));
    if (t.bracket) {
      const nr = t.bracket.rounds.length;
      t.bracket.rounds.forEach((ronda, r) => ronda.forEach(m => {
        if (!m.played || m.bye || !m.p1 || !m.p2) return;
        out.push({ ...base, fase: 'eliminacion', detalle: tituloRonda(r, nr), p1: m.p1, p2: m.p2, n1: nombreDe(m.p1), n2: nombreDe(m.p2), s1: m.s1, s2: m.s2 });
      }));
    }
  });
  return out.sort((a, b) => new Date(b.date) - new Date(a.date));
}

/* ───────── Distribución equilibrada ───────── */
const rnd = (n) => Math.floor(Math.random() * n);

/**
 * Reparto base: jugadores ordenados por categoría (cada categoría barajada) y
 * repartidos en círculo SIN reiniciar el puntero entre categorías → los grupos
 * difieren como máximo en 1 jugador y cada categoría queda repartida con
 * diferencia máxima de 1. El orden de los grupos se baraja.
 */
export function repartoEquilibrado(ids, rankDe, numGrupos, balancear) {
  const orden = barajar(Array.from({ length: numGrupos }, (_, i) => i));
  const grupos = Array.from({ length: numGrupos }, () => []);
  let cubetas;
  if (balancear) {
    const por = new Map();
    ids.forEach(id => { const r = rankDe(id); if (!por.has(r)) por.set(r, []); por.get(r).push(id); });
    cubetas = [...por.keys()].sort((a, b) => a - b).map(r => barajar(por.get(r)));
  } else cubetas = [barajar(ids)];
  let p = 0;
  cubetas.forEach(c => c.forEach(id => { grupos[orden[p % numGrupos]].push(id); p++; }));
  return grupos;
}

const pen = (mapa, a, b) => { const e = mapa.get(clave(a, b)); return e ? e.penalty : 0; };
function costoTotal(grupos, mapa) {
  let c = 0;
  grupos.forEach(g => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) c += pen(mapa, g[i], g[j]); });
  return c;
}
const penEnGrupo = (mapa, j, grupo, ignorar) => {
  let c = 0;
  for (const q of grupo) if (q !== j && q !== ignorar) c += pen(mapa, j, q);
  return c;
};

/** Intercambia jugadores (solo de la misma categoría si hay balanceo) mientras no empeore el costo. */
function mejorarPorIntercambios(grupos, rankDe, mapa, balancear, iteraciones) {
  let costo = costoTotal(grupos, mapa);
  const G = grupos.length;
  if (G < 2) return { grupos, costo };
  for (let it = 0; it < iteraciones && costo > 0; it++) {
    const gi = rnd(G); let gj = rnd(G - 1); if (gj >= gi) gj++;
    const a = grupos[gi][rnd(grupos[gi].length)], b = grupos[gj][rnd(grupos[gj].length)];
    if (a === undefined || b === undefined) continue;
    if (balancear && rankDe(a) !== rankDe(b)) continue;
    const antes = penEnGrupo(mapa, a, grupos[gi]) + penEnGrupo(mapa, b, grupos[gj]);
    const despues = penEnGrupo(mapa, a, grupos[gj], b) + penEnGrupo(mapa, b, grupos[gi], a);
    if (despues <= antes) {
      grupos[gi][grupos[gi].indexOf(a)] = b;
      grupos[gj][grupos[gj].indexOf(b)] = a;
      costo += despues - antes;
    }
  }
  return { grupos, costo };
}

/** Distribución final: { grupos: ids[][], costo } (costo 0 = sin repetidos). */
export function generarDistribucionGrupos(ids, numGrupos, opts, ctx) {
  const o = { balancear: true, evitar: true, recientes: 3, excluirId: null, ...opts };
  const rankDe = (id) => { const j = ctx.getPlayer(id); return rangoCategoria(ctx.cats, j ? j.categoryId : null); };
  const mapa = o.evitar ? construirMapaDeEncuentros(ctx.history, o.recientes, o.excluirId) : new Map();
  const hay = mapa.size > 0;
  let mejor = null;
  const intentos = hay ? 40 : 1;
  for (let k = 0; k < intentos; k++) {
    const base = repartoEquilibrado(ids, rankDe, numGrupos, o.balancear);
    const r = hay ? mejorarPorIntercambios(base, rankDe, mapa, o.balancear, 2500) : { grupos: base, costo: 0 };
    if (!mejor || r.costo < mejor.costo) mejor = r;
    if (mejor.costo === 0) break;
  }
  const nombre = (id) => (ctx.getPlayer(id) || { name: '' }).name;
  mejor.grupos.forEach(g => g.sort((a, b) => (rankDe(a) - rankDe(b)) || nombre(a).localeCompare(nombre(b))));
  return mejor;
}

/** Repetidos / desbalance de una distribución (por defecto, los grupos del torneo `s`). */
export function analizarGrupos(grupos, s, ctx) {
  const mapa = construirMapaDeEncuentros(ctx.history, s.config.recentTournaments, s.tournamentId);
  const nombre = (id) => (ctx.getPlayer(id) || { name: '(jugador eliminado)' }).name;
  const repeats = [];
  grupos.forEach(g => {
    for (let i = 0; i < g.playerIds.length; i++) for (let j = i + 1; j < g.playerIds.length; j++) {
      const e = mapa.get(clave(g.playerIds[i], g.playerIds[j]));
      if (!e) continue;
      repeats.push({
        a: g.playerIds[i], b: g.playerIds[j], aName: nombre(g.playerIds[i]), bName: nombre(g.playerIds[j]), groupName: g.name,
        encuentros: e.encuentros.map(x => ({ tournamentName: x.tournamentName, date: x.date, groupName: x.groupName, p1: x.p1, s1: x.s1, s2: x.s2 }))
      });
    }
  });
  const desbalance = [];
  const cats = new Set();
  grupos.forEach(g => g.playerIds.forEach(id => { const j = ctx.getPlayer(id); cats.add((j && j.categoryId) || null); }));
  cats.forEach(cid => {
    const cuentas = grupos.map(g => g.playerIds.filter(id => { const j = ctx.getPlayer(id); return ((j && j.categoryId) || null) === cid; }).length);
    const min = Math.min(...cuentas), max = Math.max(...cuentas);
    if (max - min > 1) desbalance.push({ categoria: nombreCategoria(ctx.cats, cid), min, max });
  });
  const tam = grupos.map(g => g.playerIds.length);
  const tamanoDesigual = tam.length > 1 && (Math.max(...tam) - Math.min(...tam) > 1);
  return { at: new Date().toISOString(), repeats, desbalance, tamanoDesigual };
}

export { norm };
