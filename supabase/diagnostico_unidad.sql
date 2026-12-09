-- Diagnostico de la unidad (diagnostico_unidad.js). SOLO LECTURA sobre registros_sis: no toca la formula del RDA.
--
-- get_diagnostico_unidad(p_clues, p_anio, p_max_mes) devuelve UN jsonb pequeno (~10 KB) con todo lo que el motor del
-- diagnostico necesita, para no bajar miles de renglones al navegador:
--   s:    serie mensual (12 posiciones, null = mes sin ningun renglon del SIS) de 13 vacunas, del anio y del anterior
--   pob:  poblaciones [<1 anio, 1 anio, 4 anios] del anio y del anterior
--   pares: unidades del MISMO municipio (activas, sin hospitales) con su poblacion <1 y Hexa 1a/3a acumuladas al corte
--   jur:  contexto de la jurisdiccion del anio anterior (BCG por mes y cuantas unidades capturaron cada mes)
-- Las variables salen de sis_variables_mapeo con las MISMAS claves que get_rda_indicators (claves especificas por dosis).
--
-- Tabla diagnostico_compromisos: causa y compromiso del mes que elige la unidad (una fila por unidad, mes y prioridad).
-- Peso: ~10 filas por unidad al mes.

create or replace function public.get_diagnostico_unidad(p_clues text, p_anio integer default null, p_max_mes integer default null)
 returns jsonb
 language plpgsql
 stable
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  v_anio int; v_mes int; v_ant int; v_res jsonb; v_mun text; v_nombre text;
  v_hosp text[] := array['QTSSA001740','QTSSA002901'];   -- hospitales: solo cuentan a nivel jurisdiccional
begin
  if not exists (select 1 from public.perfiles where id = auth.uid() and upper(rol) in
      ('ADMIN','JURISDICCIONAL','VISUALIZADOR_JURISDICCIONAL','MUNICIPAL','CARAVANAS','UNIDAD')) then
    raise exception 'No autorizado para consultar el diagnostico de la unidad';
  end if;

  v_anio := coalesce(p_anio, (select max(anio) from public.registros_sis));
  v_ant := v_anio - 1;
  -- Corte por defecto: el ultimo mes con captura de al menos la mitad de las unidades activas (un mes en curso a medias no cuenta).
  v_mes := coalesce(p_max_mes, (
    select max(t.mes) from (select mes, count(distinct clues) n from public.registros_sis where anio = v_anio group by mes) t
    where t.n * 2 >= (select count(*) from public.unidades where activo = 'SI')), 1);

  select u.nombre, u.municipio into v_nombre, v_mun from public.unidades_medicas u where u.clues = p_clues;
  if v_nombre is null then raise exception 'CLUES no encontrada: %', p_clues; end if;

  with k(key, bio) as (values
      ('bcg','BCG'),('bcg','MOTHER_BCG'),('hepb','HEPB_0_7'),('h1','HEXA_1'),('h2','HEXA_2'),('h3','HEXA_3'),
      ('href','HEXA_REF'),('r2','ROTA_2'),('n1','NEUMO_1'),('n2','NEUMO_2'),('nref','NEUMO_REF'),
      ('s1','SRP_1'),('s2','SRP_2'),('dpt','DPT_4')),
  map as (
    select distinct m.anio, k.key, v.var
    from public.sis_variables_mapeo m
    join k on upper(m.biologico) = k.bio
    cross join lateral jsonb_array_elements_text(m.variables) as v(var)
    where m.anio in (v_anio, v_ant)
  ),
  presentes as (   -- meses con al menos un renglon para la unidad
    select anio, mes from public.registros_sis where clues = p_clues and anio in (v_anio, v_ant) group by anio, mes
  ),
  sumas as (
    select r.anio, r.mes, map.key, sum(r.valor)::int as val
    from public.registros_sis r
    join map on map.anio = r.anio and map.var = r.variable_sis
    where r.clues = p_clues and r.anio in (v_anio, v_ant)
    group by r.anio, r.mes, map.key
  ),
  claves as (select distinct key from k),
  serie as (
    select a.anio, c.key,
      jsonb_agg(case when p.mes is null then null else coalesce(s.val, 0) end order by m.mes) as arr
    from (values (v_anio),(v_ant)) a(anio)
    cross join claves c
    cross join generate_series(1, 12) m(mes)
    left join presentes p on p.anio = a.anio and p.mes = m.mes
    left join sumas s on s.anio = a.anio and s.mes = m.mes and s.key = c.key
    group by a.anio, c.key
  ),
  series_json as (
    select jsonb_object_agg(anio::text, o) as j
    from (select anio, jsonb_object_agg(key, arr) as o from serie group by anio) t
  ),
  pob as (
    select jsonb_object_agg(a.anio::text, jsonb_build_array(
             coalesce(pa.pob_menor_1, u.pob_menor_1, 0), coalesce(pa.pob_1_ano, u.pob_1_ano, 0), coalesce(pa.pob_4_anos, u.pob_4_anos, 0))) as j
    from (values (v_anio),(v_ant)) a(anio)
    cross join public.unidades_medicas u
    left join public.poblaciones_anuales pa on pa.clues = u.clues and pa.anio = a.anio
    where u.clues = p_clues
  ),
  pares as (
    select jsonb_agg(jsonb_build_object('c', u.clues, 'n', u.nombre, 'p', coalesce(pa.pob_menor_1, u.pob_menor_1, 0),
                                        'h1', coalesce(x.h1, 0), 'h3', coalesce(x.h3, 0))) as j
    from public.unidades_medicas u
    join public.unidades un on un.clues = u.clues and un.activo = 'SI'
    left join public.poblaciones_anuales pa on pa.clues = u.clues and pa.anio = v_anio
    left join lateral (
      select sum(case when map.key = 'h1' then r.valor else 0 end)::int as h1,
             sum(case when map.key = 'h3' then r.valor else 0 end)::int as h3
      from public.registros_sis r
      join map on map.anio = r.anio and map.var = r.variable_sis and map.key in ('h1','h3')
      where r.clues = u.clues and r.anio = v_anio and r.mes <= v_mes
    ) x on true
    where u.municipio = v_mun and u.clues <> p_clues and not (u.clues = any(v_hosp))
  ),
  jur as (
    select jsonb_build_object(
      'bcg', (select jsonb_agg(coalesce(b.val, 0) order by m.mes) from generate_series(1,12) m(mes)
              left join (select r.mes, sum(r.valor)::int val from public.registros_sis r
                         join map on map.anio = r.anio and map.var = r.variable_sis and map.key = 'bcg'
                         where r.anio = v_ant group by r.mes) b on b.mes = m.mes),
      'unid', (select jsonb_agg(coalesce(c.n, 0) order by m.mes) from generate_series(1,12) m(mes)
               left join (select r.mes, count(distinct r.clues)::int n from public.registros_sis r
                          join map on map.anio = r.anio and map.var = r.variable_sis and map.key = 'h1'
                          where r.anio = v_ant group by r.mes) c on c.mes = m.mes)
    ) as j
  )
  select jsonb_build_object(
    'clues', p_clues, 'nombre', v_nombre, 'municipio', v_mun, 'anio', v_anio, 'mes', v_mes,
    's', (select j from series_json), 'pob', (select j from pob),
    'pares', coalesce((select j from pares), '[]'::jsonb), 'jur', (select j from jur)
  ) into v_res;

  return v_res;
