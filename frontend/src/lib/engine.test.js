import { describe, it, expect } from 'vitest';
import * as E from './engine.js';
import * as D from './draw.js';

const CATS = [{ id: 'c1', name: 'Primera', order: 1 }, { id: 'c2', name: 'Segunda', order: 2 }];
const nombres = {};
function jugadores(n, divisor = 2) {
  return Array.from({ length: n }, (_, i) => { const id = 'j' + i; nombres[id] = 'J' + i; return { id, name: 'J' + i, categoryId: i < n / divisor ? 'c1' : 'c2' }; });
}
const ctx = (players, history = []) => ({ cats: CATS, getPlayer: (id) => players.find((p) => p.id === id), history });
const nf = (id) => nombres[id] || id;

describe('orden de partidos para jugar', () => {
  it('ordena un grupo de cuatro como la programación solicitada', () => {
    const playerIds = ['a', 'b', 'c', 'd'];
    const group = { playerIds, matches: E.generarPartidosRoundRobin(playerIds) };
    const orden = E.partidosEnOrdenDeJuego(group).map((m) => {
      const a = playerIds.indexOf(m.p1) + 1;
      const b = playerIds.indexOf(m.p2) + 1;
      return `${Math.min(a, b)}-${Math.max(a, b)}`;
    });

    expect(orden).toEqual(['1-3', '2-4', '1-4', '2-3', '1-2', '3-4']);
  });
});

function torneoConGrupos(players, history = []) {
  const s = E.estadoInicial();
  s.players = players;
  const dist = D.generarDistribucionGrupos(players.map((p) => p.id), 3, { balancear: true, evitar: true, recientes: 3, excluirId: s.tournamentId }, ctx(players, history));
  E.crearGrupos(s, dist.grupos, null);
  return { s, dist };
}

describe('sorteo equilibrado por categoría', () => {
  it('12 jugadores (6+6) en 3 grupos → 2 de cada categoría por grupo', () => {
    for (let k = 0; k < 30; k++) {
      const p = jugadores(12);
      const { s } = torneoConGrupos(p);
      s.groups.forEach((g) => {
        expect(g.playerIds).toHaveLength(4);
        const c1 = g.playerIds.filter((id) => p.find((x) => x.id === id).categoryId === 'c1').length;
        expect(c1).toBe(2);
      });
    }
  });

  it('con cantidades desiguales, los grupos difieren como máximo en 1 y cada categoría también', () => {
    for (let k = 0; k < 30; k++) {
      const p = jugadores(14, 3);   // 5 de 1ª y 9 de 2ª
      const { s } = torneoConGrupos(p);
      const tam = s.groups.map((g) => g.playerIds.length);
      expect(Math.max(...tam) - Math.min(...tam)).toBeLessThanOrEqual(1);
      ['c1', 'c2'].forEach((c) => {
        const cnt = s.groups.map((g) => g.playerIds.filter((id) => p.find((x) => x.id === id).categoryId === c).length);
        expect(Math.max(...cnt) - Math.min(...cnt)).toBeLessThanOrEqual(1);
      });
    }
  });
});

describe('evitar enfrentamientos repetidos', () => {
  it('reduce los repetidos respecto a ignorar el historial', () => {
    const p = jugadores(12);
    const previo = torneoConGrupos(p).s;
    previo.groups.forEach((g) => g.matches.forEach((m) => { m.s1 = 3; m.s2 = 1; m.played = true; }));
    const hist = [{ id: 'hist1', status: 'finalizado', name: 'Anterior', finishedAt: new Date().toISOString(), createdAt: new Date().toISOString(), groups: previo.groups, playersSnapshot: [] }];
    let con = 0, sin = 0;
    for (let k = 0; k < 20; k++) {
      const a = torneoConGrupos(p, hist).s; con += D.analizarGrupos(a.groups, a, ctx(p, hist)).repeats.length;
      const b = E.estadoInicial(); b.players = p;
      const d = D.generarDistribucionGrupos(p.map((x) => x.id), 3, { balancear: true, evitar: false, recientes: 3, excluirId: b.tournamentId }, ctx(p, hist));
      E.crearGrupos(b, d.grupos, null); sin += D.analizarGrupos(b.groups, b, ctx(p, hist)).repeats.length;
    }
    expect(con).toBeLessThan(sin);
  });
});

