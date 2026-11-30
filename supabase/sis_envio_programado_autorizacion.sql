-- «Cerrar y programar envío» con AUTORIZACIÓN del municipal.
-- La unidad SOLICITA programar (queda cerrada/congelada y la programación PENDIENTE). Solo cuando el municipal
-- (o jurisdicción/admin) la AUTORIZA, el cron la envía en la fecha elegida. El municipal puede autorizar, o rechazar
-- con motivo (misma RPC de revocar). Si llega la fecha de envío sin autorización, la programación VENCE: la unidad
-- queda abierta y envía ella misma dentro de la ventana (no hay punto muerto).
-- ADITIVA e idempotente.
alter table public.sis06p_capturas
  add column if not exists programacion_autorizada_en timestamptz,
  add column if not exists programacion_autorizada_por text;
alter table public.sis06p_programaciones drop constraint if exists sis06p_programaciones_accion_check;
alter table public.sis06p_programaciones add constraint sis06p_programaciones_accion_check
  check (accion in ('PROGRAMADO','DESPROGRAMADO','REVOCADO','EJECUTADO','FALLIDO','AUTORIZADO','VENCIDA'));

create or replace function public.sis06p_trg_08_programacion()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if coalesce(current_setting('sis06p.bypass_lock', true), 'off') = 'on' then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    new.envio_programado_en := null;
    new.envio_programado_para := null;
    new.envio_programado_por := null;
    new.envio_programado_dias_antes := null;
    new.programacion_revocada_en := null;
    new.programacion_autorizada_en := null;
    new.programacion_autorizada_por := null;
    return new;
  end if;

  if _sis_rol_actual() = 'UNIDAD' and old.envio_programado_en is not null then
    raise exception 'Tu SINBA-SIS está cerrado y programado para el %. Si necesitas editar, cancela la programación primero.',
      to_char(old.envio_programado_para, 'DD/MM/YYYY');
  end if;

  if tg_op = 'UPDATE' then
    new.envio_programado_en := old.envio_programado_en;
    new.envio_programado_para := old.envio_programado_para;
    new.envio_programado_por := old.envio_programado_por;
    new.envio_programado_dias_antes := old.envio_programado_dias_antes;
    new.programacion_revocada_en := old.programacion_revocada_en;
    new.programacion_autorizada_en := old.programacion_autorizada_en;
    new.programacion_autorizada_por := old.programacion_autorizada_por;
    return new;
  end if;
  return old;
end;
$function$;

create or replace function public.sis06p_programar_envio(p_captura_id uuid, p_usuario text, p_fecha date default null)
 returns date
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_rol text; v_clues_perfil text; c record; v_vent record; v_hoy date := (now() at time zone 'America/Mexico_City')::date;
  v_para date; v_fin_mes date; v_prob text; v_admin boolean; v_mov_id uuid; v_mov_estado text;
