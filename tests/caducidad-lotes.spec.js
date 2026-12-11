// Dos lotes de Moderna caducan en DIC-26, uno el 5 y otro el 24: la captura de existencias debe distinguirlos
// sin que la tabla se encime ni se recorra. index.html real, Supabase simulado en la red.
const { test, expect } = require('@playwright/test');
const path = require('path');
const C = require('../caducidad_lotes.js');

const HOY = new Date(2026, 11, 10, 12);

test('el día solo se muestra cuando hace falta', () => {
  expect(C.dias('2026-12-10', HOY)).toBe(0);
  expect(C.caducado('2026-12-10', HOY)).toBe(false);                       // el día que caduca todavía se puede usar
  expect(C.caducado('2026-12-05', HOY)).toBe(true);
  expect(C.conDia('2026-12-24', [], HOY)).toBe(true);                      // caduca pronto
  expect(C.conDia('2027-08-31', ['2027-08-31'], HOY)).toBe(false);         // lejos y sin otro lote ese mes
  expect(C.conDia('2027-08-31', ['2027-08-31', '2027-08-02'], HOY)).toBe(true);
  expect(C.conDia('DIC-26', ['DIC-26'], HOY)).toBe(false);                 // fecha antigua sin día
  expect(C.fecha('2026-12-05')).toBe('05-DIC-26');
});

const lote = (numero, caducidad) => ({ biologico: 'COVID-19', lote: numero, caducidad, municipio: 'HUIMILPAN', tipo: 'NORMAL' });

for (const ancho of [1100, 1366]) test('captura de existencias a ' + ancho + ' px: los dos lotes se distinguen y la tabla no se encima', async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 800 });
  await page.clock.setFixedTime(HOY);
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof addSRRow === 'function' && window.CaducidadLotes, null, { timeout: 20000 });
  await page.evaluate((lotes) => {
    document.getElementById('loginWrapper').style.display = 'none';
    window.CONFIG_BIOLOGICOS_CATALOG = [];
    UNIT_BATCHES = lotes;
    const tabla = document.getElementById('srCaptureTable');
    for (let el = tabla; el && el !== document.body; el = el.parentElement) {
      el.classList.remove('hidden', 'hide');
      if (getComputedStyle(el).display === 'none') el.style.display = 'block';
    }
    document.getElementById('srCaptureTbody').innerHTML = '';
    for (const l of lotes) addSRRow({ biologico: 'COVID-19', lote: l.lote, fecha_recepcion: '2026-10-14', cantidad: 6 });
  }, [lote('3062813', '2026-12-05'), lote('3062808', '2026-12-24'), lote('U7J231V12345', '2027-08-31')]);

  const celdas = page.locator('#srCaptureTbody .sr-cad-cell');
  await expect(celdas.nth(0)).toContainText('05-DIC-26');
  await expect(celdas.nth(0).locator('.sr-cad-nota')).toBeVisible();
  await expect(celdas.nth(1)).toHaveText('24-DIC-26');
  await expect(celdas.nth(2)).toHaveText('AGO-27');

  // La lista trae el día al abrirse; cerrada solo el número, para que no se corte.
  const select = page.locator('#srCaptureTbody .sr-lote-select').first();
  const seleccionada = () => select.evaluate((s) => s.selectedOptions[0].textContent);
  expect(await seleccionada()).toBe('3062813');
  const columnas = () => page.locator('#srCaptureTable thead th').evaluateAll((ths) => ths.map((t) => Math.round(t.getBoundingClientRect().left)));
  const antes = await columnas();
  await select.focus();
  expect(await columnas()).toEqual(antes);                                  // abrir la lista no recorre la tabla
  expect(await select.locator('option').allTextContents()).toEqual(
    ['Selecciona lote…', '3062813 · 05-DIC-26 · CADUCADO', '3062808 · 24-DIC-26', 'U7J231V12345']);
  await select.blur();
  expect(await seleccionada()).toBe('3062813');

  // Nada se sale de su celda ni pisa a la vecina
  const problemas = await page.evaluate(() => {
    const malos = [];
    document.querySelectorAll('#srCaptureTbody tr').forEach((tr, i) => {
      let derecha = -Infinity;
      for (const td of tr.cells) {
        const c = td.getBoundingClientRect();
        if (c.left < derecha - 1) malos.push(`fila ${i}: celdas encimadas`);
        derecha = c.right;
        for (const el of td.querySelectorAll('span, small, select, input')) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.left < c.left - 1 || r.right > c.right + 1)) malos.push(`fila ${i}: ${el.className} se sale`);
        }
      }
    });
    return malos;
  });
  expect(problemas).toEqual([]);
  // El número de lote completo cabe sin llegar a la flecha
  const cortados = await page.locator('#srCaptureTbody .sr-lote-select').evaluateAll((ss) => ss.filter((s) => {
    const e = getComputedStyle(s), c = document.createElement('canvas').getContext('2d');
    c.font = e.fontWeight + ' ' + e.fontSize + ' ' + e.fontFamily;
    return c.measureText(s.selectedOptions[0].textContent).width > s.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight);
  }).map((s) => s.value));
  expect(cortados).toEqual([]);
  expect(await page.evaluate(() => { const t = document.getElementById('srCaptureTable'); return t.scrollWidth - t.parentElement.clientWidth; })).toBeLessThanOrEqual(1);
  if (process.env.GUARDAR_CAPTURAS) await page.locator('#srCaptureTable').screenshot({ path: path.join(process.env.GUARDAR_CAPTURAS, 'caducidad_escritorio_' + ancho + '.png') });
});

test('«Sin movimiento» en computadora no replica un lote caducado, y sí uno vigente', async ({ page }) => {
  await page.clock.setFixedTime(HOY);
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof performSaveSR === 'function' && window.CaducidadLotes, null, { timeout: 20000 });
  const guardar = (lotes) => page.evaluate(async (lotes) => {
    window.CONFIG_BIOLOGICOS_CATALOG = [];
    UNIT_BATCHES = lotes;
    document.getElementById('srCaptureTbody').innerHTML = '';
    for (const l of lotes) addSRRow({ biologico: 'COVID-19', lote: l.lote, fecha_recepcion: '2026-10-14', cantidad: 6 });
    document.getElementById('nombreSR').value = 'ANA';
    const avisos = [];
    let guardados = 0;
    window.showToast = (m) => avisos.push(m);
    AppService.runCapture = async () => { guardados++; };
    SIN_MOVIMIENTO_SR = true;
    await performSaveSR();
    return { avisos, guardados };
  }, lotes);

  const conCaducado = await guardar([lote('3062808', '2026-12-24'), lote('3062813', '2026-12-05')]);
  expect(conCaducado.guardados).toBe(0);
  expect(conCaducado.avisos).toEqual(['Fila 2: el lote 3062813 de COVID-19 caducó el 05-DIC-26. Desmarca «Sin movimiento», quítalo y guarda.']);

  const vigente = await guardar([lote('3062808', '2026-12-24')]);
  expect(vigente.guardados).toBe(1);
});
