-- sis_variables_mapeo tenia filas repetidas que solo cambian en mayusculas (HEXA_1 y Hexa_1, etc.): los calculos
-- usan UPPER(biologico) y suman ambas, asi que quitar una clave desde el Mapeador no la quitaba. Se borran las
-- de MAYUSCULAS, solo si su gemela tiene exactamente las mismas claves. ROTA_1 no tiene gemela y se queda.
-- Para deshacer: insertar de nuevo cada fila con upper(biologico) y las mismas variables que la que quedo.
-- Atomico: si get_rda_indicators cambia en cualquier mes probado, se revierte todo.
do $$
declare
  v_antes text; v_despues text; v_n int;
begin
  select md5(string_agg(t::text, '|' order by a, m, t.clues)) into v_antes
    from (values (2025,12),(2026,3),(2026,12)) p(a,m), lateral public.get_rda_indicators(p.a, p.m) t;

  delete from public.sis_variables_mapeo x
   where x.biologico = upper(x.biologico)
     and exists (select 1 from public.sis_variables_mapeo g
                  where g.anio = x.anio and upper(g.biologico) = x.biologico and g.biologico <> x.biologico
                    and g.variables @> x.variables and x.variables @> g.variables);
  get diagnostics v_n = row_count;

  select md5(string_agg(t::text, '|' order by a, m, t.clues)) into v_despues
    from (values (2025,12),(2026,3),(2026,12)) p(a,m), lateral public.get_rda_indicators(p.a, p.m) t;

  if v_antes is distinct from v_despues then raise exception 'Los indicadores cambiaron; se revierte'; end if;
  if v_n <> 21 then raise exception 'Se esperaban 21 filas repetidas y son %; se revierte', v_n; end if;
end $$;
