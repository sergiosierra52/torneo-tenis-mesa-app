import { describe, it, expect } from 'vitest';
import * as E from './engine.js';
import { repartirMesas, partidoEnJuego, mesaDeJugador, puedeAnotar, cantidadDeMesas, mandarAMesa } from './mesas.js';
import { figuraDe, figuraSugerida, figurasDelHistorial } from './figura.js';
import { calcularRanking } from './ranking.js';

const armar = (grupos, numMesas) => {
  const s = E.estadoInicial();
  s.players = grupos.flat().map((id) => ({ id, name: id, categoryId: null }));
  s.config.numMesas = numMesas;
  E.crearGrupos(s, grupos, null);
  return s;
};

describe('mesas', () => {
  it('usa una mesa por grupo si no se configura y muestra las que sobran como libres', () => {
    expect(cantidadDeMesas(armar([['a', 'b'], ['c', 'd']], null))).toBe(2);
    const mesas = repartirMesas(armar([['a', 'b'], ['c', 'd']], 3));
    expect(mesas).toHaveLength(3);
    expect(partidoEnJuego(mesas[2])).toBeNull();
  });

  it('alterna los grupos que comparten mesa y no pierde partidos', () => {
    const s = armar([['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h'], ['i', 'j', 'k', 'l']], 2);
    const [m1, m2] = repartirMesas(s);
    expect(m1.cola.slice(0, 4).map((p) => p.etapa)).toEqual(['Grupo A', 'Grupo C', 'Grupo A', 'Grupo C']);
    expect(m1.cola.length + m2.cola.length).toBe(18);
    expect(mesaDeJugador([m1, m2], 'f').n).toBe(2);
    expect(puedeAnotar(m2.cola[0], 'f')).toBe(true);
    expect(puedeAnotar(m2.cola[0], 'a')).toBe(false);
  });

  it('en eliminación pone primero los cruces listos y omite los byes', () => {
    const s = armar([['a', 'b'], ['c', 'd'], ['e', 'f']], 1);
    s.config.classifyPerGroup = 1;
    s.groups.forEach((g) => E.registrarResultadoGrupo(s, g.id, g.matches[0].id, 3, 0));
    E.crearCuadro(s, (id) => id);
    const [mesa] = repartirMesas(s);
    expect(mesa.cola).toHaveLength(2);           // semifinal + final (hay un bye)
    const juego = partidoEnJuego(mesa);
    expect(juego.m.p1 && juego.m.p2).toBeTruthy();
    expect(puedeAnotar(mesa.cola[1], 'a')).toBe(false);
  });
});

describe('mandar un partido a otra mesa', () => {
  const s = () => armar([['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h']], 3);
  const buscar = (mesas, x, y) => mesas.flatMap((t) => t.cola).find((p) => [p.m.p1, p.m.p2].includes(x) && [p.m.p1, p.m.p2].includes(y));

  it('se juega en la mesa libre, sale de la suya y nadie queda en dos mesas', () => {
    const t = s();
    const [m1] = repartirMesas(t);
    const juegan = [m1.enJuego.m.p1, m1.enJuego.m.p2];
    const otros = ['a', 'b', 'c', 'd'].filter((x) => !juegan.includes(x));
    const p = buscar([m1], ...otros);
    expect(mandarAMesa(t, p.m.id, 3)).toBe(true);
    const mesas = repartirMesas(t);
    expect(mesas[2].enJuego.m.id).toBe(p.m.id);
    expect(mesas[0].cola.some((x) => x.m.id === p.m.id)).toBe(false);
    expect(mesaDeJugador(mesas, otros[0]).n).toBe(3);
    // al terminar el primero de la mesa 1, el siguiente espera a quienes juegan en la 3
    E.registrarResultadoGrupo(t, t.groups[0].id, m1.enJuego.m.id, 3, 0);
    const luego = repartirMesas(t);
    expect(luego[2].enJuego.m.id).toBe(p.m.id);
    expect(luego[0].enJuego).toBeNull();
    const enMesa = luego.flatMap((x) => (x.enJuego ? [x.enJuego.m.p1, x.enJuego.m.p2] : []));
    expect(new Set(enMesa).size).toBe(enMesa.length);
    // terminado, la mesa 3 vuelve a quedar libre y conserva el resultado
    E.registrarResultadoGrupo(t, t.groups[0].id, p.m.id, 3, 1);
    const fin = repartirMesas(t);
    expect(fin[2].cola).toHaveLength(0);
    expect(fin[2].jugados).toHaveLength(1);
    expect(fin[0].enJuego).not.toBeNull();
  });

  it('no acepta mesas ocupadas ni a quien ya está jugando, y se puede devolver', () => {
    const t = s();
    const [m1] = repartirMesas(t);
    const conflicto = m1.cola.find((p) => p !== m1.enJuego && [p.m.p1, p.m.p2].includes(m1.enJuego.m.p1));
    expect(mandarAMesa(t, conflicto.m.id, 3)).toBe(false);
    expect(mandarAMesa(t, m1.enJuego.m.id, 2)).toBe(false);
    expect(mandarAMesa(t, m1.enJuego.m.id, 3)).toBe(true);
    expect(mandarAMesa(t, m1.enJuego.m.id, null)).toBe(true);
    expect(repartirMesas(t)[0].enJuego.m.id).toBe(m1.enJuego.m.id);
  });

  it('si se quita la mesa, el partido vuelve a la suya', () => {
    const t = s();
    const { m } = repartirMesas(t)[0].enJuego;
    mandarAMesa(t, m.id, 3);
    t.config.numMesas = 2;
    expect(repartirMesas(t)[0].cola.some((p) => p.m.id === m.id)).toBe(true);
  });
});

