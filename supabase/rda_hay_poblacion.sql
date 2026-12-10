-- Para avisar en Indicadores RDA que falta cargar la población del año (la tabla no se puede leer desde la página).
create or replace function public.rda_hay_poblacion(p_anio integer) returns boolean language sql stable security definer set search_path to 'public','pg_temp' as $$ select exists (select 1 from public.poblaciones_anuales where anio = p_anio) $$;
revoke all on function public.rda_hay_poblacion(integer) from public, anon;
grant execute on function public.rda_hay_poblacion(integer) to authenticated;
