-- Panel Admin > Unidades: baja con fecha, reactivacion, cambio de CLUES y ruta de requisiciones.
-- Atomico. No cambia ningun numero: los reportes solo difieren cuando se registre una baja.

alter table public.unidades add column if not exists ruta_requi text
  check (ruta_requi in ('RUTA 1', 'RUTA 2', 'RUTA 3', 'CARAVANAS'));

update public.unidades u set ruta_requi = r.ruta
from (values
  ('RUTA 1', array['QTSSA001810','QTSSA001851','QTSSA002522','QTSSA002534','QTSSA002703','QTSSA012240','QTSSA012923','QTSSA012976']),
  ('RUTA 2', array['QTSSA001904','QTSSA001916','QTSSA001921','QTSSA001945','QTSSA001962','QTSSA002003','QTSSA003715','QTSSA012655']),
  ('RUTA 3', array['QTSSA001793','QTSSA001822','QTSSA001834','QTSSA001846','QTSSA001974','QTSSA002015','QTSSA013034','QTSSA012982']),
  ('CARAVANAS', array['QTSSA001764','QTSSA003553','QTSSA003562','QTSSA003595','QTSSA003604','QTSSA012276','QTSSA012281','QTSSA012544','QTSSA012556','QTSSA012561','QTSSA012631'])
) r(ruta, claves)
where u.clues = any(r.claves) and u.ruta_requi is null;

