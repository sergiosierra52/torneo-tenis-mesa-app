import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../config/supabase.js';

/*
  Verifica el JWT y además consulta la base: si el usuario fue desactivado
  o cambió de rol, el cambio se aplica de inmediato (no espera a que el
  token expire).
*/
export async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const [type, token] = authHeader.split(' ');

  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Formato de token inválido' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }

  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .select('id, username, estado, rol:roles ( nombre )')
    .eq('id', decoded.id)
    .limit(1);

  if (error) {
    console.error('[verifyToken]', error.message);
    return res.status(500).json({ error: 'No se pudo validar la sesión' });
  }

  const u = data && data[0];
  if (!u || u.estado !== 'activo') {
    return res.status(401).json({ error: 'La sesión ya no es válida' });
  }

  req.user = { id: u.id, username: u.username, rol: u.rol?.nombre };
  next();
}

export async function optionalVerifyToken(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const [type, token] = authHeader.split(' ');
  if (type !== 'Bearer' || !token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { data, error } = await supabaseAdmin
      .from('usuarios')
      .select('id, username, estado, rol:roles ( nombre )')
      .eq('id', decoded.id)
      .limit(1);

    const u = !error && data && data[0];
    if (u && u.estado === 'activo') {
      req.user = { id: u.id, username: u.username, rol: u.rol?.nombre };
    }
  } catch {
    // El acceso público sigue disponible si el token expiró o es inválido.
  }
  next();
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Usuario no autenticado' });
    }
    if (!allowedRoles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permisos para realizar esta acción' });
    }
    next();
  };
}