describe('clasificación manual y cuadro', () => {
  function jugarGrupos(s) { s.groups.forEach((g) => g.matches.forEach((m, i) => { m.s1 = 3; m.s2 = i % 2; m.played = true; })); }

  it('editar el 1º/2º de un grupo cambia los clasificados y reconstruye el cuadro', () => {
    const p = jugadores(12); const { s } = torneoConGrupos(p);
    jugarGrupos(s); expect(E.crearCuadro(s, nf)).toBe(true);
    const g = s.groups[0];
    const antes = E.calcularTabla(g, nf).map((r) => r.id);
    const plan = E.planEdicionClasificacion(s, { [g.id]: [antes[1], antes[0], ...antes.slice(2)] }, nf);
    expect(plan.cambios.length).toBeGreaterThan(0);
    E.aplicarEdicionClasificacion(s, plan, nf);
    const despues = E.calcularTabla(g, nf).map((r) => r.id);
    expect(despues[0]).toBe(antes[1]);
    expect(s.manualEdits).toHaveLength(1);
    const en = (id) => s.bracket.rounds[0].some((m) => m.p1 === id || m.p2 === id);
    expect(en(antes[1])).toBe(true);
  });

  it('conserva los resultados del cuadro cuyos rivales no cambian y recalcula el campeón', () => {
    const p = jugadores(12); const { s } = torneoConGrupos(p);
    jugarGrupos(s); E.crearCuadro(s, nf);
    s.bracket.rounds.forEach((ronda, r) => ronda.forEach((m) => { if (m.p1 && m.p2 && !m.played) E.registrarResultadoBracket(s, r, m.id, 3, 1); }));
    expect(s.champion).toBeTruthy();
    // Cambia solo el orden del grupo con el peor clasificado (puede no afectar cruces ya jugados) y verifica coherencia
    const g = s.groups[2]; const o = E.calcularTabla(g, nf).map((r) => r.id);
    const plan = E.planEdicionClasificacion(s, { [g.id]: [o[1], o[0], ...o.slice(2)] }, nf);
    E.aplicarEdicionClasificacion(s, plan, nf);
    const final = s.bracket.rounds[s.bracket.rounds.length - 1][0];
    expect(s.champion).toBe(final.played ? final.winnerId : null);
  });

  it('borrar un resultado intermedio limpia en cascada y quita al campeón', () => {
    const p = jugadores(12); const { s } = torneoConGrupos(p);
    jugarGrupos(s); E.crearCuadro(s, nf);
    s.bracket.rounds.forEach((ronda, r) => ronda.forEach((m) => { if (m.p1 && m.p2 && !m.played) E.registrarResultadoBracket(s, r, m.id, 3, 1); }));
    const semi = s.bracket.rounds[s.bracket.rounds.length - 2][0];
    E.borrarResultadoBracket(s, s.bracket.rounds.length - 2, semi.id);
    expect(s.champion).toBeNull();
  });

  it('ajuste manual de grupos conserva resultados entre jugadores que siguen juntos', () => {
    const p = jugadores(12); const { s } = torneoConGrupos(p);
    jugarGrupos(s);
    const a = s.groups[0].playerIds[0], b = s.groups[1].playerIds[0];
    const dist = Object.fromEntries(s.groups.map((g) => [g.id, g.playerIds.slice()]));
    dist[s.groups[0].id][0] = b; dist[s.groups[1].id][0] = a;
    const plan = E.planAjusteDeGrupos(s, dist, nf);
    expect(plan.movimientos).toHaveLength(2);
    expect(plan.perdidos).toBeGreaterThan(0);
    E.aplicarAjusteDeGrupos(s, dist, nf, null);
    expect(s.groups[0].matches).toHaveLength(6);
    expect(s.groups[0].matches.filter((m) => m.played).length).toBe(3);   // 3 partidos entre quienes siguen juntos
    expect(s.manualEdits[0].type).toBe('grupos');
  });
});

