-- Aprendizaje automático del asistente de ayuda (sin que nadie apruebe cada respuesta).
--
-- Cuando DOS cuentas distintas marcan «Me sirvió» para la misma pregunta y la misma fuente de la guía, y no hay más
-- «No es esto» que «Me sirvió», esa forma de preguntar se enseña sola a todos. Solo se aprende CÓMO PREGUNTA la gente:
-- la respuesta sigue siendo siempre el texto de la guía, así que nadie puede «enseñarle» una respuesta falsa.
-- Protecciones: dos cuentas distintas, ventana de 180 días, sin números largos ni correos (posibles datos personales),
-- y el texto que sale es solo la pregunta. Aplicado en producción el 2026-12-15.

create or replace function public.asistente_aprendido()
returns table (pregunta text, fuente text, votos integer)
language sql
stable
security definer
set search_path = public
as $$
  select min(p.pregunta)::text, p.fuente::text, count(distinct p.user_id) filter (where p.util is true)::integer
  from public.asistente_preguntas p
  where p.util is not null
    and p.encontro
    and p.fuente is not null
    and p.fuente <> 'Respuesta aprobada'
    and p.created_at > now() - interval '180 days'
    and length(btrim(p.pregunta)) between 6 and 200
    and p.pregunta !~ '[0-9]{5,}'
    and p.pregunta !~ '@'
  group by lower(btrim(p.pregunta)), p.fuente
  having count(distinct p.user_id) filter (where p.util is true) >= 2
     and count(distinct p.user_id) filter (where p.util is true) > count(distinct p.user_id) filter (where p.util is false)
  limit 500;
$$;

revoke all on function public.asistente_aprendido() from public, anon;
grant execute on function public.asistente_aprendido() to authenticated;
