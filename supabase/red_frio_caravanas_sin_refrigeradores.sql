-- =============================================================================
-- Red de frío: las caravanas (unidades UMME y FAM) NO tienen refrigeradores ni congeladores asignados.
-- Corrige red_frio_compartidos_caravanas.sql, que había pasado a UMME AMBULANCIA 1 los equipos que el libro de junio
-- tenía a nombre de las oficinas de la Jurisdicción (QTSSA012154) como «Unidades Médicas Móviles».
--   * Regresan a QTSSA012154 los 4 refrigeradores de las filas 63 a 66 del libro (y su congelador), marcados
--     compartido = 'UMME' para no confundirlos con los refrigeradores de vacunas de la Jurisdicción (filas 80 a 85).
--   * Se quitan las filas 23 y 36 (capturas anteriores de los mismos equipos) y las copias capturadas en UMME/FAM.
--   * Antes de tocar nada se respalda en public.red_frio_equipos_respaldo_20261203 (sin acceso desde la app).
--   * Un trigger impide volver a registrar refrigeradores o congeladores en una UMME o FAM.
-- =============================================================================
create table if not exists public.red_frio_equipos_respaldo_20261203 as
  select e.* from public.red_frio_equipos e
  where e.tipo in ('REFRIGERADOR', 'CONGELADOR')
    and (e.clues = 'QTSSA012154'
      or e.clues in (select u.clues from public.unidades u where upper(btrim(u.unidad)) ~ '^(UMME|FAM)\M'));
alter table public.red_frio_equipos_respaldo_20261203 enable row level security;
revoke all on public.red_frio_equipos_respaldo_20261203 from anon, authenticated;

-- Duplicados de las filas 23 y 36 del libro
delete from public.red_frio_equipos
 where clues = 'QTSSA012561' and tipo = 'REFRIGERADOR' and created_by = 'JUNIO-2026'
   and ((datos->>'serie' = '0012383-32454-D' and datos->>'fecha_adq' = '2024-10-01')
     or (datos->>'serie' = '0012384-32454-D' and datos->>'fecha_adq' = '2025-04-22'));

-- Los equipos del libro regresan a las oficinas de la Jurisdicción
update public.red_frio_equipos
   set clues = 'QTSSA012154', datos = datos || '{"compartido":"UMME"}'::jsonb
 where clues = 'QTSSA012561' and tipo in ('REFRIGERADOR', 'CONGELADOR') and created_by = 'JUNIO-2026';

-- Copias capturadas en unidades UMME y FAM
delete from public.red_frio_equipos
 where tipo in ('REFRIGERADOR', 'CONGELADOR')
   and clues in (select u.clues from public.unidades u where upper(btrim(u.unidad)) ~ '^(UMME|FAM)\M');

create or replace function public.red_frio_sin_refri_caravanas()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tipo in ('REFRIGERADOR', 'CONGELADOR')
     and exists (select 1 from unidades u where u.clues = new.clues and upper(btrim(u.unidad)) ~ '^(UMME|FAM)\M') then
    raise exception 'Las UMME y FAM no tienen refrigeradores ni congeladores asignados.';
  end if;
  return new;
end $$;
revoke all on function public.red_frio_sin_refri_caravanas() from public, anon, authenticated;
drop trigger if exists red_frio_sin_refri_caravanas on public.red_frio_equipos;
create trigger red_frio_sin_refri_caravanas before insert or update on public.red_frio_equipos
  for each row execute function public.red_frio_sin_refri_caravanas();
