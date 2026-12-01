// Complemento SIREVAQ→CeNSIA: content_censia.js contra una réplica de la pantalla de captura de CeNSIA
// (estructura verificada el 2026-12-01 con la plataforma nueva: sesión con verificación de dos pasos y menú previo).
// Lo que se vigila: rellena Influenza y COVID-19 (incluida la 2ª dosis Moderna, que ya NO es readonly), elige la
// unidad por la cascada institución → municipio → CLUES y NUNCA pulsa Guardar.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'extension-censia', 'content_censia.js'), 'utf8');
const URL_CAPTURA = 'https://siscensia.salud.gob.mx/influenza26/ssa/captura.php';

const PAGINA = `<!doctype html><html><head><meta charset="utf-8"><title>Influenza | CeNSIA</title></head><body>
<form id="f" action="/influenza26/acciones/guardar_dosis.php" method="post">
  <select name="s_institucion" id="s_institucion"><option value="">Seleccione...</option><option value="1">SSA</option></select>
  <select name="s_municipio" id="s_municipio"><option value="">Seleccione...</option><option value="6">CORREGIDORA</option><option value="14">QUERETARO</option></select>
  <select name="s_clues" id="s_clues"><option value="">Seleccione...</option></select>
  <input type="date" id="fecha_reg" name="fecha_reg" value="2026-12-01" max="2026-12-01">
  <input type="number" id="BIE01" name="BIE01"><input type="number" id="BIE28" name="BIE28">
  <input type="number" id="BIE04" name="BIE04" readonly>
  <input type="number" id="BIE200CM" name="BIE200CM"><input type="number" id="BIE200CM2" name="BIE200CM2">
  <input type="number" id="BIE103_12a59aCM" name="BIE103_12a59aCM"><input type="number" id="BIE103_12a59aCP" name="BIE103_12a59aCP">
  <input type="number" id="BIE102_5a11aCP" name="BIE102_5a11aCP" readonly>
  <button type="submit" id="enviar_dosis">GUARDAR</button>
</form>
<script>
  window.__guardados = 0;
  document.getElementById('f').addEventListener('submit', function (e) { e.preventDefault(); window.__guardados++; });
  // CeNSIA carga las unidades al elegir el municipio (con un pequeño retraso)
  var UNIDADES = { '14': [['QTSSA001904', 'QTSSA001904 - CS EJEMPLO']], '6': [['QTSSA000001', 'QTSSA000001 - OTRA']] };
  document.getElementById('s_municipio').addEventListener('change', function (e) {
    var cl = document.getElementById('s_clues');
    cl.innerHTML = '<option value="">Seleccione...</option>';
    setTimeout(function () {
      (UNIDADES[e.target.value] || []).forEach(function (u) { cl.add(new Option(u[1], u[0])); });
    }, 150);
  });
</script></body></html>`;

// El complemento guarda el paquete con chrome.storage.local; aquí se simula con un objeto en la página
const stubChrome = (pending) => `
  window.__removed = [];
  window.chrome = { storage: {
    local: { get: function (k, cb) { cb({ pending: ${JSON.stringify(pending)} }); }, remove: function (k) { window.__removed.push(k); } },
    onChanged: { addListener: function () { } }
  } };`;

async function abrir(page, pending) {
  await page.route(URL_CAPTURA + '*', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGINA }));
  await page.goto(URL_CAPTURA);
  await page.evaluate(stubChrome(pending));
  await page.evaluate(SCRIPT);
}

const paquete = () => ({
  v: 1, t: Date.now(), clues: 'QTSSA001904', fecha: '2026-12-01',
  valores: { BIE01: 12, BIE28: 3, BIE04: 2, BIE200CM: 5, BIE200CM2: 4, BIE103_12a59aCM: 7, BIE103_12a59aCP: 6, BIE102_5a11aCP: 1 }
});

test.describe('Complemento CeNSIA (content_censia.js)', () => {
  test('rellena Influenza y COVID-19, elige la unidad y no pulsa Guardar', async ({ page }) => {
    await abrir(page, paquete());
    const aviso = page.locator('#sirevaq-censia-aviso');
    await expect(aviso).toContainText('rellenó tu reporte');
    await expect(aviso).toContainText('Verifica y revisa las dosis');   // la unidad ya quedó elegida
    expect(await page.inputValue('#s_clues')).toBe('QTSSA001904');
    expect(await page.inputValue('#fecha_reg')).toBe('2026-12-01');
    const v = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('input[type=number]')].map((e) => [e.id, e.value])));
    expect(v.BIE01).toBe('12');
    expect(v.BIE28).toBe('3');
    expect(v.BIE103_12a59aCM).toBe('7');
    expect(v.BIE103_12a59aCP).toBe('6');
    expect(await page.evaluate(() => window.__guardados)).toBe(0);
    await expect(aviso).toContainText('de COVID-19 Moderna');
  });

  test('la 2ª dosis Moderna (BIE200CM2) ya no es readonly en CeNSIA y se llena igual', async ({ page }) => {
    await abrir(page, paquete());
    await expect(page.locator('#sirevaq-censia-aviso')).toContainText('rellenó tu reporte');
    expect(await page.evaluate(() => document.getElementById('BIE200CM2').readOnly)).toBe(false);
    expect(await page.inputValue('#BIE200CM')).toBe('5');
    expect(await page.inputValue('#BIE200CM2')).toBe('4');
  });

  test('no depende de que la casilla sea editable: si CeNSIA la vuelve a bloquear sigue llenándola (comportamiento 1.1.x)', async ({ page }) => {
    await page.route(URL_CAPTURA + '*', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGINA.replace('id="BIE200CM2" name="BIE200CM2"', 'id="BIE200CM2" name="BIE200CM2" readonly') }));
    await page.goto(URL_CAPTURA);
    await page.evaluate(stubChrome(paquete()));
    await page.evaluate(SCRIPT);
    await expect(page.locator('#sirevaq-censia-aviso')).toContainText('rellenó tu reporte');
    expect(await page.inputValue('#BIE200CM2')).toBe('4');
  });

  test('sin paquete pendiente no hace ruido; con paquete de más de 12 horas lo descarta', async ({ page }) => {
    await abrir(page, null);
    await page.waitForTimeout(600);
    await expect(page.locator('#sirevaq-censia-aviso')).toHaveCount(0);
    const viejo = paquete(); viejo.t = Date.now() - 13 * 3600 * 1000;
    const p2 = await page.context().newPage();
    await abrir(p2, viejo);
    await p2.waitForTimeout(600);
    await expect(p2.locator('#sirevaq-censia-aviso')).toHaveCount(0);
    expect(await p2.evaluate(() => window.__removed)).toContain('pending');
  });

  test('si la unidad no existe en CeNSIA avisa que falta elegirla', async ({ page }) => {
    const p = paquete(); p.clues = 'QTSSA999999';
    await abrir(page, p);
    await expect(page.locator('#sirevaq-censia-aviso')).toContainText('Falta elegir tu unidad', { timeout: 15000 });
  });
});
