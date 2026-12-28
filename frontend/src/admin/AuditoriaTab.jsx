import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useUI } from '../context/UIContext.jsx';
import { fechaHora } from '../lib/util.js';

const MODULOS = ['autenticacion', 'usuarios', 'categorias', 'jugadores', 'torneos', 'respaldo'];
const PAGINA = 100;

/* Bitácora de auditoría (solo administrador) */
export default function AuditoriaTab() {
  const { toast } = useUI();
  const [modulo, setModulo] = useState('');
  const [logs, setLogs] = useState([]);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (offset, reemplazar) => {
    setCargando(true);
    try {
      const q = new URLSearchParams({ limit: PAGINA, offset });
      if (modulo) q.set('modulo', modulo);
      const r = await api.get('/auditoria?' + q.toString());
      setLogs((prev) => (reemplazar ? r : [...prev, ...r]));
      setHayMas(r.length === PAGINA);
    } catch (e) { toast(e.message, 'error'); } finally { setCargando(false); }
  }, [modulo, toast]);
  useEffect(() => { cargar(0, true); }, [cargar]);

  return (
    <div className="panel">
      <h3 className="adm-titulo">Bitácora de auditoría</h3>
      <p className="hint">Quién hizo qué y cuándo: inicios de sesión, usuarios, jugadores, categorías, torneos y respaldos.</p>
      <div className="adm-filtros" style={{ maxWidth: 320 }}>
        <label>Módulo<select value={modulo} onChange={(e) => setModulo(e.target.value)}><option value="">Todos</option>{MODULOS.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
      </div>
      <div>
        {logs.map((l) => (
          <div className="fila-audit" key={l.id}>
            <div className="a-fecha">{fechaHora(l.created_at)}</div>
            <div><strong>{l.usuario ? l.usuario.username : '—'}</strong><small style={{ display: 'block', color: 'rgba(var(--tinta),0.72)' }}>{l.usuario?.rol?.nombre}</small></div>
            <div><span className="cat-badge cat-none">{l.modulo}</span> <small style={{ display: 'block', marginTop: '0.2rem' }}>{l.accion}</small></div>
            <div>{l.descripcion}</div>
          </div>
        ))}
        {!cargando && logs.length === 0 && <p className="hint">No hay registros para mostrar.</p>}
      </div>
      {cargando && <div className="cargando"><span className="spinner" /> Cargando…</div>}
      {hayMas && !cargando && <button className="btn-outline btn-sm" style={{ marginTop: '1rem' }} onClick={() => cargar(logs.length, false)}>Cargar más</button>}
    </div>
  );
}
