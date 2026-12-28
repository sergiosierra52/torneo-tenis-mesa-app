/* =========================================================
   MOTOR DEL TORNEO (funciones puras, sin DOM ni red)
   Fase de grupos (round-robin) + eliminación directa con byes.

   Las funciones "mutadoras" reciben un borrador `s` (copia del estado)
   y lo modifican; el contexto de React se encarga de clonar y guardar.
   `nombreDe(id)` resuelve el nombre de un jugador.
   ========================================================= */
import { uid, clone, norm, nombreDeGrupo, tituloRonda } from './util.js';

/* ───────── Estado ───────── */
export function estadoInicial() {
  return {
    phase: 'registro',            // registro | grupos | bracket
    tournamentId: uid('t'),
    name: '',
    createdAt: new Date().toISOString(),
    finishedAt: null,
    players: [],                  // inscritos: { id, name, categoryId }
    config: {
      classifyPerGroup: 2, numGroups: null, numMesas: null, mode: 'porGrupos', value: 2,
      balanceByCategory: true, avoidRepeats: true, recentTournaments: 3,
      sets: null                  // sets para ganar en cada fase; null = marcador libre (torneos anteriores)
    },
    groups: [],                   // { id, name, playerIds, matches[], manualOrder }
    bracket: null,                // { size, rounds }
    champion: null,
    drawInfo: null,
    manualEdits: []
  };
}

export function normalizarEstado(raw) {
  const base = estadoInicial();
  const st = Object.assign(base, raw || {});
  st.config = Object.assign(estadoInicial().config, (raw && raw.config) || {});
  st.players = (st.players || []).map(p => ({ id: p.id, name: p.name, categoryId: p.categoryId || null }));
  st.groups = st.groups || [];
  st.manualEdits = st.manualEdits || [];
  if (st.champion && !st.finishedAt) st.finishedAt = new Date().toISOString();
  return st;
}

/** Documento guardado en la API (tabla torneos) → estado de trabajo. */
export function estadoDesdeRegistro(rec) {
  return normalizarEstado({
    phase: rec.bracket ? 'bracket' : 'grupos',
    tournamentId: rec.id, name: rec.name, createdAt: rec.createdAt, finishedAt: rec.finishedAt,
    players: (rec.playersSnapshot || []).map(p => ({ id: p.id, name: p.name, categoryId: p.categoryId })),
    config: rec.config, groups: rec.groups, bracket: rec.bracket,
    champion: rec.championId, drawInfo: rec.drawInfo, manualEdits: rec.manualEdits
  });
}

export function nombreTorneo(s) {
  return (s.name && s.name.trim()) ||
    ('Torneo ' + new Date(s.createdAt).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }));
}

export function calcularSubcampeon(s) {
  if (!s.bracket) return null;
  const rondas = s.bracket.rounds;
  const final = rondas[rondas.length - 1][0];
  if (!final || !final.played || !final.winnerId) return null;
  return final.winnerId === final.p1 ? final.p2 : final.p1;
}

/** Estado de trabajo → documento que se envía a la API. */
export function registroDesdeEstado(s, nombreCategoria) {
  return {
    id: s.tournamentId,
    name: nombreTorneo(s),
    status: s.champion ? 'finalizado' : 'en_curso',
    createdAt: s.createdAt,
    finishedAt: s.champion ? (s.finishedAt || new Date().toISOString()) : null,
    schemaVersion: 1,
    config: clone(s.config),
    playersSnapshot: s.players.map(p => ({ id: p.id, name: p.name, categoryId: p.categoryId || null, categoryName: nombreCategoria(p.categoryId) })),
    groups: clone(s.groups),
    bracket: s.bracket ? clone(s.bracket) : null,
    championId: s.champion || null,
    runnerUpId: calcularSubcampeon(s),
    manualEdits: clone(s.manualEdits || []),
    drawInfo: s.drawInfo ? clone(s.drawInfo) : null
  };
}

/* ───────── Fase de grupos ───────── */
export function generarPartidosRoundRobin(ids) {
  const m = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++)
      m.push({ id: uid('m'), p1: ids[i], p2: ids[j], s1: null, s2: null, played: false });
  return m;
}

