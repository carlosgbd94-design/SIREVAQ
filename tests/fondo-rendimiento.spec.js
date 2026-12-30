// El fondo de pétalos entra una vez al abrir la app y después queda quieto. No puede usar :has() sobre <body>:
// el navegador revisa toda la página en cada cambio (al arrancar, los estilos pasaban de ~2 s a ~11 s).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test('el fondo no usa :has() sobre body ni animaciones sin fin', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'fondo_sirevaq.js'), 'utf8');
  expect(src).not.toMatch(/(body|html)[^,{\n]*:has\(/);
  expect(src).not.toContain('infinite');
});

test('los pétalos entran al abrir y después no queda ninguna animación', async ({ page }) => {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  await expect(page.locator('#sqFondo')).not.toHaveClass(/sqf-entra/, { timeout: 8000 });
  const animados = () => page.locator('.sqf-p').evaluateAll((els) => els.filter((el) => getComputedStyle(el).animationName !== 'none').length);
  await expect.poll(animados).toBe(0);
  await page.reload();
  await expect(page.locator('#sqFondo')).not.toHaveClass(/sqf-entra/);
});

test('con sesión guardada la carga sale en el primer pintado, sin depender de los scripts', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sb-prueba-auth-token', '{}'));
  await page.route(/\.(js)(\?|$)/, (r) => r.abort());
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#arranque')).toBeVisible();
  await expect(page.locator('#arranque img')).toHaveCount(5);
});

test('sin sesión no hay carga de arranque', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#arranque')).toBeHidden();
});

test('al entrar desde el formulario la carga cubre hasta que la app queda lista y luego se quita', async ({ page }) => {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  await expect(page.locator('#loginWrapper')).toBeVisible();
  const listo = page.evaluate(() => new Promise((ok) => window.addEventListener('sq:listo', ok, { once: true })));
  await page.evaluate(() => { const app = document.getElementById('rightColumn'); app.hidden = false; app.style.display = 'flex'; });
  await expect(page.locator('#arranque')).toBeVisible();
  await listo;
  await expect(page.locator('#arranque')).toBeHidden();
});

test('los avisos emergentes no salen encima de la carga: esperan a que se quite', async ({ page }) => {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  await expect(page.locator('#loginWrapper')).toBeVisible();
  await page.evaluate(() => { const app = document.getElementById('rightColumn'); app.hidden = false; app.style.display = 'flex'; });
  await expect(page.locator('#arranque')).toBeVisible();
  // así lo llama el propio main.js (nombre global), no window.showToast
  await page.addScriptTag({ content: "showToast('Aviso durante la carga', true, 'ok');" });
  const aviso = page.locator('#toast-container .toast-new', { hasText: 'Aviso durante la carga' });
  await expect(aviso).toHaveCount(0);
  await expect(page.locator('#arranque')).toBeHidden({ timeout: 15000 });
  await expect(aviso).toBeVisible();
});

test('desde «Entrar» hay una sola carga, centrada sobre el ancho completo (la barra de desplazamiento no la mueve)', async ({ page }) => {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  await expect(page.locator('#loginWrapper')).toBeVisible();
  await page.addScriptTag({ content: "showOverlay('Iniciando sesión...', 'Conectando');" });
  await expect(page.locator('#arranque')).toBeVisible();
  const caja = await page.locator('#arranque').evaluate((e) => ({ ancho: e.getBoundingClientRect().width, ventana: window.innerWidth }));
  expect(caja.ancho).toBe(caja.ventana);
  // si el acceso falla, se quita y vuelve el formulario
  await page.addScriptTag({ content: 'hideOverlay();' });
  await expect(page.locator('#arranque')).toBeHidden();
});
