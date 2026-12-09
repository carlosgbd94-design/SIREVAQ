-- Dos correcciones a get_rda_indicators (y una a get_rda_abandono_esquema). La FORMULA del RDA no cambia.
--
-- 1) cobertura_uno: la columna de la base NO dividia entre 3 (suma hexa ref + neumo ref + SRP 2a contra la meta),
--    mientras que el panel, el movil y rda_calculator.js SI dividen entre 3 (promedio de las 3 vacunas).
--    Quien leyera la columna directo (p. ej. get_rda_comparative_indicators) veria el triple. Se alinea con el panel.
--
-- 2) TLACOTE EL BAJO 2025: la funcion tenia una excepcion historica "si anio = 2025 y clues = QTSSA013034, leer los
--    registros de QTSSA002020". Pero en registros_sis NO existe ningun renglon con QTSSA002020 (los datos de 2025 de la
--    unidad estan bajo QTSSA013034), asi que el 2025 de esa unidad salia en CERO (BCG 100, Hexa 3a 68, SRP 2a 75, DPT 66...
--    no contaban). Eso inflaba artificialmente la comparacion 2025 vs 2026 de la unidad, del municipio y de la jurisdiccion.
--    El mismo literal esta en get_rda_abandono_esquema (Indice de Desercion, anio 2025).
--
-- Seguridad: bloques DO atomicos; si cualquier comprobacion falla se revierte todo. Idempotente.
-- Comprobaciones de get_rda_indicators: mismas filas; todas las columnas identicas salvo cobertura_uno (y salvo TLACOTE en
-- 2025); cobertura_uno == formula del panel (dosis/3 contra pob x 0.0833 x meses); TLACOTE 2025 == suma cruda del SIS.
do $$
declare
  v_def text; v_new text; v_n int; yr int; mm int; o jsonb; n jsonb; v_snap jsonb := '{}'::jsonb;
  pa text := '((val_hexa_ref + val_neumo_ref + val_srp_2) /';
  pa2 text := '(((val_hexa_ref + val_neumo_ref + val_srp_2) / 3.0) /';
  pb text := $q$THEN 'QTSSA002020'$q$;
  pb2 text := $q$THEN 'QTSSA013034'$q$;
  pc text := '-- EXCEPCIÓN HISTÓRICA ÚNICA (TLACOTE EL BAJO, CLUES viejo -> nuevo, solo año 2025):';
  pc2 text := '-- Sin efecto: los datos 2025 de TLACOTE EL BAJO ya estan bajo QTSSA013034 en registros_sis (antes apuntaba a QTSSA002020, que no existe, y dejaba su 2025 en cero):';
begin
  select pg_get_functiondef('public.get_rda_indicators(integer,integer)'::regprocedure) into v_def;
  if position(pa in v_def) = 0 and position(pb in v_def) = 0 then
    raise notice 'get_rda_indicators ya corregida; nada que hacer'; return;
  end if;
  v_new := v_def;
  if position(pa in v_new) > 0 then
    v_n := (length(v_new) - length(replace(v_new, pa, ''))) / length(pa);
    if v_n <> 1 then raise exception 'patron cobertura_uno aparece % veces', v_n; end if;
    v_new := replace(v_new, pa, pa2);
  end if;
  if position(pb in v_new) > 0 then
    v_n := (length(v_new) - length(replace(v_new, pb, ''))) / length(pb);
    if v_n <> 1 then raise exception 'patron Tlacote aparece % veces', v_n; end if;
    v_new := replace(v_new, pb, pb2);
    v_new := replace(v_new, pc, pc2);
  end if;

  for yr, mm in select * from (values (2026,10),(2026,3),(2025,12),(2025,6)) t(a,b) loop
    select jsonb_agg(to_jsonb(t) order by t.clues) into o from public.get_rda_indicators(yr, mm) t;
    v_snap := v_snap || jsonb_build_object(yr || '-' || mm, o);
  end loop;

  execute v_new;

  for yr, mm in select * from (values (2026,10),(2026,3),(2025,12),(2025,6)) t(a,b) loop
    o := v_snap -> (yr || '-' || mm);
    select jsonb_agg(to_jsonb(t) order by t.clues) into n from public.get_rda_indicators(yr, mm) t;
    if jsonb_array_length(o) is distinct from jsonb_array_length(n) then raise exception 'cambio el numero de filas en %-%', yr, mm; end if;
    -- todas las unidades menos TLACOTE: identicas salvo cobertura_uno
    if exists (select 1 from jsonb_array_elements(o) a join jsonb_array_elements(n) b on a->>'clues' = b->>'clues'
               where a->>'clues' <> 'QTSSA013034' and (a - 'cobertura_uno') is distinct from (b - 'cobertura_uno')) then
      raise exception 'cambiaron columnas que no debian cambiar en %-%', yr, mm;
    end if;
    -- cobertura_uno == formula del panel
    if exists (select 1 from jsonb_array_elements(n) b
               where (b->>'cobertura_uno')::numeric is distinct from
                     coalesce(round((((b->>'hexa_ref_dosis')::numeric + (b->>'neumo_ref_dosis')::numeric + (b->>'srp_2_dosis')::numeric) / 3.0)
                                    / nullif((b->>'pob_1_ano')::numeric * 0.0833 * mm, 0) * 100.0, 1), 0.0)) then
      raise exception 'cobertura_uno no coincide con la formula del panel en %-%', yr, mm;
    end if;
    -- TLACOTE: 2026 identica salvo cobertura_uno; 2025 igual a la suma cruda del SIS
    if yr = 2026 and exists (select 1 from jsonb_array_elements(o) a join jsonb_array_elements(n) b on a->>'clues' = b->>'clues'
               where a->>'clues' = 'QTSSA013034' and (a - 'cobertura_uno') is distinct from (b - 'cobertura_uno')) then
      raise exception 'TLACOTE 2026 cambio en %', mm;
    end if;
    if yr = 2025 and (select (b->>'hexa_3_dosis')::int from jsonb_array_elements(n) b where b->>'clues' = 'QTSSA013034')
          is distinct from (select coalesce(sum(valor),0)::int from public.registros_sis where clues = 'QTSSA013034' and anio = 2025 and mes <= mm and variable_sis = 'VAC69') then
      raise exception 'TLACOTE 2025 hexa 3a no coincide con el SIS en %', mm;
    end if;
  end loop;
  raise notice 'get_rda_indicators: cobertura_uno alineada y TLACOTE 2025 recuperado';
end $$;

-- Indice de Desercion (anio 2025, TLACOTE). Esta funcion exige un usuario autenticado, asi que su resultado se
-- verifica desde la aplicacion; aqui solo se cambia el literal y se comprueba que la definicion compila.
do $$
declare v_def text; v_new text; v_n int;
  pb text := $q$THEN 'QTSSA002020'$q$; pb2 text := $q$THEN 'QTSSA013034'$q$;
begin
  select pg_get_functiondef('public.get_rda_abandono_esquema(integer,integer)'::regprocedure) into v_def;
  if position(pb in v_def) = 0 then raise notice 'get_rda_abandono_esquema ya corregida; nada que hacer'; return; end if;
  v_n := (length(v_def) - length(replace(v_def, pb, ''))) / length(pb);
  if v_n <> 1 then raise exception 'patron Tlacote en abandono aparece % veces', v_n; end if;
  v_new := replace(v_def, pb, pb2);
  execute v_new;
  raise notice 'get_rda_abandono_esquema: TLACOTE 2025 corregido';
end $$;