-- Periodos en que una unidad no opera: [desde, hasta)
create table if not exists public.unidades_bajas (
  id bigint generated always as identity primary key,
  clues text not null,
  desde date not null,
  hasta date,
  creado_en timestamptz not null default now()
);
create table if not exists public.unidades_clues_cambios (
  anterior text primary key,
  nuevo text not null,
  anio integer not null,
  creado_en timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['unidades_bajas', 'unidades_clues_cambios'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_lectura', t);
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_lectura', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete on public.%I from authenticated', t);
  end loop;
end $$;

-- Una unidad cuenta en los reportes de un anio si esta activa o si su baja empezo despues de enero de ese anio
create or replace function public.unidad_opero(p_clues text, p_activo text, p_anio integer)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select p_activo = 'SI' or exists (
    select 1 from public.unidades_bajas b
     where b.clues = p_clues and b.hasta is null and b.desde > make_date(p_anio, 1, 1));
$$;

create or replace function public.unidad_dar_baja(p_clues text, p_desde date)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_desde date := date_trunc('month', p_desde)::date;
begin
  if not public.is_admin() then raise exception 'Solo un administrador'; end if;
  if v_desde is null or v_desde > date_trunc('month', now() at time zone 'America/Mexico_City')::date then
    raise exception 'El mes de baja no puede ser futuro';
  end if;
  update public.unidades set activo = 'NO' where clues = p_clues and activo = 'SI';
  if not found then raise exception 'La unidad % no esta activa', p_clues; end if;
  insert into public.unidades_bajas (clues, desde) values (p_clues, v_desde);
  update public.requi_unidades set activo = false where clues = p_clues;
  update public.biovac_unidades set activo = false where clues = p_clues;
end $$;

create or replace function public.unidad_reactivar(p_clues text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Solo un administrador'; end if;
  update public.unidades set activo = 'SI' where clues = p_clues and activo <> 'SI';
  if not found then raise exception 'La unidad % ya esta activa', p_clues; end if;
  update public.unidades_bajas set hasta = date_trunc('month', now() at time zone 'America/Mexico_City')::date
   where clues = p_clues and hasta is null;
  update public.requi_unidades set activo = true where clues = p_clues;
  update public.biovac_unidades set activo = true where clues = p_clues;
end $$;

-- Mueve TODO el historial de un CLUES a otro. Con p_simular = true hace el cambio, cuenta y lo deshace.
create or replace function public.unidad_cambiar_clues(p_viejo text, p_nuevo text, p_simular boolean default true)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record;
  v_n bigint;
  v_det jsonb := '{}'::jsonb;
  v_trg boolean;
begin
  if not public.is_admin() then raise exception 'Solo un administrador'; end if;
  p_viejo := upper(trim(p_viejo));
  p_nuevo := upper(trim(p_nuevo));
  if p_nuevo !~ '^QTSSA[0-9]{6}$' then raise exception 'El CLUES nuevo debe ser QTSSA y 6 digitos'; end if;
  if not exists (select 1 from public.unidades where clues = p_viejo) then raise exception 'No existe %', p_viejo; end if;
  if exists (select 1 from public.unidades where clues = p_nuevo)
     or exists (select 1 from public.unidades_medicas where clues = p_nuevo)
     or exists (select 1 from public.registros_sis where clues = p_nuevo)
     or exists (select 1 from public.biovac_unidades where clues = p_nuevo)
     or exists (select 1 from public.requi_unidades where clues = p_nuevo) then
    raise exception 'El CLUES % ya esta en uso', p_nuevo;
  end if;

  begin
    -- primero los padres de las llaves foraneas
    insert into public.unidades_medicas
      select (jsonb_populate_record(null::public.unidades_medicas, to_jsonb(m) || jsonb_build_object('clues', p_nuevo))).*
        from public.unidades_medicas m where m.clues = p_viejo;
    insert into public.unidades
      select (jsonb_populate_record(null::public.unidades, to_jsonb(u) || jsonb_build_object('clues', p_nuevo))).*
        from public.unidades u where u.clues = p_viejo;

    for r in
      select c.table_name as tabla, c.column_name as col, c.data_type as tipo
        from information_schema.columns c
        join information_schema.tables t using (table_schema, table_name)
       where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
         and c.table_name not in ('unidades', 'unidades_medicas', 'unidades_clues_cambios', 'usuarios_legacy')
         and c.table_name not like '\_%' and c.table_name not like '%respaldo%'
         and (c.data_type = 'jsonb'
              or c.column_name in ('clues', 'target_clues', 'clues_asignado', 'destino', 'clues_publicadas', 'clues_omitidas'))
       order by c.table_name, c.column_name
    loop
      -- el historial se renombra tal cual: sin candados, auditorias ni republicaciones
      select exists (select 1 from pg_trigger g where g.tgrelid = format('public.%I', r.tabla)::regclass and not g.tgisinternal) into v_trg;
      if v_trg then execute format('alter table public.%I disable trigger user', r.tabla); end if;
      if r.tipo = 'jsonb' then
        execute format('update public.%I set %I = replace(%I::text, $1, $2)::jsonb where %I::text like ''%%'' || $1 || ''%%''', r.tabla, r.col, r.col, r.col)
          using p_viejo, p_nuevo;
      elsif r.tipo = 'ARRAY' then
        execute format('update public.%I set %I = array_replace(%I, $1, $2) where $1 = any(%I)', r.tabla, r.col, r.col, r.col)
          using p_viejo, p_nuevo;
      else
        execute format('update public.%I set %I = $2 where %I = $1', r.tabla, r.col, r.col) using p_viejo, p_nuevo;
      end if;
      get diagnostics v_n = row_count;
      if v_trg then execute format('alter table public.%I enable trigger user', r.tabla); end if;
      if v_n > 0 then v_det := v_det || jsonb_build_object(r.tabla, coalesce((v_det ->> r.tabla)::bigint, 0) + v_n); end if;
    end loop;

    delete from public.unidades where clues = p_viejo;
    delete from public.unidades_medicas where clues = p_viejo;
    insert into public.unidades_clues_cambios (anterior, nuevo, anio)
      values (p_viejo, p_nuevo, extract(year from now() at time zone 'America/Mexico_City'))
      on conflict (anterior) do update set nuevo = excluded.nuevo, anio = excluded.anio;

    if p_simular then raise exception 'SIMULACION'; end if;
  exception when raise_exception then
    if sqlerrm <> 'SIMULACION' then raise; end if;
  end;
  return jsonb_build_object('simulado', p_simular, 'tablas', v_det);
end $$;

revoke all on function public.unidad_dar_baja(text, date), public.unidad_reactivar(text),
  public.unidad_cambiar_clues(text, text, boolean) from public, anon;
grant execute on function public.unidad_dar_baja(text, date), public.unidad_reactivar(text),
  public.unidad_cambiar_clues(text, text, boolean) to authenticated;

-- Los reportes cuentan a la unidad hasta su baja. Se revierte si algun numero cambia hoy.
do $$
declare
  f text; v_def text; v_admin uuid; v_antes text; v_despues text;
begin
  select id into v_admin from public.perfiles where upper(rol) = 'ADMIN' limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  select md5(string_agg(x, '|' order by x)) into v_antes from (
    select t::text x from public.get_rda_indicators(2026, 12) t
    union all select t::text from public.get_rda_indicators(2025, 12) t
    union all select t::text from public.get_rda_abandono_esquema(2026, 12) t
    union all select t::text from public.get_concentrado_mensual(2026, 0, 100000) t
  ) q;

  foreach f in array array['get_rda_indicators', 'get_rda_abandono_esquema', 'get_concentrado_aplicaciones',
                           'get_concentrado_mensual', 'get_concentrado_por_biologico'] loop
    select pg_get_functiondef(p.oid) into v_def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f;
    if position('unidad_opero' in v_def) > 0 then continue; end if;
    if position('un.activo = ''SI''' in v_def) = 0 then raise exception 'No encontre el filtro en %', f; end if;
    execute replace(v_def, 'un.activo = ''SI''', 'public.unidad_opero(un.clues, un.activo, p_anio)');
  end loop;

  select md5(string_agg(x, '|' order by x)) into v_despues from (
    select t::text x from public.get_rda_indicators(2026, 12) t
    union all select t::text from public.get_rda_indicators(2025, 12) t
    union all select t::text from public.get_rda_abandono_esquema(2026, 12) t
    union all select t::text from public.get_concentrado_mensual(2026, 0, 100000) t
  ) q;
  if v_antes is distinct from v_despues then raise exception 'Los reportes cambiaron; se revierte'; end if;
end $$;

-- La ruta tambien la asigna el municipal de Queretaro (solo sus unidades); sin abrir escritura sobre la tabla
create or replace function public.unidad_asignar_ruta(p_clues text, p_ruta text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not (public.is_admin() or exists (
    select 1 from public.perfiles p
     where p.id = auth.uid() and upper(p.rol) = 'MUNICIPAL'
       and 'QUERETARO' = any(regexp_split_to_array(upper(coalesce(p.municipio, '')), '\s*[;,]\s*'))))
  then raise exception 'No tienes permiso para asignar rutas'; end if;
  update public.unidades set ruta_requi = p_ruta where clues = p_clues and municipio = 'QUERETARO';
  if not found then raise exception 'La ruta solo se asigna a unidades de Queretaro'; end if;
end $$;
revoke all on function public.unidad_asignar_ruta(text, text) from public, anon;
grant execute on function public.unidad_asignar_ruta(text, text) to authenticated;
