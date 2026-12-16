-- Asistente de ayuda de SIREVAQ (perfil UNIDAD, sin costo: busca en la ayuda que ya existe).
-- Aplicado en producción el 2026-12-15 (apply_migration).
--
--   asistente_preguntas  : lo que se pregunta, qué se respondió y si sirvió (👍/👎). Cada usuario ve y valora lo suyo;
--                          ADMIN y JURISDICCIONAL ven todo para curar respuestas.
--   asistente_respuestas : respuestas aprobadas por ADMIN/JURISDICCIONAL; el asistente las prefiere. Las leen todos.
-- Sin datos de pacientes: solo el texto de la pregunta (el cliente la recorta a 300 caracteres).

create table if not exists public.asistente_preguntas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  rol text,
  clues text,
  pantalla text,
  pregunta text not null check (length(btrim(pregunta)) between 1 and 300),
  fuente text,                       -- p. ej. «Guía del SINBA-SIS › Enviar» o «aprobada»
  encontro boolean not null default false,
  util boolean,                      -- true = 👍, false = 👎, null = sin valorar
  created_at timestamptz not null default now()
);
create index if not exists asistente_preguntas_user_idx on public.asistente_preguntas (user_id, created_at desc);
create index if not exists asistente_preguntas_pendientes_idx on public.asistente_preguntas (created_at desc)
  where encontro = false or util = false;

create table if not exists public.asistente_respuestas (
  id uuid primary key default gen_random_uuid(),
  pregunta text not null check (length(btrim(pregunta)) between 1 and 300),
  respuesta text not null check (length(btrim(respuesta)) between 1 and 2000),
  pantalla text,                     -- opcional: solo se prefiere en esa pantalla
  activo boolean not null default true,
  creado_por uuid default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.asistente_preguntas enable row level security;
alter table public.asistente_respuestas enable row level security;

-- Preguntas: cada quien inserta/lee/valora lo suyo; revisores leen todo.
drop policy if exists "asist_preg_insert" on public.asistente_preguntas;
create policy "asist_preg_insert" on public.asistente_preguntas for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "asist_preg_select" on public.asistente_preguntas;
create policy "asist_preg_select" on public.asistente_preguntas for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL'))
  );

drop policy if exists "asist_preg_update_propia" on public.asistente_preguntas;
create policy "asist_preg_update_propia" on public.asistente_preguntas for update to authenticated
  using (user_id = (select auth.uid())
    or exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')))
  with check (user_id = (select auth.uid())
    or exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')));

-- Solo puede cambiar la valoración (👍/👎): el resto de columnas queda fijo.
revoke all on public.asistente_preguntas, public.asistente_respuestas from anon;
revoke update on public.asistente_preguntas from authenticated;
grant update (util) on public.asistente_preguntas to authenticated;
grant select, insert on public.asistente_preguntas to authenticated;

-- Respuestas aprobadas: leen todos; escriben ADMIN/JURISDICCIONAL.
drop policy if exists "asist_resp_select" on public.asistente_respuestas;
create policy "asist_resp_select" on public.asistente_respuestas for select to authenticated using (activo);

drop policy if exists "asist_resp_select_revisores" on public.asistente_respuestas;
create policy "asist_resp_select_revisores" on public.asistente_respuestas for select to authenticated
  using (exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')));

drop policy if exists "asist_resp_insert" on public.asistente_respuestas;
create policy "asist_resp_insert" on public.asistente_respuestas for insert to authenticated
  with check (exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')));

drop policy if exists "asist_resp_update" on public.asistente_respuestas;
create policy "asist_resp_update" on public.asistente_respuestas for update to authenticated
  using (exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')))
  with check (exists (select 1 from perfiles p where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')));

grant select, insert, update on public.asistente_respuestas to authenticated;

-- Limpieza: las preguntas ya valoradas con 👍 no hacen falta después de 90 días.
-- (Programar con pg_cron si se quiere; no se crea aquí para no tocar los cron existentes.)
