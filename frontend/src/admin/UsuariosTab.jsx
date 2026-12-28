import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Pencil, KeyRound, Power, Trash2 } from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { fechaHora, correoVisible } from '../lib/util.js';

const VACIO = { nombre: '', apellido: '', email: '', username: '', password: '', rol_id: '' };

/* Gestión de usuarios y roles (solo administrador) */
export default function UsuariosTab() {
  const { user: yo } = useAuth();
  const { toast, confirmar } = useUI();
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(null);        // null | {id?, ...campos}
  const [pw, setPw] = useState(null);            // null | {id, username, password}
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([api.get('/users'), api.get('/users/roles')]);
      setUsuarios(u); setRoles(r);
    } catch (e) { toast(e.message, 'error'); } finally { setCargando(false); }
  }, [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const rolDe = (id) => (roles.find((r) => String(r.id) === String(id)) || {}).nombre;
  const minimo = (rol) => (rol === 'usuario' ? 4 : 8);
  // Al volver administrador a un jugador debe estrenar una contraseña fuerte
  const asciende = !!form?.id && form.rolPrevio !== 'administrador' && rolDe(form.rol_id) === 'administrador';

  const guardar = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        const body = { nombre: form.nombre, apellido: form.apellido, email: form.email, username: form.username };
        if (form.id !== yo.id) body.rol_id = Number(form.rol_id);
        if (asciende) body.password = form.password;
        await api.patch('/users/' + form.id, body);
        toast('Usuario actualizado.', 'ok');
      } else {
        await api.post('/users', { ...form, rol_id: Number(form.rol_id) });
        toast('Usuario creado.', 'ok');
      }
      setForm(null); cargar();
    } catch (err) { toast(err.message, 'error'); }
  };

  const cambiarClave = async (e) => {
    e.preventDefault();
    try { await api.patch(`/users/${pw.id}/password`, { password: pw.password }); toast('Contraseña restablecida.', 'ok'); setPw(null); }
    catch (err) { toast(err.message, 'error'); }
  };

  const alternar = async (u) => {
    try { await api.patch('/users/' + u.id, { estado: u.estado === 'activo' ? 'inactivo' : 'activo' }); toast(u.estado === 'activo' ? 'Usuario desactivado.' : 'Usuario activado.', 'ok'); cargar(); }
    catch (err) { toast(err.message, 'error'); }
  };

  // Se registró solo y nunca ha podido entrar: espera aprobación
  const pendientes = usuarios.filter((u) => u.estado === 'inactivo' && !u.ultimo_acceso);
  const aprobar = async (lista) => {
    try {
      for (const u of lista) await api.patch('/users/' + u.id, { estado: 'activo' });
      toast(lista.length === 1 ? `${lista[0].nombre} ya puede entrar.` : `${lista.length} cuentas aprobadas.`, 'ok');
    } catch (err) { toast(err.message, 'error'); }
    cargar();
  };
  const aprobarTodas = async () => {
    const ok = await confirmar({ titulo: `¿Aprobar ${pendientes.length} cuentas?`, textoOk: 'Aprobar todas', icono: '👥', mensaje: pendientes.map((u) => `${u.nombre} ${u.apellido}`.trim()).join('\n') });
    if (ok) aprobar(pendientes);
  };

  const eliminar = async (u) => {
    const ok = await confirmar({ titulo: `Eliminar a ${u.username}`, textoOk: 'Eliminar definitivamente', peligro: true, mensaje: 'La cuenta se borrará de forma permanente. Si solo quieres impedir su acceso, usa «Desactivar».' });
    if (!ok) return;
    try { await api.del(`/users/${u.id}/permanent`); toast('Usuario eliminado.', 'ok'); cargar(); } catch (err) { toast(err.message, 'error'); }
  };

  const abrirNuevo = () => setForm({ ...VACIO, rol_id: String((roles.find((r) => r.nombre === 'usuario') || roles[0] || {}).id || '') });

  return (
    <div className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
        <h3 className="adm-titulo">Usuarios y roles ({usuarios.length})</h3>
        <button className="btn-primary btn-sm" onClick={abrirNuevo}><UserPlus size={16} /> Nuevo usuario</button>
      </div>
      <p className="hint"><strong>administrador</strong>: control total. <strong>usuario</strong>: jugador; consulta todo y anota los resultados de sus partidos.</p>
      {pendientes.length > 0 && (
        <div className="cuentas-pendientes">
          <div className="cuentas-pendientes-cab"><strong>Cuentas por aprobar ({pendientes.length})</strong>
            {pendientes.length > 1 && <button className="btn-outline btn-sm" onClick={aprobarTodas}>Aprobar todas</button>}</div>
          <p className="hint">Aprueba solo a quienes conozcas: cada cuenta podrá anotar los partidos del jugador que lleve su mismo nombre.</p>
          {pendientes.map((u) => (
            <div className="cuenta-pendiente" key={u.id}><span>{u.nombre} {u.apellido}</span>
              <button className="btn-primary btn-sm" onClick={() => aprobar([u])}>Aprobar</button>
              <button className="btn-outline btn-sm" onClick={() => eliminar(u)}>Rechazar</button></div>
          ))}
        </div>
      )}
      {cargando ? <div className="cargando"><span className="spinner" /> Cargando…</div> : (
        <div className="adm-tabla-usuarios">
          {usuarios.map((u) => (
            <div className={'fila-usuario' + (u.estado === 'inactivo' ? ' estado-inactivo' : '')} key={u.id}>
              <div className="u-nombre">{u.nombre} {u.apellido}<small>@{u.username}{correoVisible(u.email) && ` · ${u.email}`}</small></div>
              <div><span className={`rol-badge ${u.rol?.nombre}`}>{u.rol?.nombre}</span> <small style={{ color: 'rgba(var(--tinta),0.72)', display: 'block', marginTop: '0.25rem' }}>Último acceso: {fechaHora(u.ultimo_acceso)}</small></div>
              <button className="btn-icon" onClick={() => setForm({ id: u.id, nombre: u.nombre, apellido: u.apellido, email: u.email, username: u.username, rol_id: String(u.rol?.id), rolPrevio: u.rol?.nombre, password: '' })} title="Editar" aria-label="Editar"><Pencil size={15} /></button>
              <button className="btn-icon" onClick={() => setPw({ id: u.id, username: u.username, rol: u.rol?.nombre, password: '' })} title="Restablecer contraseña" aria-label="Restablecer contraseña"><KeyRound size={15} /></button>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button className="btn-icon" disabled={u.id === yo.id} onClick={() => alternar(u)} title={u.estado === 'activo' ? 'Desactivar' : 'Activar'} aria-label="Activar o desactivar"><Power size={15} /></button>
                <button className="btn-icon" disabled={u.id === yo.id} onClick={() => eliminar(u)} title="Eliminar" aria-label="Eliminar"><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <Modal onClose={() => setForm(null)} maxWidth="520px" title={form.id ? 'Editar usuario' : 'Nuevo usuario'}>
          <form onSubmit={guardar}>
            <label className="campo">Nombre<input type="text" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required /></label>
            <label className="campo">Apellido<input type="text" value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} required={!form.id} /></label>
            <label className="campo">Correo<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
            <label className="campo">Usuario<input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
            {(!form.id || asciende) && <label className="campo">{asciende ? 'Contraseña nueva' : 'Contraseña'} (mín. {minimo(rolDe(form.rol_id))} caracteres)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={minimo(rolDe(form.rol_id))} required autoComplete="new-password" /></label>}
            <label className="campo">Rol
              <select value={form.rol_id} onChange={(e) => setForm({ ...form, rol_id: e.target.value })} disabled={form.id === yo.id} required>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </label>
            {form.id === yo.id && <p className="hint">No puedes cambiar tu propio rol.</p>}
            <div className="modal-acciones"><button className="btn-primary" type="submit">Guardar</button><button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancelar</button></div>
          </form>
        </Modal>
      )}

      {pw && (
        <Modal onClose={() => setPw(null)} maxWidth="440px" title={`Contraseña de ${pw.username}`}>
          <form onSubmit={cambiarClave}>
            <label className="campo">Nueva contraseña (mín. {minimo(pw.rol)} caracteres)<input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} minLength={minimo(pw.rol)} required autoFocus autoComplete="new-password" /></label>
            <div className="modal-acciones"><button className="btn-primary" type="submit">Restablecer</button><button type="button" className="btn-outline" onClick={() => setPw(null)}>Cancelar</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
