import { useState } from 'react';
import { UIProvider } from './context/UIContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { TorneoProvider, useTorneo } from './context/TorneoContext.jsx';
import { useAcciones } from './context/useAcciones.js';
import LoginPage from './components/LoginPage.jsx';
import Header from './components/Header.jsx';
import RegistroView from './components/RegistroView.jsx';
import GruposView from './components/GruposView.jsx';
import BracketView from './components/BracketView.jsx';
import ExportBar from './components/ExportBar.jsx';
import CampeonModal from './components/CampeonModal.jsx';
import EditorClasificados from './components/EditorClasificados.jsx';
import EditorGrupos from './components/EditorGrupos.jsx';
import Modal from './components/Modal.jsx';
import GestorCategorias from './components/GestorCategorias.jsx';
import SalonMesas from './components/SalonMesas.jsx';
import TorneoPublico from './components/TorneoPublico.jsx';
import AdminPanel from './admin/AdminPanel.jsx';

function Cargando() {
  return <div className="login-wrap"><div className="cargando"><span className="spinner" /> Cargando…</div></div>;
}

/* Contenido principal según el rol */
function Contenido() {
  const T = useTorneo();
  const { isAdmin } = useAuth();
  const A = useAcciones();
  const [modal, setModal] = useState(null);     // null | 'categorias' | 'clasificados' | 'grupos'

  const abrirClasificados = () => (T.t.groups.length ? setModal('clasificados') : null);
  const abrirGrupos = () => (T.t.bracket ? null : T.t.groups.length && setModal('grupos'));
  const acciones = { abrirClasificados, abrirGrupos };
  const verGrupos = () => { T.setNav({ admin: false, vista: 'grupos' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  if (!T.ready) return <><Header /><main className="mx-auto max-w-7xl px-4 py-8"><div className="cargando"><span className="spinner" /> Cargando datos…</div></main></>;

  const { t, vista } = T;
  const mostrarExport = isAdmin && (vista === 'grupos' || vista === 'bracket');

  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6" style={{ position: 'relative', zIndex: 1, paddingBottom: '6rem' }}>
        {T.nav.admin && <AdminPanel acciones={acciones} />}

        {!T.nav.admin && !isAdmin && <TorneoPublico />}

        {!T.nav.admin && isAdmin && (<>
          {vista === 'registro' && <RegistroView onGestionarCategorias={() => setModal('categorias')} />}
          {vista === 'mesas' && <SalonMesas s={t} />}
          {/* Ambas secciones permanecen en el DOM (ocultas) para poder exportarlas a PDF */}
          {t.groups.length > 0 && (
            <div id="seccionGrupos" className={vista !== 'grupos' ? 'hidden-view' : ''}>
              <GruposView s={t} onEditarClasificados={abrirClasificados} onAjustarGrupos={abrirGrupos} onRehacer={A.rehacer} />
            </div>
          )}
          {t.bracket && (
            <div id="seccionBracket" className={vista !== 'bracket' ? 'hidden-view' : ''}>
              <BracketView s={t} onEditarClasificados={abrirClasificados} onRehacer={A.rehacer} onVerGrupos={verGrupos} />
            </div>
          )}
        </>)}
      </main>

      {mostrarExport && <ExportBar s={t} vista={vista} />}
      {isAdmin && T.saveStatus !== 'idle' && <div className={'guardando no-print' + (T.saveStatus === 'error' ? ' error' : '')}>{T.saveStatus === 'saving' ? 'Guardando…' : 'Error al guardar'}</div>}

      {isAdmin && T.showChampion && t.champion && <CampeonModal s={t} onClose={() => T.setShowChampion(false)} />}
      {modal === 'clasificados' && <EditorClasificados onClose={() => setModal(null)} />}
      {modal === 'grupos' && <EditorGrupos onClose={() => setModal(null)} />}
      {modal === 'categorias' && <Modal wide onClose={() => setModal(null)} title="Categorías de jugadores"><GestorCategorias /></Modal>}

      <footer className="no-print" style={{ textAlign: 'center', padding: '1.5rem', fontSize: '0.75rem', color: 'rgba(var(--tinta),0.65)' }}>
        Datos guardados en el servidor (Supabase) · Torneo de Tenis de Mesa
      </footer>
    </>
  );
}

function Puerta() {
  const { user, cargando } = useAuth();
  if (cargando) return <Cargando />;
  if (!user) return <LoginPage />;
  return <TorneoProvider><Contenido /></TorneoProvider>;
}

export default function App() {
  return <UIProvider><AuthProvider><Puerta /></AuthProvider></UIProvider>;
}
