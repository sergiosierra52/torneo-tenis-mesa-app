import { createContext, useCallback, useContext, useState } from 'react';
import Modal from '../components/Modal.jsx';

/* Avisos emergentes (toast) y diálogo de confirmación con Promesa. */
const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dlg, setDlg] = useState(null);

  const toast = useCallback((mensaje, tipo = 'info', ms = 4200) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => t.some((x) => x.mensaje === mensaje && x.tipo === tipo) ? t : [...t, { id, mensaje, tipo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);

  /** confirmar({titulo, mensaje, textoOk, peligro, icono}) → Promise<boolean> */
  const confirmar = useCallback((opts) => new Promise((resolve) => setDlg({ opts, resolve })), []);
  const cerrar = (v) => { dlg.resolve(v); setDlg(null); };

  return (
    <Ctx.Provider value={{ toast, confirmar }}>
      {children}
      {dlg && (
        <Modal maxWidth="460px" onClose={() => cerrar(false)}>
          <div style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>{dlg.opts.icono || '⚠️'}</div>
          <h4 className="modal-titulo">{dlg.opts.titulo || '¿Confirmar?'}</h4>
          <p style={{ marginTop: '0.75rem', color: 'rgba(var(--tinta),0.85)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>{dlg.opts.mensaje}</p>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <button className="btn-primary" style={dlg.opts.peligro ? { background: 'var(--peligro)' } : undefined} onClick={() => cerrar(true)}>{dlg.opts.textoOk || 'Confirmar'}</button>
            <button className="btn-outline" onClick={() => cerrar(false)}>Cancelar</button>
          </div>
        </Modal>
      )}
      <div className="toast-container no-print" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast toast-${t.tipo}`} role="status">{t.mensaje}</div>)}
      </div>
    </Ctx.Provider>
  );
}
