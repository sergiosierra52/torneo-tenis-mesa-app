import { useState } from 'react';
import { Settings2, RotateCcw, LogOut, UserCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { partidosPorRevisar } from '../lib/engine.js';
import BotonTema from './BotonTema.jsx';
import PerfilModal from './PerfilModal.jsx';

const ORDEN = ['registro', 'grupos', 'bracket'];
const ETIQUETAS = { registro: '1 · Registro', grupos: '2 · Fase de Grupos', bracket: '3 · Eliminación Directa' };

/* Pasos del torneo (solo administrador); los alcanzados son navegables */
function FasePills() {
  const { t, vista, setNav } = useTorneo();
  const idxProgreso = ORDEN.indexOf(t.phase);
  const viendo = vista === 'mesas' || ORDEN.includes(vista) ? vista : t.phase;
  const pasos = ORDEN.map((f, i) => {
    const alcanzable = (f === 'grupos' && t.groups.length) || (f === 'bracket' && t.bracket);
    const navegable = alcanzable && (f !== viendo || vista === 'admin');
    const cls = f === viendo ? 'activa' : (i < idxProgreso ? 'completa' : '');
    return (
      <button key={f} type="button" className={`fase-pill ${cls} ${navegable ? 'navegable' : ''}`} tabIndex={navegable ? 0 : -1}
        onClick={() => navegable && setNav({ admin: false, vista: f === t.phase ? null : f })}>
        <span className="num">{i < idxProgreso && f !== viendo ? '✓' : i + 1}</span>{ETIQUETAS[f]}
      </button>
    );
  });
  return (<>
    {pasos}
    {t.groups.length > 0 && (
      <button type="button" className={'fase-pill navegable' + (vista === 'mesas' ? ' activa' : '')} onClick={() => setNav({ admin: false, vista: 'mesas' })}>Mesas{partidosPorRevisar(t).length > 0 && <span className="num por-revisar-num" title="Resultados por revisar">{partidosPorRevisar(t).length}</span>}</button>
    )}
  </>);
}

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { nav, setNav, reiniciar } = useTorneo();
  const { confirmar, toast } = useUI();
  const [perfil, setPerfil] = useState(false);

  const pedirReinicio = async () => {
    const ok = await confirmar({
      titulo: '¿Reiniciar el torneo?', textoOk: 'Sí, reiniciar todo', peligro: true,
      mensaje: 'Se descartará el torneo en curso (inscritos, grupos, resultados y cuadro). El registro de jugadores, las categorías y los torneos ya finalizados del historial se conservan. Esta acción no se puede deshacer.'
    });
    if (ok) { await reiniciar(); toast('Torneo reiniciado.', 'ok'); }
  };

  return (
    <header className="no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-6 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div style={{ background: 'var(--red)', width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0, boxShadow: '0 0 20px rgba(var(--azul),0.4)' }}>🏓</div>
          <div className={'min-w-0 marca-texto' + (isAdmin ? ' admin' : '')}>
            <p className="marca-eyebrow" style={{ fontSize: '0.68rem', color: 'rgba(var(--tinta),0.72)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Gestor de Competición</p>
            <h1 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '1.25rem', letterSpacing: '0.05em', color: 'var(--ink)', lineHeight: 1 }}>Torneo de Tenis de Mesa</h1>
          </div>
        </div>

        {isAdmin && <div className="hidden md:flex items-center gap-2"><FasePills /></div>}

        <div className="flex items-center gap-2 flex-shrink-0">
          <button className={'btn-outline' + (nav.admin ? ' activo' : '')} id="btnAdmin" style={{ padding: '0.55rem 1.1rem', fontSize: '0.85rem' }}
            onClick={() => { setNav({ admin: !nav.admin, vista: nav.vista }); window.scrollTo({ top: 0 }); }}
            aria-label={isAdmin ? 'Panel de administración' : 'Consultas'} title={isAdmin ? 'Panel de administración' : 'Consultas'}>
            <Settings2 size={15} /> <span className="hidden sm:inline">{isAdmin ? 'Administración' : 'Consultas'}</span>
          </button>
          {isAdmin && (
            <button className="btn-outline" style={{ padding: '0.55rem 1.1rem', fontSize: '0.85rem' }} onClick={pedirReinicio} aria-label="Reiniciar torneo" title="Reiniciar torneo">
              <RotateCcw size={15} /> <span className="hidden sm:inline">Reiniciar</span>
            </button>
          )}
          <BotonTema />
          <button className="btn-outline" style={{ padding: '0.55rem 0.8rem', fontSize: '0.85rem' }} onClick={() => setPerfil(true)} aria-label="Mi perfil" title={`${user.nombre} ${user.apellido}`}>
            <UserCircle2 size={16} /> <span className={`rol-badge ${user.rol} hidden sm:inline-flex`}>{user.rol}</span>
          </button>
          <button className="btn-outline" style={{ padding: '0.55rem 0.8rem', fontSize: '0.85rem' }} onClick={() => logout()} aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut size={15} />
          </button>
        </div>
      </div>
      {isAdmin && <div className="flex md:hidden items-center gap-2 px-4 pb-3 overflow-x-auto"><FasePills /></div>}
      {perfil && <PerfilModal onClose={() => setPerfil(false)} />}
    </header>
  );
}
