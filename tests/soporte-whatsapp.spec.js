// Soporte por WhatsApp (feedback_soporte.js): antes de abrir WhatsApp se muestra el mensaje con quién solicita
// y el nombre del centro de salud (sin CLUES). No se envía nada: window.open está simulado.
const { test, expect } = require('@playwright/test');
const path = require('path');

async function abrir(page, perfil) {
  await page.route('http://soporte.test/**', (r) => r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta charset="utf-8"><a id="wa" href="https://wa.me/524425507146?text=Hola">Soporte por WhatsApp</a>'
  }));
  await page.clock.setFixedTime(new Date(2026, 11, 7, 15, 0));
  await page.goto('http://soporte.test/');
  await page.evaluate((p) => { window.SIREVAQ_PERFIL = p; window.__abiertas = []; window.open = (u) => { window.__abiertas.push(u); return null; }; }, perfil);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'feedback_soporte.js') });
}

test('Muestra la vista previa y solo abre WhatsApp al confirmar, con el centro de salud y sin CLUES', async ({ page }) => {
  await abrir(page, { usuario: 'u1', unidad: 'PEDRO ESCOBEDO', clues: 'QTSSA000001', rol: 'UNIDAD' });
  await page.click('#wa');
  const ventana = page.getByRole('dialog', { name: 'Soporte por WhatsApp' });
  await expect(ventana).toBeVisible();
  const abrirWa = ventana.getByRole('button', { name: 'Abrir WhatsApp' });
  await expect(abrirWa).toBeDisabled();
  await ventana.getByLabel('Quién solicita la atención').fill('Ana López');
  await expect(ventana.getByLabel('Centro de salud')).toHaveValue('PEDRO ESCOBEDO');
  expect(await page.evaluate(() => window.__abiertas.length)).toBe(0);
  await abrirWa.click();
  await expect(ventana).toHaveCount(0);
  const [url] = await page.evaluate(() => window.__abiertas);
  const texto = new URL(url).searchParams.get('text');
  expect(texto).toContain('buenas tardes');
  expect(texto).toContain('*Solicita:* Ana López');
  expect(texto).toContain('*Centro de salud:* PEDRO ESCOBEDO');
  expect(texto).not.toContain('QTSSA');

  // La próxima vez el nombre ya viene escrito.
  await page.click('#wa');
  await expect(page.getByLabel('Quién solicita la atención')).toHaveValue('Ana López');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