begin
  select upper(p.rol), p.clues into v_rol, v_clues_perfil
  from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI';
  if v_rol is null or v_rol not in ('UNIDAD','ADMIN') then
    raise exception 'Solo la unidad (o el administrador) puede programar el envío.';
  end if;
  v_admin := (v_rol = 'ADMIN');

  select * into c from sis06p_capturas where id = p_captura_id for update;
  if c.id is null then raise exception 'Concentrado % no existe.', p_captura_id; end if;
  if not v_admin and c.clues is distinct from v_clues_perfil then
    raise exception 'No puedes programar el envío de otra unidad.';
  end if;
  if c.estado <> 'BORRADOR' then
    raise exception 'Este concentrado ya está en estado %: no se puede programar.', c.estado;
  end if;
  if c.envio_programado_en is not null then
    raise exception 'Este SINBA-SIS ya está programado para enviarse el %.', to_char(c.envio_programado_para, 'DD/MM/YYYY');
  end if;

  select * into v_vent from sis06p_ventana_envio(c.anio, c.mes);
  if v_vent.dentro_envio then
    raise exception 'Ya estás dentro de la ventana de envío: usa «Enviar» en lugar de programar.';
  end if;
  if not v_vent.dentro_prellenado and not v_admin then
    raise exception 'Fuera de la ventana de captura de este mes (% a %).', v_vent.inicio_prellenado, v_vent.fin_envio;
  end if;

  if c.programacion_revocada_en is not null and not v_admin then
    raise exception 'El municipal revocó tu programación anterior. Podrás volver a cerrar hasta que abra la ventana de envío (%).',
      to_char(v_vent.inicio_envio, 'DD/MM/YYYY');
  end if;

  v_para := coalesce(p_fecha, v_vent.inicio_envio);
  if v_para < v_vent.inicio_envio or v_para > v_vent.fin_envio then
    raise exception 'La fecha de envío debe estar entre % y % (ventana de envío del mes).',
      to_char(v_vent.inicio_envio, 'DD/MM/YYYY'), to_char(v_vent.fin_envio, 'DD/MM/YYYY');
  end if;

  v_prob := _sis06p_problema_para_enviar(p_captura_id, v_admin);
  if v_prob is not null then raise exception '%', v_prob; end if;

  -- Ensayo del cierre del Movimiento (existencias negativas, lotes que caducan, frascos a medio resolver):
  -- se ejecuta y se deshace, para no programar algo que el día del envío fallaría.
  select m.id, m.estado into v_mov_id, v_mov_estado
  from biovac_movimientos m join biovac_unidades bu on bu.id = m.unidad_id
  where bu.clues = c.clues and m.anio = c.anio and m.mes = c.mes;
  if v_mov_estado = 'BORRADOR' then
    begin
      perform set_config('sis06p.cierre_por_envio', 'on', true);
      perform biovac_cerrar_mes(v_mov_id, p_usuario);
      raise exception 'ENSAYO_CIERRE_OK';
    exception when others then
      perform set_config('sis06p.cierre_por_envio', 'off', true);
      if sqlerrm <> 'ENSAYO_CIERRE_OK' then
        raise exception '%', sqlerrm;
      end if;
    end;
  end if;

  v_fin_mes := (make_date(c.anio, c.mes, 1) + interval '1 month' - interval '1 day')::date;

  perform set_config('sis06p.bypass_lock', 'on', true);
  update sis06p_capturas
  set envio_programado_en = now(),
      envio_programado_para = v_para,
      envio_programado_por = p_usuario,
      envio_programado_dias_antes = greatest(0, v_fin_mes - v_hoy),
      programacion_revocada_en = null,
      programacion_autorizada_en = null, programacion_autorizada_por = null
  where id = p_captura_id;
  perform set_config('sis06p.bypass_lock', 'off', true);

  insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, programado_para, dias_antes)
  values (p_captura_id, c.clues, c.municipio, c.mes, c.anio, 'PROGRAMADO', p_usuario, v_rol, v_para, greatest(0, v_fin_mes - v_hoy));
  return v_para;
end;
$function$;

create or replace function public.sis06p_desprogramar_envio(p_captura_id uuid, p_usuario text, p_motivo text default null)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_rol text; v_clues_perfil text; c record;
begin
  select upper(p.rol), p.clues into v_rol, v_clues_perfil
  from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI';
  if v_rol is null or v_rol not in ('UNIDAD','ADMIN') then
    raise exception 'Solo la unidad (o el administrador) puede cancelar su programación.';
  end if;
  select * into c from sis06p_capturas where id = p_captura_id for update;
  if c.id is null then raise exception 'Concentrado no existe.'; end if;
  if v_rol = 'UNIDAD' and c.clues is distinct from v_clues_perfil then
    raise exception 'No puedes cancelar la programación de otra unidad.';
  end if;
  if c.estado <> 'BORRADOR' or c.envio_programado_en is null then
    raise exception 'Este SINBA-SIS no tiene un envío programado que cancelar.';
  end if;

  perform set_config('sis06p.bypass_lock', 'on', true);
  update sis06p_capturas
  set envio_programado_en = null, envio_programado_para = null, envio_programado_por = null,
      envio_programado_dias_antes = null,
      programacion_autorizada_en = null, programacion_autorizada_por = null
  where id = p_captura_id;
  perform set_config('sis06p.bypass_lock', 'off', true);

  insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, motivo, programado_para, dias_antes)
  values (p_captura_id, c.clues, c.municipio, c.mes, c.anio, 'DESPROGRAMADO', p_usuario, v_rol,
          nullif(btrim(coalesce(p_motivo, '')), ''), c.envio_programado_para, c.envio_programado_dias_antes);
