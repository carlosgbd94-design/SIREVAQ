// reset.html: la página a la que llega el enlace de «¿Olvidaste tu contraseña?» (Supabase simulado)
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const RAIZ = path.join(__dirname, '..');

async function abrir(page, { hash = '', sesion = true, fallo = null } = {}) {
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.route('https://sirevaq.test/**', (route) => {
    const nombre = new URL(route.request().url()).pathname.slice(1) || 'reset.html';
    if (nombre.startsWith('vendor/')) {
      return route.fulfill({
        contentType: 'application/javascript',
        body: `window.__cambios = []; window.supabase = { createClient: () => ({
          auth: {
            getSession: async () => ({ data: { session: ${sesion ? '{ user: { id: "u1" } }' : 'null'} } }),
            updateUser: async (d) => { window.__cambios.push(d); const f = ${JSON.stringify(fallo)};
              return f ? { data: {}, error: new Error(f) } : { data: { user: { id: 'u1' } }, error: null }; }
          },
          from: () => ({ update: () => ({ eq: async () => ({}) }) })
        }) };`
      });
    }
    const archivo = path.join(RAIZ, nombre);
    if (!fs.existsSync(archivo)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: archivo });
  });
  await page.goto('https://sirevaq.test/reset.html' + hash);
  return errores;
}

test.describe('Restablecer contraseña', () => {
  test('valida las dos contraseñas, muestra y oculta, y guarda', async ({ page }) => {
    const errores = await abrir(page);
    const guardar = page.getByRole('button', { name: 'Guardar contraseña' });
    await page.getByLabel('Contraseña nueva').fill('abc');
    await guardar.click();
    await expect(page.locator('#pwdAyuda')).toContainText('al menos 6');
    await page.getByLabel('Contraseña nueva').fill('segura123');
    await page.getByLabel('Repite la contraseña').fill('segura124');
    await guardar.click();
    await expect(page.locator('#pwdAyuda')).toContainText('no son iguales');
    await page.locator('[data-ver="pwdNew"]').click();
    await expect(page.locator('#pwdNew')).toHaveAttribute('type', 'text');
    await page.getByLabel('Repite la contraseña').fill('segura123');
    await expect(page.locator('#pwdAyuda')).toContainText('coinciden');
    expect(await page.evaluate(() => window.__cambios.length)).toBe(0);
    await page.getByLabel('Repite la contraseña').press('Enter');
    await expect(page.getByRole('heading', { name: '¡Listo!' })).toBeVisible();
    expect(await page.evaluate(() => window.__cambios[0].password)).toBe('segura123');
    expect(errores).toEqual([]);
  });

  test('si el servidor rechaza la contraseña, lo explica en español y deja reintentar', async ({ page }) => {
    await abrir(page, { fallo: 'New password should be different from the old password.' });
    await page.getByLabel('Contraseña nueva').fill('segura123');
    await page.getByLabel('Repite la contraseña').fill('segura123');
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page.locator('#pwdAyuda')).toContainText('distinta a la anterior');
    await expect(page.getByRole('button', { name: 'Guardar contraseña' })).toBeEnabled();
  });

  test('enlace caducado o abierto sin enlace: no ofrece el formulario', async ({ page }) => {
    await abrir(page, { hash: '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired' });
    await expect(page.locator('#errorDesc')).toContainText('caducó');
    await expect(page.locator('#sectionReset')).toBeHidden();
    await page.unrouteAll();
    await abrir(page, { sesion: false });
    await expect(page.locator('#errorDesc')).toContainText('abre el enlace');
  });

  test('en el celular cabe sin desplazamiento horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await abrir(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
