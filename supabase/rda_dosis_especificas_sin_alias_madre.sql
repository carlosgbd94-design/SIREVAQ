-- get_rda_indicators: cada dosis del esquema basico debe resolver a SU clave de sis_variables_mapeo
-- (HEXA_3, NEUMO_2, ROTA_2, SRP_2, HEPB_0_7, DPT_4) y NO sumar tambien el alias "MOTHER_*", que agrupa
-- TODAS las dosis del biologico. Desde el commit 86742a4 (2026-07-29) la funcion tomaba
--   UPPER(biologico) IN ('HEXA_3','HEXAVALENTE','MOTHER_HEXAVALENTE')   (y analogos)
-- asi que "Hexa 3a dosis" = hexa 1 + 2 + 3 + refuerzo + VHX..., "SRP 2a" = SRP 1 + 2 + 6 anios..., etc.
--
-- La FORMULA no cambia: solo cambia que variables alimentan cada termino. Las columnas derivadas
-- (basic_*_dosis, cobertura_*) siguen calculandose con el mismo SQL.
--
-- Efecto medido en produccion antes de aplicar (JS1, 71 filas, ene-oct 2026):
--   <1 anio : 201.8 %  ->  ~66.9 %      1 anio : 128.9 %  ->  ~58.3 %      4 anios (DPT): 65.2 %  ->  ~49.1 %
--   Tras el cambio, hexa 3a (6,180), rota 2a (6,027), neumo 2a (6,666) y SRP 2a (6,262) coinciden con el
--   Indice de Desercion de Esquema, que ya usaba una clave por dosis. El BCG (que no cambia) y las
--   columnas hexa_ref / neumo_ref / pob_* quedan identicas.
--
-- Seguridad: es UN solo bloque DO (atomico). Si cualquier comprobacion falla se revierte todo y la funcion
-- queda como estaba. Comprueba que (a) cada patron aparece una sola vez, (b) las filas son las mismas,
-- (c) todas las demas columnas quedan identicas, (d) ninguna dosis corregida sube (solo puede bajar o igualar).
-- Idempotente: si la funcion ya no contiene los alias, no hace nada.
--
-- No toca: BCG (su lista MOTHER_BCG coincide con el diccionario del cliente), HEXA_REF, NEUMO_REF, adolescentes,
-- adultos mayores, embarazadas, influenza, covid, ni get_concentrado_* / get_rda_abandono_esquema.
-- Opcional (NO incluido, decidirlo aparte): adol_sr (VAC82/VAC91 de mas), adol_tdpa 2025 (VDP01), am_neumo20.
do $$
declare
  v_def text; v_new text; v_n int; i int; yr int; mm int; o jsonb; n jsonb;
  v_pairs text[][] := array[
    array[$q$IN ('HEPB_0_7', 'HEPATITIS B', 'MOTHER_HEPATITIS_B')$q$, $q$IN ('HEPB_0_7')$q$],
    array[$q$IN ('HEXA_3', 'HEXAVALENTE', 'MOTHER_HEXAVALENTE')$q$,   $q$IN ('HEXA_3')$q$],
    array[$q$IN ('ROTA_2', 'ROTAVIRUS', 'MOTHER_ROTAVIRUS')$q$,       $q$IN ('ROTA_2')$q$],
    array[$q$IN ('NEUMO_2', 'NEUMOCÓCICA 13', 'MOTHER_NEUMO_CONJ')$q$, $q$IN ('NEUMO_2')$q$],
    array[$q$IN ('SRP_2', 'SRP', 'MOTHER_SRP')$q$,                    $q$IN ('SRP_2')$q$],
    array[$q$IN ('DPT_4', 'DPT', 'MOTHER_DPT')$q$,                    $q$IN ('DPT_4')$q$]];
  v_cambian text[] := array['hepb_0_7_dosis','hexa_3_dosis','rota_2_dosis','neumo_2_dosis','srp_2_dosis','dpt_4_dosis',
                            'basic_menor_1_dosis','basic_1_ano_dosis','basic_4_anos_dosis',
                            'cobertura_menor1','cobertura_uno','cobertura_cuatro'];
  v_snap jsonb := '{}'::jsonb;
begin
  select pg_get_functiondef('public.get_rda_indicators(integer,integer)'::regprocedure) into v_def;

  if position('MOTHER_HEXAVALENTE' in v_def) = 0 then
    raise notice 'get_rda_indicators ya no usa alias MOTHER_ en las dosis del esquema basico; nada que hacer';
    return;
  end if;

  v_new := v_def;
  for i in 1..array_length(v_pairs, 1) loop
    v_n := (length(v_new) - length(replace(v_new, v_pairs[i][1], ''))) / length(v_pairs[i][1]);
    if v_n <> 1 then
      raise exception 'La definicion de get_rda_indicators cambio: "%" aparece % veces (se esperaba 1); revisar a mano', v_pairs[i][1], v_n;
    end if;
    v_new := replace(v_new, v_pairs[i][1], v_pairs[i][2]);
  end loop;

  -- Foto ANTES (varios anios/cortes)
  for yr, mm in select * from (values (2026,10),(2026,3),(2025,12)) t(a,b) loop
    select jsonb_agg(to_jsonb(t) order by t.clues) into o from public.get_rda_indicators(yr, mm) t;
    v_snap := v_snap || jsonb_build_object(yr || '-' || mm, o);
  end loop;

  execute v_new;

  -- Comprobaciones DESPUES
  for yr, mm in select * from (values (2026,10),(2026,3),(2025,12)) t(a,b) loop
    o := v_snap -> (yr || '-' || mm);
    select jsonb_agg(to_jsonb(t) order by t.clues) into n from public.get_rda_indicators(yr, mm) t;

    if jsonb_array_length(o) is distinct from jsonb_array_length(n) then
      raise exception 'Cambio el numero de filas en %-%: % -> %', yr, mm, jsonb_array_length(o), jsonb_array_length(n);
    end if;

    if exists (select 1 from jsonb_array_elements(o) a join jsonb_array_elements(n) b on a->>'clues' = b->>'clues'
               where (a - v_cambian) is distinct from (b - v_cambian)) then
      raise exception 'Cambiaron columnas que no debian cambiar en %-%; se revierte', yr, mm;
    end if;

    if exists (select 1 from jsonb_array_elements(o) a join jsonb_array_elements(n) b on a->>'clues' = b->>'clues'
               where (b->>'hexa_3_dosis')::int  > (a->>'hexa_3_dosis')::int
                  or (b->>'srp_2_dosis')::int   > (a->>'srp_2_dosis')::int
                  or (b->>'neumo_2_dosis')::int > (a->>'neumo_2_dosis')::int
                  or (b->>'rota_2_dosis')::int  > (a->>'rota_2_dosis')::int
                  or (b->>'hepb_0_7_dosis')::int > (a->>'hepb_0_7_dosis')::int
                  or (b->>'dpt_4_dosis')::int   > (a->>'dpt_4_dosis')::int) then
      raise exception 'Una dosis corregida SUBIO en %-%; se revierte', yr, mm;
    end if;
  end loop;

  raise notice 'get_rda_indicators corregida: dosis por clave especifica; filas y demas columnas identicas';
end $$;