end;
$function$;

create or replace function public.sis06p_revocar_programacion(p_captura_id uuid, p_usuario text, p_motivo text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_perfil perfiles%rowtype; v_rol text; c record;
begin
  select * into v_perfil from perfiles where id = (select auth.uid()) and activo = 'SI';
  v_rol := upper(coalesce(v_perfil.rol, ''));
  if v_rol not in ('MUNICIPAL','JURISDICCIONAL','ADMIN') then
    raise exception 'Solo el municipal, la jurisdicción o el administrador pueden revocar una programación.';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) < 15 then
    raise exception 'Escribe el motivo de la revocación (mínimo 15 caracteres): la unidad lo verá.';
  end if;
  select * into c from sis06p_capturas where id = p_captura_id for update;
  if c.id is null then raise exception 'Concentrado no existe.'; end if;
  if v_rol = 'MUNICIPAL' and not _sis_municipal_alcanza(v_perfil, c.municipio) then
    raise exception 'Fuera de tu alcance de municipios.';
  end if;
  if c.estado <> 'BORRADOR' or c.envio_programado_en is null then
    raise exception 'Este SINBA-SIS no tiene un envío programado que revocar.';
  end if;

  perform set_config('sis06p.bypass_lock', 'on', true);
  update sis06p_capturas
  set envio_programado_en = null, envio_programado_para = null, envio_programado_por = null,
      envio_programado_dias_antes = null, programacion_revocada_en = now(),
      programacion_autorizada_en = null, programacion_autorizada_por = null
  where id = p_captura_id;
  perform set_config('sis06p.bypass_lock', 'off', true);

  insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, motivo, programado_para, dias_antes)
  values (p_captura_id, c.clues, c.municipio, c.mes, c.anio, 'REVOCADO', p_usuario, v_rol,
          btrim(p_motivo), c.envio_programado_para, c.envio_programado_dias_antes);
end;
$function$;

create or replace function public.sis06p_ejecutar_envios_programados()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  c record; v_hoy date := (now() at time zone 'America/Mexico_City')::date;
  v_n int := 0; v_prob text; v_mov_id uuid; v_mov_estado text; v_usuario text;
