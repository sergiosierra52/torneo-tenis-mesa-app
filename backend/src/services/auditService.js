import { supabaseAdmin } from '../config/supabase.js';
import { check } from '../utils/http.js';

const SELECT = `
  id, accion, modulo, registro_id, descripcion, ip, created_at,
  usuario:usuarios ( id, nombre, apellido, username, rol:roles ( id, nombre ) )
`;

/** Registra una acción. Nunca interrumpe la operación principal si falla. */
export async function createAuditLog({
  usuario_id = null, accion, modulo, registro_id = null, descripcion = '', ip = null
}) {
  const { data, error } = await supabaseAdmin
    .from('bitacora_auditoria')
    .insert([{
      usuario_id, accion, modulo,
      registro_id: registro_id === null ? null : String(registro_id),
      descripcion, ip
    }])
    .select('id');

  if (error) {
    console.error('Error registrando auditoría:', error.message);
    return null;
  }
  return data[0];
}

/** Lista paginada. Filtros opcionales: modulo, usuario_id. */
export async function getAuditLogs({ modulo, usuario_id, limit = 100, offset = 0 } = {}) {
  const lim = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
  const off = Math.max(parseInt(offset, 10) || 0, 0);

  let query = supabaseAdmin.from('bitacora_auditoria').select(SELECT)
    .order('created_at', { ascending: false })
    .range(off, off + lim - 1);

  if (modulo) query = query.eq('modulo', modulo);
  if (usuario_id) query = query.eq('usuario_id', usuario_id);

  const { data, error } = await query;
  check(error);
  return data;
}

export async function getAuditLogById(id) {
  const { data, error } = await supabaseAdmin
    .from('bitacora_auditoria').select(SELECT).eq('id', id).limit(1);
  check(error);
  return data[0] || null;
}
