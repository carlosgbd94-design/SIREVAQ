-- =============================================================================
-- Diagnóstico de la red de frío (formato oficial CeNSIA "Entidad_Dx Red de Frío").
-- Un renglón por equipo: refrigerador, congelador, vehículo refrigerado y dataloggers (varios por unidad)
-- y UN renglón de TERMOS por unidad (cantidades de termos y termómetros). Cámaras frías y
-- ultracongeladores no se capturan (la entidad no los tiene).
--
-- Quién ve y quién escribe (la misma jerarquía que el resto de SIREVAQ):
--   UNIDAD            -> solo su CLUES
--   MUNICIPAL         -> las unidades de su(s) municipio(s)
--   JURISDICCIONAL / ADMIN -> toda la jurisdicción (escriben)
--   VISUALIZADOR_JURISDICCIONAL -> toda la jurisdicción, solo lectura
-- Los campos de cada equipo van en `datos` (jsonb); las claves están definidas en red_frio_campos.js.
-- =============================================================================

create table if not exists public.red_frio_equipos (
  id uuid primary key default gen_random_uuid(),
  clues text not null,
  tipo text not null check (tipo in ('REFRIGERADOR', 'CONGELADOR', 'VEHICULO', 'TERMOS', 'DATALOGGER')),
  datos jsonb not null default '{}'::jsonb,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists red_frio_equipos_clues_tipo_idx on public.red_frio_equipos (clues, tipo);
-- Termos y termómetros: una sola ficha por unidad.
create unique index if not exists red_frio_equipos_termos_unico on public.red_frio_equipos (clues) where tipo = 'TERMOS';

create or replace function public.red_frio_equipos_toca()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists red_frio_equipos_toca on public.red_frio_equipos;
create trigger red_frio_equipos_toca before update on public.red_frio_equipos
  for each row execute function public.red_frio_equipos_toca();

-- ¿Puede el usuario actual ver (p_escribir = false) o modificar (true) los equipos de esta CLUES?
create or replace function public.red_frio_acceso(p_clues text, p_escribir boolean)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI'
      and (
        upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')
        or (not p_escribir and upper(p.rol) = 'VISUALIZADOR_JURISDICCIONAL')
        or (upper(p.rol) = 'UNIDAD' and p.clues = p_clues)
        or (upper(p.rol) = 'MUNICIPAL' and exists (
          select 1 from unidades u
          where u.clues = p_clues
            and (u.municipio = p.municipio_asignado
              or u.municipio = any (p.municipios_allowed)
              or u.municipio = any (string_to_array(p.municipio_asignado, ','))
              or u.municipio = any (string_to_array(p.municipio, ','))))
        )
      )
  );
$$;
revoke all on function public.red_frio_acceso(text, boolean) from public, anon;
grant execute on function public.red_frio_acceso(text, boolean) to authenticated;

alter table public.red_frio_equipos enable row level security;

drop policy if exists red_frio_select on public.red_frio_equipos;
create policy red_frio_select on public.red_frio_equipos for select to authenticated
  using (public.red_frio_acceso(clues, false));

drop policy if exists red_frio_insert on public.red_frio_equipos;
create policy red_frio_insert on public.red_frio_equipos for insert to authenticated
  with check (public.red_frio_acceso(clues, true));

drop policy if exists red_frio_update on public.red_frio_equipos;
create policy red_frio_update on public.red_frio_equipos for update to authenticated
  using (public.red_frio_acceso(clues, true))
  with check (public.red_frio_acceso(clues, true));

drop policy if exists red_frio_delete on public.red_frio_equipos;
create policy red_frio_delete on public.red_frio_equipos for delete to authenticated
  using (public.red_frio_acceso(clues, true));

revoke all on public.red_frio_equipos from anon;
grant select, insert, update, delete on public.red_frio_equipos to authenticated;
