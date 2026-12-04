-- =============================================================================
-- Neumocócica 13 y 20 son UNA familia: si la última captura de la unidad tiene existencia de cualquiera,
-- que la otra esté en cero NO es desabasto. El trigger lo aplica en la base, así vale para la bandeja, el
-- correo consolidado (desabasto-digest) y también para navegadores con la versión anterior.
-- =============================================================================
create or replace function public._desabasto_neumo_familia()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare m jsonb; v_missing jsonb; v_stock numeric;
begin
  begin
    m := new.meta_json::jsonb;
    if jsonb_typeof(m) = 'string' then m := (m #>> '{}')::jsonb; end if;
    if m->>'status' is distinct from 'activa' or jsonb_typeof(m->'missing') <> 'array' then return new; end if;

    select coalesce(neumococica_13, 0) + coalesce(neumococica_20, 0) into v_stock
      from biologicos_existencia where clues = m->>'clues' order by fecha desc limit 1;
    if coalesce(v_stock, 0) <= 0 then return new; end if;

    select coalesce(jsonb_agg(x), '[]'::jsonb) into v_missing
      from jsonb_array_elements_text(m->'missing') x where x !~* 'neumo';
    if jsonb_array_length(v_missing) = jsonb_array_length(m->'missing') then return new; end if;
    if jsonb_array_length(v_missing) = 0 then return null; end if;  -- solo faltaba una neumo cubierta: no hay alerta

    new.meta_json := to_jsonb(jsonb_set(m, '{missing}', v_missing)::text);
    new.message := 'La unidad ' || coalesce(m->>'unidad', m->>'clues') || ' capturó sin existencias de: '
      || (select string_agg(x, ', ') from jsonb_array_elements_text(v_missing) x) || '.';
  exception when others then
    raise warning 'desabasto neumo: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function public._desabasto_neumo_familia() from public, anon, authenticated;

drop trigger if exists trg_00_desabasto_neumo_familia on public.notificaciones;
create trigger trg_00_desabasto_neumo_familia
  before insert on public.notificaciones
  for each row when (new.type = 'ALERTA_DESABASTO')
  execute function public._desabasto_neumo_familia();
