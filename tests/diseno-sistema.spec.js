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

test('desplegables de las píldoras: salen hacia arriba como pila de píldoras y el disparador es un círculo de ícono', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;left:500px;top:500px;';
    c.innerHTML = `<div class="relative" id="dropdownExportInfluenzaContainer" style="position:relative">
      <button type="button" id="btnExportInfluenzaDropdownTrigger" class="pdb pdb--pri" aria-haspopup="menu" data-pd-tip="Exportar"><span class="material-symbols-rounded">download</span><span>Exportar Concentrado</span></button>
      <div id="exportInfluenzaMenu" role="menu" style="display:flex">
        <button type="button" id="o1" role="menuitem"><span>Uno</span></button><button type="button" id="o2" role="menuitem"><span>Dos</span></button><button type="button" id="o3" role="menuitem"><span>Tres</span></button>
      </div></div>`;
    document.body.appendChild(c);
  });
  await page.waitForTimeout(900);   // termina la animación de entrada
  const m = await page.evaluate(() => {
    const r = (q) => document.querySelector(q).getBoundingClientRect();
    const t = r('#btnExportInfluenzaDropdownTrigger');
    return { tw: Math.round(t.width), th: Math.round(t.height), rad: getComputedStyle(document.querySelector('#btnExportInfluenzaDropdownTrigger')).borderRadius,
      o1: r('#o1'), o2: r('#o2'), o3: r('#o3'), tTop: t.top, tTxt: document.querySelector('#btnExportInfluenzaDropdownTrigger > span:last-child').getBoundingClientRect().width,
      opRad: getComputedStyle(document.querySelector('#o1')).borderRadius };
  });
  expect(m.tw).toBe(44); expect(m.th).toBe(44);                    // disparador: círculo solo con ícono
  expect(m.tTxt).toBe(0);                                          // su texto no se ve
  expect(m.o1.bottom).toBeLessThanOrEqual(m.tTop);                 // el menú sube: nada queda debajo del botón
  expect(m.o2.bottom).toBeLessThanOrEqual(m.o1.top + 1);           // la primera opción es la más cercana al botón
  expect(m.o3.bottom).toBeLessThanOrEqual(m.o2.top + 1);
  expect(m.opRad).toBe('999px');                                   // cada opción es una píldora
});

test('desplegables de SIS (Exportar del dock) y Requisiciones (Traer) usan también la pila de píldoras', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const m = document.createElement('div');
    m.id = 'menuExportarSIS'; m.className = 'menu-exportar abierto'; m.setAttribute('role', 'menu');
    m.style.cssText = 'position:fixed;left:300px;top:200px;';
    m.innerHTML = '<button type="button" role="menuitem" data-exp="excel"><span class="material-symbols-rounded">table_view</span><span>Excel</span></button><button type="button" role="menuitem" data-exp="pdf"><span class="material-symbols-rounded">picture_as_pdf</span><span>PDF</span></button>';
    document.body.appendChild(m);
    const t = document.createElement('div');
    t.style.cssText = 'position:relative;margin:300px 0 0 700px;width:60px;';
    t.innerHTML = '<div id="menuTraerLista" class="menu-traer-lista" role="group" style="display:flex"><button type="button" class="menu-traer-op" id="tp1"><span class="material-symbols-rounded">vaccines</span><span><b>Uno</b><small>x</small></span></button><button type="button" class="menu-traer-op" id="tp2"><span class="material-symbols-rounded">vaccines</span><span><b>Dos</b><small>y</small></span></button></div>';
    document.body.appendChild(t);
  });
  await page.waitForTimeout(900);
  const d = await page.evaluate(() => {
    const r = (q) => document.querySelector(q).getBoundingClientRect();
    const rad = (q) => getComputedStyle(document.querySelector(q)).borderRadius;
    return { sis: rad('#menuExportarSIS > button'), traer: rad('#tp1'), e1: r('#menuExportarSIS > button:nth-child(1)'), e2: r('#menuExportarSIS > button:nth-child(2)'), p1: r('#tp1'), p2: r('#tp2') };
  });
  expect(d.sis).toBe('999px'); expect(d.traer).toBe('999px');
  expect(d.e2.bottom).toBeLessThanOrEqual(d.e1.top + 1);   // SIS sube: la primera opción queda abajo, junto al botón
  expect(d.p2.top).toBeGreaterThanOrEqual(d.p1.bottom - 1); // Requisiciones baja: la primera opción queda arriba
});

