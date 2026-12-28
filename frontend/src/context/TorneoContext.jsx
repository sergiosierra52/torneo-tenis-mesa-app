/* =========================================================
   CONTEXTO DEL TORNEO
   ---------------------------------------------------------
   · Datos compartidos (API): categorías, jugadores y torneos (historial).
   · Torneo en curso (solo administrador): se guarda en localStorage al
     instante y se sincroniza con el servidor (PUT /api/torneos/:id).
     Los jugadores también anotan resultados, así que cada guardado lleva la
     versión de la que partió; si el servidor tiene una más nueva (409) se
     descarga y se le vuelven a aplicar los cambios pendientes.
   · Usuario (jugador): ve el torneo más reciente, se refresca solo y anota
     sus partidos (POST /api/torneos/:id/resultados).
   Las acciones del motor se aplican sobre una copia del estado (mutar).
   ========================================================= */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, catDesdeApi, jugadorDesdeApi } from '../lib/api.js';
import { clone, norm, uid, nombreDeGrupo } from '../lib/util.js';
import { figurasDelHistorial } from '../lib/figura.js';
import * as E from '../lib/engine.js';
import * as D from '../lib/draw.js';
import { useAuth } from './AuthContext.jsx';
import { useUI } from './UIContext.jsx';

const Ctx = createContext(null);
export const useTorneo = () => useContext(Ctx);

const LS_KEY = 'tt_estado_v2';
const LS_BASE = 'tt_estado_base';   // { id, updatedAt, sucio }: versión del servidor de la que parte lo local
const POLL_MS = 15000;
const POLL_ADMIN_MS = 8000;

