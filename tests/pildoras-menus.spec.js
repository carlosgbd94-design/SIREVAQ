// Muestra pildoras_muestra.js (?dock=1): solo un menú abierto a la vez, Escape devuelve el foco al botón,
// abrir una ventana recoge los menús y la marca de las pestañas sigue a la activa.
const { test, expect } = require('@playwright/test');
const path = require('path');

const PAGINA = `<!doctype html><meta charset="utf-8"><style>
  .hidden{display:none} .overlay{display:none;position:fixed;inset:0} .overlay.show{display:flex}
  button{height:40px} #profileDropdown{position:absolute;right:0;width:300px;background:#fff}
</style><body>
  <div style="position:relative;height:60px">
    <button id="btnTopNotifications">Campana</button>
    <button id="btnProfileToggle" style="float:right">Perfil</button>
    <div id="profileDropdown" class="hidden">
      <div class="pf-head"><span class="pf-ident">Persona de ejemplo</span></div>
      <div class="pf-tabs" id="profileCardTabSwitcher" style="display:flex">
        <button class="profile-card-tab" aria-selected="true" style="width:90px">Datos</button>
        <button class="profile-card-tab" aria-selected="false" style="width:90px">Cuenta</button>
      </div>
      <button id="abreVentana">Cambiar contraseña</button>
    </div>
  </div>
  <div id="topNotifDropdown" style="display:none"><div class="topNotifCard">Avisos</div></div>
  <div class="overlay" id="passwordOverlay"><div class="modal">Ventana</div></div>
  <script>
    const $ = (id) => document.getElementById(id);
    $('btnProfileToggle').onclick = (e) => { e.stopPropagation(); $('profileDropdown').classList.toggle('hidden'); };
    $('btnTopNotifications').onclick = () => { const b = $('topNotifDropdown'); b.style.display = b.style.display === 'block' ? 'none' : 'block'; };
    $('abreVentana').onclick = () => $('passwordOverlay').classList.add('show');
    document.querySelectorAll('.profile-card-tab').forEach((t) => t.onclick = () =>
      document.querySelectorAll('.profile-card-tab').forEach((o) => o.setAttribute('aria-selected', String(o === t))));
  </script>
</body>`;

async function abrir(page, consulta) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.route('http://pildoras.test/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGINA }));
  await page.goto('http://pildoras.test/' + consulta);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'pildoras_muestra.js') });
}

test('un solo menú a la vez, Escape regresa el foco y la ventana recoge el menú', async ({ page }) => {
  await abrir(page, '?dock=1');
  const perfil = page.locator('#profileDropdown');
  const avisos = page.locator('#topNotifDropdown');

  await page.click('#btnTopNotifications');
  await expect(avisos).toBeVisible();
  await page.click('#btnProfileToggle');
  await expect(perfil).toBeVisible();
  await expect(avisos).toBeHidden();
  // El menú brota del botón pero nunca lo tapa.
  await page.waitForTimeout(700);
  const boton = await page.locator('#btnProfileToggle').boundingBox();
  expect((await perfil.boundingBox()).y).toBeGreaterThanOrEqual(boton.y + boton.height - 1);

  await page.keyboard.press('Escape');
  await expect(perfil).toBeHidden();
  await expect(page.locator('#btnProfileToggle')).toBeFocused();
  await expect(page.locator('.pd-eco')).toHaveCount(0);      // el cascarón de cierre no se queda

  await page.click('#btnProfileToggle');
  await page.click('#abreVentana');
  await expect(page.locator('#passwordOverlay .modal')).toBeVisible();
  await expect(perfil).toBeHidden();
});

test('la marca sigue a la pestaña activa y el botón de cerrar cierra el perfil', async ({ page }) => {
  await abrir(page, '?dock=1');
  await page.click('#btnProfileToggle');
  const marca = page.locator('#profileCardTabSwitcher .pd-marca');
  await expect(marca).toHaveClass(/pd-lista/);
  const antes = (await marca.boundingBox()).x;
  await page.click('.profile-card-tab:has-text("Cuenta")');
  await expect.poll(async () => Math.round((await marca.boundingBox()).x - antes)).toBeGreaterThan(80);

  await page.click('.pd-cerrar');
  await expect(page.locator('#profileDropdown')).toBeHidden();
});

test('sin la bandera no cambia nada', async ({ page }) => {
  await abrir(page, '?dock=0');
  await expect(page.locator('.pd-cerrar, .pd-marca')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/pd-on/);
});
