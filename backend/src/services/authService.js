import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import {
  USER_SELECT,
  createUser,
  getRoleByName,
  getUserById,
  getUserWithPasswordById,
  getUserSecurityDataByUsername,
  updateUserPassword,
  updateSecurityQuestion
} from './userService.js';

const MAX_INTENTOS = 3;
const BLOQUEO_MS = 10000;   // 10 segundos, como en tu guía (paso 22.1)

function crearToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, rol: user.rol?.nombre },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

export async function registerUser(datos) {
  const rol = await getRoleByName('usuario');
  if (!rol) throw new HttpError(500, 'No está configurado el rol de usuario');
  const user = await createUser({ ...datos, rol_id: rol.id });
  return { token: crearToken(user), user };
}

function verificarBloqueo(user) {
  if (!user.login_bloqueado_hasta) return;
  const bloqueo = new Date(user.login_bloqueado_hasta);
  const ahora = new Date();
  if (bloqueo > ahora) {
    const s = Math.ceil((bloqueo - ahora) / 1000);
    throw new HttpError(429, `Cuenta bloqueada temporalmente. Intenta en ${s} segundos`);
  }
}

/** Suma un intento fallido y bloquea al llegar al máximo. */
async function registrarIntentoFallido(user) {
  const intentos = (user.login_intentos || 0) + 1;
  const upd = { login_intentos: intentos };
  if (intentos >= MAX_INTENTOS) {
    upd.login_bloqueado_hasta = new Date(Date.now() + BLOQUEO_MS).toISOString();
    upd.login_intentos = 0;
  }
  await supabaseAdmin.from('usuarios').update(upd).eq('id', user.id);
}

export async function loginUser(username, password) {
  const { data: users, error } = await supabaseAdmin
    .from('usuarios')
    .select(`${USER_SELECT}, password_hash, login_intentos, login_bloqueado_hasta`)
    .eq('username', username.trim().toLowerCase())
    .limit(1);
  check(error);

  const user = users && users[0];
  if (!user) throw new HttpError(401, 'Usuario o contraseña incorrectos');
  if (user.estado !== 'activo') throw new HttpError(403, 'El usuario se encuentra inactivo');

  verificarBloqueo(user);

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    await registrarIntentoFallido(user);
    throw new HttpError(401, 'Usuario o contraseña incorrectos');
  }

  await supabaseAdmin.from('usuarios').update({
    login_intentos: 0, login_bloqueado_hasta: null, ultimo_acceso: new Date().toISOString()
  }).eq('id', user.id);

  const token = crearToken(user);

  return {
    token,
    user: {
      id: user.id, nombre: user.nombre, apellido: user.apellido,
      email: user.email, username: user.username, rol: user.rol?.nombre
    }
  };
}

export async function getMe(userId) {
  return getUserById(userId);
}

export async function updateOwnProfile(userId, p) {
  const upd = {};
  if (p.nombre !== undefined) upd.nombre = p.nombre;
  if (p.apellido !== undefined) upd.apellido = p.apellido;
  if (p.email !== undefined) upd.email = p.email;
  if (p.username !== undefined) upd.username = p.username;
  if (Object.keys(upd).length === 0) throw new HttpError(400, 'No hay datos para actualizar');
  upd.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('usuarios').update(upd).eq('id', userId).select(USER_SELECT);
  check(error);   // correo/usuario duplicados los traduce la base (409)
  return data[0] || null;
}

export async function changeOwnPassword(userId, currentPassword, newPassword) {
  const user = await getUserWithPasswordById(userId);
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  if (user.estado !== 'activo') throw new HttpError(403, 'El usuario se encuentra inactivo');

  const ok = await bcrypt.compare(currentPassword, user.password_hash);
  if (!ok) throw new HttpError(400, 'La contraseña actual no es correcta');

  return updateUserPassword(userId, newPassword);
}

export async function setOwnSecurityQuestion(userId, pregunta, respuesta) {
  return updateSecurityQuestion(userId, pregunta, respuesta);
}

export async function getMySecurityQuestion(userId) {
  const { data, error } = await supabaseAdmin
    .from('usuarios').select('id, username, pregunta_seguridad').eq('id', userId).limit(1);
  check(error);
  return data[0] || null;
}

export async function getSecurityQuestionByUsername(username) {
  const user = await getUserSecurityDataByUsername(username.trim().toLowerCase());
  if (!user || user.estado !== 'activo' || !user.pregunta_seguridad) {
    // Mismo mensaje para los tres casos: no revela si el usuario existe
    throw new HttpError(404, 'No hay una pregunta de seguridad disponible para ese usuario');
  }
  return { username: user.username, pregunta_seguridad: user.pregunta_seguridad };
}

export async function recoverPasswordBySecurityQuestion(username, respuesta, newPassword) {
  const user = await getUserSecurityDataByUsername(username.trim().toLowerCase());
  if (!user || user.estado !== 'activo' || !user.pregunta_seguridad || !user.respuesta_seguridad_hash) {
    throw new HttpError(400, 'No se pudo recuperar la contraseña con los datos indicados');
  }
  verificarBloqueo(user);

  const ok = await bcrypt.compare(respuesta.trim().toLowerCase(), user.respuesta_seguridad_hash);
  if (!ok) {
    await registrarIntentoFallido(user);   // frena la adivinanza de respuestas
    throw new HttpError(400, 'La respuesta de seguridad no es correcta');
  }
  return updateUserPassword(user.id, newPassword);
}
