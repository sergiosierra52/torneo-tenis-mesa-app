import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import * as v from '../utils/validators.js';
import {
  USER_SELECT,
  createUser,
  getRoleByName,
  getUserById,
  getUserWithPasswordById,
  getUserSecurityDataByUsername,
  updateUserPassword,
  updateSecurityQuestion,
  normNombre,
  findUsersByFullName,
  usernameExists
} from './userService.js';

// Bloqueo por fallos seguidos: cada vez más largo, porque las claves de jugador son cortas
const MAX_INTENTOS = 3;
// (a los administradores no se les alarga: cualquiera podría dejarlos fuera en pleno torneo)
const bloqueoMs = (intentos, rol) => (rol !== 'usuario' ? 10000 : intentos >= 9 ? 5 * 60000 : intentos >= 6 ? 60000 : 10000);

function crearToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, rol: user.rol?.nombre },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

/*
  El nombre completo identifica al jugador dentro del torneo, así que no puede
  repetirse entre cuentas.
*/
async function exigirNombreLibre(nombreCompleto, exceptoId = null) {
  const iguales = await findUsersByFullName(nombreCompleto);
  if (iguales.some((u) => u.id !== exceptoId)) {
    throw new HttpError(409, 'Ya hay una cuenta con ese nombre. Si es tuya, inicia sesión; si no, agrega tu segundo apellido.');
  }
}

/** Registro simple: solo nombre y contraseña. El usuario y el correo se generan. */
async function datosDesdeNombre(nombreCompleto) {
  const nombre = nombreCompleto.replace(/\s+/g, ' ');
  const base = normNombre(nombre).replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  if (base.length < 3) throw new HttpError(400, 'Escribe tu nombre completo (mínimo 3 letras)');
  // Si alguien ya usa ese nombre como usuario, al entrar por nombre se confundirían las cuentas
  if (await usernameExists(normNombre(nombre))) throw new HttpError(409, 'Ese nombre ya está en uso. Agrega tu apellido.');
  let username = base;
  for (let i = 2; await usernameExists(username); i++) username = `${base}${i}`;
  return { nombre, apellido: '', username, email: `${username}@jugador.local` };
}

/** Busca por usuario y, si no existe, por nombre completo (solo si es único). */
async function resolverUsername(entrada) {
  const directo = entrada.trim().toLowerCase();
  if (await usernameExists(directo)) return directo;
  const iguales = await findUsersByFullName(entrada);
  return iguales.length === 1 ? iguales[0].username : directo;
}

export async function registerUser(entrada) {
  await exigirNombreLibre(`${entrada.nombre} ${entrada.apellido || ''}`);
  const datos = entrada.username ? entrada : { ...entrada, ...(await datosDesdeNombre(entrada.nombre)) };
  const rol = await getRoleByName('usuario');
  if (!rol) throw new HttpError(500, 'No está configurado el rol de usuario');
  // Nadie entra solo por registrarse: el administrador aprueba la cuenta (la activa)
  return createUser({ ...datos, rol_id: rol.id, estado: 'inactivo' });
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
  if (intentos >= MAX_INTENTOS) upd.login_bloqueado_hasta = new Date(Date.now() + bloqueoMs(intentos, user.rol?.nombre)).toISOString();
  await supabaseAdmin.from('usuarios').update(upd).eq('id', user.id);
}

export async function loginUser(username, password) {
  const { data: users, error } = await supabaseAdmin
    .from('usuarios')
    .select(`${USER_SELECT}, password_hash, login_intentos, login_bloqueado_hasta`)
    .eq('username', await resolverUsername(username))
    .limit(1);
  check(error);

  const user = users && users[0];
  if (!user) throw new HttpError(401, 'Usuario o contraseña incorrectos');
  verificarBloqueo(user);

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    await registrarIntentoFallido(user);
    throw new HttpError(401, 'Usuario o contraseña incorrectos');
  }
  if (user.estado !== 'activo') {
    throw new HttpError(403, user.ultimo_acceso ? 'El usuario se encuentra inactivo' : 'Tu cuenta está pendiente: el administrador debe aprobarla para que puedas entrar');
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
  if (upd.nombre !== undefined || upd.apellido !== undefined) {
    const actual = await getUserById(userId);
    const nuevo = `${upd.nombre ?? actual.nombre} ${upd.apellido ?? actual.apellido}`;
    // El nombre decide qué partidos puede anotar: un jugador aprobado no puede tomar el de otro
    if (actual.rol?.nombre === 'usuario' && normNombre(nuevo) !== normNombre(`${actual.nombre} ${actual.apellido}`)) {
      throw new HttpError(403, 'Tu nombre identifica tus partidos. Pide al administrador que lo corrija.');
    }
    await exigirNombreLibre(nuevo, userId);
  }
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

  v.password(newPassword, v.minimoClave(user.rol?.nombre));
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
  const user = await getUserSecurityDataByUsername(await resolverUsername(username));
  if (!user || user.estado !== 'activo' || !user.pregunta_seguridad) {
    // Mismo mensaje para los tres casos: no revela si el usuario existe
    throw new HttpError(404, 'No hay una pregunta de seguridad disponible para ese usuario');
  }
  return { username: user.username, pregunta_seguridad: user.pregunta_seguridad };
}

export async function recoverPasswordBySecurityQuestion(username, respuesta, newPassword) {
  const user = await getUserSecurityDataByUsername(await resolverUsername(username));
  if (!user || user.estado !== 'activo' || !user.pregunta_seguridad || !user.respuesta_seguridad_hash) {
    throw new HttpError(400, 'No se pudo recuperar la contraseña con los datos indicados');
  }
  verificarBloqueo(user);

  const ok = await bcrypt.compare(respuesta.trim().toLowerCase(), user.respuesta_seguridad_hash);
  if (!ok) {
    await registrarIntentoFallido(user);   // frena la adivinanza de respuestas
    throw new HttpError(400, 'La respuesta de seguridad no es correcta');
  }
  const { rol } = await getUserById(user.id);
  v.password(newPassword, v.minimoClave(rol?.nombre));
  return updateUserPassword(user.id, newPassword);
}