test('las tarjetas blancas llevan el mismo borde y sombra (también en shadow root); las de color y las excluidas no', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const t = (id, css, extra = '') => `<div id="${id}" ${extra} style="padding:16px;margin:8px;background:#fff;${css}"><p>x</p></div>`;
    document.getElementById('app').insertAdjacentHTML('beforeend', t('k1', 'border:1px solid #c3c7cf;border-radius:24px') + t('k2', 'border-radius:20px;box-shadow:0 6px 24px rgba(15,23,42,.05)')
      + t('k3', 'border:1px solid #fde68a;border-radius:24px;background:#fffbeb') + t('k4', 'border:1px solid #c3c7cf;border-radius:24px', 'data-pd="fuera"'));
    const host = document.createElement('div'); host.id = 'host'; document.getElementById('app').appendChild(host);
    host.attachShadow({ mode: 'open' }).innerHTML = t('k5', 'border:1px solid #cbd5e1;border-radius:16px');
  });
  await page.waitForTimeout(400);
  const estilo = (id) => page.locator('#' + id).evaluate((e) => ({ borde: getComputedStyle(e).borderTopColor, sombra: getComputedStyle(e).boxShadow }));
  for (const id of ['k1', 'k2', 'k5']) {
    const m = await estilo(id);
    expect(m.borde, id).toBe('rgb(226, 232, 240)');
    expect(m.sombra, id).toContain('32px');
  }
  expect((await estilo('k3')).borde).toBe('rgb(253, 230, 138)');
  expect((await estilo('k4')).borde).toBe('rgb(195, 199, 207)');
});

test('el estilo del sistema sobrevive a que un módulo reescriba su shadow root; data-pd-propio conserva su diseño', async ({ page }) => {
  await abrir(page);
  await page.route('http://diseno.test/pildoras_botones.css', (r) => r.fulfill({ contentType: 'text/css', path: path.join(__dirname, '..', 'pildoras_botones.css') }));
  await page.evaluate(() => {
    const crear = (id, propio, escribir) => {
      const host = document.createElement('div'); host.id = id; if (propio) host.setAttribute('data-pd-propio', '');
      document.getElementById('app').appendChild(host);
      escribir(host.attachShadow({ mode: 'open' }));
    };
    const html = '<style>button{height:21px;border:0;padding:0 8px}</style><button id="s">Guardar</button>';
    crear('porHtml', false, (r) => { r.innerHTML = html; });
    crear('porNodos', false, (r) => { const b = document.createElement('button'); b.textContent = 'Guardar'; r.replaceChildren(b); });
    crear('propio', true, (r) => { r.innerHTML = html; });
  });
  // en un shadow root el botón se mide antes de que cargue la hoja, así que nace en la medida chica (36)
  for (const id of ['#porHtml', '#porNodos']) await expect.poll(async () => (await medir(page, id + ' button')).h, { message: id }).toBe(36);
  expect(parseFloat((await medir(page, '#porHtml button')).radio)).toBeGreaterThanOrEqual(18);
  // una segunda reescritura también se repone
  await page.evaluate(() => { document.getElementById('porHtml').shadowRoot.innerHTML = '<button>Cancelar</button>'; });
  await expect.poll(async () => (await medir(page, '#porHtml button')).h).toBe(36);
  expect((await medir(page, '#propio button')).h).toBe(21);
});

test('un campo de Influenza con ícono no deja el texto debajo del ícono', async ({ page }) => {
  await abrir(page);
  await page.addStyleTag({ content: '.ip-inputwrap{position:relative;width:340px}.ip-inico{position:absolute;left:14px;width:20px}#formINFLUENZA input.ip-input{padding-left:44px !important}' });
  await page.evaluate(() => {
    document.querySelector('#app').insertAdjacentHTML('beforeend',
      '<form id="formINFLUENZA"><div class="ip-inputwrap"><span class="ip-inico">p</span><input id="ic" type="text" class="ip-control ip-input"></div></form>');
  });
  await page.waitForTimeout(300);
  const m = await page.locator('#ic').evaluate((e) => ({ izq: parseFloat(getComputedStyle(e).paddingLeft), clases: e.className }));
  expect(m.clases).toContain('pdf--ico');
  expect(m.izq).toBeGreaterThanOrEqual(38);   // el ícono termina a 34px del borde
});
