// Aviso emergente a la UNIDAD cuando su envío programado no procede (aviso_programacion.js).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

async function preparar(page, { estadoCaptura = 'BORRADOR' } = {}) {
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
  await page.addInitScript(() => { window.__FAKE_ROL__ = 'MUNICIPAL'; });
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#dockPasosMun', { state: 'attached', timeout: 15000 });
  await page.evaluate((estadoCaptura) => {
    const filas = {
      sis06p_programaciones: [{ captura_id: 'c1', clues: 'QTSSA000001', mes: 10, anio: 2026, accion: 'REVOCADO', motivo: 'Sigue vacunando', created_at: '2026-10-14T10:00:00Z' }],
      sis06p_capturas: [{ id: 'c1', mes: 10, anio: 2026, estado: estadoCaptura, envio_programado_en: null }]
    };
    estado.perfil = { id: 'u1', rol: 'UNIDAD', clues: 'QTSSA000001' };
    estado.db = { from: (t) => {
      const q = { select: () => q, eq: () => q, in: () => q, order: () => q, limit: () => q, then: (ok, mal) => Promise.resolve({ data: filas[t] || [], error: null }).then(ok, mal) };
      return q;
    } };
    window.__revision = window.AvisoProgramacion.revisar();
  }, estadoCaptura);
}

test('El rechazo del envío programado salta como aviso y solo se cierra al confirmar que se entendió', async ({ page }) => {
  await preparar(page);
  const caja = page.locator('#apFondo [role="alertdialog"]');
  await expect(caja).toContainText('NO autorizó tu envío programado');
  await expect(caja).toContainText('NO se ha enviado ni está programado');
  await expect(caja).toContainText('Sigue vacunando');
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(caja).toBeVisible();
  await expect(caja.locator('button')).toBeDisabled();
  await caja.locator('input').check();
  await caja.locator('button').click();
  await expect(page.locator('#apFondo')).toHaveCount(0);
  await page.evaluate(() => window.AvisoProgramacion.revisar());      // ya confirmado hoy: no vuelve a salir
  await expect(page.locator('#apFondo')).toHaveCount(0);
  expect(await page.evaluate(() => window.AvisoProgramacion.vigentes().length)).toBe(1);   // pero sigue vigente
  await page.clock.setFixedTime(new Date('2026-10-16T09:00:00'));     // al día siguiente sin enviar: vuelve a salir
  await page.evaluate(() => { window.AvisoProgramacion.revisar(); });
  await expect(caja).toBeVisible();
});

test('Si ya lo envió, no hay aviso', async ({ page }) => {
  await preparar(page, { estadoCaptura: 'ENVIADO' });
  await page.evaluate(() => window.__revision);
  await expect(page.locator('#apFondo')).toHaveCount(0);
});
