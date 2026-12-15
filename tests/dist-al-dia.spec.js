// biovac.html y biovac_jurisdiccion.html cargan copias minificadas en dist/biovac/. Si alguien edita la fuente y no
// corre `node build-bundle.js`, el navegador seguiría con la versión vieja sin avisar: esta prueba lo detiene.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { SUELTOS_BIOVAC, minificarSuelto } = require('../build-bundle.js');

const raiz = path.join(__dirname, '..');

test('dist/biovac está al día con sus fuentes', async () => {
  const atrasados = [];
  for (const file of SUELTOS_BIOVAC) {
    const copia = path.join(raiz, 'dist', 'biovac', file);
    const actual = fs.existsSync(copia) ? fs.readFileSync(copia, 'utf8') : '';
    if (actual.replace(/\r\n/g, '\n') !== (await minificarSuelto(file)).replace(/\r\n/g, '\n')) atrasados.push(file);
  }
  expect(atrasados, 'Corre `node build-bundle.js` y sube dist/').toEqual([]);
});

test('ninguna página carga la fuente sin minificar', () => {
  for (const pagina of ['biovac.html', 'biovac_jurisdiccion.html']) {
    const html = fs.readFileSync(path.join(raiz, pagina), 'utf8');
    for (const file of SUELTOS_BIOVAC) expect(html, `${pagina} → ${file}`).not.toContain(`src="${file}`);
  }
});
