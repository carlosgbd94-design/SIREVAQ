-- 2026-12-04, pedido del administrador: revertir los cambios de COVID-19 de octubre-2026 hechos el 3 de diciembre.
-- La hoja SIS-06-P de octubre ya se entregó a estadística como mes cerrado y NO debe cambiar (lo que haya que ajustar
-- es el Movimiento). La referencia de «lo enviado» es registros_sis, que no se volvió a cargar desde noviembre.
begin;

-- 1) Semanas que no existían antes del 3-dic (se crearon ese día): se quitan.
delete from covid_capturas where id in (
  'fc297ea8-5f3f-4f01-ba14-49c56bd43ce5',  -- QTSSA001356 16/10
  'ec6c0ccb-7945-4a81-830c-bd4584a8e288',  -- QTSSA001793 16/10
  '36126a0d-8c28-4a9e-aab5-39f37e3300ba',  -- QTSSA001793 23/10
  '76db37bf-0850-40d1-ad6a-b5dd4c2eb048',  -- QTSSA003604 23/10
  'ebb0b68f-5d07-4a73-973d-9a35260ed2fa',  -- QTSSA003640 16/10
  'cbb7b96e-f9a5-4bb5-8f3e-0b1c79fb1240',  -- QTSSA003640 23/10
  'b619227d-63b8-4b07-a7af-712a8dc14ff4'   -- QTSSA012264 16/10
) and updated_at >= '2026-12-03' and updated_at < '2026-12-04';

-- 2) Semanas que sí existían: vuelven a los valores que tenían antes (primer «valores_anteriores» del 3-dic).
with antes as (
  select c.id, h.valores_anteriores as v
  from covid_capturas c
  cross join lateral (
    select e -> 'valores_anteriores' as valores_anteriores
    from jsonb_array_elements(c.historial_ediciones::jsonb) e
    where e ->> 'fecha_edicion' >= '2026-12-03T17' and e ->> 'fecha_edicion' < '2026-12-04'
    order by e ->> 'fecha_edicion' limit 1
  ) h
  where c.fecha >= '2026-10-01' and c.fecha < '2026-11-01'
    and c.updated_at >= '2026-12-03' and c.updated_at < '2026-12-04'
    and jsonb_typeof(h.valores_anteriores) = 'object'
)
update covid_capturas c set
  valores = a.v,
  sin_movimiento = not exists (
    select 1 from jsonb_each(a.v) m cross join lateral jsonb_each_text(m.value) r where r.value::numeric > 0),
  historial_ediciones = c.historial_ediciones::jsonb || jsonb_build_object(
    'fecha_edicion', now(), 'editado_por', 'ADMIN', 'usuario', 'REVERSIÓN DE LOS CAMBIOS DEL 03-12',
    'valores_anteriores', c.valores),
  updated_at = now()
from antes a where c.id = a.id;

-- 3) Hoja SIS-06-P: filas COVID-19 (105-111) iguales a lo enviado.
select set_config('sis06p.bypass_lock', 'on', true);
with mapa(fila, clave) as (values ('105','VCV38'),('106','VCV39'),('107','VCV40'),('108','VCV28'),('109','VCV16'),('110','VCV20'),('111','VCV21')),
nuevo as (
  select s.id, jsonb_object_agg(m.fila,
           coalesce(s.valores -> m.fila, '{"afro":0,"indigena":0,"migrante":0}'::jsonb)
           || jsonb_build_object('total', coalesce(r.valor, 0))) as filas
  from sis06p_capturas s
  cross join mapa m
  left join registros_sis r on r.clues = s.clues and r.mes = 10 and r.anio = 2026 and r.variable_sis = m.clave
  where s.mes = 10 and s.anio = 2026 and s.clues in (
    'QTSSA001023','QTSSA001332','QTSSA001356','QTSSA001793','QTSSA001851','QTSSA001945','QTSSA002003',
    'QTSSA003562','QTSSA003604','QTSSA003640','QTSSA012252','QTSSA012264','QTSSA012982')
  group by s.id
)
update sis06p_capturas s set valores = s.valores || n.filas, updated_at = now() from nuevo n where s.id = n.id;

-- 4) Si algo no quedó como se envió o no cuadra con el Movimiento, no se aplica nada.
do $$
declare v_dif int; v_mov int;
begin
  with u as (select array_agg(clues) a from sis06p_capturas where mes = 10 and anio = 2026 and estado = 'VALIDADO'),
  src as (select f.clues, f.variable_sis, f.valor::numeric valor from u, _sis_filas_publicables(10, 2026, u.a) f),
  pub as (select clues, variable_sis, valor::numeric valor from registros_sis where mes = 10 and anio = 2026
          and clues in (select clues from src) and variable_sis in (select variable_sis from src))
  select count(*) into v_dif from src s full join pub p on p.clues = s.clues and p.variable_sis = s.variable_sis
  where coalesce(s.valor, 0) <> coalesce(p.valor, 0);
  select count(*) into v_mov from sis06p_capturas s
  where s.mes = 10 and s.anio = 2026 and _sis06p_diferencias_texto(s.clues, 10, 2026) is not null;
  if v_dif > 0 or v_mov > 0 then
    raise exception 'Reversión incompleta: % cifras distintas de lo enviado, % hojas que no cuadran con el Movimiento.', v_dif, v_mov;
  end if;
end $$;
commit;

-- VALORES QUE HABÍA ANTES DE REVERTIR (filas COVID de la hoja, solo «total»: 105,106,107,108,109,110,111), por si se
-- necesita deshacer la reversión. Las semanas modificadas guardan su valor previo en historial_ediciones.
--   QTSSA001023  1,0,0,0,5,4,2      QTSSA001332  4,0,0,23,17,4,0    QTSSA001356  0,0,0,0,0,0,11
--   QTSSA001793  4,0,0,5,10,10,6    QTSSA001851  0,0,0,0,5,5,14     QTSSA001945  2,0,0,0,8,5,2
--   QTSSA002003  0,0,0,5,0,0,0      QTSSA003562  0,0,0,0,0,1,0      QTSSA003604  0,0,0,0,0,0,6
--   QTSSA003640  0,0,0,8,0,0,0      QTSSA012252  37,0,0,3,5,6,4     QTSSA012264  0,0,0,0,0,0,2
--   QTSSA012982  2,0,0,22,75,0,26
-- Semanas quitadas (Moderna c1..c6 / Pfizer c3..c6):
--   QTSSA001356 16/10  P c6=11            QTSSA001793 16/10  M c1=4,c3=5     QTSSA001793 23/10  P c4=10,c5=10,c6=6
--   QTSSA003604 23/10  P c6=6             QTSSA003640 16/10  M c3=5          QTSSA003640 23/10  P c3=3
--   QTSSA012264 16/10  P c6=2
