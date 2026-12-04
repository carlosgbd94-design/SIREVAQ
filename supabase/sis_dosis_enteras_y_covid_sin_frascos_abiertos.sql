-- 2026-12-04, pedido del administrador.
-- 1) Las dosis aplicadas y desechadas del Movimiento van en números enteros (todos los biológicos). Solo se revisa lo que
--    se escribe o cambia: los decimales ya guardados no estorban para editar otras casillas.
-- 2) COVID-19 (Moderna y Pfizer) se trata como BCG y SR: no se puede enviar, cerrar ni guardar una corrección con un
--    frasco abierto (existencia con decimales).

create or replace function public.biovac_trg_17_dosis_enteras()
returns trigger language plpgsql set search_path to 'public' as $function$
declare
  v_campo text;
  v_nuevo numeric;
begin
  foreach v_campo in array array['aplicadas_a', 'aplicadas_b', 'desechadas_a', 'desechadas_b'] loop
    v_nuevo := (to_jsonb(new) ->> v_campo)::numeric;
    if v_nuevo is not null and v_nuevo <> trunc(v_nuevo)
       and (tg_op = 'INSERT' or v_nuevo is distinct from (to_jsonb(old) ->> v_campo)::numeric) then
      raise exception 'Las dosis van en números enteros, sin decimales (se capturó %).', trim_scale(v_nuevo);
    end if;
  end loop;
  return new;
end $function$;

drop trigger if exists trg_biovac_17_dosis_enteras on public.biovac_renglones;
create trigger trg_biovac_17_dosis_enteras
before insert or update on public.biovac_renglones
for each row execute function public.biovac_trg_17_dosis_enteras();

update public.biovac_catalogo_biologicos set frasco_desecho_mismo_dia = true
where clave in ('COVID_MODERNA', 'COVID_PFIZER');

-- Frascos que quedan a medias en un Movimiento, en texto («Moderna lote X (sobran 2 dosis)»); null si no hay.
create or replace function public._biovac_frascos_abiertos_texto(p_movimiento_id uuid)
returns text language sql stable security definer set search_path to 'public' as $function$
  select string_agg(x.txt, '; ' order by x.txt)
  from (
    select case cb.clave when 'COVID_MODERNA' then 'COVID-19 Moderna' when 'COVID_PFIZER' then 'COVID-19 Pfizer' else cb.clave end
           || ' lote ' || l.numero_lote || ' (existencia ' || trim_scale(round(r.existencia_final_frascos, 2)) || ' frascos)' as txt
    from biovac_renglones r
    join biovac_lotes l on l.id = r.lote_id
    join biovac_catalogo_biologicos cb on cb.id = l.biologico_id
    where r.movimiento_id = p_movimiento_id and r.categoria = 'NORMAL' and cb.frasco_desecho_mismo_dia
      and abs(r.existencia_final_frascos - round(r.existencia_final_frascos)) > 0.0001
  ) x
$function$;
revoke all on function public._biovac_frascos_abiertos_texto(uuid) from public, anon, authenticated;

do $do$
declare
  d text;
  n text;
begin
  -- cerrar mes (lo usa también «Enviar»)
  d := pg_get_functiondef('public.biovac_cerrar_mes(uuid,text)'::regprocedure);
  n := regexp_replace(d, 'select count\(\*\) into v_fraccionarios.*?end if;\s*(?=select unidad_id, anio, mes into v_unidad)',
$r$if _biovac_frascos_abiertos_texto(p_movimiento_id) is not null then
    raise exception 'No se puede cerrar: quedan frascos abiertos de biológico que se desecha al abrirlo (COVID-19, BCG, SR): %. Registra como desechadas las dosis sobrantes y vuelve a intentar.', _biovac_frascos_abiertos_texto(p_movimiento_id);
  end if;

  $r$);
  if n = d then raise exception 'biovac_cerrar_mes: no se encontró el bloque de frascos'; end if;
  execute n;

  -- guardar corrección
  d := pg_get_functiondef('public.biovac_aplicar_correccion(uuid,text,uuid)'::regprocedure);
  n := regexp_replace(d, 'select count\(\*\) into v_malos\s+?from biovac_renglones r\s+?join biovac_lotes.*?end if;',
$r$if _biovac_frascos_abiertos_texto(p_movimiento_id) is not null then
    raise exception 'No se puede guardar la corrección: quedan frascos abiertos de biológico que se desecha al abrirlo (COVID-19, BCG, SR): %.', _biovac_frascos_abiertos_texto(p_movimiento_id);
  end if;$r$);
  if n = d then raise exception 'biovac_aplicar_correccion: no se encontró el bloque de frascos'; end if;
  execute n;

  -- aviso previo (envíos programados)
  d := pg_get_functiondef('public._sis06p_problema_para_enviar(uuid,boolean)'::regprocedure);
  n := replace(d, 'v_dif := _sis06p_diferencias_texto(c.clues, c.mes, c.anio);',
$r$if v_mov_estado = 'BORRADOR' and _biovac_frascos_abiertos_texto(v_mov_id) is not null then
    return 'Quedan frascos abiertos de biológico que se desecha al abrirlo (COVID-19, BCG, SR): ' || _biovac_frascos_abiertos_texto(v_mov_id) || '. Registra como desechadas las dosis sobrantes.';
  end if;

  v_dif := _sis06p_diferencias_texto(c.clues, c.mes, c.anio);$r$);
  if n = d then raise exception '_sis06p_problema_para_enviar: no se encontró el ancla'; end if;
  execute n;
end $do$;