export function partidosEnOrdenDeJuego(group) {
  if (group.playerIds.length !== 4) return group.matches;
  const orden = [[0, 2], [1, 3], [0, 3], [1, 2], [0, 1], [2, 3]];
  return orden.map(([a, b]) => group.matches.find((m) =>
    (m.p1 === group.playerIds[a] && m.p2 === group.playerIds[b]) ||
    (m.p1 === group.playerIds[b] && m.p2 === group.playerIds[a])
  )).filter(Boolean);
}

export function calcularNumeroDeGrupos(total, modo, valor) {
  if (modo === 'porGrupos') return Math.max(1, Math.min(valor, total));
  return Math.max(1, Math.round(total / valor));
}

/** Crea los grupos a partir de una distribución [[ids], [ids]…]. */
export function crearGrupos(s, distribucion, drawInfo) {
  s.groups = distribucion.map((ids, i) => ({
    id: uid('g'), name: nombreDeGrupo(i), playerIds: ids, matches: generarPartidosRoundRobin(ids), manualOrder: null
  }));
  s.phase = 'grupos';
  s.bracket = null; s.champion = null; s.finishedAt = null;
  s.manualEdits = [];
  s.drawInfo = drawInfo;
}

/* ───────── Sets por fase ───────── */
export const FASES_SETS = { grupos: 'Fase de grupos', eliminacion: 'Eliminación directa', semifinal: 'Semifinal', final: 'Final' };
export const OPCIONES_SETS = [2, 3, 4];           // sets que hay que ganar
export const SETS_INICIALES = { grupos: 2, eliminacion: 3, semifinal: 4, final: 4 };
export const textoSets = (n) => `${n} de ${2 * n - 1}`;

export function faseDeRonda(r, numRondas) {
  const resta = numRondas - r;
  return resta === 1 ? 'final' : (resta === 2 ? 'semifinal' : 'eliminacion');
}
/** Sets para ganar en una fase, o null si el marcador es libre. */
export const setsDeFase = (s, fase) => {
  const n = s.config.sets && s.config.sets[fase];
  return OPCIONES_SETS.includes(n) ? n : null;
};
export function setsDePartido(s, mid) {
  const l = ubicarPartido(s, mid);
  if (!l) return null;
  return setsDeFase(s, l.grupo ? 'grupos' : faseDeRonda(l.ronda, s.bracket.rounds.length));
}
/** ¿Se puede escribir `texto` en una casilla si en la otra dice `otro`? Vacío siempre se puede. */
export function cabeEnSets(n, texto, otro) {
  if (!n || texto === '') return true;
  const x = Number(texto);
  return Number.isInteger(x) && x >= 0 && x <= n && x + (Number(otro) || 0) <= 2 * n - 1;
}
/** Mensaje de error si el marcador no sirve para un partido a `n` sets ganados; null si está bien. */
export function errorDeMarcador(n, s1, s2) {
  if (![s1, s2].every((x) => Number.isInteger(x) && x >= 0 && x <= 99) || s1 === s2) return 'Ingresa un marcador válido (sin empates).';
  if (n && Math.max(s1, s2) !== n)
    return `Este partido se juega ${textoSets(n)}: gana quien llegue a ${n} sets (${Array.from({ length: n }, (_, i) => `${n}-${i}`).join(', ')}).`;
  return null;
}

/* Quién anotó un partido y si el administrador ya lo revisó */
const limpiarAutoria = (m) => { delete m.anotadoPor; delete m.anotadoAt; delete m.revisado; };

export function registrarResultadoGrupo(s, gid, mid, s1, s2) {
  const g = s.groups.find(x => x.id === gid);
  if (!g || s.bracket) return;
  const m = g.matches.find(x => x.id === mid);
  if (!m) return;
  limpiarAutoria(m);
  m.s1 = s1; m.s2 = s2; m.played = true;
}
export function borrarResultadoGrupo(s, gid, mid) {
  const g = s.groups.find(x => x.id === gid);
  if (!g || s.bracket) return;
  const m = g.matches.find(x => x.id === mid);
  if (!m) return;
  limpiarAutoria(m);
  m.s1 = null; m.s2 = null; m.played = false;
}

export const ordenManualValido = (g, orden) =>
  Array.isArray(orden) && orden.length === g.playerIds.length && g.playerIds.every(id => orden.includes(id));

