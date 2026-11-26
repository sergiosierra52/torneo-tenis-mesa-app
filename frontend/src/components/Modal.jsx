import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/* Ventana modal con el estilo de la app. Se cierra con Esc o al pulsar fuera. */
export default function Modal({ onClose, wide, maxWidth, title, children, center }) {
  useEffect(() => {
    document.body.classList.add('modal-open');
    const onKey = (e) => { if (e.key === 'Escape') onClose && onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.classList.remove('modal-open'); document.removeEventListener('keydown', onKey); };
  }, [onClose]);

  return createPortal(
    <div className="modal-overlay flex no-print" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className={'modal-box' + (wide ? ' wide' : '')} style={{ ...(maxWidth ? { maxWidth } : {}), ...(center ? { textAlign: 'center' } : {}) }} role="dialog" aria-modal="true">
        {onClose && <button className="modal-close" onClick={onClose} aria-label="Cerrar">✕</button>}
        {title && <h4 className="modal-titulo">{title}</h4>}
        {children}
      </div>
    </div>,
    document.body
  );
}
