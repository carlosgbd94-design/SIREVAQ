// Sistema de diseño único (pildoras_botones.css/.js): botones, íconos, chips, pestañas y campos
// salen iguales en cualquier pantalla. Si alguien crea un botón con otra forma, esta prueba lo avisa.
const { test, expect } = require('@playwright/test');
const path = require('path');

const PAGINA = `<!doctype html><html><head><meta charset="utf-8"><style>
  body{font-family:sans-serif} button{height:23px;border-radius:3px;background:#ccc}
  input,select{height:31px;border-radius:2px}
</style></head><body>
  <div id="app">
    <button id="b1" class="btn-viejo-morado" style="background:#6d28d9;color:#fff;border-radius:4px">Guardar cambios</button>
    <button id="b2" class="btn-otro" style="border-radius:8px;height:30px">Cancelar</button>
    <button id="b3" style="background:#e11d48;color:#fff">Eliminar registro</button>
    <button id="i1"><span class="material-symbols-rounded">print</span></button>
    <button id="i2"><span class="material-symbols-rounded">download</span></button>
    <button id="x1" aria-label="Cerrar"><span class="material-symbols-rounded">close</span></button>
    <button id="x2">✕</button>
    <div class="modal"><button id="x3" class="cerrar-viejo">×</button></div>
    <button id="c1" class="chip" aria-pressed="true">Todas</button>
    <button id="c2" class="chip" aria-pressed="false">Activas</button>
    <input id="f1" type="text" placeholder="Buscar">
    <select id="f2"><option>Uno</option></select>
    <table><tr><td><select id="f3"><option>Dos</option></select></td><td><button id="t1">Ver</button></td></tr></table>
  </div>
</body></html>`;

async function abrir(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route('http://diseno.test/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGINA }));
  await page.goto('http://diseno.test/');
  await page.addStyleTag({ path: path.join(__dirname, '..', 'pildoras_botones.css') });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'pildoras_botones.js') });
  await page.waitForTimeout(300);
}

const medir = (page, sel) => page.locator(sel).evaluate((e) => {
  const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
  return { h: Math.round(r.height), w: Math.round(r.width), radio: c.borderTopLeftRadius, clases: e.className };
});

test('los botones de texto miden lo mismo y son píldora, sin importar la clase ni el estilo en línea de origen', async ({ page }) => {
  await abrir(page);
  for (const id of ['#b1', '#b2', '#b3']) {
    const m = await medir(page, id);
    expect(m.h, id).toBe(44);
    expect(parseFloat(m.radio), id).toBeGreaterThanOrEqual(22);
    expect(m.clases, id).toContain('pdb');
  }
  // el botón de renglón de tabla es la versión chica
  const t = await medir(page, '#t1');
  expect(t.h).toBe(36);
});

test('los íconos de imprimir, exportar y cerrar son el mismo botón redondo', async ({ page }) => {
  await abrir(page);
  const ids = ['#i1', '#i2', '#x1', '#x2', '#x3'];
  const m = [];
  for (const id of ids) m.push(await medir(page, id));
  for (const x of m) { expect(x.h).toBe(36); expect(x.w).toBe(36); }
  expect(m[0].clases).toContain('pdi');
  expect(m[1].clases).toContain('pdi');
  for (const i of [2, 3, 4]) expect(m[i].clases).toContain('pdx');   // todo «cerrar» es igual
});

test('las fichas de filtro y los campos comparten forma', async ({ page }) => {
  await abrir(page);
  for (const id of ['#c1', '#c2']) { const m = await medir(page, id); expect(m.h).toBe(34); expect(m.clases).toContain('pdc'); }
  const sel = await page.locator('#c1').evaluate((e) => getComputedStyle(e).backgroundColor);
  const no = await page.locator('#c2').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(sel).not.toBe(no);   // la elegida se distingue
  for (const id of ['#f1', '#f2']) { const m = await medir(page, id); expect(m.h, id).toBe(44); expect(parseFloat(m.radio)).toBeGreaterThanOrEqual(22); }
  const dentroDeTabla = await medir(page, '#f3');
  expect(dentroDeTabla.h).toBe(36);
});

test('un botón creado después (dinámico) se clasifica solo', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const b = document.createElement('button'); b.id = 'nuevo'; b.className = 'cualquier-cosa'; b.textContent = 'Nuevo';
    b.style.cssText = 'background:#4f46e5;color:#fff;height:20px';
    document.getElementById('app').appendChild(b);
  });
  await page.waitForTimeout(200);
  const m = await medir(page, '#nuevo');
  expect(m.h).toBe(44);
  expect(m.clases).toContain('pdb');
});

test('un botón al que la página le reescribe el class vuelve a entrar al sistema', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => { document.getElementById('b1').className = 'otra-cosa-por-completo'; });
  await page.waitForTimeout(200);
  const m = await medir(page, '#b1');
  expect(m.clases).toContain('pdb');
  expect(m.h).toBe(44);
});

test('todas las cruces dibujan el mismo glifo desde una sola variable y los íconos de la misma acción son iguales', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const b = document.createElement('button'); b.id = 'i3'; b.innerHTML = '<span class="material-symbols-rounded">file_download</span>';
    document.getElementById('app').appendChild(b);
  });
  await page.waitForTimeout(200);
  expect(await page.locator('#i3 .material-symbols-rounded').textContent()).toBe('download');   // alias → un solo ícono
  const glifo = (id) => page.locator(id).evaluate((e) => getComputedStyle(e, '::before').content);
  expect(await glifo('#x1')).toBe('"close"');
  expect(await glifo('#x2')).toBe(await glifo('#x3'));
  // cambiar la variable cambia TODAS las cruces
  await page.evaluate(() => document.documentElement.style.setProperty('--pd-glifo-cerrar', '"cancel"'));
  expect(await glifo('#x1')).toBe('"cancel"');
  expect(await glifo('#x3')).toBe('"cancel"');
});
