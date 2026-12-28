import { listTorneos, listTorneosCompletos, getTorneo, saveTorneo, anotarResultado, deleteTorneo } from '../services/torneoService.js';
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

/** Un jugador anota el resultado de un partido suyo o de su grupo. */
export const postResultado = handle(async (req, res) => {
  const { registro, detalle, finalizado } = await anotarResultado(idTexto(req.params.id), req.user.id, req.body || {});
  await auditar(req, 'anotar_resultado', registro.id, `Anotó en «${registro.name}»: ${detalle}`);
  if (finalizado) await auditar(req, 'finalizar', registro.id, `Finalizó el torneo «${registro.name}» al anotar la final`);
  res.json(registro);
});

export const removeTorneo = handle(async (req, res) => {
  const t = await deleteTorneo(idTexto(req.params.id));
  if (!t) throw new HttpError(404, 'Torneo no encontrado');
  await auditar(req, 'eliminar', t.id, `Eliminó el torneo «${t.nombre}»`);
  res.json({ message: 'Torneo eliminado del historial' });
});
