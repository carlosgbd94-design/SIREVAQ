-- =============================================================================
-- Red de frío: equipos compartidos (FAM, UMME) y Caravanas.
--
--  * Las UMME comparten refrigerador y las FAM otro: se registran UNA sola vez, en una unidad cualquiera del
--    grupo, con datos.compartido = 'UMME' | 'FAM' (así no se cuentan dos veces en el diagnóstico).
--      - UMME: los equipos del libro de junio capturados como «Unidades Médicas Móviles» (CLUES QTSSA012154,
--        domicilios Circuito Moisés Solano CP 76074 y Abraham Castellanos) pasan a UMME AMBULANCIA 1 (QTSSA012561).
--      - FAM: el libro de junio no trae refrigerador de FAM; se deja uno vacío en FAM CORREGIDORA (QTSSA012532)
--        para que lo llenen.
--  * Caravanas (perfil CARAVANAS, CLUES QTSSA012154 = oficinas de la Jurisdicción): solo termos y termómetros.
--    El libro no trae una CLUES propia de Caravanas, así que usan la ficha de TERMOS de esa CLUES.
-- =============================================================================

-- El acceso ahora puede depender del tipo de equipo (Caravanas solo ve/edita TERMOS de su CLUES).
create or replace function public.red_frio_acceso(p_clues text, p_escribir boolean, p_tipo text default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from perfiles p
    where p.id = (select auth.uid()) and p.activo = 'SI'
      and (
        upper(p.rol) in ('ADMIN', 'JURISDICCIONAL')
        or (not p_escribir and upper(p.rol) = 'VISUALIZADOR_JURISDICCIONAL')
        or (upper(p.rol) = 'UNIDAD' and p.clues = p_clues)
        or (upper(p.rol) = 'CARAVANAS' and p.clues = p_clues and p_tipo = 'TERMOS')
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
revoke all on function public.red_frio_acceso(text, boolean, text) from public, anon;
grant execute on function public.red_frio_acceso(text, boolean, text) to authenticated;

drop policy if exists red_frio_select on public.red_frio_equipos;
create policy red_frio_select on public.red_frio_equipos for select to authenticated
  using (public.red_frio_acceso(clues, false, tipo));
drop policy if exists red_frio_insert on public.red_frio_equipos;
create policy red_frio_insert on public.red_frio_equipos for insert to authenticated
  with check (public.red_frio_acceso(clues, true, tipo));
drop policy if exists red_frio_update on public.red_frio_equipos;
create policy red_frio_update on public.red_frio_equipos for update to authenticated
  using (public.red_frio_acceso(clues, true, tipo)) with check (public.red_frio_acceso(clues, true, tipo));
drop policy if exists red_frio_delete on public.red_frio_equipos;
create policy red_frio_delete on public.red_frio_equipos for delete to authenticated
  using (public.red_frio_acceso(clues, true, tipo));

drop function if exists public.red_frio_acceso(text, boolean);

-- UMME: equipos de «Unidades Médicas Móviles» -> UMME AMBULANCIA 1
update public.red_frio_equipos
   set clues = 'QTSSA012561', datos = datos || '{"compartido":"UMME"}'::jsonb
 where created_by = 'JUNIO-2026' and clues = 'QTSSA012154' and tipo in ('REFRIGERADOR', 'CONGELADOR')
   and datos->>'domicilio' in ('CIRCUITO MOISES SOLANO S/N COL VISTA ALEGRE CP 76074',
                               'ABRAHAM CASTELLANOS S/N COL REFORMA AGRARIA 1ERA SECCION CP76086');

-- FAM: un refrigerador compartido, vacío, en FAM CORREGIDORA
insert into public.red_frio_equipos (clues, tipo, datos, created_by)
select 'QTSSA012532', 'REFRIGERADOR',
       '{"compartido":"FAM","domicilio":"CTO. MOISES SOLANA SN, VISTA ALEGRE","comentarios":"Refrigerador compartido por todas las FAM: captura sus datos aquí."}'::jsonb,
       'AJUSTE-FAM'
where not exists (select 1 from public.red_frio_equipos where datos->>'compartido' = 'FAM');
