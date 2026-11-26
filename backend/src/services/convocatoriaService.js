import { supabaseAdmin } from '../config/supabase.js';
import { HttpError, check } from '../utils/http.js';
import { idTexto, texto } from '../utils/validators.js';

const CAMPOS = 'id, nombre, descripcion, fecha, lugar, cupo, publicada, created_at';

export async function listPublicas(usuarioId) {
  const { data, error } = await supabaseAdmin.from('convocatorias')
    .select(`${CAMPOS}, inscripciones_convocatoria(count)`).eq('publicada', true).order('fecha', { ascending: true });
  check(error);

  let idsInscritos = new Set();
  if (usuarioId) {
    const ids = data.map((torneo) => torneo.id);
    if (ids.length) {
      const { data: inscripciones, error: errorInscripciones } = await supabaseAdmin
        .from('inscripciones_convocatoria')
        .select('convocatoria_id')
        .eq('usuario_id', usuarioId)
        .in('convocatoria_id', ids);
      check(errorInscripciones);
      idsInscritos = new Set((inscripciones || []).map((fila) => fila.convocatoria_id));
    }
  }

  return data.map(({ inscripciones_convocatoria: rows, ...torneo }) => ({
    ...torneo,
    inscritos: rows?.[0]?.count || 0,
    inscrito: idsInscritos.has(torneo.id)
  }));
}

export async function listAdmin() {
  const { data, error } = await supabaseAdmin.from('convocatorias')
    .select(`${CAMPOS}, inscripciones_convocatoria(count)`).order('created_at', { ascending: false });
  check(error);
  return data.map(({ inscripciones_convocatoria: rows, ...torneo }) => ({ ...torneo, inscritos: rows?.[0]?.count || 0 }));
}

export async function createConvocatoria(body, userId) {
  const nombre = texto(body.nombre, 'nombre', { max: 160 });
  const fecha = texto(body.fecha, 'fecha', { max: 40 });
  if (Number.isNaN(Date.parse(fecha))) throw new HttpError(400, 'La fecha del torneo no es válida');
  const cupo = Number(body.cupo);
  if (!Number.isInteger(cupo) || cupo < 2 || cupo > 1000) throw new HttpError(400, 'El cupo debe ser un número entre 2 y 1000');
  const fila = {
    id: idTexto(body.id), nombre, fecha,
    descripcion: texto(body.descripcion, 'descripcion', { max: 1000, requerido: false }) || null,
    lugar: texto(body.lugar, 'lugar', { max: 200, requerido: false }) || null,
    cupo,
    publicada: body.publicada !== false,
    creada_por: userId
  };
  const { data, error } = await supabaseAdmin.from('convocatorias').insert([fila]).select(CAMPOS);
  check(error);
  return data[0];
}

export async function publicarConvocatoria(id, publicada) {
  const { data, error } = await supabaseAdmin.from('convocatorias').update({ publicada })
    .eq('id', idTexto(id)).select(CAMPOS);
  check(error);
  if (!data[0]) throw new HttpError(404, 'Convocatoria no encontrada');
  return data[0];
}

export async function inscribirse(id, userId) {
  const convocatoriaId = idTexto(id);
  const { data, error } = await supabaseAdmin.rpc('inscribir_en_convocatoria', {
    p_convocatoria_id: convocatoriaId,
    p_usuario_id: userId
  });
  check(error);
  return Array.isArray(data) ? data[0] : data;
}

export async function listInscritos(id) {
  const { data, error } = await supabaseAdmin.from('inscripciones_convocatoria')
    .select('id, created_at, usuario:usuarios ( id, nombre, apellido, email, username )')
    .eq('convocatoria_id', idTexto(id)).order('created_at', { ascending: true });
  check(error);
  return data;
}