// Recorrido del diseño nuevo (recorrido.js): sale solo la primera vez de cada USUARIO. El «ya lo vi» vive en la cuenta,
// así que en otro dispositivo (sin nada guardado en el equipo) no vuelve a salir.
const { test, expect } = require('@playwright/test');
const path = require('path');

const PAGINA = `<!doctype html><meta charset="utf-8"><body>
  <header id="mainHeader" style="height:60px"><div class="hm-centro" style="width:200px;height:40px">25°</div>
    <button id="btnProfileToggle">Perfil</button></header>
  <div id="profileCalCapSection"></div>
  <nav id="navDock" style="position:fixed;left:300px;bottom:14px;width:300px;height:50px">Botonera</nav>
  <script>
    window.supabase = { auth: {
      getUser: async () => ({ data: { user: await window.leerUsuario() }, error: null }),
      updateUser: async ({ data }) => { await window.guardarUsuario(data); return { error: null }; },
    } };
  </script>
</body>`;

async function abrir(page, usuario, consulta = '') {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.exposeFunction('leerUsuario', () => usuario);
  await page.exposeFunction('guardarUsuario', (d) => Object.assign(usuario.user_metadata, d));
  await page.route('http://recorrido.test/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGINA }));
  await page.goto('http://recorrido.test/' + consulta);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'recorrido.js') });
}

test('primera vez: sale, se anota en la cuenta y se recorre hasta el final', async ({ page }) => {
  const usuario = { user_metadata: { rol: 'UNIDAD' } };
  await abrir(page, usuario);
  const tarjeta = page.locator('#recorridoCapa [role="dialog"]');
  await expect(tarjeta).toContainText('SIREVAQ se ve distinto');
  await page.click('.rc-sig');
  await expect(tarjeta).toContainText('aquí abajo');
  await expect(page.locator('.rc-foco')).toBeVisible();
  await expect.poll(() => usuario.user_metadata.guias?.recorrido).toBe('2026-12');
  while (await page.locator('.rc-sig').textContent() !== 'Entendido') await page.click('.rc-sig');
  await page.click('.rc-sig');
  await expect(page.locator('#recorridoCapa')).toHaveCount(0);
});

test('en otro dispositivo ya no sale, pero se puede volver a ver desde el perfil', async ({ page }) => {
  await abrir(page, { user_metadata: { guias: { recorrido: '2026-12' } } });
  await expect(page.locator('#btnVerRecorrido')).toHaveCount(1);
  await page.waitForTimeout(2000);
  await expect(page.locator('#recorridoCapa')).toHaveCount(0);
  await page.click('#btnVerRecorrido');
  await expect(page.locator('#recorridoCapa')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#recorridoCapa')).toHaveCount(0);
});

test('?recorrido=ver lo muestra sin anotar nada en la cuenta', async ({ page }) => {
  const usuario = { user_metadata: {} };
  await abrir(page, usuario, '?recorrido=ver');
  await expect(page.locator('#recorridoCapa')).toBeVisible();
  expect(usuario.user_metadata.guias).toBeUndefined();
});

test('«ya lo vi» de novedades: quien ya lo vio en este equipo solo se anota', async ({ page }) => {
  const usuario = { user_metadata: { guias: { recorrido: '2026-12' } } };
  await abrir(page, usuario);
  const r = await page.evaluate(async () => {
    let veces = 0;
    const antes = await window.VistoUsuario.una('novedades', 'v1', () => veces++, () => true);
    const luego = await window.VistoUsuario.una('novedades', 'v1', () => veces++, () => false);
    return { antes, luego, veces };
  });
  expect(r).toEqual({ antes: false, luego: false, veces: 0 });
  expect(usuario.user_metadata.guias).toEqual({ recorrido: '2026-12', novedades: 'v1' });
});
