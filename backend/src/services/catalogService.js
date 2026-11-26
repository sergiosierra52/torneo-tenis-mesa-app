import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import { nuevoId } from '../utils/validators.js';

/* ───────── Categorías ───────── */
export async function listCategorias() {
  const { data, error } = await supabaseAdmin
    .from('categorias').select('*').order('orden', { ascending: true });
  check(error);
  return data;
}

export async function createCategoria({ id, nombre, orden }) {
  let ord = orden;
  if (ord === undefined) {
    const { data } = await supabaseAdmin.from('categorias').select('orden').order('orden', { ascending: false }).limit(1);
    ord = (data && data[0] ? data[0].orden : 0) + 1;
  }
  const { data, error } = await supabaseAdmin
    .from('categorias').insert([{ id: id || nuevoId('c'), nombre, orden: ord }]).select('*');
  check(error);
  return data[0];
}

export async function updateCategoria(id, d) {
  const upd = {};
  if (d.nombre !== undefined) upd.nombre = d.nombre;
  if (d.orden !== undefined) upd.orden = d.orden;
  if (!Object.keys(upd).length) throw new HttpError(400, 'No hay datos para actualizar');
  const { data, error } = await supabaseAdmin.from('categorias').update(upd).eq('id', id).select('*');
  check(error);
  return data[0] || null;
}

export async function deleteCategoria(id) {
  // Los jugadores de esta categoría quedan "sin categoría" (ON DELETE SET NULL)
  const { data, error } = await supabaseAdmin.from('categorias').delete().eq('id', id).select('id, nombre');
  check(error);
  return data[0] || null;
}

/* ───────── Jugadores ───────── */
export async function listJugadores({ categoria_id } = {}) {
  let q = supabaseAdmin.from('jugadores').select('*').order('nombre', { ascending: true });
  if (categoria_id) q = q.eq('categoria_id', categoria_id);
  const { data, error } = await q;
  check(error);
  return data;
}

export async function createJugador({ id, nombre, categoria_id }) {
  const { data, error } = await supabaseAdmin
    .from('jugadores').insert([{ id: id || nuevoId('j'), nombre, categoria_id: categoria_id || null }]).select('*');
  check(error);
  return data[0];
}

export async function updateJugador(id, d) {
  const upd = {};
  if (d.nombre !== undefined) upd.nombre = d.nombre;
  if (d.categoria_id !== undefined) upd.categoria_id = d.categoria_id || null;
  if (!Object.keys(upd).length) throw new HttpError(400, 'No hay datos para actualizar');
  const { data, error } = await supabaseAdmin.from('jugadores').update(upd).eq('id', id).select('*');
  check(error);
  return data[0] || null;
}

export async function deleteJugador(id) {
  const { data, error } = await supabaseAdmin.from('jugadores').delete().eq('id', id).select('id, nombre');
  check(error);
  return data[0] || null;
}
