import { useTorneo } from './TorneoContext.jsx';
import { useUI } from './UIContext.jsx';

const contarResultados = (s) =>
  s.groups.reduce((n, g) => n + g.matches.filter((m) => m.played).length, 0) +
  (s.bracket ? s.bracket.rounds.flat().filter((m) => m.played && !m.bye).length : 0);

/* Acciones con confirmación: rehacer sorteo y volver al registro */
export function useAcciones() {
  const T = useTorneo();
  const { confirmar, toast } = useUI();

  const rehacer = async () => {
    const s = T.t;
    if (!s.groups.length) { toast('Primero realiza el sorteo de grupos.', 'info'); return; }
    const n = contarResultados(s);
    const ok = await confirmar({
      titulo: '¿Rehacer el sorteo?', textoOk: 'Sí, rehacer sorteo', peligro: n > 0,
      mensaje: `Los ${s.players.length} jugadores se repartirán de nuevo en ${s.config.numGroups || s.groups.length} grupos con la misma configuración.` +
        (n ? `\n\n⚠ Se perderán ${n} resultado(s) y el cuadro de eliminación.` : '') +
        (s.manualEdits.length ? '\nTambién se borrará la bitácora de modificaciones manuales.' : '')
    });
    if (!ok) return;
    T.rehacerSorteo();
    toast('Sorteo rehecho correctamente.', 'ok');
  };

  const volverRegistro = async () => {
    const n = contarResultados(T.t);
    const ok = await confirmar({
      titulo: '¿Volver al registro?', textoOk: 'Volver al registro', peligro: n > 0,
      mensaje: 'Se descartarán los grupos y el cuadro de este torneo. Los jugadores inscritos se conservan.' + (n ? `\n\n⚠ Se perderán ${n} resultado(s).` : '')
    });
    if (ok) await T.volverAlRegistro();
  };

  return { rehacer, volverRegistro, contarResultados };
}