export function TorneoProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const { toast, confirmar } = useUI();

  const [ready, setReady] = useState(false);
  const [cats, setCats] = useState([]);
  const [players, setPlayers] = useState([]);      // registro de jugadores
  const [history, setHistory] = useState([]);      // torneos (registros completos)
  const [t, setT] = useState(E.estadoInicial);     // torneo en curso del administrador
  const [nav, setNav] = useState({ admin: false, vista: null });
  const [showChampion, setShowChampion] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle');

  // Refs: lectura síncrona dentro de las acciones
  const tRef = useRef(t);
  const baseRef = useRef({ id: null, updatedAt: null });
  const pendientesRef = useRef([]);     // cambios locales que el servidor aún no tiene
  const sucioRef = useRef(false);
  const colaRef = useRef(Promise.resolve());
  const dataRef = useRef({ cats, players, history });
  dataRef.current = { cats, players, history };

  const setCatsB = (v) => { dataRef.current.cats = v; setCats(v); };
  const setPlayersB = (v) => { dataRef.current.players = v; setPlayers(v); };
  const setHistoryB = (v) => { dataRef.current.history = v; setHistory(v); };
  const setTB = (s) => { tRef.current = s; setT(s); };
  const recordarBase = () => {
    try { localStorage.setItem(LS_BASE, JSON.stringify({ ...baseRef.current, sucio: sucioRef.current })); } catch { /* ignorar */ }
  };
  /** Cambia de torneo de trabajo: lo pendiente del anterior ya no aplica. */
  const reemplazarTorneo = (s) => { pendientesRef.current = []; sucioRef.current = false; setTB(s); };
  /** Las escrituras del torneo van de una en una, para no chocar entre sí. */
  const enCola = (fn) => {
    const p = colaRef.current.then(fn);
    colaRef.current = p.catch(() => {});
    return p;
  };

  /* ───────── Resolución de jugadores ───────── */
  const jugadorDe = useCallback((s, id) =>
    (s && s.players.find((p) => p.id === id)) || dataRef.current.players.find((p) => p.id === id) || null, []);
  const nombreDe = useCallback((s, id) => (jugadorDe(s, id) || { name: '(jugador eliminado)' }).name, [jugadorDe]);
  const nombreFn = (s) => (id) => nombreDe(s, id);
  const ctxSorteo = (s) => ({ cats: dataRef.current.cats, getPlayer: (id) => jugadorDe(s, id), history: dataRef.current.history });

  /* ───────── Carga de datos ───────── */
  const cargarTodo = useCallback(async () => {
    const [c, j, h] = await Promise.all([api.get('/categorias'), api.get('/jugadores'), api.get('/torneos/completo')]);
    setCatsB(c.map(catDesdeApi)); setPlayersB(j.map(jugadorDesdeApi));
    // Si mientras tanto se guardó un resultado, no se vuelve a la versión anterior
    const previos = new Map(dataRef.current.history.map((x) => [x.id, x]));
    setHistoryB(h.map((x) => { const p = previos.get(x.id); return p && Date.parse(p.updatedAt) > Date.parse(x.updatedAt) ? p : x; }));
    return h;
  }, []);

  const upsertHistorial = (rec) => {
    const h = dataRef.current.history;
    setHistoryB(h.some((x) => x.id === rec.id) ? h.map((x) => (x.id === rec.id ? rec : x)) : [rec, ...h]);
  };

  // Alinea nombre/categoría de los inscritos con el registro actual
  const alinear = (s) => {
    s.players.forEach((p) => { const r = dataRef.current.players.find((x) => x.id === p.id); if (r) { p.name = r.name; p.categoryId = D.categoriaPorId(dataRef.current.cats, r.categoryId) ? r.categoryId : null; } });
    return s;
  };

  /** Versión del servidor → estado de trabajo (conserva lo que solo vive en este navegador). */
  const desdeServidor = (rec, local) => {
    const s = E.estadoDesdeRegistro(clone(rec));
    if (local && local.tournamentId === rec.id) {
      if (local.convocatoriaId) { s.convocatoriaId = local.convocatoriaId; s.cupo = local.cupo; }
    }
    baseRef.current = { id: rec.id, updatedAt: rec.updatedAt };
    return alinear(s);
  };

  /** Estado inicial del administrador: el servidor manda, salvo que aquí haya cambios sin guardar sobre su misma versión. */
  const restaurarAdmin = (h) => {
    let s = null, base = null;
    pendientesRef.current = []; sucioRef.current = false; baseRef.current = { id: null, updatedAt: null };
    try { base = JSON.parse(localStorage.getItem(LS_BASE) || 'null'); } catch { /* ignorar */ }
    try { const raw = localStorage.getItem(LS_KEY); if (raw) s = E.normalizarEstado(JSON.parse(raw)); } catch { /* ignorar */ }
    if (!s) {
      const enCurso = h.filter((x) => x.status === 'en_curso').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      setTB(enCurso ? desdeServidor(enCurso, null) : E.estadoInicial());
      return;
    }
    const remoto = h.find((x) => x.id === s.tournamentId);
    if (remoto) {
      const sinGuardar = !!base && base.id === remoto.id && base.sucio;
      if (sinGuardar && base.updatedAt === remoto.updatedAt) {
        baseRef.current = { id: remoto.id, updatedAt: remoto.updatedAt };
        sucioRef.current = true;
      } else {
        s = desdeServidor(remoto, s);
        if (sinGuardar) toast('Había cambios sin guardar en este navegador, pero el torneo avanzó en el servidor. Se muestra la versión del servidor.', 'warn', 8000);
      }
    } else if (s.groups.length) sucioRef.current = true;   // nunca llegó al servidor
    setTB(alinear(s));
  };

  useEffect(() => {
    if (!user) { setReady(false); return undefined; }
    let vivo = true;
    (async () => {
      try {
        const h = await cargarTodo();
        if (!vivo) return;
        if (isAdmin) restaurarAdmin(h);
      } catch (e) { toast(e.message, 'error'); }
      if (vivo) setReady(true);
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // El usuario refresca los datos cada 15 s para ver el torneo en vivo
  useEffect(() => {
    if (!user || isAdmin || !ready) return undefined;
    const id = setInterval(() => { cargarTodo().catch(() => {}); }, POLL_MS);
    return () => clearInterval(id);
  }, [user, isAdmin, ready, cargarTodo]);

  /* ───────── Guardado del torneo en curso ───────── */
  /** Trae la versión del servidor y le aplica encima los cambios locales pendientes. */
  const fusionar = async (id) => {
    const remoto = await api.get('/torneos/' + id);
    if (tRef.current.tournamentId !== id) return;
    const campeonPrevio = tRef.current.champion;
    const s = desdeServidor(remoto, tRef.current);
    pendientesRef.current.forEach((fn) => { try { fn(s); } catch { /* el cambio ya no aplica */ } });
    sucioRef.current = pendientesRef.current.length > 0;
    setTB(s);
    upsertHistorial(remoto);
    recordarBase();
    if (s.champion && s.champion !== campeonPrevio) setShowChampion(true);
  };

  /** Envía el torneo en curso si tiene cambios. Devuelve false si no se pudo guardar. */
  const guardarServidor = useCallback((silencioso = false) => enCola(async () => {
    try {
      for (let intento = 0; intento < 5; intento++) {
        const s = tRef.current;
        if (!sucioRef.current || !s.groups.length) { setSaveStatus('idle'); return true; }
        setSaveStatus('saving');
        const enviados = pendientesRef.current.length;
        const existente = dataRef.current.history.find((x) => x.id === s.tournamentId);
        const rec = E.registroDesdeEstado(s, (id) => D.nombreCategoria(dataRef.current.cats, id));
        // Un torneo ya finalizado conserva su "foto" histórica de jugadores y categorías
        if (s.champion && existente && existente.status === 'finalizado') rec.playersSnapshot = existente.playersSnapshot;
        if (baseRef.current.id === rec.id) rec.updatedAt = baseRef.current.updatedAt;
        try {
          const guardado = await api.put('/torneos/' + rec.id, rec);
          upsertHistorial(guardado);
          if (tRef.current.tournamentId === rec.id) {
            baseRef.current = { id: guardado.id, updatedAt: guardado.updatedAt };
            pendientesRef.current.splice(0, enviados);
            sucioRef.current = pendientesRef.current.length > 0;
            recordarBase();
          }
          setSaveStatus('idle');
          return true;
        } catch (e) {
          if (e.status !== 409) throw e;
          await fusionar(rec.id);
          toast('Se anotaron resultados desde otro dispositivo; quedaron combinados con tus cambios.', 'info', 6000);
        }
      }
      throw new Error('hay muchos cambios al mismo tiempo; se intentará de nuevo.');
    } catch (e) {
      setSaveStatus('error');
      if (!silencioso) toast('No se pudo guardar en el servidor: ' + e.message, 'error', 6000);
      return false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useEffect(() => {
    if (!isAdmin || !ready) return undefined;
    try { localStorage.setItem(LS_KEY, JSON.stringify(t)); } catch { /* ignorar */ }
    recordarBase();
    if (!t.groups.length || !sucioRef.current) return undefined;
    const h = setTimeout(() => guardarServidor(), 400);
    return () => clearTimeout(h);
  }, [t, isAdmin, ready, guardarServidor]);

  // El administrador recibe solos los resultados que anotan los jugadores
  useEffect(() => {
    if (!isAdmin || !ready) return undefined;
    const revisar = () => {
      const id = tRef.current.tournamentId;
      if (!tRef.current.groups.length) return;
      if (sucioRef.current) { guardarServidor(true); return; }
      enCola(async () => {
        const rec = await api.get('/torneos/' + id);
        const actual = tRef.current;
        if (sucioRef.current || actual.tournamentId !== id || !actual.groups.length) return;
        if (baseRef.current.id === id && baseRef.current.updatedAt === rec.updatedAt) return;
        const s = desdeServidor(rec, actual);
        setTB(s);
        upsertHistorial(rec);
        if (s.champion && s.champion !== actual.champion) setShowChampion(true);
      }).catch(() => {});
    };
    const h = setInterval(revisar, POLL_ADMIN_MS);
    return () => clearInterval(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, ready, guardarServidor]);

  const mutar = useCallback((fn) => {
    const s = clone(tRef.current);
    const r = fn(s);
    pendientesRef.current.push(fn);
    sucioRef.current = true;
    setTB(s);
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ───────── Vista del usuario (solo consulta) ───────── */
  const registroVisible = useMemo(() => {
    const orden = [...history].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return orden.find((x) => x.status === 'en_curso') || orden[0] || null;
  }, [history]);
  const viewState = useMemo(() => (registroVisible ? E.estadoDesdeRegistro(registroVisible) : null), [registroVisible]);

  /** Estado que se muestra en pantalla según el rol. */
  const current = isAdmin ? t : viewState;

  /* ───────── Navegación (solo administrador) ───────── */
  const vista = nav.admin ? 'admin'
    : (nav.vista === 'mesas' && t.groups.length ? 'mesas' : nav.vista === 'grupos' && t.groups.length ? 'grupos'
      : (nav.vista === 'bracket' && t.bracket ? 'bracket' : t.phase));

  /* ───────── Registro de jugadores / inscripción ───────── */
  const inscribir = async (nombre, categoryId) => {
    const limpio = String(nombre || '').trim();
    if (!limpio) return { ok: false, error: 'Escribe el nombre del jugador.' };
    const torneoActual = tRef.current;
    if (torneoActual.convocatoriaId && torneoActual.players.length >= torneoActual.cupo) {
      return { ok: false, error: `El cupo de esta convocatoria está completo (${torneoActual.cupo} jugadores).` };
    }
    let reg = dataRef.current.players.find((p) => norm(p.name) === norm(limpio));
    try {
      if (!reg) {
        const j = await api.post('/jugadores', { id: uid('j'), nombre: limpio, categoria_id: categoryId || null });
        reg = jugadorDesdeApi(j);
        setPlayersB([...dataRef.current.players, reg]);
      } else if (categoryId && reg.categoryId !== categoryId) {
        await api.patch('/jugadores/' + reg.id, { categoria_id: categoryId });
        reg = { ...reg, categoryId };
        setPlayersB(dataRef.current.players.map((p) => (p.id === reg.id ? reg : p)));
      }
    } catch (e) { return { ok: false, error: e.message }; }
    if (tRef.current.players.some((p) => p.id === reg.id)) return { ok: false, error: `«${reg.name}» ya está inscrito en este torneo.` };
    mutar((s) => { s.players.push({ id: reg.id, name: reg.name, categoryId: reg.categoryId || null }); });
    return { ok: true };
  };

  const inscribirGuardados = () => {
    let n = 0;
    mutar((s) => {
      [...dataRef.current.players].sort((a, b) => a.name.localeCompare(b.name)).forEach((r) => {
        if (s.players.some((p) => p.id === r.id)) return;
        if (s.convocatoriaId && s.players.length >= s.cupo) return;
        s.players.push({ id: r.id, name: r.name, categoryId: D.categoriaPorId(dataRef.current.cats, r.categoryId) ? r.categoryId : null });
        n++;
      });
    });
    return n;
  };

  const cargarConvocatoria = async (convocatoria, inscripciones) => {
    const actual = tRef.current;
    if (actual.groups.length || actual.bracket) {
      return { ok: false, error: 'El torneo actual ya tiene un sorteo. Vuelve al registro o reinicia antes de cambiar de convocatoria.' };
    }

    const nombres = [...new Set(inscripciones.map((fila) => `${fila.usuario.nombre} ${fila.usuario.apellido}`.trim()))];
    for (const nombre of nombres) {
      if (dataRef.current.players.some((p) => norm(p.name) === norm(nombre))) continue;
      const jugador = await api.post('/jugadores', { id: uid('j'), nombre, categoria_id: null });
      setPlayersB([...dataRef.current.players, jugadorDesdeApi(jugador)]);
    }

    const jugadoresPorNombre = new Map(dataRef.current.players.map((p) => [norm(p.name), p]));
    const nuevo = E.estadoInicial();
    nuevo.name = convocatoria.nombre;
    nuevo.convocatoriaId = convocatoria.id;
    nuevo.cupo = convocatoria.cupo;
    nuevo.config = clone(actual.config);
    nuevo.players = nombres.map((playerName) => jugadoresPorNombre.get(norm(playerName)))
      .filter(Boolean)
      .map((p) => ({ id: p.id, name: p.name, categoryId: p.categoryId || null }));
    reemplazarTorneo(nuevo);
    return { ok: true, total: nuevo.players.length, cupo: nuevo.cupo };
  };

  const quitarInscrito = (id) => mutar((s) => { s.players = s.players.filter((p) => p.id !== id); });

  /** Edita nombre y/o categoría de un jugador del registro (en cualquier momento). */
  const actualizarJugador = async (id, patch) => {
    const reg = dataRef.current.players.find((p) => p.id === id);
    if (!reg) return false;
    const body = {};
    if ('name' in patch) {
      const nombre = String(patch.name || '').trim();
      if (!nombre) { toast('El nombre no puede estar vacío.', 'error'); return false; }
      const dup = dataRef.current.players.find((p) => p.id !== id && norm(p.name) === norm(nombre));
      if (dup) { toast(`Ya existe un jugador llamado «${dup.name}».`, 'error'); return false; }
      body.nombre = nombre;
    }
    if ('categoryId' in patch) body.categoria_id = patch.categoryId || null;
    try { await api.patch('/jugadores/' + id, body); } catch (e) { toast(e.message, 'error'); return false; }
    const nuevo = { ...reg, ...(body.nombre ? { name: body.nombre } : {}), ...('categoria_id' in body ? { categoryId: body.categoria_id } : {}) };
    setPlayersB(dataRef.current.players.map((p) => (p.id === id ? nuevo : p)));
    if (tRef.current.players.some((p) => p.id === id)) {
      mutar((s) => { const p = s.players.find((x) => x.id === id); p.name = nuevo.name; p.categoryId = nuevo.categoryId; });
    }
    return true;
  };

  const crearJugadorRegistro = async (nombre, categoryId) => {
    const limpio = String(nombre || '').trim();
    if (!limpio) return { ok: false, error: 'Escribe el nombre del jugador.' };
    if (dataRef.current.players.some((p) => norm(p.name) === norm(limpio))) return { ok: false, error: `Ya existe un jugador llamado «${limpio}».` };
    try {
      const j = await api.post('/jugadores', { id: uid('j'), nombre: limpio, categoria_id: categoryId || null });
      setPlayersB([...dataRef.current.players, jugadorDesdeApi(j)]);
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  };

  const eliminarJugadorRegistro = async (id) => {
    if (tRef.current.groups.length && tRef.current.players.some((p) => p.id === id)) {
      return { ok: false, error: 'Participa en el torneo actual: reinicia el torneo antes de eliminarlo del registro.' };
    }
    try { await api.del('/jugadores/' + id); } catch (e) { return { ok: false, error: e.message }; }
    setPlayersB(dataRef.current.players.filter((p) => p.id !== id));
    mutar((s) => { s.players = s.players.filter((p) => p.id !== id); });
    return { ok: true };
  };

  /* ───────── Categorías ───────── */
  const crearCategoria = async (nombre) => {
    const limpio = String(nombre || '').trim();
    if (!limpio) return { ok: false, error: 'Escribe un nombre para la categoría.' };
    if (dataRef.current.cats.some((c) => norm(c.name) === norm(limpio))) return { ok: false, error: `Ya existe la categoría «${limpio}».` };
    try {
      const orden = dataRef.current.cats.reduce((m, c) => Math.max(m, c.order), 0) + 1;
      const c = await api.post('/categorias', { id: uid('c'), nombre: limpio, orden });
      setCatsB([...dataRef.current.cats, catDesdeApi(c)]);
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  };

  const renombrarCategoria = async (id, nombre) => {
    const limpio = String(nombre || '').trim();
    if (!limpio) return { ok: false, error: 'El nombre no puede estar vacío.' };
    if (dataRef.current.cats.some((c) => c.id !== id && norm(c.name) === norm(limpio))) return { ok: false, error: `Ya existe la categoría «${limpio}».` };
    try { await api.patch('/categorias/' + id, { nombre: limpio }); } catch (e) { return { ok: false, error: e.message }; }
    setCatsB(dataRef.current.cats.map((c) => (c.id === id ? { ...c, name: limpio } : c)));
    return { ok: true };
  };

  /** Sube (-1) o baja (+1) una categoría en el orden de fuerza. */
  const moverCategoria = async (id, dir) => {
    const lista = D.categoriasOrdenadas(dataRef.current.cats);
    const i = lista.findIndex((c) => c.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= lista.length) return;
    const a = lista[i], b = lista[j];
    try {
      await api.patch('/categorias/' + a.id, { orden: b.order });
      await api.patch('/categorias/' + b.id, { orden: a.order });
    } catch (e) { toast(e.message, 'error'); return; }
    setCatsB(dataRef.current.cats.map((c) => (c.id === a.id ? { ...c, order: b.order } : (c.id === b.id ? { ...c, order: a.order } : c))));
  };

  const eliminarCategoria = async (id) => {
    try { await api.del('/categorias/' + id); } catch (e) { toast(e.message, 'error'); return false; }
    setCatsB(dataRef.current.cats.filter((c) => c.id !== id));
    setPlayersB(dataRef.current.players.map((p) => (p.categoryId === id ? { ...p, categoryId: null } : p)));
    mutar((s) => { s.players.forEach((p) => { if (p.categoryId === id) p.categoryId = null; }); });
    return true;
  };

  /* ───────── Sorteo ───────── */
  const hacerSorteo = (s) => {
    const n = s.config.numGroups;
    s.config.figuras = { ...figurasDelHistorial(dataRef.current.history), ...s.config.figuras };
    const ctx = ctxSorteo(s);
    const dist = D.generarDistribucionGrupos(s.players.map((p) => p.id), n, {
      balancear: s.config.balanceByCategory, evitar: s.config.avoidRepeats,
      recientes: s.config.recentTournaments, excluirId: s.tournamentId
    }, ctx);
    E.crearGrupos(s, dist.grupos, null);
    s.drawInfo = D.analizarGrupos(s.groups, s, ctx);
    return s.drawInfo;
  };

  /** Primer sorteo desde el registro. `cfg` viene del formulario. */
  const sortear = (cfg) => {
    setNav({ admin: false, vista: null });
    return mutar((s) => {
      s.name = cfg.name;
      Object.assign(s.config, {
        numMesas: cfg.mesas, sets: cfg.sets,
        mode: cfg.mode, value: cfg.value, classifyPerGroup: cfg.classify,
        balanceByCategory: cfg.balance, avoidRepeats: cfg.avoid, recentTournaments: cfg.recientes
      });
      s.config.numGroups = E.calcularNumeroDeGrupos(s.players.length, cfg.mode, cfg.value);
      return hacerSorteo(s);
    });
  };

  const rehacerSorteo = () => {
    setNav({ admin: false, vista: null });
    mutar((s) => {
      s.config.numGroups = s.config.numGroups || E.calcularNumeroDeGrupos(s.players.length, s.config.mode, s.config.value);
      hacerSorteo(s);
    });
  };

  const borrarRemoto = (id) => enCola(async () => {
    if (!dataRef.current.history.some((x) => x.id === id)) return;
    try { await api.del('/torneos/' + id); } catch (e) { if (e.status !== 404) toast(e.message, 'error'); }
    setHistoryB(dataRef.current.history.filter((x) => x.id !== id));
    if (baseRef.current.id === id) { baseRef.current = { id: null, updatedAt: null }; recordarBase(); }
  });

  /** Descarta grupos y cuadro y vuelve al registro conservando los inscritos. */
  const volverAlRegistro = async () => {
    const id = tRef.current.tournamentId;
    setNav({ admin: false, vista: null });
    mutar((s) => { s.groups = []; s.bracket = null; s.champion = null; s.finishedAt = null; s.phase = 'registro'; s.drawInfo = null; s.manualEdits = []; });
    await borrarRemoto(id);
  };

  /** Reinicia: descarta el torneo en curso; los finalizados del historial se conservan. */
  const reiniciar = async () => {
    const id = tRef.current.tournamentId;
    const rec = dataRef.current.history.find((x) => x.id === id);
    setNav({ admin: false, vista: null });
    reemplazarTorneo(E.estadoInicial());
    if (rec && rec.status !== 'finalizado') await borrarRemoto(id);
  };

  /** Finaliza el torneo actual, conserva el resultado en el historial y vuelve al registro. */
  const finalizarTorneo = async () => {
    const s = tRef.current;
    if (!s.champion) return { ok: false, error: 'Debes definir al campeón antes de finalizar el torneo.' };
    const guardado = await guardarServidor();
    if (!guardado) return { ok: false, error: 'No se pudo guardar el torneo finalizado.' };
    setNav({ admin: false, vista: null });
    reemplazarTorneo(E.estadoInicial());
    return { ok: true };
  };

  /* ───────── Resultados y cuadro ───────── */
  const resultadoGrupo = (gid, mid, s1, s2) => mutar((s) => E.registrarResultadoGrupo(s, gid, mid, s1, s2));
  const borrarResultadoGrupo = (gid, mid) => mutar((s) => E.borrarResultadoGrupo(s, gid, mid));
  const avanzarACuadro = () => { setNav((n) => ({ ...n, vista: null })); mutar((s) => E.crearCuadro(s, nombreFn(s))); };
  const resultadoBracket = (r, mid, s1, s2) => {
    const nuevoCampeon = mutar((s) => E.registrarResultadoBracket(s, r, mid, s1, s2));
    if (nuevoCampeon) setTimeout(() => setShowChampion(true), 300);
  };
  const borrarResultadoBracket = (r, mid) => mutar((s) => E.borrarResultadoBracket(s, r, mid));

  const marcarRevisado = (mid) => mutar((s) => E.marcarRevisado(s, mid));
  const corregirResultado = (mid, s1, s2) => mutar((s) => E.corregirResultado(s, mid, s1, s2));

  /** El jugador anota un partido; el servidor valida y devuelve el torneo actualizado. */
  const anotarResultado = async (torneoId, partidoId, s1, s2) => {
    const rec = await api.post(`/torneos/${torneoId}/resultados`, { partidoId, s1, s2 });
    upsertHistorial(rec);
    return rec;
  };

  /* ───────── Ediciones manuales ───────── */
  const aplicarClasificacion = (plan) => mutar((s) => E.aplicarEdicionClasificacion(s, plan, nombreFn(s)));
  const aplicarAjusteGrupos = (dist) => mutar((s) => {
    const provisional = s.groups.map((g) => ({ ...g, playerIds: dist[g.id] }));
    return E.aplicarAjusteDeGrupos(s, dist, nombreFn(s), D.analizarGrupos(provisional, s, ctxSorteo(s)));
  });
  /** Vuelve un grupo al cálculo automático de posiciones (queda en la bitácora). */
  const restablecerOrden = async (gid) => {
    const s = tRef.current;
    const g = s.groups.find((x) => x.id === gid);
    if (!g) return;
    const nf = nombreFn(s);
    const plan = E.planEdicionClasificacion(s, { [gid]: E.ordenAutomaticoDeGrupo(g, nf) }, nf);
    if (!plan.cambios.length) { mutar((x) => { x.groups.find((y) => y.id === gid).manualOrder = null; }); return; }
    if (s.bracket) {
      const perdidos = E.resultadosPerdidosPorPlan(s, plan, nf);
      const ok = await confirmar({
        titulo: 'Volver al cálculo automático', textoOk: 'Restablecer', peligro: perdidos > 0,
        mensaje: `Las posiciones de ${g.name} se recalcularán por resultados y el cuadro se actualizará.` + (perdidos ? `\n⚠ ${perdidos} resultado(s) del cuadro se perderán.` : '')
      });
      if (!ok) return;
    }
    aplicarClasificacion(plan);
    toast('Posiciones restablecidas al cálculo automático (queda registrado en la bitácora).', 'warn');
  };
  const analizarProvisional = (dist) => {
    const s = tRef.current;
    return D.analizarGrupos(s.groups.map((g) => ({ ...g, playerIds: dist[g.id] })), s, ctxSorteo(s));
  };
  const cambiarFigura = (id, f) => mutar((s) => { s.config.figuras = { ...s.config.figuras, [id]: f }; });
  const cambiarSets = (fase, n) => mutar((s) => { s.config.sets = { ...s.config.sets, [fase]: n }; });
  const setNombreTorneo = (name) => mutar((s) => { s.name = name; });

  /* ───────── Historial ───────── */
  const eliminarTorneo = async (id) => {
    if (id === tRef.current.tournamentId) return { ok: false, error: 'Es el torneo actual. Usa «Reiniciar» para cerrarlo y luego podrás eliminarlo del historial.' };
    try { await api.del('/torneos/' + id); } catch (e) { return { ok: false, error: e.message }; }
    setHistoryB(dataRef.current.history.filter((x) => x.id !== id));
    return { ok: true };
  };

  const renombrarTorneo = async (id, nombre) => {
    const limpio = nombre.trim();
    if (!limpio) return false;
    if (id === tRef.current.tournamentId) { setNombreTorneo(limpio); return true; }
    const rec = dataRef.current.history.find((x) => x.id === id);
    if (!rec) return false;
    try { upsertHistorial(await api.put('/torneos/' + id, { ...rec, name: limpio })); return true; }
    catch (e) { toast(e.message, 'error'); return false; }
  };

  /* ───────── Respaldo ───────── */
  const exportarRespaldo = () => api.get('/sync/exportar');
  const importarRespaldo = async (json) => {
    const r = await api.post('/sync/importar', json);
    await cargarTodo();
    return r;
  };

  const value = {
    // datos
    ready, cats, players, history, t, current, saveStatus,
    nav, setNav, vista, showChampion, setShowChampion, registroVisible,
    // helpers
    jugadorDe, nombreDe, nombreFn, ctxSorteo, cargarTodo,
    // registro / categorías
    inscribir, inscribirGuardados, cargarConvocatoria, quitarInscrito, actualizarJugador, crearJugadorRegistro, eliminarJugadorRegistro,
    crearCategoria, renombrarCategoria, moverCategoria, eliminarCategoria,
    // torneo
    sortear, rehacerSorteo, volverAlRegistro, reiniciar, finalizarTorneo,
    resultadoGrupo, borrarResultadoGrupo, avanzarACuadro, resultadoBracket, borrarResultadoBracket, anotarResultado, marcarRevisado, corregirResultado,
    aplicarClasificacion, restablecerOrden, aplicarAjusteGrupos, analizarProvisional, setNombreTorneo, cambiarSets, cambiarFigura, mutar,
    // historial / respaldo
    eliminarTorneo, renombrarTorneo, exportarRespaldo, importarRespaldo
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { nombreDeGrupo };
