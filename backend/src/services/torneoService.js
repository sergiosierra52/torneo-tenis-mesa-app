import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import { texto, idTexto } from '../utils/validators.js';

const RESUMEN = 'id, nombre, estado, campeon_id, subcampeon_id, finished_at, created_at, updated_at';

/*
  El cliente (la app del torneo) envía y recibe el MISMO documento que guarda
  en IndexedDB: { id, name, status, championId, runnerUpId, createdAt,
  finishedAt, config, playersSnapshot, groups, bracket, manualEdits, drawInfo }.
  Aquí se reparte entre columnas (para consultar rápido) y el JSON "datos".
*/
function esFechaValida(v) { return v && !Number.isNaN(Date.parse(v)); }

export function registroAFila(rec) {
  if (!rec || typeof rec !== 'object') throw new HttpError(400, 'El torneo enviado no es válido');
  if (!['en_curso', 'finalizado'].includes(rec.status)) {
    throw new HttpError(400, 'El estado del torneo debe ser "en_curso" o "finalizado"');
  }
  if (!Array.isArray(rec.groups) || !Array.isArray(rec.playersSnapshot)) {
    throw new HttpError(400, 'El torneo debe incluir "groups" y "playersSnapshot"');
  }
  const fila = {
    id: idTexto(rec.id),
    nombre: texto(rec.name, 'name', { max: 160 }),
    estado: rec.status,
    campeon_id: rec.championId || null,
    subcampeon_id: rec.runnerUpId || null,
    finished_at: esFechaValida(rec.finishedAt) ? rec.finishedAt : null,
    datos: rec
  };
  if (esFechaValida(rec.createdAt)) fila.created_at = rec.createdAt;
  return fila;
}

export function filaARegistro(fila) {
  return {
    ...fila.datos,
    id: fila.id,
    name: fila.nombre,
    status: fila.estado,
    championId: fila.campeon_id,
    runnerUpId: fila.subcampeon_id,
    finishedAt: fila.finished_at,
    createdAt: fila.created_at
  };
}

export async function listTorneos() {
  const { data, error } = await supabaseAdmin
    .from('torneos').select(RESUMEN).order('created_at', { ascending: false });
  check(error);
  return data;
}

/** Todos los torneos completos en una sola llamada (la app los usa para historial y anti-repetición). */
export async function listTorneosCompletos() {
  const { data, error } = await supabaseAdmin
    .from('torneos').select('*').order('created_at', { ascending: false });
  check(error);
  return data.map(filaARegistro);
}

export async function getTorneo(id) {
  const { data, error } = await supabaseAdmin.from('torneos').select('*').eq('id', id).limit(1);
  check(error);
  return data[0] ? filaARegistro(data[0]) : null;
}

/** Crea o actualiza (upsert). Devuelve { registro, creado, finalizadoAhora }. */
export async function saveTorneo(rec, userId) {
  const fila = registroAFila(rec);

  const { data: previo, error: e1 } = await supabaseAdmin
    .from('torneos').select('id, estado').eq('id', fila.id).limit(1);
  check(e1);

  if (previo[0]) {
    const { data, error } = await supabaseAdmin.from('torneos').update(fila).eq('id', fila.id).select('*');
    check(error);
    return {
      registro: filaARegistro(data[0]), creado: false,
      finalizadoAhora: previo[0].estado !== 'finalizado' && fila.estado === 'finalizado'
    };
  }

  const { data, error } = await supabaseAdmin
    .from('torneos').insert([{ ...fila, creado_por: userId }]).select('*');
  check(error);
  return { registro: filaARegistro(data[0]), creado: true, finalizadoAhora: fila.estado === 'finalizado' };
}

export async function deleteTorneo(id) {
  const { data, error } = await supabaseAdmin.from('torneos').delete().eq('id', id).select('id, nombre');
  check(error);
  return data[0] || null;
}
