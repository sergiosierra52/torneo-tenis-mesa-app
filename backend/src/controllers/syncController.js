import { exportarTodo, importarTodo } from '../services/syncService.js';
import { createAuditLog } from '../services/auditService.js';
import { handle } from '../utils/http.js';

export const exportar = handle(async (req, res) => res.json(await exportarTodo()));

export const importar = handle(async (req, res) => {
  const r = await importarTodo(req.body);
  await createAuditLog({
    usuario_id: req.user.id, accion: 'importar', modulo: 'respaldo',
    descripcion: `Importó respaldo: ${r.categorias} categorías, ${r.jugadores} jugadores, ${r.torneos} torneos`, ip: req.ip
  });
  res.json({ message: 'Respaldo importado correctamente', ...r });
});
