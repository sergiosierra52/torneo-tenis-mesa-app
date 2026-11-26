import { listTorneos, listTorneosCompletos, getTorneo, saveTorneo, deleteTorneo } from '../services/torneoService.js';
import { createAuditLog } from '../services/auditService.js';
import { HttpError, handle } from '../utils/http.js';
import { idTexto } from '../utils/validators.js';

const auditar = (req, accion, id, descripcion) =>
  createAuditLog({ usuario_id: req.user.id, accion, modulo: 'torneos', registro_id: id, descripcion, ip: req.ip });

export const getTorneos = handle(async (req, res) => res.json(await listTorneos()));

export const getTorneosCompletos = handle(async (req, res) => res.json(await listTorneosCompletos()));

export const getTorneoDetalle = handle(async (req, res) => {
  const t = await getTorneo(idTexto(req.params.id));
  if (!t) throw new HttpError(404, 'Torneo no encontrado');
  res.json(t);
});

/**
 * Guarda el torneo tal como lo produce la app (se llama al sortear y tras cada
 * resultado). Solo audita la creación y el cierre, para no llenar la bitácora.
 */
export const putTorneo = handle(async (req, res) => {
  const rec = req.body || {};
  if (rec.id !== req.params.id) throw new HttpError(400, 'El id del cuerpo no coincide con el de la URL');
  const { registro, creado, finalizadoAhora } = await saveTorneo(rec, req.user.id);

  if (creado) await auditar(req, 'crear', registro.id, `Inició el torneo «${registro.name}»`);
  if (finalizadoAhora) await auditar(req, 'finalizar', registro.id, `Finalizó el torneo «${registro.name}»`);

  res.status(creado ? 201 : 200).json(registro);
});

export const removeTorneo = handle(async (req, res) => {
  const t = await deleteTorneo(idTexto(req.params.id));
  if (!t) throw new HttpError(404, 'Torneo no encontrado');
  await auditar(req, 'eliminar', t.id, `Eliminó el torneo «${t.nombre}»`);
  res.json({ message: 'Torneo eliminado del historial' });
});