begin
  -- Programaciones que el municipal NO autorizó a tiempo: llegó la fecha de envío y siguen pendientes. Se cancelan
  -- (la unidad queda abierta y puede enviar ella misma dentro de la ventana) y se deja constancia.
  for c in
    select * from sis06p_capturas
    where estado = 'BORRADOR' and envio_programado_en is not null and programacion_autorizada_en is null
      and envio_programado_para <= v_hoy
  loop
    perform set_config('sis06p.bypass_lock', 'on', true);
    update sis06p_capturas
    set envio_programado_en = null, envio_programado_para = null, envio_programado_por = null,
        envio_programado_dias_antes = null
    where id = c.id;
    perform set_config('sis06p.bypass_lock', 'off', true);
    insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, motivo, programado_para, dias_antes)
    values (c.id, c.clues, c.municipio, c.mes, c.anio, 'VENCIDA', c.envio_programado_por, 'SISTEMA',
            'El municipal no la autorizó antes de la fecha de envío.', c.envio_programado_para, c.envio_programado_dias_antes);
  end loop;

  for c in
    select * from sis06p_capturas
    where estado = 'BORRADOR' and envio_programado_en is not null and programacion_autorizada_en is not null
      and envio_programado_para <= v_hoy
    order by envio_programado_para, clues
  loop
    begin
      v_usuario := coalesce(c.envio_programado_por, 'Envío programado');
      v_prob := _sis06p_problema_para_enviar(c.id, false);
      if v_prob is not null then raise exception '%', v_prob; end if;

      select m.id, m.estado into v_mov_id, v_mov_estado
      from biovac_movimientos m join biovac_unidades bu on bu.id = m.unidad_id
      where bu.clues = c.clues and m.anio = c.anio and m.mes = c.mes for update of m;

      if v_mov_estado = 'BORRADOR' then
        perform set_config('sis06p.cierre_por_envio', 'on', true);
        perform biovac_cerrar_mes(v_mov_id, v_usuario);
        perform set_config('sis06p.cierre_por_envio', 'off', true);
      end if;

      perform set_config('sis06p.bypass_lock', 'on', true);
      update sis06p_capturas
      set estado = 'ENVIADO', enviado_en = now(), enviado_por = v_usuario,
          sin_movimiento = (_sis06p_dosis_del_mes(c.clues, c.mes, c.anio) = 0),
          editado_por = 'UNIDAD', updated_at = now()
      where id = c.id;
      perform set_config('sis06p.bypass_lock', 'off', true);

      insert into sis06p_correcciones (captura_id, clues, municipio, mes, anio, usuario, rol, tipo, detalle, reconocido_por_unidad)
      values (c.id, c.clues, c.municipio, c.mes, c.anio, v_usuario, 'UNIDAD', 'MARCADOR_ENVIADO', 'Envío automático programado', true);
      insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, programado_para, dias_antes)
      values (c.id, c.clues, c.municipio, c.mes, c.anio, 'EJECUTADO', v_usuario, 'SISTEMA', c.envio_programado_para, c.envio_programado_dias_antes);
      v_n := v_n + 1;
    exception when others then
      perform set_config('sis06p.cierre_por_envio', 'off', true);
      perform set_config('sis06p.bypass_lock', 'on', true);
      update sis06p_capturas
      set envio_programado_en = null, envio_programado_para = null, envio_programado_por = null,
          envio_programado_dias_antes = null, programacion_autorizada_en = null, programacion_autorizada_por = null
      where id = c.id;
      perform set_config('sis06p.bypass_lock', 'off', true);
      insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, motivo, programado_para, dias_antes)
      values (c.id, c.clues, c.municipio, c.mes, c.anio, 'FALLIDO', c.envio_programado_por, 'SISTEMA', left(SQLERRM, 600),
              c.envio_programado_para, c.envio_programado_dias_antes);
    end;
  end loop;
  return v_n;
end;
$function$;

