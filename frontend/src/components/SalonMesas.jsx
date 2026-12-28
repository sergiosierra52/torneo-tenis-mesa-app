import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { calcularTabla, errorDeMarcador, jugadorDeCuenta, setsDePartido, textoSets } from '../lib/engine.js';
import { cantidadDeMesas, jugadorOcupado, mandarAMesa, MAX_MESAS, mesaDeJugador, mesasLibres, partidoEnJuego, puedeAnotar, repartirMesas } from '../lib/mesas.js';

import { figuraDe } from '../lib/figura.js';
import { EscenaLado, EscenaMesa, precargarLado } from './EscenaMesa.jsx';
import FilaPartido from './FilaPartido.jsx';
import PorRevisar from './PorRevisar.jsx';
import ResumenTorneo from './ResumenTorneo.jsx';
import coliseo from '../assets/coliseo.webp';
import { usePonerSets } from './usePonerSets.js';
import { useCorregir } from './useCorregir.js';

const sinAnimacion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Dibujo de un partido: figura de cada rival, p. ej. «hm» */
const parejaDe = (s, m, nombre) => [m.p1, m.p2].map((id) => (id ? figuraDe(s, id, nombre(id)) : 'h')).join('');

function estadoDeMesa(mesa) {
  if (partidoEnJuego(mesa)) return ['jugando', 'Jugando'];
  if (mesa.cola.length) return ['espera', 'En espera'];
  return mesa.jugados.length ? ['fin', 'Terminada'] : ['libre', 'Libre'];
}

/* La mesa grande en 3D: cada jugador en su lado y, debajo, el marcador */
function MesaGrande({ s, p, nombre, editable, jugando }) {
  const T = useTorneo();
  const { isAdmin } = useAuth();
  const { toast, confirmar } = useUI();
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [busy, setBusy] = useState(false);
  const { m } = p;
  const casilla = usePonerSets(setsDePartido(s, m.id));

  const guardar = async (e) => {
    e.preventDefault();
    const x = Number(a), y = Number(b);
    const malo = errorDeMarcador(setsDePartido(s, m.id), a === '' ? NaN : x, b === '' ? NaN : y);
    if (malo) { toast(malo, 'error', 6000); return; }
    const ok = await confirmar({
      icono: '🏓', titulo: '¿Guardar este resultado?', textoOk: 'Sí, guardar',
      mensaje: `${nombre(m.p1)}  ${x} - ${y}  ${nombre(m.p2)}\n\nGana ${nombre(x > y ? m.p1 : m.p2)}.${isAdmin ? '' : ' Después solo el administrador puede corregirlo.'}`
    });
    if (!ok) return;
    if (isAdmin) {
      if (p.grupo) T.resultadoGrupo(p.grupo.id, m.id, x, y); else T.resultadoBracket(p.r, m.id, x, y);
      return;
    }
    setBusy(true);
    try { await T.anotarResultado(s.tournamentId, m.id, x, y); toast('Resultado guardado.', 'ok'); }
    catch (err) {
      toast(err.message, 'error', 6000);
      setBusy(false);
      T.cargarTodo().catch(() => {});   // quizá alguien ya lo anotó: muestra lo último
    }
  };

  const lado = (id, valor, set, otro) => (
    <div className="mesa-lado">
      <span className="mesa-lado-nombre">{id ? nombre(id) : 'Por definir'}</span>
      {isAdmin && id && (
        <select className="mesa-figura" value={figuraDe(s, id, nombre(id))} onChange={(e) => T.cambiarFigura(id, e.target.value)} aria-label={`Figura de ${nombre(id)}`}>
          <option value="h">Figura: hombre</option>
          <option value="m">Figura: mujer</option>
        </select>
      )}
      {editable && <input type="number" inputMode="numeric" min="0" max="99" className="score-input" placeholder="0" value={valor}
        onChange={casilla(set, otro)} aria-label={`Sets de ${nombre(id)}`} required />}
    </div>
  );
  return (
    <form onSubmit={guardar}>
      <div className="mesa-escenario"><EscenaLado jugando={jugando} pareja={parejaDe(s, m, nombre)} /></div>
      <div className="mesa-grande">
        {lado(m.p1, a, setA, b)}
        {lado(m.p2, b, setB, a)}
      </div>
      {editable
        ? <button type="submit" className="btn-primary mesa-guardar" disabled={busy}><Check size={18} /> {busy ? 'Guardando…' : 'Guardar resultado'}</button>
        : <p className="hint mesa-nota">{m.p1 && m.p2 ? (p.grupo ? 'Solo los jugadores de este grupo pueden anotar aquí.' : 'Solo los dos rivales pueden anotar este partido.') : 'El rival se define cuando termine el cruce anterior.'}</p>}
    </form>
  );
}

