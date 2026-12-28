/* Mesas y jugadores en 3D. Son animaciones ya renderizadas (ver herramientas/escena3d):
   cada imagen es una hoja con los 36 cuadros del peloteo que el CSS va recorriendo. */
import juego from '../assets/mesa-juego.webp';
import lado from '../assets/mesa-lado.webp';
import libre from '../assets/mesa-libre.webp';

/** Adelanta la descarga de la vista de lado para que aparezca al instante al entrar en una mesa. */
export const precargarLado = () => { new Image().src = lado; };

/* Desde una cabecera, para el salón. Cada mesa va en un momento distinto del peloteo. */
export function EscenaMesa({ jugando, n = 0 }) {
  return jugando
    ? <span className="escena salon-3d viva" style={{ backgroundImage: `url(${juego})`, '--desfase': `${-((n * 0.7) % 1.9).toFixed(2)}s` }} aria-hidden="true" />
    : <span className="escena salon-3d" style={{ backgroundImage: `url(${libre})`, backgroundSize: '100% 100%' }} aria-hidden="true" />;
}

/* De lado, para cuando se entra en la mesa */
export function EscenaLado({ jugando }) {
  return <span className={'escena lado-3d' + (jugando ? ' viva' : '')} style={{ backgroundImage: `url(${lado})` }} aria-hidden="true" />;
}
