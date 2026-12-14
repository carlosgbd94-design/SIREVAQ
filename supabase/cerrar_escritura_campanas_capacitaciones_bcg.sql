-- Cierra la escritura abierta a todos (incluso sin sesión) en campanas, capacitaciones y las tablas de BCG.
-- La lectura queda igual. Escriben:
--   campanas / capacitaciones / unidades_bcg_config -> ADMIN y JURISDICCIONAL (paneles de Parámetros y Evidencias)
--   unidades_bcg_apertura -> ADMIN/JURISDICCIONAL (cualquier CLUES) y el resto de roles activos solo en su propia CLUES
-- VISUALIZADOR_JURISDICCIONAL no escribe en ninguna.

create or replace function public.es_admin_o_juris()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI' and upper(p.rol) in ('ADMIN', 'JURISDICCIONAL'));
$$;
revoke all on function public.es_admin_o_juris() from public, anon;
grant execute on function public.es_admin_o_juris() to authenticated;

create or replace function public.bcg_apertura_acceso(p_clues text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI'
      and (upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')
        or (upper(p.rol) <> 'VISUALIZADOR_JURISDICCIONAL' and p.clues is not null and p.clues = p_clues)));
$$;
revoke all on function public.bcg_apertura_acceso(text) from public, anon;
grant execute on function public.bcg_apertura_acceso(text) to authenticated;

-- campanas
drop policy if exists "Permitir todo a todos" on public.campanas;
drop policy if exists campanas_escritura on public.campanas;
create policy campanas_escritura on public.campanas for all to authenticated
  using ((select public.es_admin_o_juris())) with check ((select public.es_admin_o_juris()));

-- capacitaciones
drop policy if exists "Permitir todo a todos" on public.capacitaciones;
drop policy if exists capacitaciones_escritura on public.capacitaciones;
create policy capacitaciones_escritura on public.capacitaciones for all to authenticated
  using ((select public.es_admin_o_juris())) with check ((select public.es_admin_o_juris()));

-- unidades_bcg_config
drop policy if exists "Permitir escritura para todos" on public.unidades_bcg_config;
drop policy if exists bcg_config_escritura on public.unidades_bcg_config;
create policy bcg_config_escritura on public.unidades_bcg_config for all to authenticated
  using ((select public.es_admin_o_juris())) with check ((select public.es_admin_o_juris()));

-- unidades_bcg_apertura
drop policy if exists "Permitir escritura para todos" on public.unidades_bcg_apertura;
drop policy if exists bcg_apertura_escritura on public.unidades_bcg_apertura;
create policy bcg_apertura_escritura on public.unidades_bcg_apertura for all to authenticated
  using (public.bcg_apertura_acceso(clues)) with check (public.bcg_apertura_acceso(clues));

revoke insert, update, delete on public.campanas, public.capacitaciones, public.unidades_bcg_config, public.unidades_bcg_apertura from anon;
