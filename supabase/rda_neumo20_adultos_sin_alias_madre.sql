-- get_rda_indicators: am_neumo20 sumaba tambien MOTHER_NEUMO_20 (todas las dosis, incluidas las de ninos
-- VCC01..VCC06): 726 en 2026 contra 386 de la clave de adultos (VCC07). Queda solo AM_NEUMO20.
-- Atomico: se revierte si cambia cualquier otra columna o si am_neumo20 sube. Idempotente.
do $$
declare
  v_def text;
  v_old text := $q$IN ('AM_NEUMO20', 'NEUMOCÓCICA 20', 'MOTHER_NEUMO_20')$q$;
  v_antes text; v_despues text; v_suma_antes bigint; v_suma int;
begin
  select pg_get_functiondef('public.get_rda_indicators(integer,integer)'::regprocedure) into v_def;
  if position(v_old in v_def) = 0 then raise notice 'ya corregida'; return; end if;

  select md5(string_agg((to_jsonb(t) - 'am_neumo20')::text, '|' order by a, m, t.clues)), sum(t.am_neumo20)
    into v_antes, v_suma_antes
    from (values (2025,12),(2026,3),(2026,12)) p(a,m), lateral public.get_rda_indicators(p.a, p.m) t;

  execute replace(v_def, v_old, $q$IN ('AM_NEUMO20')$q$);

  select md5(string_agg((to_jsonb(t) - 'am_neumo20')::text, '|' order by a, m, t.clues)), sum(t.am_neumo20)
    into v_despues, v_suma
    from (values (2025,12),(2026,3),(2026,12)) p(a,m), lateral public.get_rda_indicators(p.a, p.m) t;

  if v_antes is distinct from v_despues then raise exception 'Cambiaron otras columnas; se revierte'; end if;
  if v_suma > v_suma_antes or v_suma = 0 then raise exception 'am_neumo20 % -> %; se revierte', v_suma_antes, v_suma; end if;
end $$;
