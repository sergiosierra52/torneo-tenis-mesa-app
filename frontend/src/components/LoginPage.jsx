import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import ConvocatoriasPublicas from './ConvocatoriasPublicas.jsx';

/* Inicio de sesión + recuperación de contraseña con pregunta de seguridad */
export default function LoginPage() {
  const { login, registrar, aviso } = useAuth();
  const [modo, setModo] = useState('login');          // login | pregunta | respuesta
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [registro, setRegistro] = useState({ nombre: '', apellido: '', email: '', username: '', password: '' });
  const [pregunta, setPregunta] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setError(''); setOk(''); setBusy(true);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const entrar = (e) => { e.preventDefault(); run(() => login(username.trim(), password)); };
  const crearCuenta = (e) => {
    e.preventDefault();
    run(() => registrar({ ...registro, email: registro.email.trim(), username: registro.username.trim() }));
  };
  const pedirPregunta = (e) => {
    e.preventDefault();
    run(async () => { const r = await api.post('/auth/security-question', { username: username.trim() }); setPregunta(r.pregunta_seguridad); setModo('respuesta'); });
  };
  const recuperar = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post('/auth/forgot-password', { username: username.trim(), respuesta_seguridad: respuesta, new_password: nueva });
      setOk('Contraseña restablecida. Ya puedes iniciar sesión.');
      setModo('login'); setPassword(''); setRespuesta(''); setNueva('');
    });
  };

  return (
    <div className="login-wrap">
      <div className="login-composition">
      <div className="login-card panel">
        <div className="login-logo">🏓</div>
        <p className="section-eyebrow" style={{ justifyContent: 'center', display: 'flex' }}>Gestor de Competición</p>
        <h1 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: '2.1rem', color: '#fff', textAlign: 'center', margin: '0.3rem 0 1.2rem' }}>Torneo de Tenis de Mesa</h1>

        {aviso && <div className="aviso aviso-info"><div className="aviso-icono">ℹ️</div><div className="aviso-texto"><div className="aviso-cuerpo">{aviso}</div></div></div>}
        {ok && <div className="aviso aviso-info"><div className="aviso-icono">✅</div><div className="aviso-texto"><div className="aviso-cuerpo">{ok}</div></div></div>}
        {error && <div className="aviso aviso-warn" role="alert"><div className="aviso-icono">⚠️</div><div className="aviso-texto"><div className="aviso-cuerpo">{error}</div></div></div>}

        {modo === 'login' && (
          <form onSubmit={entrar}>
            <label className="campo">Usuario<input type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required /></label>
            <label className="campo">Contraseña<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.85rem' }} disabled={busy}>{busy ? 'Entrando…' : 'Iniciar sesión'}</button>
            <p style={{ textAlign: 'center', marginTop: '1rem' }}><button type="button" className="link-btn" onClick={() => { setModo('pregunta'); setError(''); setOk(''); }}>¿Olvidaste tu contraseña?</button></p>
            <p style={{ textAlign: 'center', marginTop: '0.75rem' }}>¿No tienes cuenta? <button type="button" className="link-btn" onClick={() => { setModo('registro'); setError(''); setOk(''); }}>Regístrate</button></p>
          </form>
        )}

        {modo === 'registro' && (
          <form onSubmit={crearCuenta}>
            <label className="campo">Nombre<input type="text" value={registro.nombre} onChange={(e) => setRegistro({ ...registro, nombre: e.target.value })} required autoComplete="given-name" /></label>
            <label className="campo">Apellido<input type="text" value={registro.apellido} onChange={(e) => setRegistro({ ...registro, apellido: e.target.value })} required autoComplete="family-name" /></label>
            <label className="campo">Correo<input type="email" value={registro.email} onChange={(e) => setRegistro({ ...registro, email: e.target.value })} required autoComplete="email" /></label>
            <label className="campo">Usuario<input type="text" value={registro.username} onChange={(e) => setRegistro({ ...registro, username: e.target.value })} minLength={3} maxLength={40} required autoComplete="username" /></label>
            <label className="campo">Contraseña (mín. 8 caracteres)<input type="password" value={registro.password} onChange={(e) => setRegistro({ ...registro, password: e.target.value })} minLength={8} required autoComplete="new-password" /></label>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta'}</button>
            <p style={{ textAlign: 'center', marginTop: '1rem' }}><button type="button" className="link-btn" onClick={() => { setModo('login'); setError(''); }}>Volver al inicio de sesión</button></p>
          </form>
        )}

        {modo === 'pregunta' && (
          <form onSubmit={pedirPregunta}>
            <p className="hint">Escribe tu usuario y te mostraremos tu pregunta de seguridad.</p>
            <label className="campo">Usuario<input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus /></label>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={busy}>Continuar</button>
            <p style={{ textAlign: 'center', marginTop: '1rem' }}><button type="button" className="link-btn" onClick={() => { setModo('login'); setError(''); }}>Volver al inicio de sesión</button></p>
          </form>
        )}

        {modo === 'respuesta' && (
          <form onSubmit={recuperar}>
            <p className="hint"><strong>Pregunta de seguridad:</strong> {pregunta}</p>
            <label className="campo">Tu respuesta<input type="text" value={respuesta} onChange={(e) => setRespuesta(e.target.value)} required autoFocus /></label>
            <label className="campo">Nueva contraseña (mín. 8 caracteres)<input type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} minLength={8} required autoComplete="new-password" /></label>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={busy}>Restablecer contraseña</button>
            <p style={{ textAlign: 'center', marginTop: '1rem' }}><button type="button" className="link-btn" onClick={() => { setModo('login'); setError(''); }}>Cancelar</button></p>
          </form>
        )}
      </div>
      <ConvocatoriasPublicas />
      </div>
    </div>
  );
}
