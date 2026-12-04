-- 2026-12-04, pedido del administrador.
-- 1) Un mes ya entregado (según sis_config 'sis_mes_entregado_hasta') no cambia su hoja SIS-06-P aunque un revisor edite
--    los reportes semanales de COVID-19.
-- 2) ADMIN puede guardar una corrección del Movimiento de Biológico aunque no coincida con el SIS-06-P: queda anotada
--    como excepción de conciliación (la hoja no se toca). Los demás roles siguen igual.

create or replace function public.sis06p_resync_covid_revision(p_clues text, p_mes integer, p_anio integer)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  c record;
  w record;
  v_val jsonb;
  v_old jsonb;
  k text;
begin
  if p_anio * 12 + p_mes < 2026 * 12 + 10 then return; end if;
  -- mes ya entregado: la hoja queda como se envió
  if coalesce(make_date(p_anio, p_mes, 1) <= (select valor::date from sis_config where clave = 'sis_mes_entregado_hasta'), false) then return; end if;
  for c in select id, valores from sis06p_capturas
            where clues = p_clues and mes = p_mes and anio = p_anio and estado <> 'BORRADOR' loop
    v_val := coalesce(c.valores, '{}'::jsonb);
    for w in select * from public._sis06p_covid_semanal(p_clues, p_mes, p_anio) loop
      k := w.fila::text;
      v_old := coalesce(v_val -> k, '{}'::jsonb);
      v_val := jsonb_set(v_val, array[k], jsonb_build_object(
        'total', w.total,
        'afro', least(coalesce((v_old ->> 'afro')::numeric, 0), w.total),
        'indigena', least(coalesce((v_old ->> 'indigena')::numeric, 0), w.total),
        'migrante', least(coalesce((v_old ->> 'migrante')::numeric, 0), w.total)), true);
    end loop;
    if v_val is distinct from c.valores then
      perform set_config('sis06p.bypass_lock', 'on', true);
      update sis06p_capturas set valores = v_val where id = c.id;
      perform set_config('sis06p.bypass_lock', 'off', true);
    end if;
  end loop;
end $function$;

create or replace function public.biovac_trg_40_conciliacion_al_corregir()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  v_clues text;
  v_estado_sis text;
  v_dif text;
begin
  select bu.clues into v_clues from biovac_unidades bu where bu.id = new.unidad_id;
  select c.estado into v_estado_sis from sis06p_capturas c where c.clues = v_clues and c.anio = new.anio and c.mes = new.mes;
  if v_estado_sis in ('ENVIADO', 'VALIDADO') then
    v_dif := _sis06p_diferencias_texto(v_clues, new.mes, new.anio);
    if v_dif is not null then
      if _sis_rol_actual() = 'ADMIN' then
        perform set_config('sis06p.bypass_lock', 'on', true);
        update sis06p_capturas set
          excepcion_conciliacion = left('Movimiento corregido por el administrador sin cambiar el SIS-06-P. Diferencias: ' || v_dif, 900),
          excepcion_por = coalesce((select p.usuario from perfiles p where p.id = (select auth.uid())), 'ADMIN'),
          excepcion_en = now()
        where clues = v_clues and anio = new.anio and mes = new.mes;
        perform set_config('sis06p.bypass_lock', 'off', true);
        return new;
      end if;
      raise exception 'No se puede guardar la corrección: el Movimiento de Biológico y el paloteo SIS-06-P no coinciden en: %. Corrige el paloteo (modo revisión) y vuelve a guardar.', v_dif;
    end if;
  end if;
  return new;
end;
$function$;

-- CAMBIO 2026-12-04 (mismo día): noviembre ya estaba cargado a indicadores pero AÚN NO se entrega a estadística, así que
-- el criterio dejó de ser registros_sis. Ahora es sis_config 'sis_mes_entregado_hasta' (primer día del último mes
-- entregado). AL ENTREGAR UN MES, actualizar ese valor:  update sis_config set valor = '2026-11-01' where clave = 'sis_mes_entregado_hasta';
insert into sis_config (clave, valor) select 'sis_mes_entregado_hasta', '2026-10-01'
where not exists (select 1 from sis_config where clave = 'sis_mes_entregado_hasta');
