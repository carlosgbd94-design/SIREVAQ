// Carga «respiración» (esqueleto.js): la pantalla conserva su forma mientras llegan los datos.
const { test, expect } = require('@playwright/test');

async function abrir(page) {
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.cargaEnPanel === 'function' && window.Esqueleto);
}

// Pide algo al panel y deja la respuesta en manos de la prueba (window.__llega).
const pedir = (page, panel) => page.evaluate((id) => {
  window.__r = undefined;
  window.cargaEnPanel(id, () => new Promise((ok) => { window.__llega = ok; })).then((v) => { window.__r = v; });
}, panel);

test('la primera vez la forma aparece de inmediato y se retira al llegar los datos', async ({ page }) => {
  await abrir(page);
  const antes = await page.locator('#historyTbody').innerHTML();
  await pedir(page, 'panelHISTORY');

  await expect(page.locator('#historyTbody')).toHaveClass(/\besq\b/);
  await expect(page.locator('#historyTbody tr.esq-fila')).toHaveCount(7);
  await expect(page.locator('#historyTbody tr.esq-fila').first().locator('td')).toHaveCount(6);

  // El relleno no se cuenta como unidades en los totales de Métricas
  await expect(page.locator('#rmFiltro')).not.toContainText('7');

  await page.evaluate(() => window.__llega('listo'));
  await expect.poll(() => page.evaluate(() => window.__r)).toBe('listo');
  await expect(page.locator('#panelHISTORY .esq, #panelHISTORY .esq-fila')).toHaveCount(0);
  expect(await page.locator('#historyTbody').innerHTML()).toBe(antes);
});

test('con datos en pantalla tapa el texto sin perderlo, y lo que llega rápido no se anima', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    document.getElementById('historyTbody').innerHTML = '<tr><td>1</td><td><span class="rm-chip">Completo</span></td><td>Querétaro</td></tr>';
  });
  const fila = page.locator('#historyTbody tr');

  // Rápido (menos de 180 ms): ni un parpadeo
  const rapido = await page.evaluate(async () => {
    let puesto = false;
    const o = new MutationObserver(() => { if (document.querySelector('#historyTbody.esq')) puesto = true; });
    o.observe(document.getElementById('historyTbody'), { attributes: true, subtree: true });
    await window.cargaEnPanel('panelHISTORY', () => Promise.resolve(1));
    o.disconnect();
    return puesto;
  });
  expect(rapido).toBe(false);

  await pedir(page, 'panelHISTORY');
  await expect(page.locator('#historyTbody .esq-t')).toHaveCount(2);
  await expect(page.locator('#historyTbody .rm-chip')).toHaveClass(/esq-caja/);
  await expect(fila).toHaveText('1CompletoQuerétaro');

  await page.evaluate(() => window.__llega(null));
  await expect(page.locator('#historyTbody .esq-t, #historyTbody .esq-caja')).toHaveCount(0);
  await expect(fila).toHaveText('1CompletoQuerétaro');
});

test('si la consulta falla, el esqueleto se retira y el error sigue su camino', async ({ page }) => {
  await abrir(page);
  const r = await page.evaluate(async () => {
    try {
      await window.cargaEnPanel('panelCaptureSummary', () => new Promise((_, no) => setTimeout(() => no(new Error('sin red')), 300)));
    } catch (e) {
      return { msg: e.message, quedan: document.querySelectorAll('#panelCaptureSummary .esq, #panelCaptureSummary .esq-fila, .esq-fichas').length };
    }
  });
  expect(r).toEqual({ msg: 'sin red', quedan: 0 });
});
