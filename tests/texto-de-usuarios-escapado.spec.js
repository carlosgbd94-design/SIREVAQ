// Lo que escribe una persona (lote, observaciones, responsable, enlace de evidencia) se pinta como texto.
const { test, expect } = require('@playwright/test');

const MALO = '"><img src=x onerror="window.__xss=1">';

test('el impreso del Movimiento no ejecuta lo escrito en lote, observaciones ni responsable', async ({ page }) => {
  await page.goto('/biovac_print.html');
  await page.waitForFunction(() => typeof window.filaRenglonHtml === 'function');
  const res = await page.evaluate((malo) => {
    const caja = document.createElement('div');
    const bio = { nombre_excel: 'BCG', presentacion: 'UNIDOSIS', dosis_por_frasco: 1 };
    const renglon = { categoria: 'NORMAL', biovac_lotes: { numero_lote: malo, caducidad: '2027-01-01' }, observaciones: malo };
    caja.innerHTML = '<table><tbody>' + window.filaRenglonHtml(bio, renglon, true) + '</tbody></table>'
      + window.encabezadoHtml('1', { responsable: malo, mesNombre: 'ENE', anio: 2027, municipio: 'X' });
    return { imagenes: caja.querySelectorAll('img[src="x"]').length, texto: caja.textContent.includes(malo) };
  }, MALO);
  expect(res).toEqual({ imagenes: 0, texto: true });
});

test('el enlace de una evidencia solo admite direcciones web y no se sale del atributo', async ({ page }) => {
  // main.js no expone sus funciones hasta entrar; se prueba la función tal como está escrita.
  const fuente = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8').replace(/\r/g, '');
  await page.goto('/biovac_print.html');
  await page.addScriptTag({ content: fuente.match(/^function hrefSeguro[\s\S]*?^}/m)[0] });
  const res = await page.evaluate((malo) => ({
    script: window.hrefSeguro('javascript:alert(1)'),
    comillas: window.hrefSeguro('https://a.dev/' + malo).includes('"'),
    normal: window.hrefSeguro('https://a.dev/EVIDENCIA_NIÑO Y LA MUJER/foto 1.pdf')
  }), MALO);
  expect(res).toEqual({ script: '#', comillas: false, normal: 'https://a.dev/EVIDENCIA_NIÑO Y LA MUJER/foto 1.pdf' });
});
