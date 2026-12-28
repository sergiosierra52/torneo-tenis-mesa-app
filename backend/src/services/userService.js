import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';

// Campos que se devuelven al cliente (nunca password_hash ni respuesta_seguridad_hash)
export const USER_SELECT = `
  id, nombre, apellido, email, username, estado, ultimo_acceso,
  pregunta_seguridad, created_at, updated_at,
  rol:roles ( id, nombre )
`;

export async function getUsers() {
  const { data, error } = await supabaseAdmin
    .from('usuarios').select(USER_SELECT).order('id', { ascending: true });
  check(error);
  return data;
}

export const normNombre = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

/** Cuentas cuyo nombre completo coincide (sin distinguir tildes ni mayúsculas). */
export async function findUsersByFullName(nombreCompleto) {
  const buscado = normNombre(nombreCompleto);
  const TAM = 1000;
  const iguales = [];
  for (let desde = 0; ; desde += TAM) {
    const { data, error } = await supabaseAdmin
      .from('usuarios').select('id, username, nombre, apellido').order('id').range(desde, desde + TAM - 1);
    check(error);
    iguales.push(...data.filter((u) => normNombre(`${u.nombre} ${u.apellido}`) === buscado));
    if (data.length < TAM) return iguales;
  }
}

export async function usernameExists(username) {
  const { data, error } = await supabaseAdmin.from('usuarios').select('id').eq('username', username).limit(1);
  check(error);
  return data.length > 0;
}

export async function getUserById(id) {
  const { data, error } = await supabaseAdmin
    .from('usuarios').select(USER_SELECT).eq('id', id).limit(1);
  check(error);
  return data[0] || null;
}

export async function getRoles() {
  const { data, error } = await supabaseAdmin
    .from('roles').select('id, nombre, descripcion').order('id');
  check(error);
  return data;
}

export async function getRoleById(id) {
  const { data, error } = await supabaseAdmin
    .from('roles').select('id, nombre').eq('id', id).limit(1);
  check(error);
  return data[0] || null;
}

export async function getRoleByName(nombre) {
  const { data, error } = await supabaseAdmin
    .from('roles').select('id, nombre').eq('nombre', nombre).limit(1);
  check(error);
  return data[0] || null;
}

export async function getUserWithPasswordById(id) {
  const { data, error } = await supabaseAdmin
    .from('usuarios').select('id, username, password_hash, estado, rol:roles ( nombre )').eq('id', id).limit(1);
  check(error);
  return data[0] || null;
}

export async function getUserSecurityDataByUsername(username) {
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .select('id, username, estado, pregunta_seguridad, respuesta_seguridad_hash, login_intentos, login_bloqueado_hasta, rol:roles ( nombre )')
    .eq('username', username).limit(1);
  check(error);
  return data[0] || null;
}

export async function createUser(d) {
  const rol = await getRoleById(d.rol_id);
  if (!rol) throw new HttpError(400, 'El rol indicado no existe');

  const password_hash = await bcrypt.hash(d.password, 10);
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .insert([{
      nombre: d.nombre, apellido: d.apellido, email: d.email, username: d.username,
      password_hash, rol_id: d.rol_id, estado: d.estado || 'activo'
    }])
    .select(USER_SELECT);
  check(error);
  return data[0];
}

export async function updateUser(id, d) {
  const upd = {};
  for (const k of ['nombre', 'apellido', 'email', 'username', 'estado']) {
    if (d[k] !== undefined) upd[k] = d[k];
  }
  if (d.rol_id !== undefined) {
    if (!(await getRoleById(d.rol_id))) throw new HttpError(400, 'El rol indicado no existe');
    upd.rol_id = d.rol_id;
  }
  if (d.password) {
    upd.password_hash = await bcrypt.hash(d.password, 10);
    upd.login_intentos = 0;
    upd.login_bloqueado_hasta = null;
  }
  if (Object.keys(upd).length === 0) throw new HttpError(400, 'No hay datos para actualizar');
  upd.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('usuarios').update(upd).eq('id', id).select(USER_SELECT);
  check(error);
  return data[0] || null;
}

export async function updateUserPassword(id, newPassword) {
  const password_hash = await bcrypt.hash(newPassword, 10);
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .update({ password_hash, login_intentos: 0, login_bloqueado_hasta: null, updated_at: new Date().toISOString() })
    .eq('id', id).select('id, username');
  check(error);
  return data[0] || null;
}

/** Baja lógica: el usuario queda inactivo y ya no puede iniciar sesión. */
export async function deactivateUser(id) {
  return updateUser(id, { estado: 'inactivo' });
}

/** Baja física. La base impide borrar al último administrador activo. */
export async function deleteUserPermanent(id) {
  const { data, error } = await supabaseAdmin
    .from('usuarios').delete().eq('id', id).select('id, username');
  check(error);
  return data[0] || null;
}

export async function updateSecurityQuestion(id, pregunta, respuesta) {
  const respuesta_seguridad_hash = await bcrypt.hash(respuesta.trim().toLowerCase(), 10);
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .update({ pregunta_seguridad: pregunta, respuesta_seguridad_hash, updated_at: new Date().toISOString() })
    .eq('id', id).select('id, username, pregunta_seguridad');
  check(error);
  return data[0] || null;
}
