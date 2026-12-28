/* =========================================================
   MESAS DEL TORNEO (funciones puras)
   Las mesas no se guardan: se deducen de config.numMesas y del orden de
   juego, así todos los dispositivos ven el mismo reparto.
   ========================================================= */
import { partidosEnOrdenDeJuego } from './engine.js';
import { tituloRonda } from './util.js';

export const MAX_MESAS = 40;

/** Mesas del torneo; sin configurar, una por grupo. */
export const cantidadDeMesas = (s) =>
  Math.min(MAX_MESAS, Math.max(1, parseInt(s.config.numMesas, 10) || s.groups.length || 1));

/**
 * [{ n, grupos, cola, jugados }]. Cada partido es { m, grupo, r, etapa }.
 * En grupos, cada grupo juega siempre en la misma mesa; en eliminación, los
 * cruces de cada ronda se reparten entre las mesas. La cola va en orden de
 * juego y deja al final los cruces que aún no tienen rival.
 */
export function repartirMesas(s) {
  const n = cantidadDeMesas(s);
  const mesas = Array.from({ length: n }, (_, i) => ({ n: i + 1, grupos: [], cola: [], jugados: [] }));
  const poner = (mesa, p) => (p.m.played ? mesa.jugados : mesa.cola).push(p);

  if (s.bracket) {
    const rondas = s.bracket.rounds;
    rondas.forEach((ronda, r) => ronda.filter((m) => !m.bye).forEach((m, k) =>
      poner(mesas[k % n], { m, grupo: null, r, etapa: tituloRonda(r, rondas.length) })));
    const listo = (p) => (p.m.p1 && p.m.p2 ? 0 : 1);
    mesas.forEach((x) => x.cola.sort((a, b) => listo(a) - listo(b) || a.r - b.r));
    return mesas;
  }

  s.groups.forEach((g, i) => mesas[i % n].grupos.push(g));
  mesas.forEach((mesa) => {
    // Si una mesa atiende varios grupos, se alternan para que todos descansen
    const ordenes = mesa.grupos.map((g) => partidosEnOrdenDeJuego(g));
    const largo = Math.max(0, ...ordenes.map((o) => o.length));
    for (let i = 0; i < largo; i++)
      ordenes.forEach((o, k) => { if (o[i]) poner(mesa, { m: o[i], grupo: mesa.grupos[k], r: null, etapa: mesa.grupos[k].name }); });
  });
  return mesas;
}

/** Partido que se está jugando en la mesa: el primero de la cola con los dos rivales definidos. */
export const partidoEnJuego = (mesa) => (mesa.cola[0] && mesa.cola[0].m.p1 && mesa.cola[0].m.p2 ? mesa.cola[0] : null);

const participa = (p, id) => p.m.p1 === id || p.m.p2 === id;

/** Mesa donde le toca a un jugador: la de su próximo partido o, si ya jugó todo, la última suya. */
export function mesaDeJugador(mesas, id) {
  return mesas.find((x) => x.cola.some((p) => participa(p, id)))
    || mesas.find((x) => x.grupos.some((g) => g.playerIds.includes(id)))
    || mesas.find((x) => x.jugados.some((p) => participa(p, id))) || null;
}

/** Misma regla que aplica el servidor: en grupos anota el grupo; en eliminación, los dos rivales. */
export const puedeAnotar = (p, id) =>
  !!id && !!p.m.p1 && !!p.m.p2 && !p.m.played && (p.grupo ? p.grupo.playerIds.includes(id) : participa(p, id));
