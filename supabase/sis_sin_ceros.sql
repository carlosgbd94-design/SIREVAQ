-- registros_sis sin ceros (2026-12-10). ~9 de cada 10 renglones del SIS son 0: no suman nada y ocupan casi toda la base.
-- Se conserva UN renglón en cero por unidad y mes cuando la unidad reportó todo en cero: es la constancia de que sí
-- reportó (meses faltantes, diagnóstico, corte "último mes capturado").
-- No cambia la publicación ni la carga de CSV: siguen escribiendo todo y esta limpieza corre cada noche.
-- APLICADO en producción el 2026-12-10 (respaldo previo sirevaq_2026-12-10_0843.dump): 534,456 -> 49,310 renglones,
-- base de 193 a 81 MB, mismas sumas.

-- 1) Dos conteos que miraban el renglón de una variable concreta pasan a mirar cualquier renglón del mes.
do $$
declare def text; nueva text;
begin
  -- Concentrado de aplicaciones: «unidades que reportaron» por municipio y mes
  def := pg_get_functiondef('public.get_concentrado_mensual'::regproc);
  nueva := regexp_replace(def, 'um AS \(.*?GROUP BY b\.b_muni, b\.b_mes\s*\)',
    'um AS ( SELECT um1.municipio AS um_muni, rr.mes AS um_mes, COUNT(DISTINCT rr.clues)::INTEGER AS um_n
      FROM public.registros_sis rr
      INNER JOIN public.unidades_medicas um1 ON um1.clues = rr.clues
      INNER JOIN public.unidades un1 ON un1.clues = rr.clues AND public.unidad_opero(un1.clues, un1.activo, p_anio)
      WHERE rr.anio = p_anio
      GROUP BY um1.municipio, rr.mes )');
  if nueva = def then raise exception 'get_concentrado_mensual: no se encontró el conteo de unidades'; end if;
  execute nueva;

  -- Diagnóstico de la unidad: cuántas unidades de la jurisdicción capturaron cada mes del año anterior
  def := pg_get_functiondef('public.get_diagnostico_unidad'::regproc);
  nueva := regexp_replace(def,
    '(count\(distinct r\.clues\)::int n from public\.registros_sis r)\s+join map on [^\n]*map\.key = ''h1''', '\1');
  if nueva = def then raise exception 'get_diagnostico_unidad: no se encontró el conteo de unidades'; end if;
  execute nueva;
end $$;

-- 2) La limpieza
create or replace function public.sis_podar_ceros() returns integer
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare n integer;
begin
  with constancias as (
    select (array_agg(id order by variable_sis, id))[1] as id
    from registros_sis
    group by anio, mes, clues
    having bool_and(valor = 0)
  )
  delete from registros_sis r
  where r.valor = 0 and not exists (select 1 from constancias c where c.id = r.id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.sis_podar_ceros() from public, anon, authenticated;

-- 3) Cada noche (09:30 UTC = 3:30 a. m. en Querétaro)
select cron.schedule('sis-podar-ceros', '30 9 * * *', 'select public.sis_podar_ceros();');

-- 4) Primera limpieza
select public.sis_podar_ceros() as renglones_borrados;

-- 5) Aparte y fuera de horario (no corre dentro de una transacción; bloquea la tabla unos minutos):
--    vacuum (full, analyze) public.registros_sis;
