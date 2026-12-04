-- =============================================================================
-- SINBA-SIS de HOSPITALES (HENM QTSSA001740, NHGQ QTSSA002901): se liberan para exportar/imprimir
-- EN CUANTO LA JURISDICCIÓN LOS VALIDA.
--
-- Antes dependían de "el municipio cerró el mes", que solo reconoce la fila JS1-. Los hospitales no
-- cierran una fila JS1- (su Movimiento es el de su propia CLUES): quedaban VALIDADOS sin liberar.
-- Las unidades de los municipios conservan la regla de sis_liberacion_al_cerrar_municipio.sql.
-- =============================================================================

create or replace function public.sis06p_marcar_validado(p_captura_id uuid, p_usuario text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_rol text;
  v_municipios_allowed text[];
  v_clues_fila text;
  v_municipio text;
  v_mes int;
  v_anio int;
  v_estado text;
  v_dif text;
begin
  select upper(p.rol), p.municipios_allowed into v_rol, v_municipios_allowed
  from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI';

  if v_rol not in ('MUNICIPAL','JURISDICCIONAL','ADMIN') then
    raise exception 'Rol % no puede validar concentrados.', v_rol;
  end if;

  select clues, municipio, mes, anio, estado
    into v_clues_fila, v_municipio, v_mes, v_anio, v_estado
  from sis06p_capturas where id = p_captura_id
  for update;

  if v_clues_fila is null then
    raise exception 'Concentrado % no existe.', p_captura_id;
  end if;
  if v_rol = 'MUNICIPAL' and not (v_municipio = any(v_municipios_allowed)) then
    raise exception 'Fuera de tu alcance de municipios.';
  end if;
  if v_estado <> 'ENVIADO' then
    raise exception 'Solo se puede validar un concentrado ENVIADO (estado actual: %).', v_estado;
  end if;

  v_dif := _sis06p_diferencias_texto(v_clues_fila, v_mes, v_anio);
  if v_dif is not null then
    raise exception 'No se puede validar: el paloteo SIS-06-P y el Movimiento de Biológico no coinciden en: %. Corrige el que esté mal (modo revisión) y vuelve a validar.', v_dif;
  end if;

  perform set_config('sis06p.bypass_lock', 'on', true);
  update sis06p_capturas
  set estado = 'VALIDADO', validado_en = now(), validado_por = p_usuario,
      editado_por = v_rol, updated_at = now(), liberado_en = null
  where id = p_captura_id;
  perform set_config('sis06p.bypass_lock', 'off', true);

  insert into sis06p_correcciones (captura_id, clues, municipio, mes, anio, usuario, rol, tipo, reconocido_por_unidad)
  values (p_captura_id, v_clues_fila, v_municipio, v_mes, v_anio, p_usuario, v_rol, 'MARCADOR_VALIDADO', true);

  -- Hospitales: se liberan al validar. Unidades de municipio: cuando el municipio cierra el mes
  -- (si ya estaba cerrado, al instante).
  if v_clues_fila in ('QTSSA001740','QTSSA002901')
     or public._sis06p_municipio_cerrado(v_municipio, v_anio, v_mes) then
    perform public._sis06p_liberar_captura(p_captura_id);
  end if;
end;
$function$;

-- Texto del aviso: a un hospital no se le habla del cierre del municipio.
create or replace function public._sis06p_avisar_validacion(p_captura_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $fn$
declare
  c record;
  v_usuario text;
  v_notif_id text;
  v_mes text;
  v_meses text[] := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  v_key text;
begin
  select clues, municipio, mes, anio, validado_por, excepcion_conciliacion
    into c from sis06p_capturas where id = p_captura_id;
  if c.clues is null then return; end if;

  select usuario into v_usuario from perfiles where id = (select auth.uid());
  v_mes := v_meses[c.mes];
  v_notif_id := 'NOTIF:SISVAL:' || p_captura_id::text || ':' || floor(extract(epoch from clock_timestamp()))::text;

  insert into notificaciones (id, created_ts, created_date, from_usuario, from_rol, target_scope, target_municipio, target_clues,
                              target_usuario, type, title, message, meta_json, status)
  values (v_notif_id, now(), (now() at time zone 'America/Mexico_City')::date, coalesce(v_usuario, c.validado_por),
          (select upper(rol) from perfiles where id = (select auth.uid())), 'CLUES', c.municipio, c.clues, null,
          'SIS_VALIDADO',
          'Tu SINBA-SIS de ' || v_mes || ' ' || c.anio || ' ya es definitivo',
          'Tu SINBA-SIS de ' || v_mes || ' ' || c.anio || ' (SIS-06-P, Movimiento, SIS-SS-CE-H e Influenza) '
            || case when c.clues in ('QTSSA001740','QTSSA002901')
                    then 'fue validado por la jurisdicción. '
                    else 'fue validado y el municipio ya cerró el mes. ' end
            || 'Ya no se puede editar: puedes exportar el Excel oficial y el PDF, e imprimirlo.'
            || case when c.excepcion_conciliacion is not null then ' Se validó con una excepción de conciliación: ' || c.excepcion_conciliacion else '' end,
          to_jsonb(json_build_object('source', 'SIS06P', 'clues', c.clues, 'mes', c.mes, 'anio', c.anio)::text),
          'UNREAD');

  begin
    select decrypted_secret into v_key from vault.decrypted_secrets where name = 'cron_email_alerts_service_role_key';
    if v_key is not null then
      perform net.http_post(
        url := 'https://utclfqjietlxzlorxhrs.supabase.co/functions/v1/sis-validado-correo',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_key),
        body := jsonb_build_object('notificacion_id', v_notif_id, 'captura_id', p_captura_id),
        timeout_milliseconds := 20000);
    end if;
  exception when others then
    raise warning 'sis06p: no se pudo pedir el correo de validacion: %', sqlerrm;
  end;
exception when others then
  raise warning 'sis06p: no se pudo avisar la validacion de %: %', p_captura_id, sqlerrm;
end;
$fn$;

-- Hospitales que ya estaban validados y retenidos (envía el aviso y el correo).
select public._sis06p_liberar_captura(c.id)
  from sis06p_capturas c
 where c.clues in ('QTSSA001740','QTSSA002901')
   and c.estado = 'VALIDADO' and c.liberado_en is null;
