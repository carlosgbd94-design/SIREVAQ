// Sentry SIREVAQ-1B: la botonera se vuelve a pintar mientras corre la espera de la vista previa y el botón ya no está.
const { test, expect } = require('@playwright/test');

test('si el botón desaparece antes de que salga la vista previa, no hay error', async ({ page }) => {
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForSelector('#pvTarjeta', { state: 'attached' });
  await page.evaluate(() => {
    const barra = Object.assign(document.createElement('div'), { id: 'navDock' });
    barra.innerHTML = '<button class="hoja-tab" data-origen="loginWrapper">Prueba</button>';
    document.body.appendChild(barra);
    barra.firstChild.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    barra.firstChild.remove();          // la barra se repinta: el botón queda suelto, sin '#navDock' arriba
  });
  await page.waitForTimeout(400);
  expect(errores).toEqual([]);
  await expect(page.locator('#pvTarjeta')).not.toHaveClass(/ver/);
});
