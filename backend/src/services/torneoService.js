import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import { texto, idTexto } from '../utils/validators.js';
import { getUserById } from './userService.js';
// Mismo motor que usa la app: las reglas del torneo viven en un solo lugar
import * as E from '../../../frontend/src/lib/engine.js';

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
  const { updatedAt, ...datos } = rec;   // la versión vive en la columna updated_at
  const fila = {
    id: idTexto(rec.id),
    nombre: texto(rec.name, 'name', { max: 160 }),
    estado: rec.status,
    campeon_id: rec.championId || null,
    subcampeon_id: rec.runnerUpId || null,
    finished_at: esFechaValida(rec.finishedAt) ? rec.finishedAt : null,
    datos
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
    createdAt: fila.created_at,
    updatedAt: fila.updated_at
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

const CONFLICTO = 'El torneo cambió en el servidor. Recarga la página para ver los últimos resultados.';

/** Actualiza solo si nadie guardó después de `version`. Devuelve la fila o null. */
async function actualizarSiVigente(fila, version) {
  const { data, error } = await supabaseAdmin
    .from('torneos').update(fila).eq('id', fila.id).eq('updated_at', version).select('*');
  check(error);
  return data[0] || null;
}

/**
 * Crea o actualiza. Al actualizar, `rec.updatedAt` debe ser la versión que el
 * cliente tenía: así no se pisan los resultados que anotan los jugadores (409).
 * Devuelve { registro, creado, finalizadoAhora }. */
export async function saveTorneo(rec, userId) {
  const fila = registroAFila(rec);

  const { data: previo, error: e1 } = await supabaseAdmin
    .from('torneos').select('id, estado').eq('id', fila.id).limit(1);
  check(e1);

  if (previo[0]) {
    const guardada = esFechaValida(rec.updatedAt) ? await actualizarSiVigente(fila, rec.updatedAt) : null;
    if (!guardada) throw new HttpError(409, CONFLICTO);
    return {
      registro: filaARegistro(guardada), creado: false,
      finalizadoAhora: previo[0].estado !== 'finalizado' && fila.estado === 'finalizado'
    };
  }

  const { data, error } = await supabaseAdmin
    .from('torneos').insert([{ ...fila, creado_por: userId }]).select('*');
  check(error);
  return { registro: filaARegistro(data[0]), creado: true, finalizadoAhora: fila.estado === 'finalizado' };
}

const MAX_MARCADOR = 99;
function marcador(valor) {
  if (!Number.isInteger(valor) || valor < 0 || valor > MAX_MARCADOR) throw new HttpError(400, 'Ingresa un marcador válido');
  return valor;
}

/**
 * Un jugador anota un partido pendiente: en grupos, cualquiera de su propio
 * grupo; en eliminación directa, solo los dos rivales. Corregir es del administrador.
 */
export async function anotarResultado(id, userId, body) {
  const s1 = marcador(body.s1), s2 = marcador(body.s2);
  if (s1 === s2) throw new HttpError(400, 'El marcador no puede quedar empatado');
  const partidoId = idTexto(body.partidoId, 'partidoId');
  const cuenta = await getUserById(userId);

  // Si otra mesa guarda al mismo tiempo se vuelve a leer y se intenta de nuevo
  for (let intento = 0; intento < 8; intento++) {
    const rec = await getTorneo(id);
    if (!rec) throw new HttpError(404, 'Torneo no encontrado');
    if (rec.status !== 'en_curso') throw new HttpError(409, 'El torneo ya finalizó');

    const s = E.estadoDesdeRegistro(rec);
    const yo = E.jugadorDeCuenta(s.players, cuenta);
    if (!yo) throw new HttpError(403, 'Tu nombre no aparece en este torneo. Pide al administrador que lo revise.');

    const lugar = E.ubicarPartido(s, partidoId);
    if (!lugar) throw new HttpError(409, 'Ese partido ya no existe: el administrador cambió los cruces');
    const { partido, grupo, ronda } = lugar;
    const permitido = grupo ? grupo.playerIds.includes(yo.id) : [partido.p1, partido.p2].includes(yo.id);
    if (!permitido) throw new HttpError(403, grupo ? 'Solo puedes anotar partidos de tu grupo' : 'Solo puedes anotar tus propios partidos');
    if (partido.played) throw new HttpError(409, 'Ese partido ya tiene resultado. Si hay un error, pide al administrador que lo corrija.');
    if (grupo && s.bracket) throw new HttpError(409, 'La fase de grupos ya terminó');
    if (!partido.p1 || !partido.p2) throw new HttpError(409, 'Aún falta definir el rival de este partido');

    const malo = E.errorDeMarcador(E.setsDePartido(s, partidoId), s1, s2);
    if (malo) throw new HttpError(400, malo);

    if (grupo) E.registrarResultadoGrupo(s, grupo.id, partidoId, s1, s2);
    else E.registrarResultadoBracket(s, ronda, partidoId, s1, s2);
    // El administrador ve quién lo anotó y lo revisa
    Object.assign(partido, { anotadoPor: yo.name, anotadoAt: new Date().toISOString() });

    const fila = registroAFila({
      ...rec, groups: s.groups, bracket: s.bracket,
      championId: s.champion, runnerUpId: E.calcularSubcampeon(s),
      status: s.champion ? 'finalizado' : 'en_curso', finishedAt: s.champion ? s.finishedAt : null
    });
    const guardada = await actualizarSiVigente(fila, rec.updatedAt);
    if (guardada) {
      const nombre = (pid) => (s.players.find((p) => p.id === pid) || { name: '?' }).name;
      return {
        registro: filaARegistro(guardada), finalizado: !!s.champion,
        detalle: `${nombre(partido.p1)} ${s1} - ${s2} ${nombre(partido.p2)}`
      };
    }
  }
  throw new HttpError(409, 'Hay muchos resultados guardándose a la vez. Intenta de nuevo.');
}

export async function deleteTorneo(id) {
  const { data, error } = await supabaseAdmin.from('torneos').delete().eq('id', id).select('id, nombre');
  check(error);
  return data[0] || null;
}
