// Índice de Deserción de Esquema (rda_ui.js): los filtros mandan sobre todo el panel, los hospitales van aparte,
// Neumococo suma 13 y 20 valente y con una unidad elegida la referencia es la jurisdicción.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FUENTE = fs.readFileSync(path.join(__dirname, '..', 'rda_ui.js'), 'utf8').replace(/\r\n/g, '\n');
const tramo = (desde, hasta) => FUENTE.slice(FUENTE.indexOf(desde), FUENTE.indexOf(hasta, FUENTE.indexOf(desde)));
const CADENAS = tramo('const ABANDONO_CHAINS = [', '\n];\n') + '\n];\n';
const fin = "        if (typeof hideOverlay === 'function') hideOverlay();\n    }\n}\n";
const iPanel = FUENTE.indexOf('const _abState =');
const PANEL = FUENTE.slice(iPanel, FUENTE.indexOf(fin, FUENTE.indexOf('async function renderAbandonoEsquema')) + fin.length);
const HOSPITALES = tramo('const RDA_CLUES_HOSPITALES', '// Un municipal que hace de municipal de los hospitales');

const fila = (clues, nombre, municipio, v) => ({
  clues, nombre, municipio,
  hexa_1: 0, hexa_2: 0, hexa_3: 0, hexa_ref: 0, neumo_1: 0, neumo_2: 0, neumo_ref: 0,
  neumo_c1: 0, neumo_c2: 0, neumo_c3: 0, rota_1: 0, rota_2: 0, srp_1: 0, srp_2: 0, ...v
});
// Desde dic-2026 la RPC ya trae la 20v dentro de neumo_2 y neumo_ref (30 de 13v + 20 de 20v = 50); neumo_c2/c3 son solo detalle.
const FILAS = [
  fila('QTSSA000001', 'UNO', 'QUERÉTARO', { srp_1: 100, srp_2: 60, rota_1: 100, rota_2: 95 }),
  fila('QTSSA000002', 'DOS', 'QUERÉTARO', { srp_1: 100, srp_2: 90, rota_1: 100, rota_2: 70 }),
  fila('QTSSA000003', 'TRES', 'CORREGIDORA', { neumo_1: 50, neumo_2: 50, neumo_c2: 20, neumo_ref: 50, neumo_c3: 10 }),
  fila('QTSSA000004', 'CHICA', 'CORREGIDORA', { srp_1: 5, srp_2: 1 }),
  fila('QTSSA001740', 'HENM', 'QUERÉTARO', { rota_1: 66, rota_2: 25 })
];

async function abrir(page, muni = '', unidad = '') {
  await page.setContent('<!doctype html><meta charset="utf-8"><div id="rdaDashboardContent"></div>');
  await page.addScriptTag({
    content: `
      var _rdaCache = { anio: 2026, maxMes: 11 }, _rdaState = { esquema: 'abandono_esquema' };
      var MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
      var USER = { rol: 'ADMIN' };
      window.openDiagnosticoUnidad = (c) => { window.__diag = c; };
      window.supabase = { rpc: async () => ({ data: ${JSON.stringify(FILAS)}, error: null }) };
      ${HOSPITALES}\n${CADENAS}\n${PANEL}`
  });
  await page.evaluate(([m, u]) => renderAbandonoEsquema(m, u), [muni, unidad]);
}
const chip = (page, txt) => page.locator('#abDesercion button.ab-chip', { hasText: txt });
const filas = (page) => page.locator('#abPrioridad tbody tr');

test.describe('Índice de deserción', () => {
  test('el filtro de vacuna cambia cifras, escalera, municipios y lista', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('#abDesercion .ab-chain')).toHaveCount(3);
    await chip(page, 'Rotavirus').click();
    await expect(chip(page, 'Rotavirus')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#abDesercion .ab-chain')).toHaveCount(1);
    await expect(page.locator('#abDesercion .ab-kpis')).toContainText('de Rotavirus');
    await expect(page.locator('#abDesercion .ab-muni thead th')).toHaveCount(2);
    await expect(filas(page)).toHaveCount(3);
    await expect(page.locator('#abPrioridad')).not.toContainText('SRP');
  });

  test('orden y base mínima reordenan la lista y avisan cuántas unidades se ocultan', async ({ page }) => {
    await abrir(page);
    await chip(page, 'SRP').click();
    await expect(filas(page).first()).toContainText('UNO');
    await expect(page.locator('#abPrioridad .ab-pie')).toContainText('1 unidad queda oculta por la base mínima');
    await chip(page, 'Cualquiera').click();
    await expect(filas(page)).toHaveCount(3);
    await chip(page, '% de deserción').click();
    await expect(filas(page).first()).toContainText('CHICA');
  });

  test('los hospitales son su propio grupo y no suman en Querétaro', async ({ page }) => {
    await abrir(page, 'HOSPITALES');
    await expect(filas(page)).toHaveCount(1);
    await expect(filas(page).first()).toContainText('HENM');
    await abrir(page, 'QUERÉTARO');
    await expect(page.locator('#abDesercion')).not.toContainText('HENM');
  });

  test('Neumococo suma 13 y 20 valente: media serie con cada una no es deserción', async ({ page }) => {
    await abrir(page, 'CORREGIDORA');
    await chip(page, 'Neumococo').click();
    const totales = await page.locator('#abDesercion .ab-chain .ab-step b').allInnerTexts();
    expect(totales).toEqual(['50', '50', '50']);
  });

  test('con una unidad elegida salen sus pasos comparados contra la jurisdicción', async ({ page }) => {
    await abrir(page, 'QUERÉTARO', 'QTSSA000001');
    await expect(filas(page)).toHaveCount(2);
    await expect(page.locator('#abPrioridad thead')).toContainText(/vs. jurisdicción/i);
    await expect(filas(page).first()).toContainText('40.0%');
    await expect(filas(page).first()).toContainText('pts');
    await expect(page.locator('#abPrioridad')).not.toContainText('Base mínima');
  });

  test('el nombre de la unidad abre su diagnóstico', async ({ page }) => {
    await abrir(page);
    await page.locator('#abPrioridad button.ab-uni', { hasText: 'UNO' }).click();
    expect(await page.evaluate(() => window.__diag)).toBe('QTSSA000001');
  });
});
