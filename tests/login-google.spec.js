// Pruebas de login_google.js: el botón inicia el flujo de Google con un cliente simulado y los
// errores que Supabase deja en la URL (correo sin cuenta, cancelación) se explican en español.
// No necesitan sesión real ni red.
const { test, expect } = require('@playwright/test');
const path = require('path');

const ROOT = path.join(__dirname, '..');
expect.configure({ timeout: 10000 });

const BODY = '<!doctype html><html><body><div id="alt"><button type="button" id="btnGoogleLogin">Continuar con Google</button></div></body></html>';

async function abrir(page, ruta, { simulado = true } = {}) {
  await page.route('**/__blank**', (r) => r.fulfill({ contentType: 'text/html', body: BODY }));
  await page.goto(ruta);
  if (simulado) {
    await page.evaluate(() => {
      window.__llamadas = [];
      window.supabase = { auth: { signInWithOAuth: async (a) => { window.__llamadas.push(a); return { data: {}, error: null }; } } };
    });
  }
  await page.addScriptTag({ path: path.join(ROOT, 'login_google.js') });
}

test.describe('Inicio de sesión con Google', () => {
  test('el botón pide Google, deja elegir cuenta y vuelve a la misma pantalla', async ({ page }) => {
    await abrir(page, '/__blank');
    await page.click('#btnGoogleLogin');
    const l = await page.evaluate(() => window.__llamadas);
    expect(l).toHaveLength(1);
    expect(l[0].provider).toBe('google');
    expect(l[0].options.queryParams.prompt).toBe('select_account');
    expect(l[0].options.redirectTo).toMatch(/\/__blank$/);
  });

  test('si Supabase falla, el botón se reactiva y se avisa', async ({ page }) => {
    await abrir(page, '/__blank');
    await page.evaluate(() => { window.supabase.auth.signInWithOAuth = async () => ({ error: new Error('x') }); });
    await page.click('#btnGoogleLogin');
    await expect(page.locator('#loginGoogleMsg')).toContainText('No se pudo iniciar sesión con Google');
    await expect(page.locator('#btnGoogleLogin')).toBeEnabled();
  });

  test('correo sin cuenta (registro apagado) → mensaje claro y la URL queda limpia', async ({ page }) => {
    await abrir(page, '/__blank?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed');
    await expect(page.locator('#loginGoogleMsg')).toContainText('no tiene cuenta en SIREVAQ');
    expect(page.url()).not.toContain('error');
  });

  test('el disparador rechaza al crear la cuenta → mismo mensaje (error en el hash)', async ({ page }) => {
    await abrir(page, '/__blank#error=server_error&error_code=unexpected_failure&error_description=Database+error+saving+new+user');
    await expect(page.locator('#loginGoogleMsg')).toContainText('no tiene cuenta en SIREVAQ');
  });

  test('si la persona cancela en Google, se dice que canceló', async ({ page }) => {
    await abrir(page, '/__blank?error=access_denied&error_code=access_denied&error_description=User+cancelled');
    await expect(page.locator('#loginGoogleMsg')).toContainText('Cancelaste');
  });

  test('sin errores en la URL no aparece ningún mensaje', async ({ page }) => {
    await abrir(page, '/__blank');
    await expect(page.locator('#loginGoogleMsg')).toHaveCount(0);
  });
});
