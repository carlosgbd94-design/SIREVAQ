// Bandeja «Envíos programados por autorizar»: el municipal autoriza o rechaza sin entrar a cada unidad.
// Página real (biovac.html) con el Supabase simulado de tests/fixtures/fake-biovac.js.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

async function abrir(page) {
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await page.addInitScript(() => { window.__FAKE_ROL__ = 'MUNICIPAL'; });
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#dockPasosMun', { state: 'attached', timeout: 15000 });
  await page.waitForTimeout(1500);
  // Alfa y Beta programaron su envío (se meten en desorden para comprobar el orden por CLUES).
  await page.evaluate(async () => {
    const F = window.__FAKE;
    const cap = (id, clues) => ({ id, clues, municipio: 'QUERETARO', mes: 9, anio: 2026, estado: 'BORRADOR', envio_programado_en: '2026-09-25T15:00:00Z', envio_programado_para: '2026-09-30', envio_programado_dias_antes: 5, programacion_autorizada_en: null });
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push(cap('c2', 'QTSSA000002'), cap('c1', 'QTSSA000001'));
    window.__rpcs = [];
    const real = estado.db;
    estado.db = new Proxy(real, { get(t, p) {
      if (p === 'rpc') return async (n, a) => {
        const c = F.tables.sis06p_capturas.find((x) => x.id === (a && a.p_captura_id));
        if (n === 'sis06p_autorizar_programacion') { window.__rpcs.push([n, a]); c.programacion_autorizada_en = new Date().toISOString(); return { data: null, error: null }; }
        if (n === 'sis06p_revocar_programacion') { window.__rpcs.push([n, a]); c.envio_programado_en = null; return { data: null, error: null }; }
        return t.rpc(n, a);
      };
      return t[p];
    } });
    await ProgramacionesBandeja.cargar();
  });
  return errores;
}

test.use({ viewport: { width: 1400, height: 1000 } });

test('Bandeja: desde «Envíos del mes» se ven los pendientes por CLUES, se rechaza con motivo y se autoriza', async ({ page }) => {
  const errores = await abrir(page);
  await expect(page.locator('#munBandeja')).toContainText('2');
  await page.click('#munBandeja');
  const filas = page.locator('#pbFondo .pb-fila');
  await expect(filas).toHaveCount(2);
  await expect(filas.first()).toContainText('C.S. Alfa');

  // Rechazar exige motivo de 15 caracteres
  await filas.first().locator('[data-pb="rechazar"]').click();
  await filas.first().locator('textarea').fill('corto');
  await filas.first().locator('[data-pb="confirmar-rechazo"]').click();
  await expect(filas.first().locator('.pb-error')).toContainText('15 caracteres');
  await filas.first().locator('textarea').fill('El mes aún no termina, sigue vacunando');
  await filas.first().locator('[data-pb="confirmar-rechazo"]').click();
  await expect(filas).toHaveCount(1);

  await filas.first().locator('[data-pb="autorizar"]').click();
  await expect(filas).toHaveCount(0);
  await expect(page.locator('#pbFondo')).toContainText('Nada por autorizar');
  expect(await page.evaluate(() => window.__rpcs.map((r) => [r[0], r[1].p_captura_id]))).toEqual([
    ['sis06p_revocar_programacion', 'c1'], ['sis06p_autorizar_programacion', 'c2']
  ]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pbFondo')).toHaveCount(0);
  await expect(page.locator('#munBandeja')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('Bandeja: «Autorizar todas» pide un segundo toque', async ({ page }) => {
  await abrir(page);
  await page.click('#munBandeja');
  const todas = page.locator('#pbFondo [data-pb="todas"]');
  await todas.click();
  expect(await page.evaluate(() => window.__rpcs.length)).toBe(0);
  await expect(todas).toContainText('Confirmar');
  await todas.click();
  await expect(page.locator('#pbFondo .pb-fila')).toHaveCount(0);
  expect(await page.evaluate(() => window.__rpcs.length)).toBe(2);
});
