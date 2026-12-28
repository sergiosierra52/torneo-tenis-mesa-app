/* Mesas y jugadores en 3D. Son animaciones ya renderizadas (ver herramientas/escena3d):
   cada imagen es una hoja con los 36 cuadros del peloteo que el CSS va recorriendo.
   Hay una por pareja: h = hombre, m = mujer, primero el jugador de naranja (p1). Solo se descargan las que se usan. */
import juegoHH from '../assets/mesa-juego-hh.webp';
import juegoHM from '../assets/mesa-juego-hm.webp';
import juegoMH from '../assets/mesa-juego-mh.webp';
import juegoMM from '../assets/mesa-juego-mm.webp';
import ladoHH from '../assets/mesa-lado-hh.webp';
import ladoHM from '../assets/mesa-lado-hm.webp';
import ladoMH from '../assets/mesa-lado-mh.webp';
import ladoMM from '../assets/mesa-lado-mm.webp';
import libre from '../assets/mesa-libre.webp';

const JUEGO = { hh: juegoHH, hm: juegoHM, mh: juegoMH, mm: juegoMM };
const LADO = { hh: ladoHH, hm: ladoHM, mh: ladoMH, mm: ladoMM };

/** Adelanta la descarga de la vista de lado para que aparezca al instante al entrar en una mesa. */
export const precargarLado = (pareja) => { new Image().src = LADO[pareja]; };

/* Desde una cabecera, para el salón. Cada mesa va en un momento distinto del peloteo. Sin `pareja`, la mesa sola. */
export function EscenaMesa({ pareja, n = 0 }) {
  return pareja
    ? <span className="escena salon-3d viva" style={{ backgroundImage: `url(${JUEGO[pareja]})`, '--desfase': `${-((n * 0.7) % 1.9).toFixed(2)}s` }} aria-hidden="true" />
    : <span className="escena salon-3d" style={{ backgroundImage: `url(${libre})`, backgroundSize: '100% 100%' }} aria-hidden="true" />;
}

/* De lado, para cuando se entra en la mesa */
export function EscenaLado({ jugando, pareja }) {
  return <span className={'escena lado-3d' + (jugando ? ' viva' : '')} style={{ backgroundImage: `url(${LADO[pareja]})` }} aria-hidden="true" />;
}
