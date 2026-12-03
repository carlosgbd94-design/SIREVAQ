-- Cuadre COVID por vacuna y columna (2026-12-03).
-- El comparativo SIS-06-P vs Movimiento suma Moderna y Pfizer en un solo grupo «COVID-19», así que dos errores que se
-- compensan pasaban el candado. Esto compara ADEMÁS reportes semanales vs Movimiento en tres columnas:
-- Moderna 0.25 mL (c1, c2), Moderna 0.5 mL (c3-c6) y Pfizer (c3-c6).
-- El candado (enviar, validar, guardar corrección y publicar) rige desde sis_config 'inicio_cuadre_covid_por_vacuna';
-- los meses anteriores solo se listan, para no atorar correcciones de lo ya validado. La excepción de conciliación
-- (excepcion_conciliacion) también libera este candado.

insert into sis_config (clave, valor)
select 'inicio_cuadre_covid_por_vacuna', '2026-12-01'
where not exists (select 1 from sis_config where clave = 'inicio_cuadre_covid_por_vacuna');

-- Una fila por unidad, mes y columna que NO coincide (solo meses con Movimiento).
create or replace function public._covid_cuadre(p_mes integer default null, p_anio integer default null, p_clues text default null)
returns table(clues text, anio integer, mes integer, orden integer, columna text, etiqueta text,
              semanal numeric, movimiento numeric, movimiento_estado text)
language sql stable security definer set search_path to 'public' as $$
  with mv as (
    select u.clues, m.anio::int as anio, m.mes::int as mes, m.estado,
           coalesce(sum(r.aplicadas_a) filter (where b.clave = 'COVID_MODERNA'), 0) as mn,
           coalesce(sum(r.aplicadas_b) filter (where b.clave = 'COVID_MODERNA'), 0) as ma,
           coalesce(sum(coalesce(r.aplicadas_a, 0) + coalesce(r.aplicadas_b, 0)) filter (where b.clave = 'COVID_PFIZER'), 0) as pf
    from biovac_movimientos m
    join biovac_unidades u on u.id = m.unidad_id
    left join biovac_renglones r on r.movimiento_id = m.id
    left join biovac_lotes l on l.id = r.lote_id
    left join biovac_catalogo_biologicos b on b.id = l.biologico_id
    where u.clues not like 'JS1-%'
      and make_date(m.anio::int, m.mes::int, 1) >= date '2026-10-01'
      and (p_mes is null or m.mes = p_mes)
      and (p_anio is null or m.anio = p_anio)
      and (p_clues is null or u.clues = p_clues)
    group by u.clues, m.anio, m.mes, m.estado
  )
  select mv.clues, mv.anio, mv.mes, c.orden, c.columna, c.etiqueta, c.semanal, c.movimiento, mv.estado
  from mv
  cross join lateral (
    select
      coalesce(sum(case when k.marca = 'MODERNA' and k.rubro in ('c1', 'c2') then k.n else 0 end), 0) as mn,
      coalesce(sum(case when k.marca = 'MODERNA' and k.rubro in ('c3', 'c4', 'c5', 'c6') then k.n else 0 end), 0) as ma,
      coalesce(sum(case when k.marca = 'PFIZER' then k.n else 0 end), 0) as pf
    from covid_capturas cc
    cross join lateral (
      select ma.key as marca, rb.key as rubro,
             case when rb.value ~ '^[0-9]+(\.[0-9]+)?$' then rb.value::numeric else 0 end as n
      from jsonb_each(coalesce(cc.valores, '{}'::jsonb)) ma
      cross join lateral jsonb_each_text(case when jsonb_typeof(ma.value) = 'object' then ma.value else '{}'::jsonb end) rb
    ) k
    where cc.clues = mv.clues
      and cc.fecha >= make_date(mv.anio, mv.mes, 1)
      and cc.fecha < (make_date(mv.anio, mv.mes, 1) + interval '1 month')::date
  ) w
  cross join lateral (values
    (1, 'MODERNA_025', 'Moderna 0.25 mL (niñas y niños)', w.mn, mv.mn),
    (2, 'MODERNA_05', 'Moderna 0.5 mL (12 años y más)', w.ma, mv.ma),
    (3, 'PFIZER', 'Pfizer', w.pf, mv.pf)
  ) c(orden, columna, etiqueta, semanal, movimiento)
  where c.semanal <> c.movimiento;
