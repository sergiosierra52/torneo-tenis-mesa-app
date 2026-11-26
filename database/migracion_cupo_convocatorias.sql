-- Ejecutar una vez en Supabase SQL Editor para hacer cumplir el cupo.
-- Serializa inscripciones por convocatoria para evitar exceder el límite
-- incluso cuando varias personas se inscriben simultáneamente.

create or replace function public.inscribir_en_convocatoria(
  p_convocatoria_id text,
  p_usuario_id bigint
)
returns setof public.inscripciones_convocatoria
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_convocatoria public.convocatorias%rowtype;
  v_inscripcion public.inscripciones_convocatoria%rowtype;
  v_total integer;
begin
  select * into v_convocatoria
    from public.convocatorias
   where id = p_convocatoria_id
   for update;

  if not found or not v_convocatoria.publicada then
    raise exception using errcode = 'P0001', message = 'El torneo no existe o no está publicado';
  end if;

  select * into v_inscripcion
    from public.inscripciones_convocatoria
   where convocatoria_id = p_convocatoria_id and usuario_id = p_usuario_id;

  if found then
    raise exception using errcode = 'P0001', message = 'Ya estás inscrito en esta convocatoria';
  end if;

  select count(*) into v_total
    from public.inscripciones_convocatoria
   where convocatoria_id = p_convocatoria_id;

  if v_total >= v_convocatoria.cupo then
    raise exception using errcode = 'P0001', message = 'El cupo de este torneo ya está completo';
  end if;

  insert into public.inscripciones_convocatoria (convocatoria_id, usuario_id)
  values (p_convocatoria_id, p_usuario_id)
  returning * into v_inscripcion;

  return next v_inscripcion;
end;
$$;

revoke all on function public.inscribir_en_convocatoria(text, bigint) from public;
revoke all on function public.inscribir_en_convocatoria(text, bigint) from anon, authenticated;
grant execute on function public.inscribir_en_convocatoria(text, bigint) to service_role;