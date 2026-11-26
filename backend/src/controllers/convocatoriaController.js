import {
  listPublicas, listAdmin, createConvocatoria, publicarConvocatoria,
  inscribirse, listInscritos
} from '../services/convocatoriaService.js';
import { createAuditLog } from '../services/auditService.js';
import { handle } from '../utils/http.js';

export const getPublicas = handle(async (req, res) => res.json(await listPublicas(req.user?.id)));
export const getAdmin = handle(async (_req, res) => res.json(await listAdmin()));

export const postConvocatoria = handle(async (req, res) => {
  const convocatoria = await createConvocatoria(req.body || {}, req.user.id);
  await createAuditLog({ usuario_id: req.user.id, accion: 'crear', modulo: 'convocatorias', registro_id: convocatoria.id, descripcion: `Creó la convocatoria «${convocatoria.nombre}»`, ip: req.ip });
  res.status(201).json(convocatoria);
});

export const patchPublicacion = handle(async (req, res) => {
  const convocatoria = await publicarConvocatoria(req.params.id, Boolean((req.body || {}).publicada));
  await createAuditLog({ usuario_id: req.user.id, accion: convocatoria.publicada ? 'publicar' : 'ocultar', modulo: 'convocatorias', registro_id: convocatoria.id, descripcion: `${convocatoria.publicada ? 'Publicó' : 'Ocultó'} la convocatoria «${convocatoria.nombre}»`, ip: req.ip });
  res.json(convocatoria);
});

export const postInscripcion = handle(async (req, res) => {
  res.status(201).json(await inscribirse(req.params.id, req.user.id));
});

export const getInscritos = handle(async (req, res) => res.json(await listInscritos(req.params.id)));