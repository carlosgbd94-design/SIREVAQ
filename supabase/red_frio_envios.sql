-- =============================================================================
-- Red de frío: envío de la revisión por unidad.
-- Cada unidad (o quien capture por ella: municipal, jurisdicción) marca «Enviar revisión» cuando terminó de
-- revisar su información; el municipal y la jurisdicción lo monitorean en «Seguimiento de envíos».
-- Una sola fila por CLUES (el último envío). Si después del envío se modifica algún equipo, el panel lo marca
-- como «con cambios después de enviar» comparando enviado_at contra updated_at de red_frio_equipos.
-- Mismo alcance que red_frio_equipos (UNIDAD su CLUES, MUNICIPAL sus municipios, JURIS/ADMIN todo, VISUALIZADOR solo lee,
-- CARAVANAS solo la CLUES de las oficinas).
-- =============================================================================
create table if not exists public.red_frio_envios (
  clues text primary key,
  enviado_at timestamptz not null default now(),
  enviado_por text,
  equipos int not null default 0,
  pendientes int not null default 0
);

alter table public.red_frio_envios enable row level security;

drop policy if exists red_frio_envios_select on public.red_frio_envios;
create policy red_frio_envios_select on public.red_frio_envios for select to authenticated
  using (public.red_frio_acceso(clues, false, 'TERMOS'));
drop policy if exists red_frio_envios_insert on public.red_frio_envios;
create policy red_frio_envios_insert on public.red_frio_envios for insert to authenticated
  with check (public.red_frio_acceso(clues, true, 'TERMOS'));
drop policy if exists red_frio_envios_update on public.red_frio_envios;
create policy red_frio_envios_update on public.red_frio_envios for update to authenticated
  using (public.red_frio_acceso(clues, true, 'TERMOS')) with check (public.red_frio_acceso(clues, true, 'TERMOS'));
drop policy if exists red_frio_envios_delete on public.red_frio_envios;
create policy red_frio_envios_delete on public.red_frio_envios for delete to authenticated
  using (public.red_frio_acceso(clues, true, 'TERMOS'));

revoke all on public.red_frio_envios from anon;
grant select, insert, update, delete on public.red_frio_envios to authenticated;

-- La hora del envío la pone el servidor (la misma con la que red_frio_equipos marca updated_at): así el reloj del equipo del usuario no puede
-- hacer que un envío parezca anterior a un cambio recién guardado.
create or replace function public.red_frio_envios_hora()
returns trigger language plpgsql set search_path = public as $$
begin
  new.enviado_at := now();
  return new;
end $$;
drop trigger if exists red_frio_envios_hora on public.red_frio_envios;
create trigger red_frio_envios_hora before insert or update on public.red_frio_envios
  for each row execute function public.red_frio_envios_hora();
