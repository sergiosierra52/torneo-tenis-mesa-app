/*
  Utilidades HTTP: errores con código de estado y manejador común
  para que los controladores no repitan try/catch.
*/
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Convierte un error de Supabase/PostgreSQL en un HttpError entendible. */
export function dbError(error) {
  if (!error) return null;
  if (error instanceof HttpError) return error;

  if (error.code === 'PGRST205') {
    return new HttpError(503, 'Falta una tabla en Supabase. Ejecuta database/migracion_convocatorias.sql en SQL Editor y vuelve a cargar la app.');
  }
  if (error.code === 'PGRST202') {
    return new HttpError(503, 'Falta aplicar el límite de cupo en Supabase. Ejecuta database/migracion_cupo_convocatorias.sql en SQL Editor.');
  }

  // 23505 = valor duplicado (usuario, correo, nombre repetido)
  if (error.code === '23505') {
    const d = `${error.message} ${error.details || ''}`;
    if (/username/.test(d)) return new HttpError(409, 'El nombre de usuario ya está registrado');
    if (/email/.test(d)) return new HttpError(409, 'El correo ya está registrado');
    return new HttpError(409, 'Ya existe un registro con esos datos');
  }
  // 23503 = referencia inexistente (rol, categoría)
  if (error.code === '23503') return new HttpError(400, 'Referencia inválida: el registro relacionado no existe');
  // P0001 = regla de la base (p. ej. "Debe existir al menos un administrador activo")
  if (error.code === 'P0001') return new HttpError(409, error.message);

  console.error('[DB]', error.code, error.message);
  return new HttpError(500, 'Error interno al acceder a la base de datos');
}

/** Lanza si la respuesta de Supabase trae error. */
export function check(error) {
  if (error) throw dbError(error);
}

/** Envuelve un controlador async y responde con el error adecuado. */
export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    const e = err instanceof HttpError ? err : dbError(err);
    res.status(e.status || 500).json({ error: e.message });
  }
};
