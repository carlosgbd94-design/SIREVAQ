// Regla anterior al 4-ene-2027 (lo histórico no cambia): consumibles se capturaba jueves y viernes, UNA captura por
// semana. La regla semanal se prueba en captura-semanal.spec.js.
const { test, expect } = require('@playwright/test');
const fs = require('fs');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00'));
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof getConsumiblesStatus === 'function');
});

for (const [dia, fecha, abierta] of [
  ['lunes', '2026-12-14', false], ['martes', '2026-12-15', false], ['miércoles', '2026-12-16', false],
  ['jueves', '2026-12-17', true], ['viernes', '2026-12-18', true],
  ['sábado', '2026-12-19', false], ['domingo', '2026-12-20', false],
]) {
  test(`${dia}: captura ${abierta ? 'abierta' : 'cerrada'}`, async ({ page }) => {
    const s = await page.evaluate((f) => getConsumiblesStatus(f, ''), fecha);
    expect(s.canCaptureConsumibles).toBe(abierta);
  });
}

test('miércoles antes de un jueves no laborable sigue abierta', async ({ page }) => {
  // 1 de enero de 2026 fue jueves (Año Nuevo)
  const s = await page.evaluate(() => getConsumiblesStatus('2025-12-31', ''));
  expect(s.canCaptureConsumibles).toBe(true);
});

test('el viernes se busca también la captura del jueves; el jueves solo la suya', async ({ page }) => {
  expect(await page.evaluate(() => [
    fechasCapturaConsumibles('2026-12-18'), fechasCapturaConsumibles('2026-12-17'), fechasCapturaConsumibles('2027-01-01'),
  ])).toEqual([['2026-12-17', '2026-12-18'], ['2026-12-17'], ['2026-12-31', '2027-01-01']]);
});

test('la exportación propone de jueves a viernes', async ({ page }) => {
  expect(await page.evaluate(() => [
    getConsumiblesOperationalRangeClient('2026-12-17'), getConsumiblesOperationalRangeClient('2026-12-18'),
  ])).toEqual([
    { fechaInicio: '2026-12-17', fechaFin: '2026-12-18' },
    { fechaInicio: '2026-12-17', fechaFin: '2026-12-18' },
  ]);
});

test('el móvil abre los mismos días', async () => {
  const src = fs.readFileSync(`${__dirname}/../mobile_main.js`, 'utf8');
  const fn = src.slice(src.indexOf('function checkConsumiblesCaptureWindow'), src.indexOf('function getBioCaptureWindow'));
  const abre = (iso) => {
    const Fija = class extends Date { constructor(...a) { super(...(a.length ? a : [iso + 'T12:00:00'])); } };
    const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return new Function('Date', 'isMexicanHoliday', 'CapturaSemanal', 'dateToLocalYmd', fn + '; return checkConsumiblesCaptureWindow();')(
      Fija, () => false, require('../captura_semana.js'), local);
  };
  expect(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'].map(abre)).toEqual([false, true, true, false]);
});
