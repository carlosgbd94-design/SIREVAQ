-- ===========================================================================
-- Desde noviembre 2026 la UNIDAD solo registra APLICADAS y DESECHADAS (y observaciones) en su Movimiento de Biológico.
-- Ya no agrega lotes (trg_15), no edita la anterior (trg_15) y, con esta migración, tampoco ELIMINA ni CAMBIA de lote un renglón:
-- los lotes llegan de Requisiciones y la anterior del cierre del mes pasado; si algo no coincide, lo corrige el municipal.
--
-- Qué bloquea (solo rol UNIDAD, unidades reales, meses >= sis_config.inicio_unidad_sin_anterior_ni_lotes):
--   * DELETE directo de un renglón y UPDATE de lote_id (trigger trg_biovac_16).
--   * La función biovac_eliminar_renglon (la que usaba el botón de borrar).
-- No bloquea: municipal/jurisdicción/admin, cuentas JS1-* (los hospitales con cuenta propia, NHGQ y HENM, SÍ quedan sujetos), el servidor (bypass_lock) ni las demás funciones
-- (Dictamen, Canje, Mover...). ADITIVA e idempotente.
-- ===========================================================================
create or replace function public._biovac_unidad_solo_aplicadas(p_movimiento uuid) returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare v_clues text; v_muni text; v_anio int; v_mes int; v_desde date;
begin
  if _sis_rol_actual() is distinct from 'UNIDAD' then return false; end if;
  select bu.clues, bu.municipio, m.anio, m.mes into v_clues, v_muni, v_anio, v_mes
  from biovac_movimientos m join biovac_unidades bu on bu.id = m.unidad_id where m.id = p_movimiento;
  if v_clues is null or v_clues like 'JS1-%' then return false; end if;
  select valor::date into v_desde from sis_config where clave = 'inicio_unidad_sin_anterior_ni_lotes';
  return make_date(v_anio, v_mes, 1) >= coalesce(v_desde, date '2026-11-01');
end;
$$;

create or replace function public.biovac_trg_16_unidad_no_borra_ni_cambia_lotes() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(current_setting('biovac.bypass_lock', true), 'off') = 'on' then return coalesce(new, old); end if;
  if coalesce(current_setting('request.path', true), '') like '%/rpc/%' then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and new.lote_id is not distinct from old.lote_id then return new; end if;
  if _biovac_unidad_solo_aplicadas(old.movimiento_id) then
    raise exception 'La unidad solo registra aplicadas y desechadas: los lotes no se eliminan ni se cambian. Si algo no coincide, avísale a tu municipal.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_biovac_16_unidad_no_borra_ni_cambia_lotes on public.biovac_renglones;
create trigger trg_biovac_16_unidad_no_borra_ni_cambia_lotes
  before delete or update of lote_id on public.biovac_renglones
  for each row execute function public.biovac_trg_16_unidad_no_borra_ni_cambia_lotes();

create or replace function public.biovac_eliminar_renglon(p_renglon_id uuid, p_usuario text) returns uuid
language plpgsql security definer set search_path = public
as $$
declare r biovac_renglones%rowtype; v_id uuid;
begin
  select * into r from biovac_renglones where id = p_renglon_id for update;
  if r.id is null then raise exception 'El renglón ya no existe.'; end if;
  perform _biovac_autoriza_movimiento(r.movimiento_id, false);
  if _biovac_unidad_solo_aplicadas(r.movimiento_id) then
    raise exception 'La unidad solo registra aplicadas y desechadas: los lotes no se eliminan. Si algo no coincide, avísale a tu municipal.' using errcode = '42501';
  end if;
  insert into biovac_renglones_borrados (movimiento_id, renglon, borrado_por, usuario)
  values (r.movimiento_id, to_jsonb(r), auth.uid(), p_usuario) returning id into v_id;
  delete from biovac_renglones where id = p_renglon_id;   -- los candados del mes (cerrado, enviado, ventana) siguen aplicando y revierten todo
  return v_id;
end;
$$;
