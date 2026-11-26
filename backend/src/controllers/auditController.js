import { getAuditLogs, getAuditLogById } from '../services/auditService.js';
import { HttpError, handle } from '../utils/http.js';
import { idNumerico } from '../utils/validators.js';

export const listAuditLogs = handle(async (req, res) => {
  const { modulo, usuario_id, limit, offset } = req.query;
  res.json(await getAuditLogs({ modulo, usuario_id: usuario_id ? idNumerico(usuario_id, 'usuario_id') : undefined, limit, offset }));
});

export const getAuditLogDetail = handle(async (req, res) => {
  const log = await getAuditLogById(idNumerico(req.params.id));
  if (!log) throw new HttpError(404, 'Registro de auditoría no encontrado');
  res.json(log);
});