/** Tabla de posiciones; una corrección manual (group.manualOrder) tiene prioridad. */
export function calcularTabla(group, nombreDe) {
  const nombre = nombreDe || (() => '');
  const stats = {};
  group.playerIds.forEach(id => { stats[id] = { id, pj: 0, pg: 0, pp: 0, pts: 0, diff: 0 }; });
  group.matches.forEach(m => {
    if (!m.played) return;
    const a = stats[m.p1], b = stats[m.p2];
    if (!a || !b) return;
    a.pj++; b.pj++;
    a.diff += m.s1 - m.s2; b.diff += m.s2 - m.s1;
    if (m.s1 > m.s2) { a.pg++; a.pts += 2; b.pp++; b.pts += 1; }
    else { b.pg++; b.pts += 2; a.pp++; a.pts += 1; }
  });
  const auto = Object.values(stats).sort((x, y) =>
    (y.pts - x.pts) || (y.pg - x.pg) || (y.diff - x.diff) || nombre(x.id).localeCompare(nombre(y.id)));

  if (ordenManualValido(group, group.manualOrder)) {
    const posAuto = {};
    auto.forEach((r, i) => { posAuto[r.id] = i + 1; });
    return group.manualOrder.map(id => ({ ...auto.find(r => r.id === id), posAuto: posAuto[id], manual: true }));
  }
  return auto;
}

export const todosLosPartidosJugados = (s) =>
  s.groups.length > 0 && s.groups.every(g => g.matches.every(m => m.played));

/* ───────── Eliminación directa ───────── */
const potencia2 = (n) => { let p = 1; while (p < n) p *= 2; return Math.max(p, 2); };

function ordenDeSiembra(size) {
  let r = [1, 2];
  while (r.length < size) {
    const sum = r.length * 2 + 1, next = [];
    for (const x of r) { next.push(x); next.push(sum - x); }
    r = next;
  }
  return r;
}

export function obtenerClasificados(s, nombreDe) {
  const n = s.config.classifyPerGroup;
  const porRango = Array.from({ length: n }, () => []);
  s.groups.forEach(g => {
    const tabla = calcularTabla(g, nombreDe);
    for (let r = 0; r < n && r < tabla.length; r++) porRango[r].push({ ...tabla[r], groupName: g.name });
  });
  porRango.forEach(nivel => nivel.sort((a, b) => (b.pts - a.pts) || (b.diff - a.diff)));
  return porRango.flat();
}

export function propagarGanador(b, r, i) {
  if (r >= b.rounds.length - 1) return;
  const m = b.rounds[r][i];
  const destino = b.rounds[r + 1][Math.floor(i / 2)];
  if (i % 2 === 0) destino.p1 = m.winnerId; else destino.p2 = m.winnerId;
}

export function construirCuadro(clasificados) {
  const n = clasificados.length;
  const size = potencia2(n);
  const orden = ordenDeSiembra(size);
  const slots = orden.map(seed => (seed <= n ? clasificados[seed - 1] : null));

  const primera = [];
  for (let i = 0; i < slots.length; i += 2) {
    const a = slots[i], b = slots[i + 1];
    const m = {
      id: uid('b'), p1: a ? a.id : null, p2: b ? b.id : null,
      seed1: a ? orden[i] : null, seed2: b ? orden[i + 1] : null,
      s1: null, s2: null, played: false, bye: !a || !b
    };
    if (m.bye) { m.played = true; m.winnerId = a ? a.id : b.id; }
    primera.push(m);
  }
  const rounds = [primera];
  let num = primera.length;
  while (num > 1) {
    num /= 2;
    rounds.push(Array.from({ length: num }, () => ({ id: uid('b'), p1: null, p2: null, s1: null, s2: null, played: false, bye: false })));
  }
  const bracket = { size, rounds };
  for (let r = 0; r < rounds.length - 1; r++)
    rounds[r].forEach((m, i) => { if (m.played && m.winnerId) propagarGanador(bracket, r, i); });
  return bracket;
}

