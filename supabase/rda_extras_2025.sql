-- Comparativa Multianual: las cuatro sumas de 2025 que antes la página calculaba bajando más de 30 mil renglones.
-- security invoker: respeta los mismos permisos que la consulta directa a registros_sis.
create or replace function public.rda_extras_2025(p_max_mes integer)
returns table (clues text, neumo13 bigint, neumo23 bigint, td_total bigint, sr bigint)
language sql stable security invoker set search_path to 'public','pg_temp' as $$
  select r.clues::text,
    coalesce(sum(r.valor) filter (where r.variable_sis in ('VAC93','VAC94','VNC04')), 0),
    coalesce(sum(r.valor) filter (where r.variable_sis = 'VNP01'), 0),
    coalesce(sum(r.valor) filter (where r.variable_sis in (
      'VAC39','VAC40','VAC43','VAC46','VAC47','VAC48','VAC51','VAC54','VAC55','VAC56','VAC59','VAC62',
      'VTD01','VTD02','VTD03','VTD05','VTD07','VTD09','VTD11','VTD13','VTD14','VTD16','VTD19','VTD20',
      'VTD21','VTD22','VTD23','VTD24','VTD25','VTD26','VTD27','VTD28','VTD29','VTD30','VTD31','VTD32',
      'VTD33','VTD34','VTD35','VTD36','VTT01','VTT02','VTT03','VTT04','VTT05','VTT06','VTT07','VTT08',
      'VTT09','VTT10','VTT11','VTT12')), 0),
    coalesce(sum(r.valor) filter (where r.variable_sis in ('VAC83','VDV01','VDV02','VDV03','VDV04','VDV05','VDV06')), 0)
  from public.registros_sis r
  where r.anio = 2025 and r.mes <= p_max_mes
    and r.variable_sis in (
      'VAC93','VAC94','VNC04','VNP01','VAC83','VDV01','VDV02','VDV03','VDV04','VDV05','VDV06',
      'VAC39','VAC40','VAC43','VAC46','VAC47','VAC48','VAC51','VAC54','VAC55','VAC56','VAC59','VAC62',
      'VTD01','VTD02','VTD03','VTD05','VTD07','VTD09','VTD11','VTD13','VTD14','VTD16','VTD19','VTD20',
      'VTD21','VTD22','VTD23','VTD24','VTD25','VTD26','VTD27','VTD28','VTD29','VTD30','VTD31','VTD32',
      'VTD33','VTD34','VTD35','VTD36','VTT01','VTT02','VTT03','VTT04','VTT05','VTT06','VTT07','VTT08',
      'VTT09','VTT10','VTT11','VTT12')
  group by r.clues
$$;
revoke all on function public.rda_extras_2025(integer) from public, anon;
grant execute on function public.rda_extras_2025(integer) to authenticated;
