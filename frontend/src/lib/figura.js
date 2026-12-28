/* =========================================================
   FIGURA que representa a cada jugador en la mesa: 'h' (hombre) o 'm' (mujer).
   Se sugiere por el primer nombre y es solo un dibujo: el nombre no dice el
   género de nadie, así que el administrador la puede cambiar (config.figuras).
   ========================================================= */
import { norm } from './util.js';

const MUJER = new Set(('abigail angeles araceli arlet astrid beatriz belen betsabe carmen carol caren catherin catherine charlotte ' +
  'cielo consuelo cristal deisy dolores edith elizabeth elisabeth emily ester esther evelin evelyn flor geraldine ' +
  'gisel gisell giselle gladis gladys guadalupe heidi helen ingrid ines irene iris isabel jacqueline janeth jazmin jennifer jenifer ' +
  'jenny judith julieth juliet karen karol katherine katherin kelly kimberly leidy leydi lesly leslie leonor lilian liliam lisbeth ' +
  'lizeth liz lourdes lucero luz mabel maribel maricel marisol margot mariam mercedes merly mery michelle miriam mirian monserrat ' +
  'nancy naomi nataly nathaly nelly nicole nicol noemi paz pilar raquel rocio rosario ruth salome saray scarlett shirley sharon ' +
  'sharit sol soledad stephanie stefany estefany tatiana valery wendy xiomara yaneth yasmin yazmin yeimy yenny yessenia yolima ' +
  'yuli yurany zharick zoe').split(' '));
const HOMBRE = new Set('bautista borja gianluca josema joshua juanma luca luka nicola nikita'.split(' '));

/** Figura sugerida por el nombre. */
export function figuraSugerida(nombre) {
  const primero = norm(nombre).split(/[\s.-]+/)[0] || '';
  if (MUJER.has(primero)) return 'm';
  if (HOMBRE.has(primero)) return 'h';
  return primero.endsWith('a') ? 'm' : 'h';
}

/** Figura de un jugador del torneo: la que eligió el administrador o, si no, la sugerida. */
export function figuraDe(s, id, nombre) {
  const f = s.config.figuras && s.config.figuras[id];
  return f === 'h' || f === 'm' ? f : figuraSugerida(nombre);
}

/** Figuras ya elegidas en torneos anteriores (manda la más reciente). */
export const figurasDelHistorial = (historial) =>
  Object.assign({}, ...[...historial].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((t) => (t.config && t.config.figuras) || {}));
