// La isla de avisos de la cabecera (muestra ?dock=1): aparece solo con algo que atender, al abrirse
// se queda en la misma fila (las vecinas se vuelven círculos) y no marca nada como leído.
const { test, expect } = require('@playwright/test');
const path = require('path');

const PAGINA = `<!doctype html><meta charset="utf-8">
<style>
  body { margin:0; }
  #mainHeader > div { display:flex; justify-content:space-between; align-items:center; width:1500px; height:62px; }
  #mainHeader .hm-centro { position:absolute; left:750px; top:5px; transform:translateX(-50%); display:flex; gap:10px; }
  .hm-pill { display:inline-flex; align-items:center; justify-content:center; gap:8px; height:52px; padding:0 14px 0 8px; box-sizing:border-box; border:1px solid #ddd; overflow:hidden; white-space:nowrap; }
  .logoCluster { width:280px; } #userControlsGroup { width:380px; } #topNotifDropdown { display:none; }
</style>
<header id="mainHeader"><div>
  <div class="logoCluster">SIREVAQ</div>
  <div class="hm-centro">
    <button id="hmClima" class="hm-pill"><span style="width:34px">sol</span><span class="hm-dato">22° Despejado</span></button>
    <button id="hmCum" class="hm-pill"><span style="width:34px">%</span><span class="hm-dato">21% Periodo activo</span></button>
  </div>
  <div id="userControlsGroup"><span id="topNotifBadge">1</span></div>
</div></header>
<div id="topNotifListWrap"></div>
<script>
  var LIVE_STATE = { notifications: [{ id: 'DESABASTO_DIGEST', is_digest: true, type: 'ALERTA_DESABASTO', status: 'UNREAD',
    title: '🚨 3 unidades con desabasto', meta_json: '{"status":"activa"}' }] };
  window.openDesabastoCenter = () => { window.abierto = 'desabasto'; };
  window.openCalendarioCapacitaciones = () => { window.abierto = 'calendario'; };
</script>`;

test.use({ viewport: { width: 1500, height: 700 }, contextOptions: { reducedMotion: 'reduce' } });

async function abrirPagina(page) {
  await page.route('http://isla.test/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGINA }));
  await page.goto('http://isla.test/?dock=1');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'isla_muestra.js') });
}

const caja = (page, id) => page.locator(id).boundingBox();

test('aparece con un desabasto, se abre en la misma fila y no marca nada como leído', async ({ page }) => {
  await abrirPagina(page);
  const isla = page.locator('#hmIsla');
  await expect(isla).toBeVisible();
  await expect(isla).toContainText('3 unidades con desabasto');
  const anchoClima = (await caja(page, '#hmClima')).width;

  await isla.locator('.isla-abre').click();
  await expect(isla.locator('.isla-abre')).toHaveAttribute('aria-expanded', 'true');
  const [a, b, c] = [await caja(page, '#hmClima'), await caja(page, '#hmCum'), await caja(page, '#hmIsla')];
  expect(Math.round(a.width)).toBe(52);
  expect(Math.round(b.width)).toBe(52);
  expect(c.width).toBeGreaterThan(360);
  expect(new Set([a.y, b.y, c.y].map(Math.round)).size).toBe(1);
  expect(c.height).toBe(a.height);

  await page.keyboard.press('Escape');
  await expect(isla.locator('.isla-abre')).toHaveAttribute('aria-expanded', 'false');
  expect(Math.round((await caja(page, '#hmClima')).width)).toBe(Math.round(anchoClima));

  await isla.locator('.isla-abre').click();
  await isla.getByRole('button', { name: 'Ver unidades' }).click();
  expect(await page.evaluate(() => window.abierto)).toBe('desabasto');
  expect(await page.evaluate(() => LIVE_STATE.notifications[0].status)).toBe('UNREAD');
});

test('«Ocultar por hoy» la quita y devuelve su ancho a las vecinas; una capacitación próxima la trae de vuelta', async ({ page }) => {
  await abrirPagina(page);
  const isla = page.locator('#hmIsla');
  await expect(isla).toBeVisible();
  await isla.locator('.isla-abre').click();
  await isla.getByRole('button', { name: 'Ocultar por hoy' }).click();
  await expect(isla).toBeHidden();
  expect(await page.locator('#hmClima').getAttribute('style') || '').not.toContain('width');

  await page.evaluate(() => {
    window.SIREVAQ_CAPACITACIONES = [{ id: 7, tema: 'Red de frío', fecha: '2026-12-09', cuando: 'Mañana', horario: '09:00 h' }];
    window.dispatchEvent(new CustomEvent('sirevaq:capacitaciones'));
  });
  await expect(isla).toBeVisible();
  await expect(isla).toContainText('Capacitación mañana');
  await expect(isla).toContainText('Red de frío');
});
