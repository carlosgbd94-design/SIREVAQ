// La marca deslizante de las pestañas no debe trabajar en reposo: reescribía su clase en cada cuadro.
const { test, expect } = require('@playwright/test');

test('en reposo la marca de las pestañas no cambia', async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForSelector('.pd-marca', { state: 'attached' });
  await page.waitForTimeout(500);
  const cambios = await page.evaluate(() => new Promise((resolve) => {
    let n = 0;
    const o = new MutationObserver((m) => { n += m.length; });
    document.querySelectorAll('.pd-marca').forEach((e) => o.observe(e, { attributes: true }));
    setTimeout(() => { o.disconnect(); resolve(n); }, 1000);
  }));
  expect(cambios).toBeLessThan(5);
});
