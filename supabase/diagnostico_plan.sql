-- Plan de trabajo anual de la unidad (pestaña «Plan de trabajo» del Diagnóstico de la unidad, diagnostico_unidad.js).
-- Una fila por unidad y año: el cronograma (actividades, responsable y meses programados/cumplidos) y los recursos.
-- Mismas reglas de acceso que diagnostico_compromisos.
create table if not exists public.diagnostico_plan (
  clues text not null,
  anio int not null check (anio between 2020 and 2100),
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) < 65536),
  usuario text,
  updated_at timestamptz not null default now(),
  primary key (clues, anio)
);

alter table public.diagnostico_plan enable row level security;
revoke all on table public.diagnostico_plan from anon;
grant select, insert, update on table public.diagnostico_plan to authenticated;

drop policy if exists "diag_plan_select" on public.diagnostico_plan;
create policy "diag_plan_select" on public.diagnostico_plan for select to authenticated
  using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                 and (upper(p.rol) <> 'UNIDAD' or p.clues = diagnostico_plan.clues)));
drop policy if exists "diag_plan_insert" on public.diagnostico_plan;
create policy "diag_plan_insert" on public.diagnostico_plan for insert to authenticated
  with check (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                      and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_plan.clues))));
drop policy if exists "diag_plan_update" on public.diagnostico_plan;
create policy "diag_plan_update" on public.diagnostico_plan for update to authenticated
  using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                 and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_plan.clues))))
  with check (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activo = 'SI'
                      and (upper(p.rol) in ('ADMIN','JURISDICCIONAL') or (upper(p.rol) = 'UNIDAD' and p.clues = diagnostico_plan.clues))));

-- ── Visto bueno municipal (2026-12-16) ──
-- borrador → enviado (la unidad) → validado o devuelto (su municipio, Jurisdicción o ADMIN).
-- El estado solo cambia por diagnostico_plan_estado(); la unidad no edita un plan enviado y en uno validado
-- solo puede marcar actividades como cumplidas.
alter table public.diagnostico_plan
  add column if not exists estado text not null default 'borrador' check (estado in ('borrador','enviado','devuelto','validado')),
  add column if not exists observaciones text,
  add column if not exists enviado_por text,
  add column if not exists enviado_at timestamptz,
  add column if not exists validado_por text,
  add column if not exists validado_at timestamptz;

revoke insert, update on table public.diagnostico_plan from authenticated;
grant insert (clues, anio, datos, usuario, updated_at) on table public.diagnostico_plan to authenticated;
grant update (clues, anio, datos, usuario, updated_at) on table public.diagnostico_plan to authenticated;

