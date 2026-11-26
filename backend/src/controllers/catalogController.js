import {
  listCategorias, createCategoria, updateCategoria, deleteCategoria,
  listJugadores, createJugador, updateJugador, deleteJugador
} from '../services/catalogService.js';
import { createAuditLog } from '../services/auditService.js';
import { HttpError, handle } from '../utils/http.js';
import * as v from '../utils/validators.js';

const auditar = (req, accion, modulo, id, descripcion) =>
  createAuditLog({ usuario_id: req.user.id, accion, modulo, registro_id: id, descripcion, ip: req.ip });

const entero = (valor, campo) => {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `"${campo}" debe ser un entero mayor que 0`);
  return n;
};

/* ───────── Categorías ───────── */
export const getCategorias = handle(async (req, res) => res.json(await listCategorias()));

export const addCategoria = handle(async (req, res) => {
  const b = req.body || {};
  const cat = await createCategoria({
    id: b.id !== undefined ? v.idTexto(b.id) : undefined,
    nombre: v.texto(b.nombre, 'nombre', { max: 80 }),
    orden: b.orden !== undefined ? entero(b.orden, 'orden') : undefined
  });
  await auditar(req, 'crear', 'categorias', cat.id, `Creó la categoría ${cat.nombre}`);
  res.status(201).json(cat);
});

export const editCategoria = handle(async (req, res) => {
  const b = req.body || {};
  const cat = await updateCategoria(v.idTexto(req.params.id), {
    nombre: v.texto(b.nombre, 'nombre', { max: 80, requerido: false }),
    orden: b.orden !== undefined ? entero(b.orden, 'orden') : undefined
  });
  if (!cat) throw new HttpError(404, 'Categoría no encontrada');
  await auditar(req, 'editar', 'categorias', cat.id, `Editó la categoría ${cat.nombre}`);
  res.json(cat);
});

export const removeCategoria = handle(async (req, res) => {
  const cat = await deleteCategoria(v.idTexto(req.params.id));
  if (!cat) throw new HttpError(404, 'Categoría no encontrada');
  await auditar(req, 'eliminar', 'categorias', cat.id, `Eliminó la categoría ${cat.nombre}`);
  res.json({ message: 'Categoría eliminada. Sus jugadores quedaron sin categoría.' });
});

/* ───────── Jugadores ───────── */
export const getJugadores = handle(async (req, res) => {
  const cat = req.query.categoria_id ? v.idTexto(req.query.categoria_id, 'categoria_id') : undefined;
  res.json(await listJugadores({ categoria_id: cat }));
});

export const addJugador = handle(async (req, res) => {
  const b = req.body || {};
  const j = await createJugador({
    id: b.id !== undefined ? v.idTexto(b.id) : undefined,
    nombre: v.texto(b.nombre, 'nombre', { max: 100 }),
    categoria_id: b.categoria_id ? v.idTexto(b.categoria_id, 'categoria_id') : null
  });
  await auditar(req, 'crear', 'jugadores', j.id, `Registró al jugador ${j.nombre}`);
  res.status(201).json(j);
});

export const editJugador = handle(async (req, res) => {
  const b = req.body || {};
  const j = await updateJugador(v.idTexto(req.params.id), {
    nombre: v.texto(b.nombre, 'nombre', { max: 100, requerido: false }),
    categoria_id: b.categoria_id === undefined ? undefined : (b.categoria_id ? v.idTexto(b.categoria_id, 'categoria_id') : null)
  });
  if (!j) throw new HttpError(404, 'Jugador no encontrado');
  await auditar(req, 'editar', 'jugadores', j.id, `Editó al jugador ${j.nombre}`);
  res.json(j);
});

export const removeJugador = handle(async (req, res) => {
  const j = await deleteJugador(v.idTexto(req.params.id));
  if (!j) throw new HttpError(404, 'Jugador no encontrado');
  await auditar(req, 'eliminar', 'jugadores', j.id, `Eliminó al jugador ${j.nombre}`);
  res.json({ message: 'Jugador eliminado' });
});
