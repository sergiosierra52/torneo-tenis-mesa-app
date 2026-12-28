import {
  loginUser, registerUser, getMe, updateOwnProfile, changeOwnPassword,
  recoverPasswordBySecurityQuestion, setOwnSecurityQuestion,
  getSecurityQuestionByUsername, getMySecurityQuestion
} from '../services/authService.js';
import { createAuditLog } from '../services/auditService.js';
import { HttpError, handle } from '../utils/http.js';
import * as v from '../utils/validators.js';

export const login = handle(async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw new HttpError(400, 'Usuario y contraseña son obligatorios');

  const result = await loginUser(String(username), String(password));

  await createAuditLog({
    usuario_id: result.user.id, accion: 'iniciar_sesion', modulo: 'autenticacion',
    registro_id: result.user.id, descripcion: `El usuario ${result.user.username} inició sesión`, ip: req.ip
  });

  res.json({ message: 'Inicio de sesión exitoso', token: result.token, user: result.user });
});

export const register = handle(async (req, res) => {
  const body = req.body || {};
  const nombre = v.texto(body.nombre, 'nombre', { max: 100 });
  const password = v.password(body.password, v.MIN_PASSWORD_USUARIO);
  // Basta con nombre y contraseña; el registro completo se sigue aceptando
  const user = await registerUser(body.username || body.email ? {
    nombre, password,
    apellido: v.texto(body.apellido, 'apellido', { max: 100 }),
    email: v.email(body.email),
    username: v.username(body.username)
  } : { nombre, password });
  await createAuditLog({ usuario_id: user.id, accion: 'registrarse', modulo: 'autenticacion', registro_id: user.id, descripcion: `Solicitó una cuenta: ${user.nombre} ${user.apellido}`.trim(), ip: req.ip });
  res.status(201).json({ pendiente: true, message: 'Cuenta creada. El administrador debe aprobarla para que puedas entrar.' });
});

/** Devuelve los datos del usuario del token (útil para restaurar la sesión al recargar). */
export const me = handle(async (req, res) => {
  const user = await getMe(req.user.id);
  res.json({ user });
});

export const updateMyProfile = handle(async (req, res) => {
  const prohibidos = ['rol_id', 'estado', 'password', 'password_hash'];
  if (prohibidos.some(f => Object.prototype.hasOwnProperty.call(req.body || {}, f))) {
    throw new HttpError(403, 'No puedes modificar tu rol, estado ni contraseña desde el perfil');
  }
  const b = req.body || {};
  const user = await updateOwnProfile(req.user.id, {
    nombre: v.texto(b.nombre, 'nombre', { requerido: false }),
    apellido: v.texto(b.apellido, 'apellido', { requerido: false }),
    email: v.email(b.email, false),
    username: v.username(b.username, false)
  });
  await createAuditLog({ usuario_id: req.user.id, accion: 'editar_perfil', modulo: 'autenticacion', registro_id: req.user.id, descripcion: 'Actualizó su perfil', ip: req.ip });
  res.json({ message: 'Perfil actualizado correctamente', user });
});

export const changeMyPassword = handle(async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password) throw new HttpError(400, 'La contraseña actual y la nueva son obligatorias');
  await changeOwnPassword(req.user.id, String(current_password), String(new_password));
  await createAuditLog({ usuario_id: req.user.id, accion: 'cambiar_contrasena', modulo: 'autenticacion', registro_id: req.user.id, descripcion: 'Cambió su contraseña', ip: req.ip });
  res.json({ message: 'Contraseña actualizada correctamente' });
});

export const getMySecurityQuestionController = handle(async (req, res) => {
  res.json(await getMySecurityQuestion(req.user.id));
});

export const setSecurityQuestion = handle(async (req, res) => {
  const { pregunta_seguridad, respuesta_seguridad } = req.body || {};
  const pregunta = v.texto(pregunta_seguridad, 'pregunta_seguridad', { max: 200 });
  const respuesta = v.texto(respuesta_seguridad, 'respuesta_seguridad', { max: 100 });
  await setOwnSecurityQuestion(req.user.id, pregunta, respuesta);
  await createAuditLog({ usuario_id: req.user.id, accion: 'configurar_pregunta_seguridad', modulo: 'autenticacion', registro_id: req.user.id, descripcion: 'Configuró su pregunta de seguridad', ip: req.ip });
  res.json({ message: 'Pregunta de seguridad guardada correctamente' });
});

export const getSecurityQuestion = handle(async (req, res) => {
  const username = v.texto((req.body || {}).username, 'username', { max: 120 });
  res.json(await getSecurityQuestionByUsername(username));
});

export const forgotPassword = handle(async (req, res) => {
  const { username, respuesta_seguridad, new_password } = req.body || {};
  const u = v.texto(username, 'username', { max: 120 });
  const r = v.texto(respuesta_seguridad, 'respuesta_seguridad', { max: 100 });
  const user = await recoverPasswordBySecurityQuestion(u, r, String(new_password || ''));
  await createAuditLog({ usuario_id: user.id, accion: 'recuperar_contrasena', modulo: 'autenticacion', registro_id: user.id, descripcion: `El usuario ${user.username} recuperó su contraseña`, ip: req.ip });
  res.json({ message: 'Contraseña restablecida correctamente' });
});
