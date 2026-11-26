import { Table, Swords, FileSpreadsheet, ListOrdered, DatabaseBackup, Upload } from 'lucide-react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { aCSV, descargarArchivo, filasEnfrentamientos, filasHistorial, filasPartidos, filasPosiciones, slug } from '../lib/csv.js';
import { nombreTorneo } from '../lib/engine.js';

/* Exportaciones (CSV/JSON) y respaldo del servidor (solo administrador) */
export default function ExportarTab() {
  const T = useTorneo();
  const { toast, confirmar } = useUI();
  const reg = (id) => (T.players.find((p) => p.id === id) || {}).name;
  const hayHistorial = T.history.length > 0;
  const actual = T.history.find((t) => t.id === T.t.tournamentId);
  const csv = 'text/csv;charset=utf-8';

  const respaldo = async () => {
    try {
      const data = await T.exportarRespaldo();
      descargarArchivo(`respaldo-torneos-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
    } catch (e) { toast(e.message, 'error'); }
  };

  const importar = async (file) => {
    if (!file) return;
    let datos;
    try { datos = JSON.parse(await file.text()); } catch { toast('El archivo no es un JSON válido.', 'error'); return; }
    if (!datos || datos.app !== 'torneo-tenis-mesa') { toast('El archivo no es un respaldo de esta aplicación.', 'error'); return; }
    const ok = await confirmar({ titulo: 'Importar respaldo', textoOk: 'Importar', icono: '📦',
      mensaje: `Se agregarán o actualizarán ${(datos.players || []).length} jugadores, ${(datos.categories || []).length} categorías y ${(datos.tournaments || []).length} torneos en el servidor. No se borra nada existente.` });
    if (!ok) return;
    try {
      const r = await T.importarRespaldo(datos);
      toast(`Importado: ${r.categorias} categorías, ${r.jugadores} jugadores, ${r.torneos} torneos.` + (r.conflictos.length ? ` ${r.conflictos.length} aviso(s): ${r.conflictos[0]}` : ''), r.conflictos.length ? 'warn' : 'ok', 7000);
    } catch (e) { toast(e.message, 'error', 6000); }
  };

  const Btn = ({ icon: Icon, t, d, onClick, disabled }) => <button type="button" className="adm-accion" disabled={disabled} onClick={onClick}><Icon size={22} /><strong>{t}</strong><small>{d}</small></button>;

  return (<>
    <div className="panel" style={{ marginBottom: '1.25rem' }}>
      <h3 className="adm-titulo">Exportar resultados</h3>
      <p className="hint">Los archivos CSV se abren directamente en Excel o Google Sheets.</p>
      <div className="adm-acciones-grid">
        <Btn icon={Table} t="Historial de torneos" d="Campeones, subcampeones y datos generales (CSV)." disabled={!hayHistorial} onClick={() => descargarArchivo('historial-torneos.csv', aCSV(filasHistorial(T.history, reg)), csv)} />
        <Btn icon={Swords} t="Todos los enfrentamientos" d="Cada partido jugado en el historial (CSV)." disabled={!hayHistorial} onClick={() => descargarArchivo('enfrentamientos.csv', aCSV(filasEnfrentamientos(T.history, reg)), csv)} />
        <Btn icon={FileSpreadsheet} t="Torneo actual · partidos" d="Resultados de grupos y eliminación (CSV)." disabled={!actual} onClick={() => descargarArchivo(`partidos-${slug(nombreTorneo(T.t))}.csv`, aCSV(filasPartidos(actual, T.history, reg)), csv)} />
        <Btn icon={ListOrdered} t="Torneo actual · posiciones" d="Tabla final de cada grupo (CSV)." disabled={!actual} onClick={() => descargarArchivo(`posiciones-${slug(nombreTorneo(T.t))}.csv`, aCSV(filasPosiciones(actual, reg)), csv)} />
      </div>
    </div>
    <div className="panel">
      <h3 className="adm-titulo">Respaldo de la base de datos</h3>
      <p className="hint">Descarga una copia completa (jugadores, categorías y torneos) o importa el respaldo JSON que descargaste de la versión anterior de la app.</p>
      <div className="adm-acciones-grid">
        <Btn icon={DatabaseBackup} t="Descargar respaldo (JSON)" d="Copia completa de los datos del servidor." onClick={respaldo} />
        <label className="adm-accion" style={{ cursor: 'pointer' }}><Upload size={22} /><strong>Importar respaldo</strong><small>Sube un respaldo JSON al servidor (no borra nada).</small>
          <input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => { importar(e.target.files[0]); e.target.value = ''; }} /></label>
      </div>
    </div>
  </>);
}
