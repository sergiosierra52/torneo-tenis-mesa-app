import { useEffect, useState } from 'react';
import { UserPlus, Users, Tags, Shuffle, CalendarDays } from 'lucide-react';
import { api } from '../lib/api.js';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { calcularNumeroDeGrupos, SETS_INICIALES } from '../lib/engine.js';
import { resumenCategorias } from '../lib/draw.js';
import SetsPorFase from './SetsPorFase.jsx';
import { ChipCategoria, OpcionesCategoria } from './Avisos.jsx';

const lbl = { display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: 600, color: 'rgba(var(--tinta),0.8)' };
const radioBox = { display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(var(--papel),0.65)', border: '1px solid rgba(var(--tinta),0.14)', borderRadius: '0.75rem', padding: '0.6rem 1rem', cursor: 'pointer', fontSize: '0.88rem' };

/* PASO 1 · Registro de jugadores y configuración del sorteo (solo administrador) */
export default function RegistroView({ onGestionarCategorias }) {
  const T = useTorneo();
  const { t, players, ctxSorteo } = T;
  const { toast } = useUI();

  const [nombre, setNombre] = useState('');
  const [catNueva, setCatNueva] = useState('');
  const [f, setF] = useState({});
  const [convocatorias, setConvocatorias] = useState([]);
  const [convocatoriaId, setConvocatoriaId] = useState('');
  const [inscritosConvocatoria, setInscritosConvocatoria] = useState([]);
  const [cargandoInscritos, setCargandoInscritos] = useState(false);

  useEffect(() => {
    api.get('/convocatorias/admin').then(setConvocatorias).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  // Formulario inicializado desde la configuración guardada (y al reiniciar el torneo)
  useEffect(() => {
    const c = t.config;
    setF({ torneo: t.name || '', mode: c.mode, value: String(c.value), classify: String(c.classifyPerGroup), balance: !!c.balanceByCategory, avoid: !!c.avoidRepeats, recientes: String(c.recentTournaments), mesas: c.numMesas ? String(c.numMesas) : '', sets: c.sets || SETS_INICIALES });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.tournamentId, t.phase]);

  const total = t.players.length;
  const valor = parseInt(f.value, 10) || 2;
  const numGrupos = calcularNumeroDeGrupos(total, f.mode || 'porGrupos', valor);
  const pendientes = players.filter((r) => !t.players.some((p) => p.id === r.id));
  const resumen = resumenCategorias(ctxSorteo(t), t.players.map((p) => p.id));

  const agregar = async (e) => {
    e.preventDefault();
    const r = await T.inscribir(nombre, catNueva || null);
    if (!r.ok) { toast(r.error, 'error'); return; }
    setNombre('');
  };

  const seleccionarConvocatoria = async (id) => {
    if (id && (t.groups.length || t.bracket)) {
      toast('El torneo actual ya tiene un sorteo. Vuelve al registro o reinicia antes de cambiar de convocatoria.', 'warn');
      return;
    }
    setConvocatoriaId(id);
    setInscritosConvocatoria([]);
    if (!id) return;
    setCargandoInscritos(true);
    try {
      const torneo = convocatorias.find((x) => x.id === id);
      const filas = await api.get(`/convocatorias/${id}/inscritos`);
      setInscritosConvocatoria(filas);
      const resultado = await T.cargarConvocatoria(torneo, filas);
      if (!resultado.ok) { toast(resultado.error, 'warn'); return; }
      setF((actual) => ({ ...actual, torneo: torneo.nombre }));
      toast(`Torneo «${torneo.nombre}» cargado con ${resultado.total} jugador(es).`, 'ok');
    }
    catch (e) { toast(e.message, 'error'); }
    finally { setCargandoInscritos(false); }
  };

  const sortear = () => {
    const info = T.sortear({
      name: (f.torneo || '').trim(), mode: f.mode, value: valor,
      classify: Math.max(1, parseInt(f.classify, 10) || 2), balance: f.balance, avoid: f.avoid,
      mesas: Math.min(40, Math.max(0, parseInt(f.mesas, 10) || 0)) || null,
      sets: f.sets,
      recientes: Math.min(50, Math.max(1, parseInt(f.recientes, 10) || 3))
    });
    const rep = info && info.repeats.length;
    toast(rep ? `Sorteo realizado con ${rep} enfrentamiento(s) repetido(s). Revisa los avisos.` : 'Sorteo realizado correctamente.', rep ? 'warn' : 'ok');
  };

  return (
    <section>
      <div style={{ marginBottom: '2rem' }}>
        <span className="section-eyebrow">Paso 1</span>
        <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--ink)', marginTop: '0.4rem' }}>Registro de jugadores</h2>
        <div className="accent-line" style={{ marginTop: '1rem' }} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel">
          <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.3rem', color: 'var(--ink)', marginBottom: '1rem' }}>Jugadores inscritos ({total}{t.convocatoriaId ? `/${t.cupo}` : ''})</h3>
          <div className="registro-convocatoria">
            <label className="campo" htmlFor="convocatoriaRegistro"><CalendarDays size={15} /> Ver inscritos de una convocatoria</label>
            <select id="convocatoriaRegistro" value={convocatoriaId} onChange={(e) => seleccionarConvocatoria(e.target.value)}>
              <option value="">Selecciona un torneo</option>
              {convocatorias.map((torneo) => <option key={torneo.id} value={torneo.id}>{torneo.nombre}{torneo.publicada ? ' · publicada' : ' · borrador'}</option>)}
            </select>
            {convocatoriaId && (
              <div className="registro-inscritos-convocatoria">
                <strong>Personas inscritas ({inscritosConvocatoria.length})</strong>
                {cargandoInscritos ? <p className="hint">Cargando inscritos…</p> : inscritosConvocatoria.length ? (
                  <>
                    <ul>{inscritosConvocatoria.map((fila) => <li key={fila.id}>{fila.usuario.nombre} {fila.usuario.apellido}<small>@{fila.usuario.username}</small></li>)}</ul>
                    <p className="hint registro-cargado"><Users size={15} /> Estos jugadores ya están cargados en el registro del torneo seleccionado.</p>
                  </>
                ) : <p className="hint">Este torneo aún no tiene personas inscritas.</p>}
              </div>
            )}
          </div>
          <form className="form-jugador" onSubmit={agregar}>
            <input type="text" placeholder="Nombre del jugador" list="listaNombresRegistro" autoComplete="off" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
            <select value={catNueva} onChange={(e) => setCatNueva(e.target.value)} aria-label="Categoría del nuevo jugador"><OpcionesCategoria /></select>
            <button type="submit" className="btn-primary" style={{ padding: '0.7rem 1.1rem' }} aria-label="Agregar jugador"><UserPlus size={18} /></button>
          </form>
          <datalist id="listaNombresRegistro">{pendientes.map((r) => <option key={r.id} value={r.name} />)}</datalist>
          <button type="button" className="btn-outline btn-sm" style={{ marginBottom: '1.1rem' }} disabled={pendientes.length === 0 || (t.convocatoriaId && total >= t.cupo)}
            onClick={() => { const n = T.inscribirGuardados(); toast(n ? `${n} jugador${n !== 1 ? 'es' : ''} agregado${n !== 1 ? 's' : ''} desde el registro.` : 'No hay espacio disponible en el cupo de este torneo.', n ? 'ok' : 'warn'); }}>
            <Users size={15} /> <span>{pendientes.length ? `Agregar jugadores guardados (${pendientes.length})` : 'No hay más jugadores guardados'}</span>
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 340, overflowY: 'auto' }} className="scrollbar-fina">
            {t.players.length === 0 && <p style={{ color: 'rgba(var(--tinta),0.7)', fontSize: '0.9rem' }}>Aún no has agregado jugadores. Agrega al menos 4 para comenzar.</p>}
            {t.players.map((p) => (
              <div className="player-chip" key={p.id}>
                <span className="chip-nombre">{p.name}</span>
                <ChipCategoria id={p.categoryId} />
                <button className="remove-btn" onClick={() => T.quitarInscrito(p.id)} aria-label="Quitar de la lista" title="Quitar de la lista de inscritos">✕</button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.3rem', color: 'var(--ink)', marginBottom: '1rem' }}>Configuración de la fase de grupos</h3>
          <label htmlFor="nombreTorneo" style={lbl}>Nombre del torneo (opcional)</label>
          <input id="nombreTorneo" type="text" placeholder="Ej. Torneo de noviembre" style={{ marginBottom: '1.1rem' }} value={f.torneo || ''} onChange={(e) => setF({ ...f, torneo: e.target.value })} />

          <p style={{ fontSize: '0.82rem', fontWeight: 600, color: 'rgba(var(--tinta),0.8)', marginBottom: '0.5rem' }}>Definir grupos por:</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <label style={radioBox}><input type="radio" name="modoGrupos" style={{ width: 'auto' }} checked={f.mode === 'porGrupos'} onChange={() => setF({ ...f, mode: 'porGrupos' })} /> Número de grupos</label>
            <label style={radioBox}><input type="radio" name="modoGrupos" style={{ width: 'auto' }} checked={f.mode === 'porTamano'} onChange={() => setF({ ...f, mode: 'porTamano' })} /> Jugadores por grupo</label>
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div><label style={lbl} htmlFor="valorGrupos">Valor</label><input id="valorGrupos" type="number" min="1" value={f.value || ''} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
            <div><label style={lbl} htmlFor="valorClasifican">Clasifican por grupo</label><input id="valorClasifican" type="number" min="1" value={f.classify || ''} onChange={(e) => setF({ ...f, classify: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={lbl} htmlFor="valorMesas">Mesas disponibles</label><input id="valorMesas" type="number" min="1" max="40" placeholder={`${numGrupos} (una por grupo)`} value={f.mesas || ''} onChange={(e) => setF({ ...f, mesas: e.target.value })} /></div>
          </div>

          <div className="bloque-categorias">
            <h4 className="titulo-bloque">¿A CUÁNTOS SETS SE JUEGA?</h4>
            <p className="hint">Elige el formato de cada fase. Después del sorteo lo puedes cambiar en «Fase de grupos» y en «Eliminación directa».</p>
            <SetsPorFase valor={f.sets} onCambio={(fase, n) => setF({ ...f, sets: { ...f.sets, [fase]: n } })} />
          </div>

          {/* CATEGORÍA DE JUGADORES */}
          <div className="bloque-categorias">
            <div className="bloque-cab">
              <h4 className="titulo-bloque">CATEGORÍA DE JUGADORES</h4>
              <button type="button" className="btn-outline btn-sm" onClick={onGestionarCategorias}><Tags size={15} /> Gestionar categorías</button>
            </div>
            <p className="hint">Asigna una categoría a cada jugador inscrito. Puedes cambiarla en cualquier momento; el sorteo repartirá cada categoría de forma equilibrada entre los grupos.</p>
            <div className="resumen-cats">
              {resumen.map((r) => {
                const pg = r.count / numGrupos;
                return <span className="resumen-cat" key={String(r.id)}><ChipCategoria id={r.id} /><strong>{r.count}</strong><small>≈ {Number.isInteger(pg) ? pg : `${Math.floor(pg)}–${Math.ceil(pg)}`} por grupo</small></span>;
              })}
            </div>
            <div className="lista-cat-jugadores scrollbar-fina">
              {t.players.length === 0 && <p style={{ color: 'rgba(var(--tinta),0.7)', fontSize: '0.85rem' }}>Agrega jugadores para asignarles una categoría.</p>}
              {t.players.map((p) => (
                <div className="fila-categoria" key={p.id}>
                  <span className="fila-categoria-nombre">{p.name}</span>
                  <select value={p.categoryId || ''} aria-label={`Categoría de ${p.name}`} onChange={(e) => T.actualizarJugador(p.id, { categoryId: e.target.value || null })}><OpcionesCategoria /></select>
                </div>
              ))}
            </div>
            <div className="opciones-sorteo">
              <label className="chk"><input type="checkbox" checked={!!f.balance} onChange={(e) => setF({ ...f, balance: e.target.checked })} /> Distribuir equilibradamente por categoría</label>
              <label className="chk"><input type="checkbox" checked={!!f.avoid} onChange={(e) => setF({ ...f, avoid: e.target.checked })} /> Evitar enfrentamientos repetidos del historial</label>
              <div className="recientes"><label htmlFor="valorRecientes">Revisar los últimos</label><input id="valorRecientes" type="number" min="1" max="50" value={f.recientes || ''} onChange={(e) => setF({ ...f, recientes: e.target.value })} /><span>torneos</span></div>
            </div>
          </div>

          <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'rgba(var(--tinta),0.75)', background: 'rgba(var(--papel),0.6)', borderRadius: '0.75rem', padding: '0.75rem 1rem' }}>
            {total >= 2 ? `Se crearán ${numGrupos} grupo${numGrupos !== 1 ? 's' : ''} con ${total} jugador${total !== 1 ? 'es' : ''}.` : 'Agrega jugadores para ver la vista previa.'}
          </p>
          <button className="btn-primary" style={{ width: '100%', marginTop: '1.25rem', padding: '0.9rem' }} disabled={total < 4} onClick={sortear}>
            <Shuffle size={18} /> Sortear y crear fase de grupos
          </button>
          <p style={{ marginTop: '0.6rem', fontSize: '0.78rem', color: 'rgba(var(--tinta),0.68)', textAlign: 'center' }}>Se necesitan al menos 4 jugadores registrados.</p>
        </div>
      </div>
    </section>
  );
}
