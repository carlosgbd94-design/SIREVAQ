// Genera supabase/red_frio_semilla.sql a partir de lo capturado en junio-2026 en el formato oficial
// (Entidad_Dx Red de Frío_Junio_2026.xlsx), previamente volcado a JSON (una lista de renglones por hoja,
// desde la columna B). Uso: node scripts/red_frio_semilla.js junio.json > supabase/red_frio_semilla.sql
const fs = require('fs');
const C = require('../red_frio_campos.js');
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

// índice (desde la columna B) -> clave del campo
const MAPA = {
  REFRIGERADOR: { 6: 'domicilio', 7: 'funciona', 8: 'cumple', 9: 'cond_elec', 10: 'fecha_adq', 11: 'marca', 12: 'modelo', 13: 'serie', 14: 'pies3', 15: 'vol_l',
    17: 'congelador', 18: 'alimentacion', 19: 'proteccion', 20: 't_vastago', 21: 't_lineal', 22: 't_digital', 23: 'termografo', 24: 'datalogger',
    25: 'calibrados', 26: 'alarma', 27: 'mantenimiento', 28: 'condiciones', 29: 'comentarios' },
  // En el libro de junio la columna "fecha de adquisición" de congeladores traía SI/NO (la validación de la plantilla estaba mal): no se toma.
  CONGELADOR: { 6: 'domicilio', 7: 'funciona', 8: 'almacena', 10: 'marca', 11: 'modelo', 12: 'serie', 13: 'vol_l', 15: 'tmin', 16: 'tmax', 17: 'alimentacion',
    18: 'cond_elec', 19: 'proteccion', 20: 'instrumentos', 21: 'calibrados', 22: 'alarma', 23: 'mantenimiento', 24: 'condiciones', 25: 'comentarios' },
  TERMOS: { 6: 'domicilio', 7: 't9', 8: 't9_mal', 9: 't45', 10: 't45_mal', 11: 't90', 12: 't90_mal', 13: 't_vastago', 14: 't_laser', 15: 't_lineal', 16: 'comentarios' },
};
const KEY = { refri: 'REFRIGERADOR', cong: 'CONGELADOR', termos: 'TERMOS' };
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";

// Claves por tipo, en el orden de los arreglos de valores (así el SQL no repite los nombres en cada renglón).
const CLAVES = {};
for (const t of Object.keys(MAPA)) CLAVES[t] = C.TIPOS[t].campos.filter((c) => c.t !== 'calc').map((c) => c.k);
// Textos largos repetidos -> código corto (el SQL los restituye)
const dic = new Map();
const cod = (v) => {
  if (typeof v !== 'string' || v.length < 40) return v;
  if (!dic.has(v)) dic.set(v, '~' + dic.size.toString(36));
  return dic.get(v);
};

// Correcciones de captura conocidas en el libro de junio (CLUES con un dígito de menos).
const CLUES_CORREGIDA = { QTSSA01040: 'QTSSA001040' };
const vistos = new Set();
let duplicados = 0;
const filas = [];
for (const [k, tipo] of Object.entries(KEY)) {
  for (const r of src[k]) {
    let clues = String(r[5] || '').trim().toUpperCase();
    clues = CLUES_CORREGIDA[clues] || clues;
    if (!clues) continue;
    const crudo = {};
    for (const [i, campo] of Object.entries(MAPA[tipo])) crudo[campo] = r[i];
    const datos = C.normalizar(tipo, crudo);
    if (!Object.keys(datos).length) continue;
    // renglón idéntico repetido (mismo equipo capturado dos veces): se carga una sola vez
    const huella = clues + '|' + tipo + '|' + JSON.stringify(datos);
    if (vistos.has(huella)) { duplicados++; continue; }
    vistos.add(huella);
    const arr = CLAVES[tipo].map((c) => (datos[c] === undefined ? null : cod(datos[c])));
    filas.push(`(${q(clues)},${q(tipo)},${q(JSON.stringify(arr))}::jsonb)`);
  }
}
const claves = Object.entries(CLAVES).map(([t, ks]) => `(${q(t)},array[${ks.map(q).join(',')}])`).join(',\n  ');
const dicSql = [...dic.entries()].map(([v, c]) => `(${q(c)},${q(v)})`).join(',\n  ');
const TROZO = Number(process.argv[3] || 0); // 0 = todo en un solo bloque
console.log(`-- Precarga del diagnóstico de red de frío con lo capturado en junio-2026 (${filas.length} renglones; ${duplicados} repetidos idénticos omitidos). Idempotente:
-- no vuelve a cargar una CLUES+tipo que ya tenga renglones de la precarga ni CLUES que no estén en \`unidades\` (salvo QTSSA012154, el almacén de la Jurisdicción).
with claves(tipo, ks) as (values
  ${claves}
), dic(code, val) as (values
  ${dicSql}
), filas(clues, tipo, arr) as (values
  ${filas.join(',\n  ')}
)
insert into public.red_frio_equipos (clues, tipo, datos, created_by)
select f.clues, f.tipo,
  (select jsonb_strip_nulls(jsonb_object_agg(t.kk,
      case when jsonb_typeof(a.v) = 'string' and (a.v #>> '{}') like '~%'
           then to_jsonb((select d.val from dic d where d.code = a.v #>> '{}')) else a.v end))
   from unnest(c.ks) with ordinality t(kk, i) join jsonb_array_elements(f.arr) with ordinality a(v, j) on a.j = t.i),
  'JUNIO-2026'
from filas f join claves c on c.tipo = f.tipo
where (exists (select 1 from public.unidades u where u.clues = f.clues) or f.clues = 'QTSSA012154')
  and not exists (select 1 from public.red_frio_equipos e where e.created_by = 'JUNIO-2026' and e.clues = f.clues and e.tipo = f.tipo);`);
