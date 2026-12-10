-- El indice (anio, mes, clues, variable_sis) estaba repetido: idx_registros_sis_anio_mes_cover tiene las mismas columnas.
-- Para recrearlo: create index idx_registros_sis_anio_mes_clues_variable on public.registros_sis (anio, mes, clues, variable_sis);
drop index if exists public.idx_registros_sis_anio_mes_clues_variable;