describe('sets por fase', () => {
  it('exige el marcador del formato y deja libres los torneos anteriores', () => {
    for (const [a, b] of [[2, 0], [2, 1], [1, 2]]) expect(E.errorDeMarcador(2, a, b)).toBeNull();
    for (const [a, b] of [[3, 1], [1, 0], [2, 2], [NaN, 2]]) expect(E.errorDeMarcador(2, a, b)).toBeTruthy();
    expect(E.errorDeMarcador(4, 4, 3)).toBeNull();
    expect(E.errorDeMarcador(4, 3, 1)).toContain('4 de 7');
    expect(E.errorDeMarcador(null, 11, 5)).toBeNull();
    const viejo = E.normalizarEstado({ config: { classifyPerGroup: 1 } });
    expect(E.setsDeFase(viejo, 'final')).toBeNull();
  });

  it('no deja escribir más sets de los que tiene el partido', () => {
    for (const [t, o] of [['2', '1'], ['0', '2'], ['1', ''], ['', '2']]) expect(E.cabeEnSets(2, t, o)).toBe(true);
    for (const [t, o] of [['3', ''], ['2', '2'], ['-1', ''], ['1.5', '']]) expect(E.cabeEnSets(2, t, o)).toBe(false);
    expect(E.cabeEnSets(4, '4', '3')).toBe(true);
    expect(E.cabeEnSets(null, '11', '9')).toBe(true);
  });

  it('usa el formato de grupos, eliminación, semifinal y final según la ronda', () => {
    const s = armar([['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h'], ['i', 'j']], 2);
    s.config.classifyPerGroup = 1;
    s.config.sets = { ...E.SETS_INICIALES, semifinal: 3 };
    expect(E.setsDePartido(s, s.groups[0].matches[0].id)).toBe(2);
    s.groups.forEach((g) => E.registrarResultadoGrupo(s, g.id, g.matches[0].id, 2, 0));
    E.crearCuadro(s, (id) => id);
    expect(s.bracket.rounds.map((r) => E.setsDePartido(s, r[0].id))).toEqual([3, 3, 4]);
  });
});

describe('figura del jugador', () => {
  it('se sugiere por el primer nombre y manda la que elige el administrador', () => {
    for (const n of ['Daniel Cano', 'Juan Soto', 'José María Ruiz', 'Luca Paz', 'Andrés Mesa', 'Iván Paz']) expect(figuraSugerida(n)).toBe('h');
    for (const n of ['Ana Gómez', 'María José Gil', 'Luz Marina', 'Carmen Rey', 'Inés Mora', 'Rocío Díaz']) expect(figuraSugerida(n)).toBe('m');
    const s = armar([['a', 'b']], 1);
    s.config.figuras = { a: 'h' };
    expect(figuraDe(s, 'a', 'Ana')).toBe('h');
    expect(figuraDe(s, 'b', 'Ana')).toBe('m');
    expect(figurasDelHistorial([{ createdAt: '2026-02-01', config: { figuras: { a: 'm' } } }, { createdAt: '2026-01-01', config: { figuras: { a: 'h', b: 'h' } } }, {}])).toEqual({ a: 'm', b: 'h' });
  });
});

describe('ranking', () => {
  const cats = [{ id: 'c1', name: 'Primera', order: 1 }, { id: 'c2', name: 'Segunda', order: 2 }];
  const torneo = (n, fecha, ganador = 1) => ({
    createdAt: fecha, playersSnapshot: [{ id: 'a', name: 'A', categoryId: 'c2' }, { id: 'b', name: 'B', categoryId: 'c2' }],
    groups: [{ matches: Array.from({ length: n }, () => ({ p1: 'a', p2: 'b', s1: ganador ? 3 : 0, s2: ganador ? 0 : 3, played: true })) }], bracket: null
  });
  const jugadores = [{ id: 'a', name: 'A', categoryId: 'c2' }, { id: 'b', name: 'B', categoryId: 'c2' }];

  it('gana puntos quien gana y se conserva la suma', () => {
    const r = calcularRanking([torneo(1, '2026-01-01')], jugadores, cats);
    expect(r.map((x) => [x.id, x.puntos, x.pg, x.pp])).toEqual([['a', 1016, 1, 0], ['b', 984, 0, 1]]);
    expect(r[0].movimiento).toBeNull();
  });

  it('sugiere subir de categoría cuando los puntos alcanzan', () => {
    const r = calcularRanking([torneo(12, '2026-01-01')], jugadores, cats);
    expect(r[0].movimiento).toBe('sube');
    expect(r[0].sugerida.id).toBe('c1');
    expect(r[1].movimiento).toBeNull();          // ya está en la más baja
  });

  it('ganarle a uno de categoría superior da más puntos', () => {
    const t = torneo(1, '2026-01-01');
    t.playersSnapshot[1].categoryId = 'c1';
    const r = calcularRanking([t], jugadores, cats);
    expect(r.find((x) => x.id === 'a').puntos).toBeGreaterThan(1016);
  });

  it('no incluye a quien no ha jugado', () => {
    expect(calcularRanking([], jugadores, cats)).toEqual([]);
  });
});
