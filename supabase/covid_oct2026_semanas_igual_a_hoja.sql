-- 2026-12-04, pedido del administrador: en octubre-2026 TODA unidad debe tener reporte semanal de COVID-19 igual a su
-- SIS-06-P (que ya no se toca). Ajusta las 8 que faltaban; la marca Moderna/Pfizer se reparte para que además coincida
-- con el total por marca del Movimiento. APLICADO el 2026-12-04. El valor anterior queda en historial_ediciones.
begin;
create temp table _antes on commit drop as select id, valores from sis06p_capturas where anio = 2026 and mes = 10;

with cambio(clues, fecha, marca, rubro, antes, despues) as (values
  ('QTSSA000883', date '2026-10-30', 'PFIZER',  'c3', 33, 29),
  ('QTSSA000883', date '2026-10-30', 'PFIZER',  'c5',  3,  6),
  ('QTSSA000883', date '2026-10-30', 'PFIZER',  'c6',  4,  5),
  ('QTSSA001023', date '2026-10-30', 'PFIZER',  'c4',  4,  5),
  ('QTSSA001332', date '2026-10-30', 'MODERNA', 'c3', 25, 23),
  ('QTSSA001332', date '2026-10-30', 'PFIZER',  'c4', 17, 18),
  ('QTSSA001332', date '2026-10-30', 'PFIZER',  'c5',  4,  3),
  ('QTSSA001851', date '2026-10-30', 'PFIZER',  'c4',  5, 14),
  ('QTSSA001851', date '2026-10-30', 'PFIZER',  'c5',  5, 10),
  ('QTSSA002901', date '2026-10-23', 'PFIZER',  'c4',  0, 35),
  ('QTSSA002901', date '2026-10-23', 'PFIZER',  'c6', 235, 200),
  ('QTSSA003553', date '2026-10-30', 'PFIZER',  'c4',  6,  4),
  ('QTSSA003553', date '2026-10-30', 'PFIZER',  'c6',  2,  4),
  ('QTSSA012252', date '2026-10-23', 'PFIZER',  'c3',  3,  7),
  ('QTSSA012252', date '2026-10-23', 'PFIZER',  'c4',  0,  1),
  ('QTSSA012982', date '2026-10-30', 'MODERNA', 'c4', 23, 25),
  ('QTSSA012982', date '2026-10-30', 'PFIZER',  'c4', 48, 47)
),
nuevo as (
  select c.id, c.valores as previo,
         jsonb_build_object(
           'MODERNA', coalesce(c.valores -> 'MODERNA', '{}'::jsonb) || coalesce(jsonb_object_agg(k.rubro, k.despues) filter (where k.marca = 'MODERNA'), '{}'::jsonb),
           'PFIZER',  coalesce(c.valores -> 'PFIZER', '{}'::jsonb)  || coalesce(jsonb_object_agg(k.rubro, k.despues) filter (where k.marca = 'PFIZER'), '{}'::jsonb)) as valores
  from cambio k
  join covid_capturas c on c.clues = k.clues and c.fecha = k.fecha
   and coalesce((c.valores -> k.marca ->> k.rubro)::int, 0) = k.antes     -- solo si sigue como se revisó
  group by c.id, c.valores
)
update covid_capturas c set valores = n.valores, sin_movimiento = false, updated_at = now(),
  historial_ediciones = c.historial_ediciones::jsonb || jsonb_build_object('fecha_edicion', now(), 'editado_por', 'ADMIN',
    'usuario', 'AJUSTE PARA COINCIDIR CON LA HOJA SIS-06-P', 'valores_anteriores', n.previo)
from nuevo n where c.id = n.id;

do $$
declare v_sem text; v_hoja int;
begin
  with map(rubro, fila) as (values ('c1','105'),('c2','106'),('c3','108'),('c4','109'),('c5','110'),('c6','111')),
  sem as (select cc.clues, rb.key rubro, sum(rb.value::numeric) n from covid_capturas cc
          cross join lateral jsonb_each(cc.valores) m cross join lateral jsonb_each_text(m.value) rb
          where cc.fecha between '2026-10-01' and '2026-10-31' group by 1, 2)
  select string_agg(distinct s.clues, ', ') into v_sem
  from sis06p_capturas s cross join map left join sem on sem.clues = s.clues and sem.rubro = map.rubro
  where s.mes = 10 and s.anio = 2026 and coalesce((s.valores -> map.fila ->> 'total')::numeric, 0) <> coalesce(sem.n, 0);
  select count(*) into v_hoja from sis06p_capturas s join _antes a on a.id = s.id where s.valores is distinct from a.valores;
  if v_sem is not null or v_hoja > 0 then
    raise exception 'No se aplicó: semanas distintas de la hoja en %; hojas cambiadas %', v_sem, v_hoja;
  end if;
end $$;
commit;
