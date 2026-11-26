import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import { registroAFila, filaARegistro } from './torneoService.js';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Respaldo con el MISMO formato que "Descargar respaldo (JSON)" de la app. */
export async function exportarTodo() {
  const [c, j, t] = await Promise.all([
    supabaseAdmin.from('categorias').select('*').order('orden'),
    supabaseAdmin.from('jugadores').select('*').order('nombre'),
    supabaseAdmin.from('torneos').select('*').order('created_at')
  ]);
  check(c.error); check(j.error); check(t.error);

  return {
    app: 'torneo-tenis-mesa',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    categories: c.data.map(x => ({ id: x.id, name: x.nombre, order: x.orden, createdAt: x.created_at })),
    players: j.data.map(x => ({ id: x.id, name: x.nombre, categoryId: x.categoria_id, createdAt: x.created_at, updatedAt: x.updated_at })),
    tournaments: t.data.map(filaARegistro),
    meta: { seeded: true }
  };
}

/**
 * Sube a la base un respaldo de la app (categorías, jugadores y torneos).
 * No borra nada: inserta o actualiza por id. Si una categoría ya existe con el
 * mismo nombre se reutiliza; si un jugador ya existe con el mismo nombre pero
 * otro id, se informa en "conflictos" y no se importa.
 */
export async function importarTodo(b) {
  if (!b || b.app !== 'torneo-tenis-mesa' || !Array.isArray(b.categories) ||
      !Array.isArray(b.players) || !Array.isArray(b.tournaments)) {
    throw new HttpError(400, 'El archivo no es un respaldo válido de la aplicación del torneo');
  }

  // 1) Categorías (reutiliza las que ya existan por nombre)
  const { data: catsDb, error: ec } = await supabaseAdmin.from('categorias').select('id, nombre');
  check(ec);
  const mapaCat = new Map();   // id del respaldo -> id en la base
  const nuevasCats = [];
  for (const c of b.categories) {
    const igualId = catsDb.find(x => x.id === c.id);
    const igualNombre = catsDb.find(x => norm(x.nombre) === norm(c.name));
    if (igualId) { mapaCat.set(c.id, c.id); nuevasCats.push({ id: c.id, nombre: c.name, orden: c.order }); }
    else if (igualNombre) mapaCat.set(c.id, igualNombre.id);
    else { mapaCat.set(c.id, c.id); nuevasCats.push({ id: c.id, nombre: c.name, orden: c.order }); }
  }
  if (nuevasCats.length) {
    const { error } = await supabaseAdmin.from('categorias').upsert(nuevasCats, { onConflict: 'id' });
    check(error);
  }

  // 2) Jugadores
  const { data: jugDb, error: ej } = await supabaseAdmin.from('jugadores').select('id, nombre');
  check(ej);
  const conflictos = [];
  const jugadores = [];
  for (const p of b.players) {
    const mismoId = jugDb.find(x => x.id === p.id);
    const mismoNombre = jugDb.find(x => norm(x.nombre) === norm(p.name));
    if (!mismoId && mismoNombre) { conflictos.push(`Jugador «${p.name}» ya existe con otro id; no se importó`); continue; }
    jugadores.push({ id: p.id, nombre: p.name, categoria_id: mapaCat.get(p.categoryId) || null });
  }
  if (jugadores.length) {
    const { error } = await supabaseAdmin.from('jugadores').upsert(jugadores, { onConflict: 'id' });
    check(error);
  }

  // 3) Torneos (se corrigen los ids de categoría dentro de la "foto" de jugadores)
  const torneos = b.tournaments.map(t => {
    const rec = { ...t, playersSnapshot: (t.playersSnapshot || []).map(s => ({ ...s, categoryId: mapaCat.get(s.categoryId) || null })) };
    return registroAFila(rec);
  });
  if (torneos.length) {
    const { error } = await supabaseAdmin.from('torneos').upsert(torneos, { onConflict: 'id' });
    check(error);
  }

  return { categorias: nuevasCats.length, jugadores: jugadores.length, torneos: torneos.length, conflictos };
}