/* Mesa libre (administrador): trae aquí un partido pendiente de cualquier otra mesa */
function TraerPartido({ mesas, mesa, nombre, onMandar }) {
  const partidos = mesas.filter((x) => x.n !== mesa.n).flatMap((x) => x.cola.filter((p) => p.m.p1 && p.m.p2).map((p) => ({ p, de: x, ocupado: jugadorOcupado(mesas, p) })));
  if (!partidos.length) return null;
  // Primero los que se pueden jugar ya
  partidos.sort((a, b) => !!a.ocupado - !!b.ocupado);
  return (<>
    <h4 className="subtitulo-tabla">Mandar un partido a esta mesa</h4>
    <ol className="mi-orden">
      {partidos.map(({ p, de, ocupado }) => (
        <li key={p.m.id} className="traer">
          <span>{nombre(p.m.p1)} vs {nombre(p.m.p2)}<small>{p.etapa} · Mesa {de.n}{p === de.enJuego ? ' · jugando allá' : ''}{ocupado ? ` · ${nombre(ocupado.id)} está jugando en la Mesa ${ocupado.mesa}` : ''}</small></span>
          <button type="button" className="btn-primary btn-sm" disabled={!!ocupado} onClick={() => onMandar(p, mesa.n)}
            aria-label={`Traer aquí ${nombre(p.m.p1)} contra ${nombre(p.m.p2)}`}>Traer aquí</button>
        </li>
      ))}
    </ol>
  </>);
}

