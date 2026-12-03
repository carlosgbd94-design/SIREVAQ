-- Hospitales (HENM, NHGQ): su entrega se registra en la MISMA operacion que la asignacion de la entrega.
--
-- Motivo (2026-12-03): son destino y unidad a la vez. La app guardaba la remesa y despues, en llamadas aparte, la fila de
-- cada hospital; HENM se quedo sin sus 30 frascos de Moderna (entrega 2) y no pudo reportar dosis (tope «recibido»).
-- Ahora la base la registra sola al guardar covid_remesas / influenza_remesas: o se guarda todo o nada (si un candado de
-- la fila del hospital la rechaza, tampoco se guarda la remesa). Solo reescribe si la fila difiere de la asignacion.
-- Los municipios no cambian: su reparto a unidades lo captura cada municipio.
-- Idempotente.

create or replace function public.covid_remesas_registra_hospitales()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  h record;
  v_cant integer;
  v_filas integer;
  v_igual integer;
begin
  for h in select * from (values ('HENM', 'QTSSA001740'), ('NHG', 'QTSSA002901')) as t(destino, clues) loop
    v_cant := coalesce(nullif(new.asignacion ->> h.destino, '')::numeric, 0)::integer;
    select count(*), count(*) filter (where d.clues = h.clues and d.cantidad_frascos = v_cant and d.fecha_entrega = new.fecha)
      into v_filas, v_igual
      from covid_distribucion_frascos d
     where d.anio_campana = new.anio_campana and d.marca = new.marca
       and d.numero_entrega = new.numero_entrega and d.municipio = h.destino;
    continue when (v_cant = 0 and v_filas = 0) or (v_cant > 0 and v_filas = 1 and v_igual = 1);

    delete from covid_distribucion_frascos
     where anio_campana = new.anio_campana and marca = new.marca
       and numero_entrega = new.numero_entrega and municipio = h.destino;
    if v_cant > 0 then
      insert into covid_distribucion_frascos
        (anio_campana, marca, clues, municipio, cantidad_frascos, fecha_entrega, numero_entrega, entregado_por)
      values (new.anio_campana, new.marca, h.clues, h.destino, v_cant, new.fecha, new.numero_entrega, upper(new.creado_por));
    end if;
  end loop;
  return null;
end $$;

create or replace function public.influenza_remesas_registra_hospitales()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  h record;
  v_cant integer;
  v_filas integer;
  v_igual integer;
  v_lote text;
  v_cad date;
begin
  for h in select * from (values ('HENM', 'QTSSA001740'), ('NHG', 'QTSSA002901')) as t(destino, clues) loop
    v_cant := coalesce(nullif(new.asignacion ->> h.destino, '')::numeric, 0)::integer;
    select count(*), count(*) filter (where d.clues = h.clues and d.cantidad_frascos = v_cant and d.fecha_entrega = new.fecha),
           max(d.lote), max(d.fecha_caducidad)
      into v_filas, v_igual, v_lote, v_cad
      from influenza_distribucion_frascos d
     where d.anio_campana = new.anio_campana and d.numero_entrega = new.numero_entrega and d.municipio = h.destino;
    continue when (v_cant = 0 and v_filas = 0) or (v_cant > 0 and v_filas = 1 and v_igual = 1);

    delete from influenza_distribucion_frascos
     where anio_campana = new.anio_campana and numero_entrega = new.numero_entrega and municipio = h.destino;
    if v_cant > 0 then
      insert into influenza_distribucion_frascos
        (anio_campana, clues, municipio, cantidad_frascos, fecha_entrega, numero_entrega, entregado_por, lote, fecha_caducidad)
      values (new.anio_campana, h.clues, h.destino, v_cant, new.fecha, new.numero_entrega, upper(new.creado_por), v_lote, v_cad);
    end if;
  end loop;
  return null;
end $$;

revoke execute on function public.covid_remesas_registra_hospitales() from public, anon, authenticated;
revoke execute on function public.influenza_remesas_registra_hospitales() from public, anon, authenticated;

drop trigger if exists trg_covid_remesas_registra_hospitales on public.covid_remesas;
create trigger trg_covid_remesas_registra_hospitales
  after insert or update on public.covid_remesas
  for each row execute function public.covid_remesas_registra_hospitales();

drop trigger if exists trg_influenza_remesas_registra_hospitales on public.influenza_remesas;
create trigger trg_influenza_remesas_registra_hospitales
  after insert or update on public.influenza_remesas
  for each row execute function public.influenza_remesas_registra_hospitales();
