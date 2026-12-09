-- Asistente de año nuevo del Mapeador SIS (sis_anio_nuevo.js): un renglón por año con el catálogo CE-H
-- subido y el borrador del mapeo. No lo lee ningún cálculo: «Publicar» copia el resultado a sis_variables_mapeo.
create table if not exists public.sis_mapeo_borrador (
  anio integer primary key check (anio between 2025 and 2040),
  datos jsonb not null,
  publicado_en timestamptz,
  actualizado_en timestamptz not null default now()
);

alter table public.sis_mapeo_borrador enable row level security;

drop policy if exists "RLS_sis_mapeo_borrador_Admin" on public.sis_mapeo_borrador;
create policy "RLS_sis_mapeo_borrador_Admin" on public.sis_mapeo_borrador
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.sis_mapeo_borrador from anon;