describe('vista del jugador', () => {
  const armar = () => {
    const s = E.estadoInicial();
    s.players = [{ id: 'a', name: 'José  Pérez' }, { id: 'b', name: 'Ana' }, { id: 'c', name: 'Luis' }, { id: 'd', name: 'Eva' }];
    E.crearGrupos(s, [['a', 'b'], ['c', 'd']], null);
    s.config.classifyPerGroup = 1;
    return s;
  };
  const nombre = (s) => (id) => s.players.find((p) => p.id === id).name;

  it('encuentra al jugador por nombre completo sin tildes ni mayúsculas', () => {
    const s = armar();
    expect(E.jugadorDeCuenta(s.players, { nombre: 'jose', apellido: 'PEREZ' }).id).toBe('a');
    expect(E.jugadorDeCuenta(s.players, { nombre: 'jose perez', apellido: '' }).id).toBe('a');
    expect(E.jugadorDeCuenta(s.players, { nombre: 'Jose', apellido: '' })).toBeNull();
    expect(E.jugadorDeCuenta(s.players, { nombre: '', apellido: '' })).toBeNull();
  });

  it('informa la situación desde el grupo hasta el campeón', () => {
    const s = armar();
    const estado = (id) => E.situacionDeJugador(s, id, nombre(s)).estado;
    expect(estado('a')).toBe('jugando');
    const [g1, g2] = s.groups;
    E.registrarResultadoGrupo(s, g1.id, g1.matches[0].id, 3, 1);
    expect(estado('a')).toBe('clasificado');
    expect(estado('b')).toBe('no_clasificado');
    E.registrarResultadoGrupo(s, g2.id, g2.matches[0].id, 0, 3);
    E.crearCuadro(s, nombre(s));
    expect(estado('a')).toBe('en_cuadro');
    expect(estado('c')).toBe('no_clasificado');
    const final = s.bracket.rounds[0][0];
    expect(E.ubicarPartido(s, final.id)).toEqual({ partido: final, ronda: 0 });
    E.registrarResultadoBracket(s, 0, final.id, final.p1 === 'a' ? 3 : 1, final.p1 === 'a' ? 1 : 3);
    expect(estado('a')).toBe('campeon');
    expect(estado('d')).toBe('eliminado');
  });
});

describe('revisión del administrador', () => {
  it('lista lo que anotan los jugadores y al corregir deja de estar pendiente', () => {
    const s = E.estadoInicial();
    s.players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id }));
    E.crearGrupos(s, [['a', 'b', 'c', 'd']], null);
    const m = s.groups[0].matches[0];
    E.registrarResultadoGrupo(s, s.groups[0].id, m.id, 3, 0);
    expect(E.partidosPorRevisar(s)).toHaveLength(0);
    Object.assign(m, { anotadoPor: 'a', anotadoAt: '2026-01-01' });
    expect(E.partidosPorRevisar(s)).toHaveLength(1);
    E.corregirResultado(s, m.id, 1, 3);
    expect([m.s1, m.s2]).toEqual([1, 3]);
    expect(E.partidosPorRevisar(s)).toHaveLength(0);
  });

  it('corregir una semifinal con otro ganador rehace la final', () => {
    const s = E.estadoInicial();
    s.bracket = E.construirCuadro(['a', 'b', 'c', 'd'].map((id) => ({ id })));
    const [s1, s2] = s.bracket.rounds[0], final = s.bracket.rounds[1][0];
    [s1, s2, final].forEach((m, i) => E.registrarResultadoBracket(s, i < 2 ? 0 : 1, m.id, 3, 0));
    expect(s.champion).toBe(s1.p1);
    expect(E.correccionBorraSiguiente(s, s1.id, 3, 2)).toBe(false);
    E.corregirResultado(s, s1.id, 3, 2);
    expect(s.champion).toBe(s1.p1);
    expect(E.correccionBorraSiguiente(s, s1.id, 0, 3)).toBe(true);
    E.corregirResultado(s, s1.id, 0, 3);
    expect(final.p1).toBe(s1.p2);
    expect(final.played).toBe(false);
    expect(s.champion).toBeNull();
  });
});
