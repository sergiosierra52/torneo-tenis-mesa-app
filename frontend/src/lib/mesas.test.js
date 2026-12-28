import { describe, it, expect } from 'vitest';
import * as E from './engine.js';
import { repartirMesas, partidoEnJuego, mesaDeJugador, puedeAnotar, cantidadDeMesas } from './mesas.js';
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
