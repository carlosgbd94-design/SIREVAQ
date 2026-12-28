// Un solo diseño para «volver»: todo enlace «Volver a SIREVAQ» usa .sq-volver (volver.css) y se ve igual en todas las páginas.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PAGINAS = ['biovac.html', 'biovac_jurisdiccion.html', 'requisiciones.html', 'zonas.html', 'instructivo_sis.html', 'instructivo_influenza.html', 'novedades_unidades.html'];

test('ningún «Volver a SIREVAQ» se queda sin la clase única', () => {
  const sinClase = [];
  for (const f of fs.readdirSync(RAIZ).filter((n) => /\.(html|js)$/.test(n))) {
    const txt = fs.readFileSync(path.join(RAIZ, f), 'utf8');
    for (const m of txt.matchAll(/<(a|button)\b([^>]*)>((?:(?!<\/\1>)[\s\S]){0,400}?)<\/\1>/g)) {
      if (/Volver a SIREVAQ/.test(m[2] + m[3]) && !/sq-volver/.test(m[2])) sinClase.push(`${f}: ${m[0].slice(0, 90)}`);
    }
    if (/textContent = 'Volver a SIREVAQ'/.test(txt) && !/className = 'sq-volver'/.test(txt)) sinClase.push(`${f}: enlace creado por script`);
  }
  expect(sinClase).toEqual([]);
});

test.describe('mismo aspecto en todas las páginas', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  test('forma, color, borde, sombra y letra idénticos', async ({ page }) => {
    const vistos = {};
    for (const pagina of PAGINAS) {
      await page.goto('/' + pagina, { waitUntil: 'load' });
      vistos[pagina] = await page.locator('.sq-volver').first().evaluate((el) => {
        const c = getComputedStyle(el);
        const p = ['height', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderTopLeftRadius',
          'backgroundColor', 'backgroundImage', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'boxShadow', 'gap', 'opacity', 'textDecorationLine', 'backdropFilter'];
        return Object.fromEntries(p.map((k) => [k, c[k]]));
      });
    }
    for (const pagina of PAGINAS) expect.soft(vistos[pagina], pagina).toEqual(vistos[PAGINAS[0]]);
  });
});
