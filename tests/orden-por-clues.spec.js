// Regla universal (CLAUDE.md): todo listado de unidades va por CLUES, nunca por nombre ni por fecha.
// Estas pruebas vigilan los lugares donde ya se rompió: si alguien quita el orden, fallan.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const M = require('../concentrado_motor.js');

const ROOT = path.join(__dirname, '..');
const leer = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('Concentrado: el orden «CLUES» y los empates de los rankings se resuelven por CLUES, no por nombre', () => {
  const u = (clues, nombre, total) => ({ clues, nombre, total, prev: 0, delta: null, totalTodas: total });
  // Con el mismo total, «Zacate» (CLUES menor) debe ir antes que «Alamo» (CLUES mayor)
  const lista = [u('QTSSA000300', 'ALAMO', 5), u('QTSSA000100', 'ZACATE', 5), u('QTSSA000200', 'MANGO', 5)];
  expect(M.ordena(lista, 'total').map((x) => x.clues)).toEqual(['QTSSA000100', 'QTSSA000200', 'QTSSA000300']);
  expect(M.ordena(lista, 'nombre').map((x) => x.clues)).toEqual(['QTSSA000100', 'QTSSA000200', 'QTSSA000300']);
});

test('Las consultas que alimentan listas de unidades piden el orden por CLUES', () => {
  expect(leer('red_frio.js')).toMatch(/from\('unidades'\)\.select\('clues,municipio,unidad,activo'\)\.eq\('activo', 'SI'\)\.order\('clues'\)/);
  expect(leer('mobile_supervision_rda.js').match(/from\("unidades"\)[^;]*\.order\("clues"\)/g)).toHaveLength(2);
  const main = leer('main.js');
  expect(main.match(/let unitsQuery = supabase\.from\('unidades'\)\.select\('\*'\)\.eq\('activo', 'SI'\)\.order\('clues'\);/g)).toHaveLength(2);
  const inf = leer('influenza_module.js');
  // El catálogo del módulo se ordena al cargarlo: todas las listas derivadas heredan el orden
  expect(inf).toMatch(/_allUnidades = \(units \|\| \[\]\)\.slice\(\)\.sort\(\(a, b\) => String\(a\.clues\)\.localeCompare\(String\(b\.clues\)\)\);/);
  expect(inf).toMatch(/from\("unidades"\)\.select\("clues, municipio, unidad"\)\.eq\("activo", "SI"\)\.order\("clues"\)/);
});

test('Historial de entregas de frascos: por CLUES y, dentro de cada unidad, por número de entrega', () => {
  const inf = leer('influenza_module.js');
  expect(inf).toMatch(/frascosVista\(\)\.filter\(d => d\.municipio\.toUpperCase\(\) === muni\.toUpperCase\(\)\)\s*\n\s*\.sort\(\(a, b\) => String\(a\.clues\)\.localeCompare\(String\(b\.clues\)\) \|\| Number\(a\.numero_entrega\) - Number\(b\.numero_entrega\)\)/);
});