export function recalcularCampeon(s) {
  const previo = s.champion;
  const final = s.bracket ? s.bracket.rounds[s.bracket.rounds.length - 1][0] : null;
  s.champion = (final && final.played && final.winnerId) ? final.winnerId : null;
  if (!s.champion) s.finishedAt = null;
  else if (!previo || previo !== s.champion || !s.finishedAt) s.finishedAt = new Date().toISOString();
}

export function crearCuadro(s, nombreDe) {
  const clasificados = obtenerClasificados(s, nombreDe);
  if (clasificados.length < 2) return false;
  s.bracket = construirCuadro(clasificados);
  s.champion = null; s.finishedAt = null; s.phase = 'bracket';
  return true;
}

/** Devuelve true si este resultado definió un campeón nuevo. */
export function registrarResultadoBracket(s, r, mid, s1, s2) {
  const m = s.bracket.rounds[r].find(x => x.id === mid);
  if (!m || !m.p1 || !m.p2) return false;
  limpiarAutoria(m);
  m.s1 = s1; m.s2 = s2; m.played = true;
  m.winnerId = s1 > s2 ? m.p1 : m.p2;
  propagarGanador(s.bracket, r, s.bracket.rounds[r].findIndex(x => x.id === mid));
  const previo = s.champion;
  recalcularCampeon(s);
  return !!s.champion && s.champion !== previo;
}

export function borrarResultadoBracket(s, r, mid) {
  const m = s.bracket.rounds[r].find(x => x.id === mid);
  if (!m || m.bye) return;
  limpiarAutoria(m);
  m.s1 = null; m.s2 = null; m.played = false; m.winnerId = null;
  const idxEnRonda = s.bracket.rounds[r].findIndex(x => x.id === mid);
  let rr = r + 1, idx = Math.floor(idxEnRonda / 2), slotFue1 = idxEnRonda % 2 === 0;
  while (rr < s.bracket.rounds.length) {
    const sig = s.bracket.rounds[rr][idx];
    if (slotFue1) sig.p1 = null; else sig.p2 = null;
    if (sig.played) {
      const slotSig = idx % 2 === 0;
      limpiarAutoria(sig);
      sig.played = false; sig.s1 = null; sig.s2 = null; sig.winnerId = null;
      idx = Math.floor(idx / 2); slotFue1 = slotSig; rr++;
    } else break;
  }
  recalcularCampeon(s);   // el campeón siempre se deduce de la final
}

/* ───────── Vista del jugador ───────── */
const nombreLimpio = (x) => norm(x).replace(/\s+/g, ' ');

/** Jugador del torneo que corresponde a una cuenta: se cruza por el nombre completo. */
export function jugadorDeCuenta(players, cuenta) {
  const buscado = nombreLimpio(`${cuenta?.nombre || ''} ${cuenta?.apellido || ''}`);
  return (buscado && players.find((p) => nombreLimpio(p.name) === buscado)) || null;
}

/** Encuentra un partido por id: { partido, grupo } en grupos o { partido, ronda } en el cuadro. */
export function ubicarPartido(s, mid) {
  for (const grupo of s.groups) {
    const partido = grupo.matches.find((m) => m.id === mid);
    if (partido) return { partido, grupo };
  }
  const rondas = s.bracket ? s.bracket.rounds : [];
  for (let ronda = 0; ronda < rondas.length; ronda++) {
    const partido = rondas[ronda].find((m) => m.id === mid);
    if (partido) return { partido, ronda };
  }
  return null;
}

/** Partidos que anotó un jugador y el administrador aún no revisa, del más reciente al más viejo. */
export function partidosPorRevisar(s) {
  const grupos = s.groups.flatMap((g) => g.matches.map((m) => ({ m, etapa: g.name, bloqueado: !!s.bracket })));
  const rondas = s.bracket ? s.bracket.rounds : [];
  const cuadro = rondas.flatMap((ronda, r) => ronda.map((m) => ({ m, etapa: tituloRonda(r, rondas.length), bloqueado: false })));
  return [...grupos, ...cuadro].filter(({ m }) => m.played && m.anotadoPor && !m.revisado)
    .sort((a, b) => String(b.m.anotadoAt).localeCompare(String(a.m.anotadoAt)));
}

export function marcarRevisado(s, mid) {
  const l = ubicarPartido(s, mid);
  if (l) l.partido.revisado = true;
}