/* Dentro de la mesa: qué se juega, qué sigue, anotar y clasificación */
function DentroDeMesa({ s, mesa, mesas, yoId, onSalir }) {
  const { nombreDe, mutar } = useTorneo();
  const { toast, confirmar } = useUI();
  const { isAdmin } = useAuth();
  const corregir = useCorregir(s);
  const [elegido, setElegido] = useState(null);
  const titulo = useRef(null);
  const marco = useRef(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    marco.current?.parentElement.scrollIntoView({ block: 'start' });
  }, []);

  const nombre = (id) => (id ? nombreDe(s, id) : 'Por definir');
  const enJuego = partidoEnJuego(mesa);
  const actual = mesa.cola.find((p) => p.m.id === elegido) || mesa.cola[0] || null;
  const anotable = (p) => !s.champion && (isAdmin ? !!(p.m.p1 && p.m.p2) : puedeAnotar(p, yoId));
  const nClasif = s.config.classifyPerGroup;
  const mio = (p) => yoId && (p.m.p1 === yoId || p.m.p2 === yoId);
  const [clase, etiqueta] = estadoDeMesa(mesa);

  // Un partido traído de otro grupo muestra también la clasificación de ese grupo
  const grupos = [...new Set([...mesa.grupos, ...[...mesa.cola, ...mesa.jugados].map((p) => p.grupo).filter(Boolean)])];
  const libres = isAdmin && !s.champion ? mesasLibres(mesas) : [];

  const mandar = async (p, n) => {
    const quien = `${nombre(p.m.p1)} vs ${nombre(p.m.p2)}`;
    if (n !== null && mesas.some((x) => x.enJuego === p)) {
      const ok = await confirmar({ icono: '🏓', titulo: `¿Pasar este partido a la Mesa ${n}?`, textoOk: 'Sí, pasarlo', mensaje: `${quien} aparece como el que se está jugando. Se jugará en la Mesa ${n} y en su mesa seguirá el siguiente.` });
      if (!ok) return;
    }
    if (mutar((x) => mandarAMesa(x, p.m.id, n))) toast(n === null ? `${quien} volvió a su mesa.` : `${quien} va a la Mesa ${n}. A los jugadores les aparece el aviso.`, 'ok');
    else toast('No se pudo mover: la mesa ya no está libre o un jugador está jugando.', 'error');
    setElegido(null);
  };

  const etiquetaDe = (p, i) => {
    if (p === enJuego) return 'Jugando';
    if (!p.m.p1 || !p.m.p2) return 'Por definir';
    return i === (enJuego ? 1 : 0) ? 'Siguiente' : 'Después';
  };

  return (
    <div className="dentro-mesa" ref={marco}>
      <div className="dentro-cab">
        <button type="button" className="btn-outline btn-sm" onClick={onSalir}><ArrowLeft size={15} /> Todas las mesas</button>
        <h3 ref={titulo} tabIndex={-1}>Mesa {mesa.n}</h3>
        <span className={`mesa-pill ${clase}`}>{etiqueta}</span>
      </div>

      {actual && (<>
        <p className="mesa-etapa">{actual === enJuego ? 'Se está jugando' : (enJuego ? 'Partido elegido' : 'En espera')} · {actual.etapa}{setsDePartido(s, actual.m.id) && ` · ${textoSets(setsDePartido(s, actual.m.id))} sets`}</p>
        <MesaGrande key={actual.m.id} s={s} p={actual} nombre={nombre} editable={anotable(actual)} jugando={actual === enJuego} />
      </>)}
      {!actual && <p className="mesa-vacia">{mesa.jugados.length ? 'Ya se jugaron todos los partidos de esta mesa.' : 'Esta mesa está libre.'}</p>}
      {!actual && isAdmin && !s.champion && <TraerPartido mesas={mesas} mesa={mesa} nombre={nombre} onMandar={mandar} />}

      {mesa.cola.length > 0 && (<>
        <h4 className="subtitulo-tabla">Partidos de esta mesa</h4>
        <ol className="mi-orden">
          {mesa.cola.map((p, i) => (
            <li key={p.m.id} className={(mio(p) ? 'mio ' : '') + (p === actual ? 'actual' : '')}>
              <span className="orden-partido-num">{i + 1}</span>
              <span>{nombre(p.m.p1)} vs {nombre(p.m.p2)}<small>{p.etapa} · {etiquetaDe(p, i)}</small></span>
              <div className="orden-acciones">
              {p !== actual && anotable(p) && <button type="button" className="link-btn" onClick={() => { setElegido(p.m.id); marco.current?.parentElement.scrollIntoView({ block: 'start' }); }}>Anotar</button>}
              {isAdmin && p.m.mesa === mesa.n && <button type="button" className="link-btn" onClick={() => mandar(p, null)}>Devolver a su mesa</button>}
              {libres.length > 0 && p.m.mesa !== mesa.n && p.m.p1 && p.m.p2 && !jugadorOcupado(mesas, p) && (
                <select className="mover-mesa" value="" onChange={(e) => mandar(p, Number(e.target.value))} aria-label={`Mandar ${nombre(p.m.p1)} contra ${nombre(p.m.p2)} a otra mesa`}>
                  <option value="" disabled>Mandar a…</option>
                  {libres.map((x) => <option key={x.n} value={x.n}>Mesa {x.n}</option>)}
                </select>
              )}
              </div>
            </li>
          ))}
        </ol>
      </>)}

      {mesa.jugados.length > 0 && (<>
        <h4 className="subtitulo-tabla">Resultados</h4>
        <ol className="lista-partidos">
          {mesa.jugados.map((p) => (
            <FilaPartido key={p.m.id} m={p.m} sets={setsDePartido(s, p.m.id)} p1={nombre(p.m.p1)} p2={nombre(p.m.p2)} mio={mio(p)}
              nota={p.etapa + (p.m.anotadoPor ? ` · anotó ${p.m.anotadoPor}` : '')}
              onGuardar={isAdmin ? (x, y) => corregir(p.m.id, x, y) : null} />
          ))}
        </ol>
      </>)}

      {grupos.map((g) => {
        const completo = g.matches.every((m) => m.played);
        return (
          <div key={g.id}>
            <h4 className="subtitulo-tabla">Clasificación · {g.name}</h4>
            <p className="hint">{completo ? `Clasifican los ${nClasif} primeros.` : `Clasifican ${nClasif}. Se define cuando terminen los partidos del grupo.`}</p>
            <ol className="mesa-tabla">
              {calcularTabla(g, nombre).map((r, i) => (
                <li key={r.id} className={(completo && i < nClasif ? 'clasifica ' : '') + (r.id === yoId ? 'yo' : '')}>
                  <span className="orden-partido-num">{i + 1}</span>
                  <span>{nombre(r.id)}{r.id === yoId && ' (tú)'}</span>
                  {completo && i < nClasif && <em>Clasificó</em>}
                  <small>{r.pg} G · {r.pp} P</small><strong>{r.pts} pts</strong>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

/* El coliseo, con todas las mesas en 3D en la misma cancha. Al tocar una mesa la vista se hunde en ella. */
export default function SalonMesas({ s, mesaInicial, onMesa, antetitulo, resumen }) {
  const T = useTorneo();
  const { user, isAdmin } = useAuth();
  const [abierta, setAbierta] = useState(null);      // número de mesa
  const [zoom, setZoom] = useState(null);            // { n, x, y } mientras entra
  const salon = useRef(null);
  const reloj = useRef(null);
  useEffect(() => () => clearTimeout(reloj.current), []);

  const mesas = repartirMesas(s);
  const yo = isAdmin ? null : jugadorDeCuenta(s.players, user);
  const miMesa = yo && mesaDeJugador(mesas, yo.id);
  const total = cantidadDeMesas(s);
  const nombre = (id) => T.nombreDe(s, id);
  // Adelanta solo la mesa del jugador; las demás se cargan al entrar
  const miJuego = miMesa && partidoEnJuego(miMesa);
  const miPareja = miJuego ? parejaDe(s, miJuego.m, nombre) : null;
  useEffect(() => { if (miPareja) precargarLado(miPareja); }, [miPareja]);

  const entrar = (n) => {
    const el = salon.current?.querySelector(`[data-mesa="${n}"]`);
    if (!el || sinAnimacion()) { setAbierta(n); return; }
    const c = salon.current.getBoundingClientRect(), r = el.getBoundingClientRect();
    setZoom({ n, x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 });
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => { setAbierta(n); setZoom(null); }, 460);
  };

  // «Ir a mi mesa» desde fuera del salón
  useEffect(() => {
    if (!mesaInicial) return;
    entrar(mesaInicial);
    onMesa?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesaInicial]);

  const cambiarTotal = (n) => T.mutar((x) => { x.config.numMesas = Math.min(MAX_MESAS, Math.max(1, n)); });
  const dentro = abierta && mesas.find((m) => m.n === abierta);

  if (dentro) {
    return <section className="arena dentro salon-marco" style={{ '--coliseo': `url(${coliseo})` }} key={dentro.n}><DentroDeMesa s={s} mesa={dentro} mesas={mesas} yoId={yo?.id} onSalir={() => setAbierta(null)} /></section>;
  }
  return (
    <>
    {isAdmin && <PorRevisar s={s} />}
    <section className="arena" style={{ '--coliseo': `url(${coliseo})` }}>
      <div className="arena-contenido">
      <div className="salon-cab">
        <div>{antetitulo && <span className="section-eyebrow">{antetitulo}</span>}<h3 className="salon-titulo">Elige tu mesa</h3>
          <p className="hint">Toca una mesa para ver sus partidos{isAdmin ? ' y anotar resultados' : ', anotar el tuyo y ver la clasificación'}.</p></div>
        {isAdmin && !s.champion && (
          <div className="mesas-control" role="group" aria-label="Cantidad de mesas">
            <button type="button" className="btn-icon" onClick={() => cambiarTotal(total - 1)} disabled={total <= 1} aria-label="Quitar una mesa"><Minus size={16} /></button>
            <span aria-live="polite"><strong>{total}</strong> mesa{total !== 1 && 's'}</span>
            <button type="button" className="btn-icon" onClick={() => cambiarTotal(total + 1)} disabled={total >= MAX_MESAS} aria-label="Agregar una mesa"><Plus size={16} /></button>
          </div>
        )}
      </div>
      {resumen && <div className="arena-resumen">{resumen}</div>}
      <div className="salon-ventana">
        <div ref={salon} className={'salon' + (zoom ? ' hundiendo' : '')} style={zoom ? { transformOrigin: `${zoom.x}px ${zoom.y}px` } : undefined}>
          {mesas.map((mesa) => {
            const p = partidoEnJuego(mesa);
            const [clase, etiqueta] = estadoDeMesa(mesa);
            const sigue = mesa.cola[p ? 1 : 0];
            const esMia = miMesa && miMesa.n === mesa.n;
            return (
              <button type="button" key={mesa.n} data-mesa={mesa.n} className={`mesa ${clase}` + (esMia ? ' mia' : '')} onClick={() => entrar(mesa.n)}
                aria-label={`Mesa ${mesa.n}, ${etiqueta}${p ? `: ${nombre(p.m.p1)} contra ${nombre(p.m.p2)}` : ''}${esMia ? '. Es tu mesa' : ''}`}>
                <span className={`mesa-pill ${clase}`}>{etiqueta}</span>
                <span className="mesa-tablero">
                  <span className="mesa-jugador">{p ? nombre(p.m.p1) : ''}</span>
                  <EscenaMesa pareja={p ? parejaDe(s, p.m, nombre) : null} n={mesa.n} />
                  <span className="mesa-jugador">{p ? nombre(p.m.p2) : ''}</span>
                </span>
                <span className="mesa-pie"><strong>Mesa {mesa.n}{esMia && ' · la tuya'}</strong>
                  <small>{(p && p.m.mesa === mesa.n && p.etapa) || mesa.grupos.map((g) => g.name).join(' y ') || p?.etapa || '\u00a0'}</small>
                  <small>{sigue && sigue.m.p1 && sigue.m.p2 ? `Sigue: ${nombre(sigue.m.p1)} vs ${nombre(sigue.m.p2)}` : '\u00a0'}</small></span>
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </section>
    <ResumenTorneo s={s} />
    </>
  );
}
