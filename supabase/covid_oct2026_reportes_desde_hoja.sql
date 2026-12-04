-- 2026-12-04, pedido del administrador: octubre queda conforme al paloteo. Las 6 unidades que lo teclearon directo en
-- la hoja (semanas vacías) reciben su reporte semanal de COVID-19 con lo que dice la SIS-06-P.
-- La hoja no distingue marca: Moderna/Pfizer sale del Movimiento (Moderna se llena primero por grupo de edad).
-- La hoja SIS-06-P no se modifica. APLICADO el 2026-12-04.
with nuevo(clues, fecha, m, p) as (values
  ('QTSSA001356', date '2026-10-30', '{}'::jsonb,                  '{"c3":5,"c4":6}'::jsonb),
  ('QTSSA001793', date '2026-10-30', '{"c1":4,"c3":5}'::jsonb,     '{"c3":2,"c4":23,"c6":1}'::jsonb),
  ('QTSSA003562', date '2026-10-23', '{"c4":1}'::jsonb,            '{}'::jsonb),
  ('QTSSA003604', date '2026-10-30', '{}'::jsonb,                  '{"c6":6}'::jsonb),
  ('QTSSA003640', date '2026-10-30', '{"c3":3,"c4":2}'::jsonb,     '{"c4":2,"c6":1}'::jsonb),
  ('QTSSA012264', date '2026-10-30', '{}'::jsonb,                  '{"c4":2}'::jsonb)
),
filas as (
  select n.clues, n.fecha, s.unidad, s.municipio,
         jsonb_build_object(
           'MODERNA', '{"c1":0,"c2":0,"c3":0,"c4":0,"c5":0,"c6":0}'::jsonb || n.m,
           'PFIZER',  '{"c3":0,"c4":0,"c5":0,"c6":0}'::jsonb || n.p) as valores
  from nuevo n join sis06p_capturas s on s.clues = n.clues and s.mes = 10 and s.anio = 2026
)
insert into covid_capturas (clues, unidad, municipio, fecha, anio_campana, valores, capturado_por, editado_por, historial_ediciones, sin_movimiento, updated_at)
select clues, unidad, municipio, fecha, 'Campaña Influenza 2026-2027', valores, 'ADMINISTRADOR', 'ADMIN',
       jsonb_build_array(jsonb_build_object('fecha_edicion', now(), 'editado_por', 'ADMIN',
         'usuario', 'REPORTE GENERADO DESDE LA HOJA SIS-06-P', 'valores_anteriores', null)), false, now()
from filas
on conflict (clues, fecha) do update set
  valores = excluded.valores, sin_movimiento = false, updated_at = now(),
  historial_ediciones = covid_capturas.historial_ediciones::jsonb || jsonb_build_object('fecha_edicion', now(), 'editado_por', 'ADMIN',
    'usuario', 'REPORTE GENERADO DESDE LA HOJA SIS-06-P', 'valores_anteriores', covid_capturas.valores)
where covid_capturas.sin_movimiento;