create or replace function public.sis06p_autorizar_programacion(p_captura_id uuid, p_usuario text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_perfil perfiles%rowtype; v_rol text; c record;
begin
  select * into v_perfil from perfiles where id = (select auth.uid()) and activo = 'SI';
  v_rol := upper(coalesce(v_perfil.rol, ''));
  if v_rol not in ('MUNICIPAL','JURISDICCIONAL','ADMIN') then
    raise exception 'Solo el municipal, la jurisdicción o el administrador pueden autorizar una programación.';
  end if;
  select * into c from sis06p_capturas where id = p_captura_id for update;
  if c.id is null then raise exception 'Concentrado no existe.'; end if;
  if v_rol = 'MUNICIPAL' and not _sis_municipal_alcanza(v_perfil, c.municipio) then
    raise exception 'Fuera de tu alcance de municipios.';
  end if;
  if c.estado <> 'BORRADOR' or c.envio_programado_en is null then
    raise exception 'Este SINBA-SIS no tiene una programación pendiente.';
  end if;
  if c.programacion_autorizada_en is not null then
    raise exception 'Esta programación ya está autorizada.';
  end if;
  perform set_config('sis06p.bypass_lock', 'on', true);
  update sis06p_capturas set programacion_autorizada_en = now(), programacion_autorizada_por = p_usuario where id = p_captura_id;
  perform set_config('sis06p.bypass_lock', 'off', true);
  insert into sis06p_programaciones (captura_id, clues, municipio, mes, anio, accion, usuario, rol, programado_para, dias_antes)
  values (p_captura_id, c.clues, c.municipio, c.mes, c.anio, 'AUTORIZADO', p_usuario, v_rol, c.envio_programado_para, c.envio_programado_dias_antes);
end;
$function$;
grant execute on function public.sis06p_autorizar_programacion(uuid, text) to authenticated;
revoke execute on function public.sis06p_autorizar_programacion(uuid, text) from anon, public;

-- Avisos en la app: PROGRAMADO (llega a los revisores: hay que autorizar); AUTORIZADO / VENCIDA / REVOCADO / FALLIDO (a la unidad).
create or replace function public._sis06p_trg_avisar_programacion()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $fn$
declare
  v_meses text[] := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  v_per text := v_meses[new.mes] || ' ' || new.anio;
  v_titulo text; v_msg text; v_tipo text := 'WARN'; v_motivo text := nullif(btrim(coalesce(new.motivo, '')), '');
  v_para text := to_char(new.programado_para, 'DD/MM/YYYY');
begin
  if new.accion not in ('REVOCADO', 'FALLIDO', 'PROGRAMADO', 'AUTORIZADO', 'VENCIDA') then return new; end if;

  if new.accion = 'PROGRAMADO' then
    v_titulo := 'Programación de envío por autorizar: SINBA-SIS de ' || v_per;
    v_msg := 'La unidad cerró su SINBA-SIS y pidió enviarlo el ' || v_para || '. No se enviará hasta que el municipal lo autorice (o lo rechace con motivo).';
  elsif new.accion = 'AUTORIZADO' then
    v_tipo := 'INFO';
    v_titulo := 'El municipal autorizó el envío programado de tu SINBA-SIS de ' || v_per;
    v_msg := 'Se enviará solo el ' || v_para || '.';
  elsif new.accion = 'VENCIDA' then
    v_titulo := 'La programación de envío de tu SINBA-SIS de ' || v_per || ' no fue autorizada';
    v_msg := 'Llegó la fecha de envío (' || v_para || ') sin autorización del municipal. Tu captura quedó abierta: envíala tú dentro de la ventana de envío.';
  elsif new.accion = 'REVOCADO' then
    v_titulo := 'El municipal rechazó el envío programado de tu SINBA-SIS de ' || v_per;
    v_msg := 'Motivo: ' || coalesce(v_motivo, 'sin motivo') || '. Tu captura quedó abierta: sigue registrando y envía cuando abra la ventana de envío '
             || '(no podrás volver a programar este mes antes de esa fecha).';
  else
    v_titulo := 'No se pudo enviar automáticamente tu SINBA-SIS de ' || v_per;
    v_msg := 'El envío programado no se hizo: ' || coalesce(v_motivo, 'error desconocido') || ' Tu captura quedó abierta: corrígelo y vuelve a cerrarlo o envíalo.';
  end if;

  insert into notificaciones (id, created_ts, created_date, from_usuario, from_rol, target_scope, target_municipio, target_clues,
                              target_usuario, type, title, message, meta_json, status)
  values ('NOTIF:SISPROG:' || new.id::text, now(), (now() at time zone 'America/Mexico_City')::date,
          coalesce(new.usuario, 'Sistema'), new.rol, 'CLUES', new.municipio, new.clues, null,
          v_tipo, v_titulo, v_msg,
          to_jsonb(json_build_object('source', 'SIS06P_PROG', 'clues', new.clues, 'mes', new.mes, 'anio', new.anio, 'accion', new.accion)::text),
          'UNREAD');
  return new;
exception when others then
  raise warning 'sis06p: no se pudo avisar la programación %: %', new.id, sqlerrm;
  return new;
end;
$fn$;
