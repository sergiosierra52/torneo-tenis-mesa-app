/* =========================================================
   MESAS DEL TORNEO (funciones puras)
   Las mesas no se guardan: se deducen de config.numMesas y del orden de
   juego, así todos los dispositivos ven el mismo reparto. Lo único guardado
   es partido.mesa, cuando el administrador lo manda a otra mesa.
   ========================================================= */
import { partidosEnOrdenDeJuego, ubicarPartido } from './engine.js';
import { tituloRonda } from './util.js';

export const MAX_MESAS = 40;

/** Mesas del torneo; sin configurar, una por grupo. */
export const cantidadDeMesas = (s) =>
  Math.min(MAX_MESAS, Math.max(1, parseInt(s.config.numMesas, 10) || s.groups.length || 1));

/**
 * [{ n, grupos, cola, jugados, enJuego }]. Cada partido es { m, grupo, r, etapa }.
 * En grupos, cada grupo juega siempre en la misma mesa; en eliminación, los
 * cruces de cada ronda se reparten entre las mesas. La cola va en orden de
 * juego y deja al final los cruces que aún no tienen rival. Los partidos que el
 * administrador mandó a una mesa van primero en ella.
 */
export function repartirMesas(s) {
  const n = cantidadDeMesas(s);
  const mesas = Array.from({ length: n }, (_, i) => ({ n: i + 1, grupos: [], cola: [], jugados: [], enJuego: null }));
  const poner = (mesa, p) => {
    const destino = mesas[p.m.mesa - 1] || mesa;   // si esa mesa ya no existe, vuelve a la suya
    (p.m.played ? destino.jugados : destino.cola).push(p);
  };

  if (s.bracket) {
    const rondas = s.bracket.rounds;
    rondas.forEach((ronda, r) => ronda.filter((m) => !m.bye).forEach((m, k) =>
      poner(mesas[k % n], { m, grupo: null, r, etapa: tituloRonda(r, rondas.length) })));
    const listo = (p) => (p.m.p1 && p.m.p2 ? 0 : 1);
    mesas.forEach((x) => x.cola.sort((a, b) => listo(a) - listo(b) || a.r - b.r));
    return ponerAJugar(mesas);
  }

  s.groups.forEach((g, i) => mesas[i % n].grupos.push(g));
  mesas.forEach((mesa) => {
    // Si una mesa atiende varios grupos, se alternan para que todos descansen
    const ordenes = mesa.grupos.map((g) => partidosEnOrdenDeJuego(g));
    const largo = Math.max(0, ...ordenes.map((o) => o.length));
    for (let i = 0; i < largo; i++)
      ordenes.forEach((o, k) => { if (o[i]) poner(mesa, { m: o[i], grupo: mesa.grupos[k], r: null, etapa: mesa.grupos[k].name }); });
  });
  return ponerAJugar(mesas);
}

const participa = (p, id) => p.m.p1 === id || p.m.p2 === id;
const definido = (p) => !!(p.m.p1 && p.m.p2);
const enviado = (mesa, p) => p.m.mesa === mesa.n;

/* Elige qué se juega en cada mesa sin poner a nadie en dos a la vez: primero los
   partidos enviados por el administrador y luego cada mesa en su orden. */
function ponerAJugar(mesas) {
  const ocupados = new Set();
  mesas.forEach((x) => x.cola.sort((a, b) => enviado(x, b) - enviado(x, a)
    || (enviado(x, a) ? String(a.m.mesaAt).localeCompare(String(b.m.mesaAt)) : 0)));
  const conEnvio = (x) => !!x.cola[0] && enviado(x, x.cola[0]);
  [...mesas].sort((a, b) => conEnvio(b) - conEnvio(a) || a.n - b.n).forEach((x) => {
    const i = x.cola.findIndex((p) => definido(p) && !ocupados.has(p.m.p1) && !ocupados.has(p.m.p2));
    if (i < 0) return;
    const [p] = x.cola.splice(i, 1);
    x.cola.unshift(p);
    x.enJuego = p;
    ocupados.add(p.m.p1).add(p.m.p2);
  });
  return mesas;
}

/** Partido que se está jugando en la mesa, o null. */
export const partidoEnJuego = (mesa) => mesa.enJuego;

/** Mesas sin partidos pendientes: a ellas se puede mandar un partido. */
export const mesasLibres = (mesas) => mesas.filter((x) => !x.cola.length);

/** Si alguno de los dos rivales está jugando otro partido: { id, mesa }; si no, null. */
export function jugadorOcupado(mesas, p) {
  for (const x of mesas) {
    if (!x.enJuego || x.enJuego.m.id === p.m.id) continue;
    const id = [p.m.p1, p.m.p2].find((j) => participa(x.enJuego, j));
    if (id) return { id, mesa: x.n };
  }
  return null;
}

/** El administrador manda un partido pendiente a la mesa libre `n` (null = a la que le tocaba). */
export function mandarAMesa(s, mid, n) {
  const l = ubicarPartido(s, mid);
  if (!l || l.partido.played) return false;
  if (n === null) { delete l.partido.mesa; delete l.partido.mesaAt; return true; }
  const mesas = repartirMesas(s);
  if (!mesasLibres(mesas).some((x) => x.n === n) || !definido({ m: l.partido }) || jugadorOcupado(mesas, { m: l.partido })) return false;
  Object.assign(l.partido, { mesa: n, mesaAt: new Date().toISOString() });
  return true;
}

/** Mesa donde le toca a un jugador: donde juega ahora, la de su próximo partido o, si ya jugó todo, la última suya. */
export function mesaDeJugador(mesas, id) {
  return mesas.find((x) => x.enJuego && participa(x.enJuego, id))
    || mesas.find((x) => x.cola.some((p) => participa(p, id)))
    || mesas.find((x) => x.grupos.some((g) => g.playerIds.includes(id)))
    || mesas.find((x) => x.jugados.some((p) => participa(p, id))) || null;
}

/** Misma regla que aplica el servidor: en grupos anota el grupo; en eliminación, los dos rivales. */
export const puedeAnotar = (p, id) =>
  !!id && !!p.m.p1 && !!p.m.p2 && !p.m.played && (p.grupo ? p.grupo.playerIds.includes(id) : participa(p, id));