$$;
revoke all on function public._covid_cuadre(integer, integer, text) from public, anon, authenticated;

create or replace function public._covid_cuadre_exige(p_mes integer, p_anio integer)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(
    make_date(p_anio, p_mes, 1) >= (select valor::date from sis_config where clave = 'inicio_cuadre_covid_por_vacuna'),
    false);
$$;
revoke all on function public._covid_cuadre_exige(integer, integer) from public, anon, authenticated;

-- Para pantalla: lo que no coincide, según el alcance del perfil. «exige» = ese mes ya bloquea.
create or replace function public.covid_cuadre_marcas(p_mes integer default null, p_anio integer default null, p_clues text default null)
returns table(clues text, unidad text, municipio text, anio integer, mes integer, orden integer, columna text, etiqueta text,
              semanal numeric, movimiento numeric, movimiento_estado text, sis_estado text, exige boolean, con_excepcion boolean)
language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
declare
  v_rol text; v_clues text; v_municipios text[];
begin
  select upper(p.rol), p.clues, p.municipios_allowed into v_rol, v_clues, v_municipios
  from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI';
  if v_rol is null then raise exception 'Perfil no encontrado o inactivo.'; end if;

  return query
  select bu.clues, bu.nombre, bu.municipio, d.anio, d.mes, d.orden, d.columna, d.etiqueta, d.semanal, d.movimiento,
         d.movimiento_estado, s.estado, _covid_cuadre_exige(d.mes, d.anio), (s.excepcion_conciliacion is not null)
  from _covid_cuadre(p_mes, p_anio, case when v_rol = 'UNIDAD' then v_clues else p_clues end) d
  join biovac_unidades bu on bu.clues = d.clues
  left join sis06p_capturas s on s.clues = d.clues and s.mes = d.mes and s.anio = d.anio
  where bu.activo
    and case v_rol
          when 'UNIDAD' then bu.clues = v_clues
          when 'MUNICIPAL' then bu.municipio = any(v_municipios)
          when 'JURISDICCIONAL' then true
          when 'VISUALIZADOR_JURISDICCIONAL' then true
          when 'ADMIN' then true
          else false
        end
  order by d.anio, d.mes, bu.municipio, bu.clues, d.orden;
end;
$$;
revoke all on function public.covid_cuadre_marcas(integer, integer, text) from public, anon;
grant execute on function public.covid_cuadre_marcas(integer, integer, text) to authenticated;

-- El texto de diferencias lo usan enviar, validar, guardar corrección y publicar: aquí entra el candado por vacuna.
create or replace function public._sis06p_diferencias_texto(p_clues text, p_mes integer, p_anio integer)
returns text language sql stable security definer set search_path to 'public' as $$
  select nullif(concat_ws('; ',
    (select string_agg(
              format('%s (paloteo %s, aplicado en Movimiento %s)', d.etiqueta, trim_scale(d.paloteo)::text, trim_scale(d.aplicado)::text),
              '; ' order by d.etiqueta)
            || case when bool_or(d.claves && array['SR','SRP','DPT','TDPA']::text[])
                    then ' Si aplicaste SRP en lugar de SR (o TdPa en lugar de DPT), captura el ajuste (comodín) en la pestaña SIS-06-P.'
                    else '' end
     from _sis06p_comparativo_calc(p_clues, p_mes, p_anio) d
     where d.paloteo <> d.aplicado),
    (select string_agg(
              format('COVID %s: reportes semanales %s, Movimiento %s', q.etiqueta, trim_scale(q.semanal)::text, trim_scale(q.movimiento)::text),
              '; ' order by q.orden)
     from _covid_cuadre(p_mes, p_anio, p_clues) q
     where _covid_cuadre_exige(p_mes, p_anio))
  ), '')
  where not exists (
    select 1 from sis06p_capturas c
    where c.clues = p_clues and c.mes = p_mes and c.anio = p_anio and c.excepcion_conciliacion is not null
  );
$$;
