import { useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { correoVisible } from '../lib/util.js';

/* Perfil propio: datos, contraseña y pregunta de seguridad (ambos roles) */
export default function PerfilModal({ onClose }) {
  const { user, refrescarPerfil, isAdmin } = useAuth();
  const minClave = isAdmin ? 8 : 4;
  // Las cuentas creadas solo con nombre no tienen apellido ni correo que editar
  const campos = correoVisible(user.email) ? ['nombre', 'apellido', 'email', 'username'] : ['nombre'];
  const { toast } = useUI();
  // El nombre identifica los partidos del jugador: solo lo corrige el administrador
  const nombreFijo = (k) => !isAdmin && (k === 'nombre' || k === 'apellido');
  const [datos, setDatos] = useState({ nombre: user.nombre, apellido: user.apellido, email: user.email, username: user.username });
  const [pw, setPw] = useState({ actual: '', nueva: '' });
  const [seg, setSeg] = useState({ pregunta: '', respuesta: '' });

  const enviar = (fn, okMsg) => async (e) => {
    e.preventDefault();
    try { await fn(); toast(okMsg, 'ok'); } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <Modal wide onClose={onClose} title="Mi perfil">
      <p className="hint">Sesión como <strong>{correoVisible(user.email) ? user.username : user.nombre}</strong> · <span className={`rol-badge ${user.rol}`}>{user.rol}</span></p>
      <div className="editor-grupos-grid">
        <form className="editor-grupo" onSubmit={enviar(async () => { await api.patch('/auth/me', Object.fromEntries(campos.filter((k) => !nombreFijo(k)).map((k) => [k, datos[k]]))); await refrescarPerfil(); }, 'Perfil actualizado.')}>
          <h5 className="editor-grupo-titulo">Datos personales</h5>
          {campos.map((k) => (
            <label className="campo" key={k}>{k === 'username' ? 'Usuario' : k[0].toUpperCase() + k.slice(1)}
              <input type={k === 'email' ? 'email' : 'text'} value={datos[k]} onChange={(e) => setDatos({ ...datos, [k]: e.target.value })} readOnly={nombreFijo(k)} required={k !== 'apellido'} /></label>
          ))}
          {!isAdmin && <p className="hint">Si tu nombre tiene un error, pídele al administrador que lo corrija.</p>}
          {campos.some((k) => !nombreFijo(k)) && <button className="btn-primary btn-sm" type="submit">Guardar</button>}
        </form>

        <form className="editor-grupo" onSubmit={enviar(async () => { await api.patch('/auth/change-my-password', { current_password: pw.actual, new_password: pw.nueva }); setPw({ actual: '', nueva: '' }); }, 'Contraseña actualizada.')}>
          <h5 className="editor-grupo-titulo">Cambiar contraseña</h5>
          <label className="campo">Contraseña actual<input type="password" value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} required autoComplete="current-password" /></label>
          <label className="campo">Nueva (mín. {minClave} caracteres)<input type="password" value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} minLength={minClave} required autoComplete="new-password" /></label>
          <button className="btn-primary btn-sm" type="submit">Cambiar contraseña</button>
        </form>

        <form className="editor-grupo" onSubmit={enviar(async () => { await api.patch('/auth/security-question', { pregunta_seguridad: seg.pregunta, respuesta_seguridad: seg.respuesta }); setSeg({ pregunta: '', respuesta: '' }); }, 'Pregunta de seguridad guardada.')}>
          <h5 className="editor-grupo-titulo">Pregunta de seguridad</h5>
          <p className="hint">Sirve para recuperar tu contraseña si la olvidas.</p>
          <label className="campo">Pregunta<input type="text" value={seg.pregunta} onChange={(e) => setSeg({ ...seg, pregunta: e.target.value })} placeholder="Ej. ¿Nombre de mi primera mascota?" required /></label>
          <label className="campo">Respuesta<input type="text" value={seg.respuesta} onChange={(e) => setSeg({ ...seg, respuesta: e.target.value })} required /></label>
          <button className="btn-primary btn-sm" type="submit">Guardar pregunta</button>
        </form>
      </div>
    </Modal>
  );
}