end;
$function$;

revoke all on function public.get_diagnostico_unidad(text, integer, integer) from public, anon;
grant execute on function public.get_diagnostico_unidad(text, integer, integer) to authenticated;

-- ── Compromisos del mes ──────────────────────────────────────────────────────
create table if not exists public.diagnostico_compromisos (
  clues text not null,
  anio int not null,
  mes int not null check (mes between 1 and 12),
  grupo text not null check (grupo in ('ref','cierre','dpt','nac')),
  causas text[] not null default '{}',
  compromisos text[] not null default '{}',
  usuario text,
  updated_at timestamptz not null default now(),
  primary key (clues, anio, mes, grupo)
);

alter table public.diagnostico_compromisos enable row level security;

-- Cada unidad ve y escribe lo suyo; ADMIN/JURISDICCIONAL ven y escriben todo; el resto de los roles supervisores solo leen.
drop policy if exists "diag_comp_select" on public.diagnostico_compromisos;
create policy "diag_comp_select" on public.diagnostico_compromisos for select to authenticated
  using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                 and (upper(p.rol) <> 'UNIDAD' or p.clues = diagnostico_compromisos.clues)));
drop policy if exists "diag_comp_insert" on public.diagnostico_compromisos;
create policy "diag_comp_insert" on public.diagnostico_compromisos for insert to authenticated
  with check (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                      and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_compromisos.clues))));
drop policy if exists "diag_comp_update" on public.diagnostico_compromisos;
create policy "diag_comp_update" on public.diagnostico_compromisos for update to authenticated
  using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                 and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_compromisos.clues))))
  with check (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                      and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_compromisos.clues))));
drop policy if exists "diag_comp_delete" on public.diagnostico_compromisos;
create policy "diag_comp_delete" on public.diagnostico_compromisos for delete to authenticated
  using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                 and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_compromisos.clues))));
