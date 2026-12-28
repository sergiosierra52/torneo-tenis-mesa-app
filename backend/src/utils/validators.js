import { HttpError } from './http.js';

export const MIN_PASSWORD = 8;          // administradores
export const MIN_PASSWORD_USUARIO = 4;  // jugadores (rol usuario)

export function texto(valor, campo, { max = 120, requerido = true } = {}) {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    if (requerido) throw new HttpError(400, `El campo "${campo}" es obligatorio`);
    return undefined;
  }
  const limpio = String(valor).trim();
  if (limpio.length > max) throw new HttpError(400, `El campo "${campo}" supera ${max} caracteres`);
  return limpio;
}

export function email(valor, requerido = true) {
  const v = texto(valor, 'email', { max: 160, requerido });
  if (v === undefined) return undefined;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new HttpError(400, 'El correo no tiene un formato válido');
  return v.toLowerCase();
}

export function username(valor, requerido = true) {
  const v = texto(valor, 'username', { max: 40, requerido });
  if (v === undefined) return undefined;
  if (!/^[A-Za-z0-9._-]{3,40}$/.test(v)) {
    throw new HttpError(400, 'El usuario debe tener 3-40 caracteres (letras, números, punto, guion o guion bajo)');
  }
  return v.toLowerCase();   // siempre en minúsculas: "Admin" y "admin" son el mismo usuario
}

/** Los jugadores pueden usar una contraseña corta; los administradores no. */
export const minimoClave = (rol) => (rol === 'usuario' ? MIN_PASSWORD_USUARIO : MIN_PASSWORD);

export function password(valor, min = MIN_PASSWORD) {
  if (typeof valor !== 'string' || valor.length < min) {
    throw new HttpError(400, `La contraseña debe tener al menos ${min} caracteres`);
  }
  if (valor.length > 100) throw new HttpError(400, 'La contraseña es demasiado larga');
  return valor;
}

export function idNumerico(valor, campo = 'id') {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `"${campo}" inválido`);
  return n;
}

/** Ids de texto que genera la app del torneo (ej. j_ab12cd3). */
export function idTexto(valor, campo = 'id') {
  if (typeof valor !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(valor)) {
    throw new HttpError(400, `"${campo}" inválido`);
  }
  return valor;
}

export function nuevoId(prefijo) {
  return prefijo + '_' + Math.random().toString(36).slice(2, 9);
}
