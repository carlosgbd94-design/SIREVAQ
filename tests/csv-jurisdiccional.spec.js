// CSV jurisdiccional: un solo CSV con las unidades de los 4 municipios y los 2 hospitales (paso 4 del Concentrado
// Jurisdiccional), solo para JURISDICCIONAL y ADMIN, con aviso si falta alguien por validar.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-juris.js'), 'utf8');
test.use({ viewport: { width: 1400, height: 1000 } });

async function abrir(page, rol) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.addInitScript((r) => { window.__FAKE_ROL__ = r; }, rol);
  await page.goto('/biovac_jurisdiccion.html', { waitUntil: 'load' });
  await page.waitForSelector('#dockJuris', { state: 'visible', timeout: 15000 });
  await page.selectOption('#selAnio', '2026');
  await page.selectOption('#selMes', '10');
  await page.locator('#dockJTabs [data-jpaso="4"]').click();
}

test('CSV jurisdiccional: visible solo para JURISDICCIONAL/ADMIN y baja todas las unidades en un solo archivo', async ({ page }) => {
  test.setTimeout(60000);
  await abrir(page, 'JURISDICCIONAL');
  await expect(page.locator('#panelPaso4 #csvJurisdiccional')).toBeVisible();
  await expect(page.locator('#csvJurisdiccional [data-csvjur]')).toContainText('octubre');

  const visible = (rol) => page.evaluate((r) => {
    estado.perfil = Object.assign({}, estado.perfil, { rol: r });
    window.SIS06PCsvJurisdiccional.pintar();
    const c = document.getElementById('csvJurisdiccional');
    return !!c && c.style.display !== 'none';
  }, rol);
  for (const rol of ['UNIDAD', 'MUNICIPAL', 'VISUALIZADOR']) expect(await visible(rol), rol).toBe(false);
  expect(await visible('ADMIN')).toBe(true);
  expect(await visible('JURISDICCIONAL')).toBe(true);

  // antes de octubre de 2026 no hay SIS por unidad: el botón se deshabilita
  await page.selectOption('#selMes', '9');
  await page.evaluate(() => window.SIS06PCsvJurisdiccional.pintar());
  await expect(page.locator('#csvJurisdiccional [data-csvjur]')).toBeDisabled();
  await page.selectOption('#selMes', '10');
  await page.evaluate(() => window.SIS06PCsvJurisdiccional.pintar());
  await expect(page.locator('#csvJurisdiccional [data-csvjur]')).toBeEnabled();

  // HENM sin validar (el servidor responde error): aviso y descarga de todos modos con las demás unidades
  await page.evaluate(() => {
    estado.db = { rpc: async (n, a) => {
      if (n !== 'sis_filas_csv') return { data: [], error: null };
      if (a.p_municipio === 'HENM') return { data: null, error: { message: 'Faltan por validar: QTSSA001740' } };
      const unidad = { QUERETARO: 'QTSSA000001', HUIMILPAN: 'QTSSA000002', MARQUES: 'QTSSA000003', CORREGIDORA: 'QTSSA000004', NHG: 'QTSSA002901' }[a.p_municipio];
      return { data: [{ clues: unidad, municipio: a.p_municipio, variable_sis: 'VBC01', valor: 5 }, { clues: unidad, municipio: a.p_municipio, variable_sis: 'VBC02', valor: 0 }], error: null };
    } };
  });
  await page.locator('#csvJurisdiccional [data-csvjur]').click();
  const bajada = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: 'Descargar de todos modos' }).click();
  const d = await bajada;
  expect(d.suggestedFilename()).toBe('SIS_JURISDICCION_10_2026.csv');
  const destino = path.join(test.info().outputDir, 'jur.csv');
  await d.saveAs(destino);
  const lineas = fs.readFileSync(destino, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  expect(lineas[0]).toBe('CLUES,VARIABLE,VALOR,MES,AÑO,MUNICIPIO');
  expect(lineas).toHaveLength(1 + 5 * 2);                                   // 5 destinos con datos, 2 filas cada uno
  expect(lineas[1]).toBe('"QTSSA000001","VBC01","5","10","2026","QUERÉTARO"');   // Querétaro primero, con su nombre oficial
  expect(lineas[lineas.length - 1]).toContain('"NHG"');                     // hospitales al final
  expect(lineas.join('\n')).not.toContain('QTSSA001740');                   // HENM sin validar: no entra
});

test('Excel para estadística: un ZIP con dos libros por municipio, una pestaña por unidad y sin hospitales', async ({ page }) => {
  test.setTimeout(90000);
  await abrir(page, 'ADMIN');
  // las librerías de CDN están bloqueadas en la prueba: se cargan desde node_modules
  await page.addScriptTag({ path: require.resolve('exceljs/dist/exceljs.min.js') });
  await page.addScriptTag({ path: require.resolve('jszip/dist/jszip.min.js') });
  await expect(page.locator('#panelPaso4 #excelMunicipios')).toBeVisible();
  await expect(page.locator('#panelPaso4 #csvJurisdiccional')).toBeVisible();          // el CSV completo se conserva
  await page.evaluate(() => {
    window.__pedidos = [];
    estado.db = { rpc: async (n, a) => {
      if (n !== 'sis_filas_csv') return { data: [], error: null };
      window.__pedidos.push(a.p_municipio);
      const base = { QUERETARO: 10, HUIMILPAN: 20, MARQUES: 30, CORREGIDORA: 40 }[a.p_municipio];
      const data = [];
      [base + 2, base + 1].forEach((u) => ['VBC01', 'BIE01'].forEach((v) => data.push({ clues: 'QTSSA0000' + u, municipio: a.p_municipio, variable_sis: v, valor: 3 })));
      return { data, error: null };
    } };
  });
  const bajada = page.waitForEvent('download', { timeout: 60000 });
  await page.locator('#excelMunicipios [data-excelmun]').click();
  const d = await bajada;
  expect(d.suggestedFilename()).toBe('SIS_4_MUNICIPIOS_10_2026.zip');
  const destino = path.join(test.info().outputDir, 'mun.zip');
  await d.saveAs(destino);
  const zip = await require('jszip').loadAsync(fs.readFileSync(destino));
  expect(Object.keys(zip.files).sort()).toEqual(['CORREGIDORA', 'HUIMILPAN', 'MARQUES', 'QUERETARO']
    .flatMap((m) => [`SIS_${m}_10_2026.xlsx`, `SIS_${m}_10_2026_INFLUENZA.xlsx`]).sort());
  const ExcelJS = require('exceljs');
  for (const [archivo, variable] of [['SIS_QUERETARO_10_2026.xlsx', 'VBC01'], ['SIS_QUERETARO_10_2026_INFLUENZA.xlsx', 'BIE01']]) {
    const wb = await new ExcelJS.Workbook().xlsx.load(await zip.files[archivo].async('nodebuffer'));
    expect(wb.worksheets.map((w) => w.name)).toEqual(['QTSSA000011', 'QTSSA000012']);
    expect(wb.worksheets[0].rowCount).toBe(2);
    expect(wb.worksheets[0].getRow(2).getCell(2).value).toBe(variable);
  }
  expect((await page.evaluate(() => window.__pedidos)).sort()).toEqual(['CORREGIDORA', 'HUIMILPAN', 'MARQUES', 'QUERETARO']);
});
