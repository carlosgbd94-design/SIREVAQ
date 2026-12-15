-- =============================================================================
-- Zonas: corrección de niñas y niños por escuela (Formato 911 de la SEP).
-- La unidad corrige el dato de las escuelas que caen dentro de sus colonias delimitadas (zonas_colonias).
-- Se aplica de inmediato y queda en bitácora; solo la unidad, su municipio y la jurisdicción ven la corrección.
--   clave   = "lat5,lng5|tipo|nombre normalizado" (misma que arma zonas_herramientas.js)
--   grados  = [[niños,niñas],...]  (preescolar 3, primaria 6, secundaria 3; otros niveles un solo renglón)
--   ciclo   = ciclo escolar del archivo escuelas.json al corregir: con un ciclo nuevo la corrección ya no aplica
-- Permisos: lectura = zonas_acceso(clues,false); escritura = zonas_acceso(clues,true) Y la escuela dentro de
-- una colonia de esa unidad (ADMIN/JURISDICCIONAL pueden en cualquier punto).
-- =============================================================================

create or replace function public.zonas_punto_en_rings(p_lat double precision, p_lng double precision, p_rings jsonb)
returns boolean language plpgsql immutable set search_path = public as $$
declare r jsonb; n int; i int; j int; xi double precision; yi double precision; xj double precision; yj double precision; dentro boolean;
begin
  if p_rings is null or jsonb_typeof(p_rings) <> 'array' then return false; end if;
  for r in select * from jsonb_array_elements(p_rings) loop
    n := jsonb_array_length(r); if n < 3 then continue; end if;
    dentro := false; j := n - 1;
    for i in 0 .. n - 1 loop
      yi := (r -> i ->> 0)::double precision; xi := (r -> i ->> 1)::double precision;
      yj := (r -> j ->> 0)::double precision; xj := (r -> j ->> 1)::double precision;
      if ((yi > p_lat) <> (yj > p_lat)) and (p_lng < (xj - xi) * (p_lat - yi) / (yj - yi) + xi) then dentro := not dentro; end if;
      j := i;
    end loop;
    if dentro then return true; end if;
  end loop;
  return false;
end $$;

create or replace function public.escuelas_grados_ok(g jsonb)
returns boolean language sql immutable set search_path = public as $$
  select coalesce(jsonb_typeof(g) = 'array' and jsonb_array_length(g) between 1 and 6
    and not exists (
      select 1 from jsonb_array_elements(g) e
      where jsonb_typeof(e) <> 'array' or jsonb_array_length(e) <> 2
         or jsonb_typeof(e -> 0) <> 'number' or jsonb_typeof(e -> 1) <> 'number'
         or (e ->> 0)::numeric < 0 or (e ->> 0)::numeric > 5000 or (e ->> 0)::numeric <> trunc((e ->> 0)::numeric)
         or (e ->> 1)::numeric < 0 or (e ->> 1)::numeric > 5000 or (e ->> 1)::numeric <> trunc((e ->> 1)::numeric)
    ), false);
$$;

create table if not exists public.escuelas_ajustes (
  clave text primary key,
  clues text not null,
  ciclo text not null,
  nombre text,
  tipo smallint not null check (tipo between 0 and 6),
  lat double precision not null check (lat between 19 and 22.6),
  lng double precision not null check (lng between -101.5 and -99),
  grados jsonb not null,
  sep jsonb,
  created_by text, updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint escuelas_ajustes_grados_ok check (public.escuelas_grados_ok(grados))
);
create index if not exists escuelas_ajustes_clues_idx on public.escuelas_ajustes (clues);

create table if not exists public.escuelas_ajustes_log (
  id bigserial primary key,
  clave text not null, clues text not null,
  accion text not null check (accion in ('crear', 'cambiar', 'quitar')),
  antes jsonb, despues jsonb,
  usuario text, fecha timestamptz not null default now()
);
create index if not exists escuelas_ajustes_log_clues_idx on public.escuelas_ajustes_log (clues, fecha desc);

