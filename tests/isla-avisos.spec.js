// La isla de avisos de la cabecera (muestra ?dock=1): aparece solo con algo que atender, al abrirse
// un clic abre la tarjeta del aviso (tarjeta_aviso.js) y no marca nada como leído.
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

test('el envío programado que no procedió queda fijo en la isla, sin botón para ocultarlo', async ({ page }) => {
  await abrirPagina(page);
  await page.evaluate(() => {
    window.AvisoProgramacion = { vigentes: () => [{ clave: 'c1', mes: 'diciembre', anio: 2026 }], abrir: () => { window.abierto = 'rechazo'; } };
    window.dispatchEvent(new CustomEvent('sirevaq:rechazo-sis'));
  });
  const isla = page.locator('#hmIsla');
  await expect(isla).toContainText('Tu SIS NO está enviado');
  await expect(isla.locator('.isla-cerrar')).toBeHidden();
  await isla.locator('.isla-abre').click();
  expect(await page.evaluate(() => window.abierto)).toBe('rechazo');
});

test('aparece con un desabasto y un clic abre su ventana sin marcar nada como leído', async ({ page }) => {
  await abrirPagina(page);
  const isla = page.locator('#hmIsla');
  await expect(isla).toBeVisible();
  await expect(isla).toContainText('3 unidades con desabasto');
  await isla.locator('.isla-abre').click();
  expect(await page.evaluate(() => window.abierto)).toBe('desabasto');
  expect(await page.evaluate(() => LIVE_STATE.notifications[0].status)).toBe('UNREAD');
});

test('la píldora se transforma en la tarjeta bajo la cabecera y vuelve al cerrarla', async ({ page }) => {
  await abrirPagina(page);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'tarjeta_aviso.js') });
  await page.evaluate(() => {
    window.openDesabastoCenter = () => {
      const fondo = document.createElement('div');
      fondo.id = 'pbFondo';
      fondo.style.cssText = 'position:fixed;inset:0';
      fondo.innerHTML = '<div class="pb-caja" style="width:500px;height:240px"><div class="pb-cab"><button id="x">Cerrar</button></div></div>';
      fondo.querySelector('#x').onclick = () => fondo.remove();
      document.body.appendChild(fondo);
    };
    window.dispatchEvent(new CustomEvent('sirevaq:capacitaciones'));
  });
  const isla = page.locator('#hmIsla');
  await expect(isla).toBeVisible();
  await page.waitForTimeout(400);
  const pildora = await caja(page, '#hmIsla');
  const cabecera = await caja(page, '#mainHeader');
  await isla.locator('.isla-abre').click();
  await expect(isla).toBeHidden();
  const tarjeta = await caja(page, '.pb-caja');
  expect(tarjeta.y).toBeGreaterThanOrEqual(cabecera.y + cabecera.height);
  expect(Math.abs(tarjeta.x + tarjeta.width / 2 - (pildora.x + pildora.width / 2))).toBeLessThan(2);
  await page.locator('#x').click();
  await expect(isla).toBeVisible();
  await expect(page.locator('.ta-cascaron')).toHaveCount(0);
});

test('«Ocultar por hoy» la quita y devuelve su ancho a las vecinas; una capacitación próxima la trae de vuelta', async ({ page }) => {
  await abrirPagina(page);
  const isla = page.locator('#hmIsla');
  await expect(isla).toBeVisible();
  await isla.hover();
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
