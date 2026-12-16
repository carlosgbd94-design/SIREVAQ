/**
 * SIS / SINBA -- Exportación del concentrado mensual a CSV
 * (CLUES, MUNICIPIO, VARIABLE_SIS, MES, ANIO, VALOR), mismo formato que ya
 * acepta el panel RDA existente (rda_parser.js -> registros_sis).
 *
 * Las filas NO se arman aquí: salen del servidor (RPC sis_filas_csv), la misma
 * fuente con la que se publica a registros_sis (sis_publicar_registros_sis),
 * así el CSV y la tabla de indicadores nunca difieren. Solo se exporta un
 * municipio cuando TODAS sus unidades ya están validadas.
 *
 * La captura de SIS-06-P vive en biovac.html (sis06p_biovac_module.js); este
 * módulo solo sirve al panel RDA de `index.html` (MUNICIPAL/JURISDICCIONAL/ADMIN).
 */

// El CSV lo genera sis_csv.js (un solo formato para todo SIREVAQ)


