-- Dosis de COVID-19 desechadas según el Movimiento de Biológico, por unidad, mes y marca, en dosis de 0.5 mL
-- (Moderna 0.25 mL vale media). El panel COVID las resta del resguardo. SECURITY INVOKER: manda el RLS.
-- APLICADO el 2026-12-04 (migración covid_desechadas_movimiento).
create or replace function public.covid_desechadas_movimiento(p_desde date, p_hasta date, p_clues text default null)
returns table (clues text, anio int, mes int, marca text, dosis numeric)
language sql stable security invoker set search_path = public as $$
  select u.clues::text, m.anio::int, m.mes::int,
         case c.clave when 'COVID_MODERNA' then 'MODERNA' else 'PFIZER' end,
         sum(case c.clave when 'COVID_MODERNA' then coalesce(r.desechadas_a, 0) / 2.0 + coalesce(r.desechadas_b, 0)
                          else coalesce(r.desechadas_a, 0) + coalesce(r.desechadas_b, 0) end)::numeric
  from biovac_catalogo_biologicos c
  join biovac_lotes l on l.biologico_id = c.id
  join biovac_renglones r on r.lote_id = l.id
  join biovac_movimientos m on m.id = r.movimiento_id
  join biovac_unidades u on u.id = m.unidad_id
  where c.clave in ('COVID_MODERNA', 'COVID_PFIZER')
    and coalesce(r.desechadas_a, 0) + coalesce(r.desechadas_b, 0) <> 0
    and make_date(m.anio::int, m.mes::int, 1) between date_trunc('month', p_desde)::date and p_hasta
    and u.clues not like 'JS1-%'
    and (p_clues is null or u.clues = p_clues)
  group by 1, 2, 3, 4
  order by 1, 2, 3, 4
$$;
revoke all on function public.covid_desechadas_movimiento(date, date, text) from public, anon;
grant execute on function public.covid_desechadas_movimiento(date, date, text) to authenticated;
