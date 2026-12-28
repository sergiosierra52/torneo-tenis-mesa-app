import {
  getUsers, getUserById, getRoles, getRoleById, createUser, updateUser,
  updateUserPassword, deactivateUser, deleteUserPermanent
} from '../services/userService.js';
import { createAuditLog } from '../services/auditService.js';
import { HttpError, handle } from '../utils/http.js';
import * as v from '../utils/validators.js';

const ESTADOS = ['activo', 'inactivo'];

function auditar(req, accion, id, descripcion) {
  return createAuditLog({ usuario_id: req.user.id, accion, modulo: 'usuarios', registro_id: id, descripcion, ip: req.ip });
}
function noSiMismo(req, id, mensaje) {
  if (Number(id) === req.user.id) throw new HttpError(400, mensaje);
}

export const listRoles = handle(async (req, res) => res.json(await getRoles()));
export const listUsers = handle(async (req, res) => res.json(await getUsers()));

export const getUser = handle(async (req, res) => {
  const user = await getUserById(v.idNumerico(req.params.id));
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  res.json(user);
});

export const addUser = handle(async (req, res) => {
  const b = req.body || {};
  const estado = b.estado === undefined ? 'activo' : b.estado;
  if (!ESTADOS.includes(estado)) throw new HttpError(400, 'Estado inválido');

  const rol_id = v.idNumerico(b.rol_id, 'rol_id');
  const rol = await getRoleById(rol_id);

  const user = await createUser({
    nombre: v.texto(b.nombre, 'nombre'),
    apellido: v.texto(b.apellido, 'apellido'),
    email: v.email(b.email),
    username: v.username(b.username),
    password: v.password(b.password, v.minimoClave(rol?.nombre)),
    rol_id,
    estado
  });
  await auditar(req, 'crear', user.id, `Creó el usuario ${user.username} (${user.rol?.nombre})`);
  res.status(201).json({ message: 'Usuario creado correctamente', user });
});

/** PUT y PATCH comparten lógica: solo se actualizan los campos enviados. */
export const editUser = handle(async (req, res) => {
  const id = v.idNumerico(req.params.id);
  const b = req.body || {};

  if (b.rol_id !== undefined || b.estado !== undefined) {
    noSiMismo(req, id, 'No puedes cambiar tu propio rol ni tu estado');
  }
  if (b.estado !== undefined && !ESTADOS.includes(b.estado)) throw new HttpError(400, 'Estado inválido');

  const actual = await getUserById(id);
  if (!actual) throw new HttpError(404, 'Usuario no encontrado');
  const rol_id = b.rol_id !== undefined ? v.idNumerico(b.rol_id, 'rol_id') : undefined;
  const rolFinal = rol_id === undefined ? actual.rol?.nombre : (await getRoleById(rol_id))?.nombre;
  // La contraseña de un jugador puede ser corta: al volverlo administrador debe estrenar una fuerte
  if (rolFinal === 'administrador' && actual.rol?.nombre !== 'administrador' && b.password === undefined) {
    throw new HttpError(400, 'Para convertirlo en administrador escribe una contraseña nueva de al menos 8 caracteres');
  }

  const user = await updateUser(id, {
    nombre: v.texto(b.nombre, 'nombre', { requerido: false }),
    apellido: v.texto(b.apellido, 'apellido', { requerido: false }),
    email: v.email(b.email, false),
    username: v.username(b.username, false),
    password: b.password !== undefined ? v.password(b.password, v.minimoClave(rolFinal)) : undefined,
    rol_id,
    estado: b.estado
  });
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  await auditar(req, 'editar', id, `Editó el usuario ${user.username}`);
  res.json({ message: 'Usuario actualizado correctamente', user });
});
export const editUserPartial = editUser;

export const changeUserPassword = handle(async (req, res) => {
  const id = v.idNumerico(req.params.id);
  const actual = await getUserById(id);
  if (!actual) throw new HttpError(404, 'Usuario no encontrado');
  const updated = await updateUserPassword(id, v.password((req.body || {}).password, v.minimoClave(actual.rol?.nombre)));
  if (!updated) throw new HttpError(404, 'Usuario no encontrado');
  await auditar(req, 'cambiar_contrasena', id, `Restableció la contraseña de ${updated.username}`);
  res.json({ message: 'Contraseña actualizada correctamente' });
});

export const removeUser = handle(async (req, res) => {
  const id = v.idNumerico(req.params.id);
  noSiMismo(req, id, 'No puedes desactivar tu propia cuenta');
  const user = await deactivateUser(id);
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  await auditar(req, 'desactivar', id, `Desactivó al usuario ${user.username}`);
  res.json({ message: 'Usuario desactivado correctamente' });
});

export const permanentRemoveUser = handle(async (req, res) => {
  const id = v.idNumerico(req.params.id);
  noSiMismo(req, id, 'No puedes eliminar tu propia cuenta');
  const deleted = await deleteUserPermanent(id);
  if (!deleted) throw new HttpError(404, 'Usuario no encontrado');
  await auditar(req, 'eliminar', id, `Eliminó definitivamente al usuario ${deleted.username}`);
  res.json({ message: 'Usuario eliminado definitivamente' });
});
