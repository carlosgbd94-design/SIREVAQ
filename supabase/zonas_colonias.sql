-- =============================================================================
-- Zonas por colonia (panel "Zonas" + página zonas.html).
-- Cada unidad delimita en el mapa las colonias que le tocan según la microrregionalización 2025 (ERO);
-- aquí se guardan esos polígonos. Las comunidades (localidades INEGI) y los borradores del DENUE viajan en
-- archivos estáticos (assets/zonas/); en la base solo vive lo que la unidad dibuja o confirma.
--
-- Quién ve y quién escribe (misma jerarquía que Red de frío):
--   UNIDAD / CARAVANAS -> solo su CLUES
--   MUNICIPAL          -> las unidades de su(s) municipio(s)
--   JURISDICCIONAL / ADMIN -> toda la jurisdicción (escriben)
--   VISUALIZADOR_JURISDICCIONAL -> toda la jurisdicción, solo lectura
-- geom = {"rings": [ [[lat,lng],...], ... ]}  (una colonia puede tener varias partes)
-- =============================================================================

create table if not exists public.zonas_colonias (
  id text primary key,
  clues text not null,
  nombre text not null,
  ero text,                                  -- nombre de la colonia en el ERO a la que corresponde
  src text check (src in ('denue', 'osm') or src is null),   -- de dónde salió el borrador (null = dibujada a mano)
  ok boolean not null default false,         -- la unidad confirmó el contorno
  geom jsonb not null,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists zonas_colonias_clues_idx on public.zonas_colonias (clues);

-- El autor lo pone el servidor con el perfil de la sesión (no se confía en lo que mande el navegador)
create or replace function public.zonas_colonias_toca()
returns trigger language plpgsql set search_path = public as $$
declare v_usuario text;
begin
  select usuario into v_usuario from perfiles where id = (select auth.uid());
  if tg_op = 'INSERT' then
    new.created_by := coalesce(v_usuario, new.created_by, new.updated_by);
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_by := coalesce(v_usuario, new.updated_by);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists zonas_colonias_toca on public.zonas_colonias;
create trigger zonas_colonias_toca before insert or update on public.zonas_colonias
  for each row execute function public.zonas_colonias_toca();

alter table public.zonas_colonias drop constraint if exists zonas_colonias_geom_ok;
alter table public.zonas_colonias add constraint zonas_colonias_geom_ok
  check (coalesce(jsonb_typeof(geom -> 'rings') = 'array', false) and pg_column_size(geom) < 200000);

create or replace function public.zonas_acceso(p_clues text, p_escribir boolean)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI'
      and (
        upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')
        or (not p_escribir and upper(p.rol) = 'VISUALIZADOR_JURISDICCIONAL')
        or (upper(p.rol) in ('UNIDAD', 'CARAVANAS') and p.clues = p_clues)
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
revoke all on function public.zonas_acceso(text, boolean) from public, anon;
grant execute on function public.zonas_acceso(text, boolean) to authenticated;

alter table public.zonas_colonias enable row level security;

drop policy if exists zonas_select on public.zonas_colonias;
create policy zonas_select on public.zonas_colonias for select to authenticated
  using (public.zonas_acceso(clues, false));
drop policy if exists zonas_insert on public.zonas_colonias;
create policy zonas_insert on public.zonas_colonias for insert to authenticated
  with check (public.zonas_acceso(clues, true));
drop policy if exists zonas_update on public.zonas_colonias;
create policy zonas_update on public.zonas_colonias for update to authenticated
  using (public.zonas_acceso(clues, true)) with check (public.zonas_acceso(clues, true));
drop policy if exists zonas_delete on public.zonas_colonias;
create policy zonas_delete on public.zonas_colonias for delete to authenticated
  using (public.zonas_acceso(clues, true));

revoke all on public.zonas_colonias from anon;
grant select, insert, update, delete on public.zonas_colonias to authenticated;
