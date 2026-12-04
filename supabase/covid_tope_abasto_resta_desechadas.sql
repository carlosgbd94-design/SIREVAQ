-- 2026-12-04, pedido del administrador: el tope de captura COVID-19 de la UNIDAD también resta las dosis desechadas
-- según el Movimiento de Biológico (ya no se pueden aplicar). Antes: aplicado <= recibido. Ahora:
-- aplicado <= recibido - desechado, en dosis de 0.5 mL y por marca. Mismo criterio que el resguardo
-- (covid_desechadas_movimiento) y que el panel de captura (covid_captura.js).
create or replace function public.covid_trg_tope_abasto()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  v_rol text;
  v_prev jsonb;
  m text;
  v_rep numeric; v_nuevo numeric; v_old numeric; v_otros numeric; v_des numeric; v_anio int;
begin
  if (select auth.uid()) is null then return new; end if;
  select upper(p.rol) into v_rol from perfiles p where p.id = (select auth.uid());
  if v_rol is distinct from 'UNIDAD' then return new; end if;

  v_prev := case when tg_op = 'UPDATE' and old.fecha = new.fecha and old.clues = new.clues then old.valores else '{}'::jsonb end;
  v_anio := substring(new.anio_campana from '(\d{4})\D+\d{4}')::int;

  foreach m in array array['MODERNA', 'PFIZER'] loop
    v_nuevo := covid_equivalentes_marca(new.valores, m);
    v_old := covid_equivalentes_marca(v_prev, m);
    continue when v_nuevo <= v_old;
    select coalesce(sum(d.cantidad_frascos), 0) * covid_dosis_por_frasco(m) into v_rep
    from covid_distribucion_frascos d where d.clues = new.clues and d.anio_campana = new.anio_campana and d.marca = m;
    select coalesce(sum(covid_equivalentes_marca(c.valores, m)), 0) into v_otros
    from covid_capturas c where c.clues = new.clues and c.anio_campana = new.anio_campana and c.fecha <> new.fecha;
    -- Desechadas de la campaña (octubre a septiembre), según el Movimiento de la unidad
    select coalesce(sum(x.dosis), 0) into v_des
    from covid_desechadas_movimiento(make_date(v_anio, 10, 1), make_date(v_anio + 1, 9, 30), new.clues) x
    where x.marca = m;
    if v_otros + v_nuevo > v_rep - v_des then
      raise exception 'Con este reporte tu unidad habría aplicado % dosis de % y solo ha recibido % en la campaña%(te pasas por %). Se cuenta todo lo aplicado en semanas y meses anteriores contra todo lo recibido. Revisa la captura o pide a tu municipio o Jurisdicción que registre la entrega de frascos.',
        trim_scale(round(v_otros + v_nuevo, 1)), case m when 'PFIZER' then 'Pfizer' else 'Moderna' end, trim_scale(round(v_rep, 1)),
        case when v_des > 0 then format(', de las que %s se desecharon según el Movimiento ', trim_scale(round(v_des, 1))) else ' ' end,
        trim_scale(round(v_otros + v_nuevo - (v_rep - v_des), 1))
        using errcode = 'P0001';
    end if;
  end loop;
  return new;
end
$function$;
