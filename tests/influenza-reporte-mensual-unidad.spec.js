// Reporte mensual de la unidad (meses cerrados): Influenza con columnas por semana y total, COVID-19 en la hoja oficial
// «DOSIS POR MARCA» (grupo de edad × marca) con un bloque por semana y otro del total del mes.
const { test, expect } = require('@playwright/test');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const X = require('../influenza_meta_logro_export.js');
const C = require('../covid_frascos.js');
const plantilla = (n) => fs.readFileSync(path.join(raiz, 'Formatos', n));

const semanas = [
  { semana: 45, fecha: '2026-11-06', rango: '2 al 8 nov' },
  { semana: 46, fecha: '2026-11-13', rango: '9 al 15 nov' },
  { semana: 47, fecha: '2026-11-20', rango: '16 al 22 nov' },
  { semana: 48, fecha: '2026-11-27', rango: '23 al 29 nov' },
  { semana: 49, fecha: '2026-11-30', rango: '30 nov', corte: true }
];

const armar = (extra) => X.construirLibroMensual(Object.assign({
  ExcelJS, plantilla: plantilla('PLANTILLA REPORTE POR SEMANA.xlsx'), plantillaCovid: plantilla('PLANTILLA COVID 2026-2027.xlsx'),
  rubroIds: Array.from({ length: 46 }, (_, i) => 'r' + (i + 1)), semanas, mes: '2026-11',
  influenza: [
    { fecha: '2026-11-06', valores: { r1: 12, r15: 40 } },
    { fecha: '2026-11-13', valores: {}, sin_movimiento: true },
    { fecha: '2026-11-27', valores: { r1: 3 } },
    { fecha: '2026-11-30', valores: { r2: 5 } },
    { fecha: '2026-10-30', valores: { r1: 999 } }        // otro mes: no entra
  ],
  covid: [
    { fecha: '2026-11-06', valores: { MODERNA: { c1: 4, c3: 5 }, PFIZER: { c4: 12 } } },
    { fecha: '2026-11-20', valores: { MODERNA: { c2: 1 }, PFIZER: { c3: 6 } } },
    { fecha: '2026-12-04', valores: { MODERNA: { c1: 999 } } }
  ],
  covidRubros: C.RUBROS, unidad: 'C.S. Prueba', clues: 'QTSSA000001', mesNombre: 'noviembre 2026', temporada: '2026-2027'
}, extra));

const val = (ws, a) => { const v = ws.getCell(a).value; return v && v.formula ? v.result : v; };

test('Influenza: una columna por semana, total del mes y aviso de la semana sin reporte', async () => {
  const wb = await armar();
  const ws = wb.getWorksheet('INFLUENZA');
  expect(ws.getCell('G8').value).toBe('SEMANA 45\n2 al 8 nov');
  expect(ws.getCell('K8').value).toBe('SEMANA 49\n30 nov (corte)');
  expect(['G7', 'H7', 'I7'].map((a) => ws.getCell(a).value)).toEqual(['Reportada', 'Sin movimiento', 'SIN REPORTE']);
  expect(val(ws, 'G9')).toBe(12);
  expect(val(ws, 'I9')).toBeNull();                       // sin reporte: en blanco, no en cero
  expect(val(ws, 'L9')).toBe(15);                         // 12 + 3 (octubre queda fuera)
  expect(val(ws, 'L10')).toBe(5);
  expect(val(ws, 'L55')).toBe(60);
  expect(val(ws, 'L56')).toBe(6);
});

test('COVID-19: hoja oficial por grupo de edad y marca, un bloque por semana y el total del mes', async () => {
  const wb = await armar();
  expect(wb.worksheets.map((w) => w.name)).toEqual(['INFLUENZA', 'COVID-19']);
  const ws = wb.getWorksheet('COVID-19');
  expect(ws.getCell('C7').value).toBe('SEMANA 45 · 2 al 8 nov · Reportada');
  expect(ws.getCell('C18').value).toBe('SEMANA 46 · 9 al 15 nov · SIN REPORTE');
  expect(val(ws, 'E10')).toBe(4);                          // Moderna 1.ª dosis, niños
  expect(val(ws, 'G12')).toBe(12);                         // Pfizer 60 y más
  const total = 7 + 5 * 11;                                // sexto bloque
  expect(ws.getCell(`C${total}`).value).toBe('TOTAL DEL MES');
  expect(val(ws, `E${total + 3}`)).toBe(4);
  expect(val(ws, `F${total + 3}`)).toBe(1);
  expect(val(ws, `E${total + 4}`)).toBe(5);
  expect(val(ws, `G${total + 4}`)).toBe(6);
  expect(val(ws, `E${total + 8}`)).toBe(7.5);              // niños cuentan media dosis, como en la plantilla
  expect(val(ws, `G${total + 8}`)).toBe(18);
});

test('Sin COVID-19 el libro solo trae Influenza', async () => {
  const wb = await armar({ covid: null });
  expect(wb.worksheets.map((w) => w.name)).toEqual(['INFLUENZA']);
});

test('El selector de mes ofrece los meses ya cerrados y conserva el elegido', async ({ page }) => {
  const modulo = fs.readFileSync(path.join(raiz, 'influenza_module.js'), 'utf8').replace(/\r\n/g, '\n');
  const bloque = modulo.slice(modulo.indexOf('// ─── Reporte mensual por semana'), modulo.indexOf('// ─── Exportar del historial (menú único)'));
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
  await page.goto('about:blank');
  await page.setContent('<select id="repMesSelect" disabled></select><button id="btnRepMes" disabled>Descargar Excel</button>');
  await page.addScriptTag({ path: path.join(raiz, 'influenza_reglas.js') });
  await page.addScriptTag({
    content: `
      var _campaignConfig = { fecha_inicio: '2026-10-12', fecha_fin: '2027-04-02' };
      var INF_MESES_LARGOS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      var generateCampaignWeeks = function () { return ['2026-10-16','2026-10-23','2026-10-30','2026-11-06','2026-11-27','2026-11-30','2026-12-04','2026-12-11']
        .map(function (f, i) { return { semana: i, fecha: f }; }); };
      var influenzaRangoTexto = function (f) { return f; };
    ` + bloque + '\npintarSelectorMesReporte();'
  });
  await expect(page.locator('#repMesSelect option')).toHaveText(['Noviembre 2026', 'Octubre 2026']);
  await expect(page.locator('#repMesSelect')).toHaveValue('2026-11');
  await page.selectOption('#repMesSelect', '2026-10');
  await page.evaluate(() => pintarSelectorMesReporte());
  await expect(page.locator('#repMesSelect')).toHaveValue('2026-10');
  await expect(page.locator('#btnRepMes')).toBeEnabled();
});