/** ¿Corregir este marcador cambia al ganador y borra partidos ya jugados de rondas siguientes? */
export function correccionBorraSiguiente(s, mid, s1, s2) {
  const l = ubicarPartido(s, mid);
  if (!l || l.grupo || l.ronda >= s.bracket.rounds.length - 1) return false;
  const i = s.bracket.rounds[l.ronda].indexOf(l.partido);
  const gana = s1 > s2 ? l.partido.p1 : l.partido.p2;
  return gana !== l.partido.winnerId && s.bracket.rounds[l.ronda + 1][Math.floor(i / 2)].played;
}

/** El administrador corrige un marcador; en el cuadro, si cambia el ganador se deshace lo que dependía de él. */
export function corregirResultado(s, mid, s1, s2) {
  const l = ubicarPartido(s, mid);
  if (!l || !l.partido.played) return false;
  if (l.grupo) registrarResultadoGrupo(s, l.grupo.id, mid, s1, s2);
  else {
    if ((s1 > s2 ? l.partido.p1 : l.partido.p2) !== l.partido.winnerId) borrarResultadoBracket(s, l.ronda, mid);
    registrarResultadoBracket(s, l.ronda, mid, s1, s2);
  }
  return true;
}

/**
 * Situación de un jugador. `estado`: jugando | clasificado |
 * no_clasificado | en_cuadro | eliminado | campeon. La clasificación solo es
 * definitiva cuando el grupo jugó todos sus partidos.
 */
export function situacionDeJugador(s, id, nombreDe) {
  const grupo = s.groups.find((g) => g.playerIds.includes(id)) || null;
  if (!grupo) return null;
  const tabla = calcularTabla(grupo, nombreDe);
  const posicion = tabla.findIndex((r) => r.id === id) + 1;
  const completo = grupo.matches.every((m) => m.played);
  const base = { grupo, tabla, posicion, completo, cruce: null, ronda: null };

  if (!s.bracket) {
    if (!completo) return { ...base, estado: 'jugando' };
    return { ...base, estado: posicion <= s.config.classifyPerGroup ? 'clasificado' : 'no_clasificado' };
  }
  const rondas = s.bracket.rounds;
  let cruce = null, r = -1;
  rondas.forEach((ronda, i) => {
    const m = ronda.find((x) => x.p1 === id || x.p2 === id);
    if (m) { cruce = m; r = i; }
  });
  if (!cruce) return { ...base, estado: 'no_clasificado' };
  const conRonda = { ...base, cruce, ronda: tituloRonda(r, rondas.length) };
  if (s.champion === id) return { ...conRonda, estado: 'campeon' };
  return { ...conRonda, estado: cruce.played && cruce.winnerId !== id ? 'eliminado' : 'en_cuadro' };
}

/* ───────── Ediciones manuales ───────── */
export function registrarEdicionManual(s, tipo, detalle) {
  s.manualEdits.push({ id: uid('e'), at: new Date().toISOString(), type: tipo, detail: detalle });
}

const mismoOrden = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export const ordenAutomaticoDeGrupo = (g, nombreDe) =>
  calcularTabla({ ...g, manualOrder: null }, nombreDe).map(r => r.id);

/** Prepara (sin aplicar) un cambio de posiciones: { cambios[], nuevosOrdenes{gid: ids|null} }. */
export function planEdicionClasificacion(s, ordenes, nombreDe) {
  const cambios = [], nuevosOrdenes = {};
  s.groups.forEach(g => {
    const nuevo = ordenes[g.id];
    if (!nuevo || !ordenManualValido(g, nuevo)) return;
    const actual = calcularTabla(g, nombreDe).map(r => r.id);
    if (mismoOrden(actual, nuevo)) return;
    nuevo.forEach((id, i) => {
      if (actual[i] !== id) cambios.push(`${g.name}: ${nombreDe(id)} pasa del ${actual.indexOf(id) + 1}º al ${i + 1}º puesto`);
    });
    nuevosOrdenes[g.id] = mismoOrden(ordenAutomaticoDeGrupo(g, nombreDe), nuevo) ? null : nuevo.slice();
  });
  return { cambios, nuevosOrdenes };
}