create or replace function public.escuelas_ajuste_permitido(p_clues text, p_lat double precision, p_lng double precision)
returns boolean language sql stable security definer set search_path = public as $$
  select public.zonas_acceso(p_clues, true) and (
    exists (select 1 from perfiles p where p.id = (select auth.uid()) and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL'))
    -- sin colonias delimitadas todavía: la unidad corrige las escuelas que ve; con colonias: solo las que caen dentro
    or not exists (select 1 from zonas_colonias z where z.clues = p_clues)
    or exists (select 1 from zonas_colonias z where z.clues = p_clues and public.zonas_punto_en_rings(p_lat, p_lng, z.geom -> 'rings'))
  );
$$;
revoke all on function public.escuelas_ajuste_permitido(text, double precision, double precision) from public, anon;
grant execute on function public.escuelas_ajuste_permitido(text, double precision, double precision) to authenticated;

-- autor y bitácora los pone el servidor
create or replace function public.escuelas_ajustes_toca()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_usuario text;
begin
  select usuario into v_usuario from perfiles where id = (select auth.uid());
  if tg_op = 'INSERT' then
    new.created_by := coalesce(v_usuario, new.created_by, new.updated_by);
  else
    new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  new.updated_by := coalesce(v_usuario, new.updated_by); new.updated_at := now();
  return new;
end $$;
drop trigger if exists escuelas_ajustes_toca on public.escuelas_ajustes;
create trigger escuelas_ajustes_toca before insert or update on public.escuelas_ajustes
  for each row execute function public.escuelas_ajustes_toca();

create or replace function public.escuelas_ajustes_bitacora()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_usuario text;
begin
  select usuario into v_usuario from perfiles where id = (select auth.uid());
  if tg_op = 'DELETE' then
    insert into escuelas_ajustes_log (clave, clues, accion, antes, usuario) values (old.clave, old.clues, 'quitar', old.grados, v_usuario);
    return old;
  elsif tg_op = 'INSERT' then
    insert into escuelas_ajustes_log (clave, clues, accion, antes, despues, usuario) values (new.clave, new.clues, 'crear', new.sep, new.grados, v_usuario);
  else
    insert into escuelas_ajustes_log (clave, clues, accion, antes, despues, usuario) values (new.clave, new.clues, 'cambiar', old.grados, new.grados, v_usuario);
  end if;
  return new;
end $$;
drop trigger if exists escuelas_ajustes_bitacora on public.escuelas_ajustes;
create trigger escuelas_ajustes_bitacora after insert or update or delete on public.escuelas_ajustes
  for each row execute function public.escuelas_ajustes_bitacora();

alter table public.escuelas_ajustes enable row level security;
alter table public.escuelas_ajustes_log enable row level security;

drop policy if exists esc_aj_select on public.escuelas_ajustes;
create policy esc_aj_select on public.escuelas_ajustes for select to authenticated using (public.zonas_acceso(clues, false));
drop policy if exists esc_aj_insert on public.escuelas_ajustes;
create policy esc_aj_insert on public.escuelas_ajustes for insert to authenticated with check (public.escuelas_ajuste_permitido(clues, lat, lng));
drop policy if exists esc_aj_update on public.escuelas_ajustes;
create policy esc_aj_update on public.escuelas_ajustes for update to authenticated
  using (public.zonas_acceso(clues, true)) with check (public.escuelas_ajuste_permitido(clues, lat, lng));
drop policy if exists esc_aj_delete on public.escuelas_ajustes;
create policy esc_aj_delete on public.escuelas_ajustes for delete to authenticated using (public.zonas_acceso(clues, true));
drop policy if exists esc_aj_log_select on public.escuelas_ajustes_log;
create policy esc_aj_log_select on public.escuelas_ajustes_log for select to authenticated using (public.zonas_acceso(clues, false));

revoke all on public.escuelas_ajustes, public.escuelas_ajustes_log from anon;
grant select, insert, update, delete on public.escuelas_ajustes to authenticated;
grant select on public.escuelas_ajustes_log to authenticated;
