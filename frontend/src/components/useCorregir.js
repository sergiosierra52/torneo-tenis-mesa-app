import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { correccionBorraSiguiente } from '../lib/engine.js';

/* Corrección del administrador: avisa antes si deshace partidos posteriores del cuadro */
export function useCorregir(s) {
  const { corregirResultado } = useTorneo();
  const { confirmar, toast } = useUI();
  return async (mid, x, y) => {
    if (correccionBorraSiguiente(s, mid, x, y)) {
      const ok = await confirmar({
        titulo: 'Cambia el ganador', textoOk: 'Corregir de todos modos', peligro: true,
        mensaje: 'El otro jugador pasa a la siguiente ronda, y se borran los resultados posteriores que dependían de este partido.'
      });
      if (!ok) return false;
    }
    corregirResultado(mid, x, y);
    toast('Resultado corregido.', 'ok');
    return true;
  };
}