-- ¿Quien pregunta puede 'leer' o 'revisar' el plan de esta unidad?
create or replace function public.diagnostico_plan_acceso(p_clues text, p_accion text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI'
      and (
        upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')
        or (p_accion = 'leer' and upper(p.rol) = 'VISUALIZADOR_JURISDICCIONAL')
        or (p_accion = 'leer' and upper(p.rol) in ('UNIDAD', 'CARAVANAS') and p.clues = p_clues)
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
revoke all on function public.diagnostico_plan_acceso(text, text) from public, anon;
grant execute on function public.diagnostico_plan_acceso(text, text) to authenticated;

drop policy if exists "diag_plan_select" on public.diagnostico_plan;
create policy "diag_plan_select" on public.diagnostico_plan for select to authenticated
  using (public.diagnostico_plan_acceso(clues, 'leer'));

-- El contenido del plan sin las marcas de avance (cumplida cuenta igual que programada).
create or replace function public.diagnostico_plan_contenido(p jsonb)
returns jsonb language sql immutable set search_path = public as $$
  select case when jsonb_typeof(p->'acts') = 'array' then
    jsonb_set(p, '{acts}', coalesce((
      select jsonb_agg(case when jsonb_typeof(a.x->'m') = 'object' then
               jsonb_set(a.x, '{m}', coalesce((select jsonb_object_agg(e.key, 'p'::text) from jsonb_each(a.x->'m') e), '{}'::jsonb))
             else a.x end order by a.i)
      from jsonb_array_elements(p->'acts') with ordinality a(x, i)), '[]'::jsonb))
  else p end;
$$;

create or replace function public.diagnostico_plan_candado()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from perfiles where id = auth.uid() and upper(rol) = 'UNIDAD') then
    if old.estado = 'enviado' and new.datos is distinct from old.datos then
      raise exception 'El plan está en revisión del municipio; no se puede modificar hasta que lo validen o lo devuelvan';
    end if;
    if old.estado = 'validado' and diagnostico_plan_contenido(new.datos) is distinct from diagnostico_plan_contenido(old.datos) then
      raise exception 'El plan ya está validado; solo se pueden marcar actividades como cumplidas';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.diagnostico_plan_candado() from public, anon, authenticated;

drop trigger if exists diagnostico_plan_candado on public.diagnostico_plan;
create trigger diagnostico_plan_candado before update on public.diagnostico_plan
  for each row execute function public.diagnostico_plan_candado();

create or replace function public.diagnostico_plan_estado(p_clues text, p_anio int, p_accion text, p_observaciones text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_rol text; v_clues text; v_quien text; v_estado text;
begin
  select upper(rol), clues, coalesce(nullif(trim(nombre), ''), usuario) into v_rol, v_clues, v_quien
    from perfiles where id = auth.uid() and activo = 'SI';
  if v_rol is null then raise exception 'No autorizado'; end if;

  select estado into v_estado from diagnostico_plan where clues = p_clues and anio = p_anio for update;
  if v_estado is null then raise exception 'La unidad todavía no ha guardado su plan de trabajo'; end if;

  if p_accion = 'enviar' then
    if not (v_rol in ('ADMIN','JURISDICCIONAL') or (v_rol = 'UNIDAD' and v_clues = p_clues)) then raise exception 'No autorizado para enviar este plan'; end if;
    if v_estado not in ('borrador','devuelto') then raise exception 'El plan ya fue enviado'; end if;
    update diagnostico_plan set estado = 'enviado', enviado_por = v_quien, enviado_at = now(), validado_por = null, validado_at = null
      where clues = p_clues and anio = p_anio;
  elsif p_accion = 'validar' then
    if not diagnostico_plan_acceso(p_clues, 'revisar') then raise exception 'No autorizado para validar el plan de esta unidad'; end if;
    if v_estado <> 'enviado' then raise exception 'Solo se puede validar un plan enviado a revisión'; end if;
    update diagnostico_plan set estado = 'validado', validado_por = v_quien, validado_at = now(), observaciones = null
      where clues = p_clues and anio = p_anio;
  elsif p_accion = 'devolver' then
    if not diagnostico_plan_acceso(p_clues, 'revisar') then raise exception 'No autorizado para devolver el plan de esta unidad'; end if;
    if v_estado not in ('enviado','validado') then raise exception 'Solo se puede devolver un plan enviado o validado'; end if;
    if length(trim(coalesce(p_observaciones, ''))) = 0 then raise exception 'Escribe qué debe corregir la unidad'; end if;
    update diagnostico_plan set estado = 'devuelto', observaciones = left(trim(p_observaciones), 2000), validado_por = null, validado_at = null
      where clues = p_clues and anio = p_anio;
  else
    raise exception 'Acción no válida';
  end if;
end $$;
revoke all on function public.diagnostico_plan_estado(text, int, text, text) from public, anon;
grant execute on function public.diagnostico_plan_estado(text, int, text, text) to authenticated;

-- Unidades cuyo plan puede ver quien pregunta, con el estado del plan de ese año.
create or replace function public.diagnostico_plan_unidades(p_anio int)
returns table (clues text, nombre text, municipio text, estado text)
language sql stable security definer set search_path = public as $$
  select u.clues::text, u.nombre::text, u.municipio::text, p.estado
  from unidades_medicas u
  left join diagnostico_plan p on p.clues = u.clues and p.anio = p_anio
  where u.clues not in ('QTSSA001740', 'QTSSA002901')
    and diagnostico_plan_acceso(u.clues, 'leer')
  order by u.clues;
$$;
revoke all on function public.diagnostico_plan_unidades(int) from public, anon;
grant execute on function public.diagnostico_plan_unidades(int) to authenticated;
