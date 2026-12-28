import { useState } from 'react';
import { ArrowLeft, Users, Tags, History, Swords, ClipboardList, UserCog, ScrollText, Download, CalendarDays, Medal } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import GestorCategorias from '../components/GestorCategorias.jsx';
import JugadoresTab from './JugadoresTab.jsx';
import HistorialTab from './HistorialTab.jsx';
import EnfrentamientosTab from './EnfrentamientosTab.jsx';
import TorneoActualTab from './TorneoActualTab.jsx';
import UsuariosTab from './UsuariosTab.jsx';
import AuditoriaTab from './AuditoriaTab.jsx';
import ExportarTab from './ExportarTab.jsx';
import RankingView from '../components/RankingView.jsx';
import ConvocatoriasTab from './ConvocatoriasTab.jsx';

const TABS = [
  { id: 'jugadores', label: 'Jugadores', icon: Users, todos: true },
  { id: 'ranking', label: 'Ranking', icon: Medal, todos: true },
  { id: 'categorias', label: 'Categorías', icon: Tags, todos: true },
  { id: 'historial', label: 'Historial', icon: History, todos: true },
  { id: 'enfrentamientos', label: 'Enfrentamientos', icon: Swords, todos: true },
  { id: 'torneo', label: 'Torneo actual', icon: ClipboardList },
  { id: 'convocatorias', label: 'Publicar torneos', icon: CalendarDays },
  { id: 'usuarios', label: 'Usuarios', icon: UserCog },
  { id: 'auditoria', label: 'Auditoría', icon: ScrollText },
  { id: 'exportar', label: 'Exportar y datos', icon: Download }
];

/* Panel de administración (administrador) / Consultas (usuario: solo lectura) */
export default function AdminPanel({ acciones }) {
  const { isAdmin } = useAuth();
  const { setNav } = useTorneo();
  const [tab, setTab] = useState('jugadores');
  const tabs = TABS.filter((t) => isAdmin || t.todos);
  const ro = !isAdmin;

  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <span className="section-eyebrow">{isAdmin ? 'Administración' : 'Consultas'}</span>
          <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--ink)', marginTop: '0.4rem' }}>{isAdmin ? 'Panel de administración' : 'Consulta de información'}</h2>
          <div className="accent-line" style={{ marginTop: '1rem' }} />
        </div>
        <button className="btn-outline btn-sm" onClick={() => setNav((n) => ({ ...n, admin: false }))}><ArrowLeft size={15} /> Volver al torneo</button>
      </div>

      <nav className="admin-tabs scrollbar-fina" role="tablist" aria-label="Secciones">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab} className={'admin-tab' + (t.id === tab ? ' activa' : '')} onClick={() => setTab(t.id)}>
            <t.icon size={16} /><span>{t.label}</span>
          </button>
        ))}
      </nav>

      {tab === 'jugadores' && <JugadoresTab ro={ro} />}
      {tab === 'ranking' && <RankingView />}
      {tab === 'categorias' && <div className="panel"><h3 className="adm-titulo">Categorías</h3><GestorCategorias readOnly={ro} /></div>}
      {tab === 'historial' && <HistorialTab ro={ro} />}
      {tab === 'enfrentamientos' && <EnfrentamientosTab />}
      {isAdmin && tab === 'torneo' && <TorneoActualTab acciones={acciones} />}
      {isAdmin && tab === 'convocatorias' && <ConvocatoriasTab />}
      {isAdmin && tab === 'usuarios' && <UsuariosTab />}
      {isAdmin && tab === 'auditoria' && <AuditoriaTab />}
      {isAdmin && tab === 'exportar' && <ExportarTab />}
    </section>
  );
}
