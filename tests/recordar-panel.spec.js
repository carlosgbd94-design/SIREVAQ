// Tras recargar (Ctrl+F5) o volver desde otra página, SIREVAQ regresa al panel que estaba abierto (recordar_panel.js).
// Se usa una sesión simulada para que corra el arranque real (que llama dos veces a la pantalla inicial).
const { test, expect } = require('@playwright/test');

async function preparar(page, rol) {
  const perfil = { id: 'u1', usuario: 'ana', email: 'ana@x.mx', nombre: 'Ana', rol, clues: 'QTSSA001904', unidad: 'JOFRITO', municipio: 'QUERETARO', activo: 'SI', must_change: false };
  await page.route(/\.supabase\.co\//, (r) => {
    const req = r.request();
    const cabeceras = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cabeceras });
    const ruta = new URL(req.url()).pathname;
    const uno = (req.headers().accept || '').includes('vnd.pgrst.object');
    let cuerpo = [];
    if (ruta.startsWith('/auth/v1/user')) cuerpo = { id: 'u1', email: 'ana@x.mx', user_metadata: {} };
    else if (ruta.startsWith('/auth/')) cuerpo = {};
    else if (ruta === '/rest/v1/perfiles') cuerpo = uno ? perfil : [perfil];
    else if (uno) cuerpo = null;
    return r.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/*', ...cabeceras }, body: JSON.stringify(cuerpo) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('sb-utclfqjietlxzlorxhrs-auth-token', JSON.stringify({
      access_token: 'aaa.bbb.ccc', token_type: 'bearer', expires_in: 31536000, expires_at: Math.floor(Date.now() / 1000) + 31536000, refresh_token: 'r',
      user: { id: 'u1', email: 'ana@x.mx', user_metadata: {} }
    }));
  });
}
async function abrir(page, url = '/index.html') {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof USER !== 'undefined' && !!USER && !!AppState.mainTab, null, { timeout: 30000 });
  await page.waitForTimeout(3000);   // segunda pasada del arranque (status fresco)
}
const vista = (page) => page.evaluate(() => ({ main: AppState.mainTab, ops: AppState.opsTab, cap: AppState.captureTab }));

test.describe('Recordar el panel abierto', () => {
  test.describe.configure({ timeout: 120000, mode: 'serial' });
  test('unidad: la captura elegida sigue tras recargar', async ({ page }) => {
    await preparar(page, 'UNIDAD');
    await abrir(page);
    await page.evaluate(() => activateCapture('BIO'));
    await page.reload({ waitUntil: 'load' });
    await abrir(page);
    expect((await vista(page)).cap).toBe('BIO');
  });

  test('administrador: el panel elegido sigue tras recargar', async ({ page }) => {
    await preparar(page, 'ADMIN');
    await abrir(page);
    await page.evaluate(() => activateOpsTab('PINOL'));
    await abrir(page);
    expect((await vista(page)).ops).toBe('PINOL');
  });

  test('un enlace directo manda sobre lo recordado', async ({ page }) => {
    await preparar(page, 'UNIDAD');
    await abrir(page);
    await page.evaluate(() => activateCapture('BIO'));
    await abrir(page, '/index.html?captura=INFLUENZA');
    expect((await vista(page)).cap).toBe('INFLUENZA');
  });
});
