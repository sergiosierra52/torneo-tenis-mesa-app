import { ListOrdered, ArrowLeftRight, Shuffle, Undo2, Trophy } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useAcciones } from '../context/useAcciones.js';
import { AvisoManual } from '../components/Avisos.jsx';
import { nombreTorneo } from '../lib/engine.js';

/* Herramientas del torneo en curso (solo administrador) */
export default function TorneoActualTab({ acciones }) {
  const T = useTorneo();
  const A = useAcciones();
  const s = T.t;

  if (!s.groups.length) {
    return (
      <div className="panel">
        <h3 className="adm-titulo">Torneo actual</h3>
        <p className="hint">Aún no se ha realizado el sorteo de grupos. Cuando lo hagas podrás corregir clasificaciones, ajustar grupos y rehacer el sorteo desde aquí.</p>
        <button className="btn-primary" onClick={() => T.setNav({ admin: false, vista: null })}>Ir al registro</button>
      </div>
    );
  }
  const hayCuadro = !!s.bracket;
  const perdidos = A.contarResultados(s);
  const Card = ({ icon: Icon, titulo, texto, onClick, disabled }) => (
    <button type="button" className="adm-accion" onClick={onClick} disabled={disabled}><Icon size={22} /><strong>{titulo}</strong><small>{texto}</small></button>
  );
  return (
    <div className="panel">
      <h3 className="adm-titulo">{nombreTorneo(s)}</h3>
      <p className="hint">{hayCuadro ? 'Eliminación directa' : 'Fase de grupos'} · {s.players.length} jugadores · {s.groups.length} grupos · clasifican {s.config.classifyPerGroup} por grupo{s.champion && ` · 🏆 ${T.nombreDe(s, s.champion)}`}</p>
      <div className="adm-acciones-grid">
        <Card icon={ListOrdered} titulo="Corregir clasificaciones" texto="Edita 1º, 2º, 3º y 4º de cada grupo. Los cruces se actualizan solos." onClick={acciones.abrirClasificados} />
        <Card icon={ArrowLeftRight} titulo="Ajustar grupos" disabled={hayCuadro} texto={hayCuadro ? 'Bloqueado: el cuadro ya fue generado.' : 'Mueve jugadores de un grupo a otro.'} onClick={acciones.abrirGrupos} />
        <Card icon={Shuffle} titulo="Rehacer sorteo" texto={`Nuevo reparto con la misma configuración${perdidos ? ` (se perderán ${perdidos} resultados)` : ''}.`} onClick={A.rehacer} />
        <Card icon={Undo2} titulo="Volver al registro" texto="Conserva a los inscritos y permite cambiar la configuración." onClick={A.volverRegistro} />
        <Card icon={Trophy} titulo="Ir al torneo" texto="Volver a la fase de grupos o al cuadro." onClick={() => T.setNav({ admin: false, vista: null })} />
      </div>
      {s.manualEdits.length > 0 && (<><h4 className="adm-subtitulo">Bitácora de modificaciones manuales</h4><AvisoManual edits={s.manualEdits} /></>)}
    </div>
  );
}
