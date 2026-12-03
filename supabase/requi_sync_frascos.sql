-- Requisiciones manda sobre Control de frascos (Influenza y COVID-19), 2026-12-03.
--
-- Motivo: el municipio reparte a sus unidades y despues la Jurisdiccion corrige cantidades en Requisiciones; el reparto
-- de frascos (que es contra lo que se topa la captura) no se enteraba.
--
-- 1) Al guardar en una requisicion LIGADA a una entrega (influenza_entrega / covid_*_entrega):
--    paso 3 -> fila de la unidad en *_distribucion_frascos; paso 2 -> total del destino en *_remesas.
--    Se sincroniza al final de la transaccion (asi «Traer reparto», que borra y reinserta, no mueve nada).
--    Una unidad o destino SIN ningun renglon en la requisicion no se toca (nunca se deja en cero por omision;
--    para poner cero se captura 0 en la celda).
-- 2) La meta NO se rebasa: la sincronizacion pasa por los mismos topes que el reparto. Si una cantidad de Requisiciones
--    los viola, se rechaza el guardado EN Requisiciones (no queda ni alla ni en el reparto).
--    Influenza topa por meta; COVID-19 conserva sus reglas actuales (covid_reparto_sin_tope_meta.sql).
-- 3) El rol MUNICIPAL ya no puede cambiar el reparto de una entrega que ya esta en Requisiciones.
-- Idempotente. Requiere remesas_hospitales_atomico.sql.

-- ¿Esta entrega ya esta capturada en el paso 3 de una requisicion para este destino? Devuelve su nombre o null.
create or replace function public.frascos_en_requisicion(p_marca text, p_campana text, p_numero integer, p_destino text)
returns text language sql stable security definer set search_path = public as $$
  select format('%s/%s, entrega %s', lpad(r.mes::text, 2, '0'), r.anio, r.entrega)
    from requi_requisiciones r
    join requi_distribucion_unidad du on du.requisicion_id = r.id and du.cantidad > 0
    join requi_unidades u on u.id = du.unidad_id and upper(u.municipio) = upper(p_destino)
    join requi_catalogo_biologicos b on b.id = du.requi_biologico_id
   where case upper(p_marca)
           when 'INFLUENZA' then b.codigo_articulo = '6515' and r.influenza_campana = p_campana and r.influenza_entrega = p_numero
           when 'MODERNA' then b.codigo_articulo = '6502' and r.covid_campana = p_campana and r.covid_moderna_entrega = p_numero
           when 'PFIZER' then b.codigo_articulo = '6506' and r.covid_campana = p_campana and r.covid_pfizer_entrega = p_numero
           else false
         end
   limit 1
$$;
revoke all on function public.frascos_en_requisicion(text, text, integer, text) from public, anon;
grant execute on function public.frascos_en_requisicion(text, text, integer, text) to authenticated;

-- De que vacuna y entrega es un renglon de requisicion (null si no esta ligada).
create or replace function public.requi_entrega_ligada(p_requi uuid, p_bio uuid,
  out marca text, out campana text, out numero integer)
language sql stable security definer set search_path = public as $$
  select case b.codigo_articulo when '6515' then 'INFLUENZA' when '6502' then 'MODERNA' when '6506' then 'PFIZER' end,
         case when b.codigo_articulo = '6515' then r.influenza_campana
              when b.codigo_articulo in ('6502', '6506') then r.covid_campana end,
         case b.codigo_articulo when '6515' then r.influenza_entrega
              when '6502' then r.covid_moderna_entrega when '6506' then r.covid_pfizer_entrega end
    from requi_requisiciones r, requi_catalogo_biologicos b
   where r.id = p_requi and b.id = p_bio
$$;
revoke all on function public.requi_entrega_ligada(uuid, uuid) from public, anon, authenticated;

