// El fondo de pétalos entra una vez al abrir la app y después queda quieto (salvo en los inicios de sesión,
// donde se mecen). No puede usar :has() sobre <body>:
// el navegador revisa toda la página en cada cambio (al arrancar, los estilos pasaban de ~2 s a ~11 s).
const { test, expect, devices } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test('el fondo no usa :has() sobre body y solo anima sin fin los inicios de sesión', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'fondo_sirevaq.js'), 'utf8');
  expect(src).not.toMatch(/(body|html)[^,{\n]*:has\(/);
  const sinFin = src.split('\n').filter((l) => /animation:[^}]*infinite/.test(l));
  expect(sinFin).toHaveLength(1);
  expect(sinFin[0]).toContain('[data-sq-petalos] .sqf-p,#sqFondo.sqf-mece .sqf-p{');
});

test('los pétalos del fondo entran al abrir y después quedan quietos', async ({ page }) => {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  await expect(page.locator('#sqFondo')).not.toHaveClass(/sqf-entra/, { timeout: 8000 });
  const animados = () => page.locator('#sqFondo .sqf-p').evaluateAll((els) => els.filter((el) => getComputedStyle(el).animationName !== 'none').length);
  await expect.poll(animados).toBe(0);
  await page.reload();
  await expect(page.locator('#sqFondo')).not.toHaveClass(/sqf-entra/);
});

test('en el inicio de sesión los pétalos se mecen y se detienen al entrar', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 }));
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 }));
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html');
  const meciendo = () => page.evaluate(() => document.getAnimations().filter((a) => a.animationName === 'sqf-mece').length);
  await expect.poll(meciendo).toBeGreaterThan(0);
  await page.evaluate(() => document.getElementById('loginWrapper').classList.add('hidden'));
  await expect.poll(meciendo).toBe(0);
});

test('en el celular se mecen mientras se ve el acceso', async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 }));
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 }));
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/mobile.html');
  await expect(page.locator('#sqFondo')).toHaveClass(/sqf-mece/);
  await page.evaluate(() => document.getElementById('loginScreen').classList.add('hidden'));
  await expect(page.locator('#sqFondo')).not.toHaveClass(/sqf-mece/);
  await ctx.close();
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