/** Reconstruye el cuadro con los clasificados actuales conservando resultados cuyos rivales no cambian. */
export function reconstruirCuadroPreservando(s, anterior, nombreDe) {
  const nuevo = construirCuadro(obtenerClasificados(s, nombreDe));
  let conservados = 0;
  if (anterior && anterior.rounds.length === nuevo.rounds.length) {
    nuevo.rounds.forEach((ronda, r) => ronda.forEach((m, i) => {
      if (m.bye || !m.p1 || !m.p2) return;
      const previo = anterior.rounds[r].find(o => !o.bye && o.played &&
        ((o.p1 === m.p1 && o.p2 === m.p2) || (o.p1 === m.p2 && o.p2 === m.p1)));
      if (!previo) return;
      const mismoLado = previo.p1 === m.p1;
      m.s1 = mismoLado ? previo.s1 : previo.s2;
      m.s2 = mismoLado ? previo.s2 : previo.s1;
      m.played = true; m.winnerId = previo.winnerId;
      if (previo.anotadoPor) Object.assign(m, { anotadoPor: previo.anotadoPor, anotadoAt: previo.anotadoAt, revisado: previo.revisado });
      propagarGanador(nuevo, r, i);
      conservados++;
    }));
  }
  const total = anterior ? anterior.rounds.flat().filter(m => m.played && !m.bye).length : 0;
  return { bracket: nuevo, perdidos: Math.max(0, total - conservados) };
}

/** Cuántos resultados del cuadro se perderían al aplicar el plan. */
export function resultadosPerdidosPorPlan(s, plan, nombreDe) {
  if (!s.bracket) return 0;
  const copia = clone(s);
  copia.groups.forEach(g => { if (g.id in plan.nuevosOrdenes) g.manualOrder = plan.nuevosOrdenes[g.id]; });
  return reconstruirCuadroPreservando(copia, s.bracket, nombreDe).perdidos;
}

export function aplicarEdicionClasificacion(s, plan, nombreDe) {
  if (!plan.cambios.length) return false;
  s.groups.forEach(g => { if (g.id in plan.nuevosOrdenes) g.manualOrder = plan.nuevosOrdenes[g.id]; });
  registrarEdicionManual(s, 'clasificacion', plan.cambios.join(' · '));
  if (s.bracket) {
    s.bracket = reconstruirCuadroPreservando(s, s.bracket, nombreDe).bracket;   // cruces actualizados
    recalcularCampeon(s);
  }
  return true;
}

/** Efecto de una nueva distribución de grupos { gid: [ids] } sin aplicarla. */
export function planAjusteDeGrupos(s, dist, nombreDe) {
  let perdidos = 0;
  const movimientos = [];
  s.groups.forEach(g => {
    const nuevos = dist[g.id] || [];
    g.matches.forEach(m => { if (m.played && !(nuevos.includes(m.p1) && nuevos.includes(m.p2))) perdidos++; });
    nuevos.filter(id => !g.playerIds.includes(id)).forEach(id => {
      const origen = s.groups.find(o => o.playerIds.includes(id));
      movimientos.push(`${nombreDe(id)}: ${origen ? origen.name : '?'} → ${g.name}`);
    });
  });
  return { perdidos, movimientos };
}

export function aplicarAjusteDeGrupos(s, dist, nombreDe, analisis) {
  const plan = planAjusteDeGrupos(s, dist, nombreDe);
  if (!plan.movimientos.length) return false;
  s.groups.forEach(g => {
    const nuevos = dist[g.id];
    if (nuevos.length === g.playerIds.length && nuevos.every(id => g.playerIds.includes(id))) return;
    const conservados = g.matches.filter(m => nuevos.includes(m.p1) && nuevos.includes(m.p2));
    const nuevosPartidos = generarPartidosRoundRobin(nuevos).filter(n =>
      !conservados.some(c => (c.p1 === n.p1 && c.p2 === n.p2) || (c.p1 === n.p2 && c.p2 === n.p1)));
    g.playerIds = nuevos.slice();
    g.matches = conservados.concat(nuevosPartidos);
    g.manualOrder = null;   // la composición cambió: la corrección manual deja de valer
  });
  registrarEdicionManual(s, 'grupos', plan.movimientos.join(' · '));
  s.drawInfo = analisis;
  return true;
}