-- Paso 3 -> fila de la unidad
create or replace function public.requi_sync_unidad(p_requi uuid, p_bio uuid, p_unidad uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  e record;
  u record;
  v_cant integer;
  v_filas integer;
  v_antes integer;
  v_fecha date;
  v_muni text;
  v_lote text;
  v_cad date;
begin
  select * into e from requi_entrega_ligada(p_requi, p_bio);
  if e.marca is null or e.campana is null or e.numero is null then return; end if;
  select clues, upper(municipio) as municipio into u from requi_unidades where id = p_unidad;
  if u.clues is null then return; end if;

  select sum(cantidad)::integer into v_cant from requi_distribucion_unidad
   where requisicion_id = p_requi and requi_biologico_id = p_bio and unidad_id = p_unidad;
  if v_cant is null then return; end if;  -- sin renglones: no se toca

  perform set_config('sirevaq.sync_requi', 'on', true);
  if e.marca = 'INFLUENZA' then
    select count(*), coalesce(sum(cantidad_frascos), 0), min(fecha_entrega), min(municipio), max(lote), max(fecha_caducidad)
      into v_filas, v_antes, v_fecha, v_muni, v_lote, v_cad
      from influenza_distribucion_frascos
     where anio_campana = e.campana and numero_entrega = e.numero and clues = u.clues;
    select coalesce(v_fecha, fecha) into v_fecha from influenza_remesas
     where anio_campana = e.campana and numero_entrega = e.numero;
    if found and v_antes <> v_cant then
      delete from influenza_distribucion_frascos
       where anio_campana = e.campana and numero_entrega = e.numero and clues = u.clues;
      if v_cant > 0 then
        insert into influenza_distribucion_frascos
          (anio_campana, clues, municipio, cantidad_frascos, fecha_entrega, numero_entrega, entregado_por, lote, fecha_caducidad)
        values (e.campana, u.clues, coalesce(v_muni, u.municipio), v_cant, v_fecha, e.numero, 'REQUISICIONES', v_lote, v_cad);
      end if;
    end if;
  else
    select count(*), coalesce(sum(cantidad_frascos), 0), min(fecha_entrega), min(municipio)
      into v_filas, v_antes, v_fecha, v_muni
      from covid_distribucion_frascos
     where anio_campana = e.campana and marca = e.marca and numero_entrega = e.numero and clues = u.clues;
    select coalesce(v_fecha, fecha) into v_fecha from covid_remesas
     where anio_campana = e.campana and marca = e.marca and numero_entrega = e.numero;
    if found and v_antes <> v_cant then
      delete from covid_distribucion_frascos
       where anio_campana = e.campana and marca = e.marca and numero_entrega = e.numero and clues = u.clues;
      if v_cant > 0 then
        insert into covid_distribucion_frascos
          (anio_campana, marca, clues, municipio, cantidad_frascos, fecha_entrega, numero_entrega, entregado_por)
        values (e.campana, e.marca, u.clues, coalesce(v_muni, u.municipio), v_cant, v_fecha, e.numero, 'REQUISICIONES');
      end if;
    end if;
  end if;
  perform set_config('sirevaq.sync_requi', '', true);
end $$;
revoke all on function public.requi_sync_unidad(uuid, uuid, uuid) from public, anon, authenticated;

-- Paso 2 -> total del destino en la remesa (y el total de la entrega)
create or replace function public.requi_sync_destino(p_requi uuid, p_bio uuid, p_destino text)
returns void language plpgsql security definer set search_path = public as $$
declare
  e record;
  v_dest text := upper(p_destino);
  v_cant integer;
  v_asig jsonb;
  v_total integer;
  v_id uuid;
begin
  if v_dest not in ('QUERETARO', 'CORREGIDORA', 'MARQUES', 'HUIMILPAN', 'NHG', 'HENM') then return; end if;
  select * into e from requi_entrega_ligada(p_requi, p_bio);
  if e.marca is null or e.campana is null or e.numero is null then return; end if;

  select sum(cantidad)::integer into v_cant from requi_distribucion_municipio
   where requisicion_id = p_requi and requi_biologico_id = p_bio and upper(municipio) = v_dest;
  if v_cant is null then return; end if;

  if e.marca = 'INFLUENZA' then
    select id, asignacion into v_id, v_asig from influenza_remesas
     where anio_campana = e.campana and numero_entrega = e.numero for update;
  else
    select id, asignacion into v_id, v_asig from covid_remesas
     where anio_campana = e.campana and marca = e.marca and numero_entrega = e.numero for update;
  end if;
  if v_id is null or coalesce(nullif(v_asig ->> v_dest, '')::numeric, 0) = v_cant then return; end if;

  v_asig := v_asig || jsonb_build_object(v_dest, v_cant);
  select coalesce(sum(value::numeric), 0)::integer into v_total from jsonb_each_text(v_asig)
   where key in ('QUERETARO', 'CORREGIDORA', 'MARQUES', 'HUIMILPAN', 'NHG', 'HENM');

  perform set_config('sirevaq.sync_requi', 'on', true);
  if e.marca = 'INFLUENZA' then
    update influenza_remesas set asignacion = v_asig, total_frascos = v_total, updated_at = now() where id = v_id;
  else
    update covid_remesas set asignacion = v_asig, total_frascos = v_total, updated_at = now() where id = v_id;
  end if;
  perform set_config('sirevaq.sync_requi', '', true);
end $$;
revoke all on function public.requi_sync_destino(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.requi_trg_sync_unidad() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op <> 'INSERT' then perform requi_sync_unidad(old.requisicion_id, old.requi_biologico_id, old.unidad_id); end if;
  if tg_op <> 'DELETE' then perform requi_sync_unidad(new.requisicion_id, new.requi_biologico_id, new.unidad_id); end if;
  return null;
exception when check_violation then
  raise exception 'No se guardó en Requisiciones. %', sqlerrm using errcode = '23514';
end $$;
create or replace function public.requi_trg_sync_destino() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op <> 'INSERT' then perform requi_sync_destino(old.requisicion_id, old.requi_biologico_id, old.municipio); end if;
  if tg_op <> 'DELETE' then perform requi_sync_destino(new.requisicion_id, new.requi_biologico_id, new.municipio); end if;
  return null;
exception when check_violation then
  raise exception 'No se guardó en Requisiciones. %', sqlerrm using errcode = '23514';
end $$;
revoke all on function public.requi_trg_sync_unidad() from public, anon, authenticated;
revoke all on function public.requi_trg_sync_destino() from public, anon, authenticated;

drop trigger if exists trg_requi_sync_frascos_unidad on public.requi_distribucion_unidad;
create constraint trigger trg_requi_sync_frascos_unidad
  after insert or update or delete on public.requi_distribucion_unidad
  deferrable initially deferred for each row execute function public.requi_trg_sync_unidad();
drop trigger if exists trg_requi_sync_frascos_destino on public.requi_distribucion_municipio;
create constraint trigger trg_requi_sync_frascos_destino
  after insert or update or delete on public.requi_distribucion_municipio
  deferrable initially deferred for each row execute function public.requi_trg_sync_destino();

-- Candado: el municipio no cambia una entrega que ya esta en Requisiciones
create or replace function public.frascos_trg_candado_requisicion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  f jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_requi text;
begin
  if coalesce(current_setting('sirevaq.sync_requi', true), '') <> 'on'
     and exists (select 1 from perfiles p where p.id = (select auth.uid()) and upper(p.rol) = 'MUNICIPAL') then
    v_requi := frascos_en_requisicion(coalesce(f ->> 'marca', 'INFLUENZA'), f ->> 'anio_campana',
                                      (f ->> 'numero_entrega')::integer, f ->> 'municipio');
    if v_requi is not null then
      raise exception 'Esta entrega ya está en Requisiciones (%): los cambios los hace la Jurisdicción ahí.', v_requi
        using errcode = '42501';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function public.frascos_trg_candado_requisicion() from public, anon, authenticated;

drop trigger if exists trg_covid_dist_candado_requisicion on public.covid_distribucion_frascos;
create trigger trg_covid_dist_candado_requisicion
  before insert or update or delete on public.covid_distribucion_frascos
  for each row execute function public.frascos_trg_candado_requisicion();
drop trigger if exists trg_influenza_dist_candado_requisicion on public.influenza_distribucion_frascos;
create trigger trg_influenza_dist_candado_requisicion
  before insert or update or delete on public.influenza_distribucion_frascos
  for each row execute function public.frascos_trg_candado_requisicion();
