// Asistente de año nuevo del Mapeador SIS (sis_anio_nuevo.js): lectura del CE-H y armado del borrador.
const { test, expect } = require('@playwright/test');
const path = require('path');
const ExcelJS = require('exceljs');
const A = require('../sis_anio_nuevo.js');

const FAMILIAS = { TD: { doses: ['ADOL_TD', 'AM_TD'] }, SRP: { doses: ['SRP_1'] }, TDPA: { doses: ['ADOL_TDPA'] } };

async function catalogo2026() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(__dirname, '..', 'Formatos', 'SIS-SS-CE-H-2026.xlsx'));
  const ws = wb.worksheets[0];
  const rejilla = [];
  for (let r = 1; r <= ws.rowCount; r++) {
    const fila = [];
    for (let c = 1; c <= ws.columnCount; c++) {
      let v = ws.getCell(r, c).value;
      if (v && v.richText) v = v.richText.map((x) => x.text).join('');
      else if (v && typeof v === 'object') v = v.result ?? '';
      fila.push(v ?? '');
    }
    rejilla.push(fila);
  }
  return A.leerCatalogo(rejilla);
}

test('lee las 376 claves del CE-H 2026 y separa los subgrupos del total', async () => {
  const cat = await catalogo2026();
  expect(cat).toHaveLength(376);
  expect(cat.filter((e) => e.grupo === 'total')).toHaveLength(94);
  expect(cat.find((e) => e.clave === 'VBC51').grupo).toBe('migrante');
  expect(cat.find((e) => e.clave === 'VAC39')).toMatchObject({ grupo: 'total', bio: '132 T d' });
  // el archivo que viene con la página es el mismo catálogo
  expect(require('../catalogos/ceh_2026.json').claves).toEqual(cat);
});

const filas = () => [
  { biologico: 'ADOL_TD', variables: ['VAC39'] },
  { biologico: 'AM_TD', variables: ['VTT03'] },
  { biologico: 'MOTHER_TD', variables: ['VAC39'] },
  { biologico: 'SRP_1', variables: ['VAC23'] },
  { biologico: 'SRP_1'.toLowerCase(), variables: ['VAC23'] }, // fila repetida en otras mayúsculas
  { biologico: 'MOTHER_SRP', variables: ['VAC23', 'VTV02'] },
];
const porNombre = (rows) => Object.fromEntries(rows.map((r) => [r.biologico, [...r.variables].sort()]));

test('volver a publicar sin cambios no altera lo que cuenta cada indicador', () => {
  const m = A.modeloDeFilas(filas(), FAMILIAS);
  const salida = porNombre(A.filasDeModelo(m, 2026, FAMILIAS));
  expect(salida.MOTHER_TD).toEqual(['VAC39']); // Td de adultos no se cuela en el general (que alimenta Td adolescentes)
  expect(salida.MOTHER_SRP).toEqual(['VAC23', 'VTV02']);
  expect(Object.keys(salida).filter((k) => k.toUpperCase() === 'SRP_1')).toEqual(['SRP_1']);
});

test('clave renombrada se propone, la que ya no viene sale y también del general', () => {
  const e = (clave, bio, detalle) => ({ clave, grupo: 'total', bio, detalle });
  const antes = [e('VAC39', '132 T d', 'Embarazadas'), e('VTT03', '132 T d', '60 y más'), e('VAC23', '127 SRP', '12 meses'), e('VTV02', '127 SRP', 'Adicional')];
  const ahora = [e('VAC39', '132 T d', 'Embarazadas'), e('VAC99', '127 SRP', '12 meses'), e('VNEW1', '999 Nueva', 'Única')];
  const base = A.modeloDeFilas(filas(), FAMILIAS);
  const { modelo, propuestas } = A.armarBorrador(base, antes, ahora);
  expect(propuestas).toEqual({ VAC99: 'VAC23' });
  const salida = porNombre(A.filasDeModelo(modelo, 2027, FAMILIAS));
  expect(salida.SRP_1).toEqual(['VAC99']);
  expect(salida.MOTHER_SRP).toEqual(['VAC99']);
  const c = A.comparar(base, antes, ahora, modelo);
  expect(c.sinAsignar.map((x) => x.clave)).toEqual(['VNEW1']);
  expect(c.desaparecidas.map((x) => x.clave).sort()).toEqual(['VAC23', 'VTT03', 'VTV02']);
  expect(c.vacias).toEqual(['AM_TD']);
  A.asignarClave(modelo, 'VNEW1', 'EXCLUIR');
  expect(A.comparar(base, antes, ahora, modelo).sinAsignar).toHaveLength(0);
});

test('el borrador de un año nuevo nace con la Neumo 20v también en Neumo 2 y Neumo Ref (numerador federal)', () => {
  const base = { dosis: { Neumo_2: ['VAC18'], Neumo_Ref: ['VAC19'], Neumo_C1: ['VCC01'], Neumo_C2: ['VCC02'], Neumo_C3: ['VCC03'] }, madres: {}, noReflejan: [], excluidas: [] };
  const e = (clave, bio) => ({ clave, grupo: 'total', bio, detalle: '' });
  const cat = [e('VAC18', '125 Neumo'), e('VAC19', '125 Neumo'), e('VCC01', '354 Neumo20'), e('VCC02', '354 Neumo20'), e('VCC03', '354 Neumo20')];
  const { modelo } = A.armarBorrador(base, cat, cat);
  expect([...modelo.dosis.Neumo_2].sort()).toEqual(['VAC18', 'VCC02']);
  expect([...modelo.dosis.Neumo_Ref].sort()).toEqual(['VAC19', 'VCC03']);
  expect(modelo.dosis.Neumo_C2).toEqual(['VCC02']); // el detalle de 20v se conserva
  expect(modelo.dosis.Neumo_C1).toEqual(['VCC01']); // C1 no entra al numerador
});
