-- 2026-12-03, pedido del administrador: en octubre-2026, las hojas SIS-06-P con COVID-19 tecleado a mano y SIN dosis en
-- los reportes semanales quedan en cero (filas 105-111) para corregirlas de raíz desde las semanas.
-- APLICADO el 2026-12-03. No se tocaron el Movimiento de Biológico ni registros_sis.
select sis06p_resync_covid_revision(c, 10, 2026)
from unnest(array['QTSSA001356','QTSSA001793','QTSSA003562','QTSSA003604','QTSSA003640','QTSSA012264']) c;

-- PARA DESHACER (valores que tenían antes; solo «total», el resto estaba en 0). Descomentar y ejecutar:
-- begin;
-- select set_config('sis06p.bypass_lock', 'on', true);
-- update sis06p_capturas s set valores = s.valores || (
--     select jsonb_object_agg(f, jsonb_build_object('total', n, 'afro', 0, 'indigena', 0, 'migrante', 0))
--     from jsonb_each_text(x.antes) t(f, n))
-- from (values
--   ('QTSSA001356', '{"108":5,"109":6}'::jsonb),
--   ('QTSSA001793', '{"105":4,"108":7,"109":23,"111":1}'::jsonb),
--   ('QTSSA003562', '{"109":1}'::jsonb),
--   ('QTSSA003604', '{"111":6}'::jsonb),
--   ('QTSSA003640', '{"108":3,"109":4,"111":1}'::jsonb),
--   ('QTSSA012264', '{"109":2}'::jsonb)
-- ) x(clues, antes)
-- where s.clues = x.clues and s.mes = 10 and s.anio = 2026;
-- commit;
