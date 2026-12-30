// Un solo cuadro de diálogo (dialogos.css/.js): misma carcasa, mismo teclado, sin cuadros nativos.
// Si alguien agrega una ventana por fuera del estándar, esta prueba lo avisa.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const PAGINAS = ['index.html', 'biovac.html', 'biovac_jurisdiccion.html', 'requisiciones.html', 'mobile.html', 'zonas.html', 'mi-unidad.html'];

const PAGINA = `<!doctype html><html><head><meta charset="utf-8"><style>
  .modalOverlay, .modal-fondo { position:fixed; inset:0; display:none; align-items:center; justify-content:center; }
  .abierto { display:flex !important }
  .modal, .modal-hoja { width:420px; border-radius:6px; background:#eee }
</style></head><body>
  <button id="abre">Abrir</button>
  <div class="modalOverlay" id="v1"><div class="modal">
    <div class="modalHead"><button class="js1-modal-close-x" id="x1" aria-label="Cerrar">×</button><div class="modalTitle">Título</div><div class="modalSub">Explicación</div></div>
    <div class="modalBody"><input type="checkbox" id="chk"><span>Entiendo</span></div>
    <div class="modalFooter"><button id="no1">Cancelar</button><button id="si1">Guardar</button></div>
  </div></div>
  <div class="modal-fondo" id="v2"><div class="modal-hoja"><h3>Sin encabezado propio</h3><p>Texto</p><div class="modal-acciones"><button id="no2">Cancelar</button><button id="si2">Aceptar</button></div></div></div>
  <script>
    const cerrar = (v) => document.getElementById(v).classList.remove('abierto');
    x1.onclick = no1.onclick = () => cerrar('v1'); no2.onclick = () => cerrar('v2');
  </script>
</body></html>`;

async function abrirPagina(page, ancho = 1280) {
  await page.setViewportSize({ width: ancho, height: 800 });
  await page.route('http://dialogos.test/**', (r) => {
    const archivo = new URL(r.request().url()).pathname.slice(1);
    if (archivo === 'dialogos.css') return r.fulfill({ contentType: 'text/css', body: leer('dialogos.css') });
    if (archivo === 'dialogos.js') return r.fulfill({ contentType: 'text/javascript', body: leer('dialogos.js') });
    return r.fulfill({ contentType: 'text/html', body: PAGINA.replace('</head>', '<link rel="stylesheet" href="dialogos.css"><script src="dialogos.js"></script></head>') });
  });
  await page.goto('http://dialogos.test/');
}
const mostrar = (page, id) => page.evaluate((i) => document.getElementById(i).classList.add('abierto'), id);
const estilo = (loc, prop) => loc.evaluate((e, p) => getComputedStyle(e)[p], prop);

test('toda ventana sale con la misma carcasa', async ({ page }) => {
  await abrirPagina(page);
  for (const [velo, x] of [['v1', '#x1'], ['v2', '#v2 [data-sq-x]']]) {
    await mostrar(page, velo);
    const caja = page.locator(`#${velo} .sq-dlg`);
    await expect(caja).toBeVisible();
    expect(await estilo(caja, 'borderTopLeftRadius')).toBe('32px');
    expect(await estilo(caja, 'backdropFilter')).toBe('none');
    expect(await estilo(caja, 'backgroundColor')).toBe('rgb(255, 255, 255)');
    await expect(page.locator(`#${velo} .sq-ico`)).toHaveCount(1);
    await expect(page.locator(`#${velo} .sq-tit`)).toHaveCount(1);
    await expect(page.locator(x)).toHaveClass(/sq-x/);
    const boton = page.locator(`#${velo} .sq-pie button`).first();
    expect(await estilo(boton, 'borderTopLeftRadius')).toBe('999px');
    expect((await boton.boundingBox()).height).toBe(44);
    await page.locator(x).click();
    await expect(caja).toBeHidden();
  }
});

test('en celular es una hoja desde abajo', async ({ page }) => {
  await abrirPagina(page, 390);
  await mostrar(page, 'v1');
  const c = await page.locator('#v1 .sq-dlg').boundingBox();
  expect(c.width).toBe(390);
  expect(Math.round(c.y + c.height)).toBe(800);
});

test('Escape y clic fuera cancelan; el foco no sale y regresa', async ({ page }) => {
  await abrirPagina(page);
  await page.locator('#abre').focus();
  await mostrar(page, 'v2');
  await expect(page.locator('#v2 .sq-dlg')).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#v2'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#v2')).toBeHidden();
  await expect(page.locator('#abre')).toBeFocused();
  await mostrar(page, 'v2');
  await page.mouse.click(5, 5);
  await expect(page.locator('#v2')).toBeHidden();
});

test('SqDialogo sustituye a confirm, prompt y alert', async ({ page }) => {
  await abrirPagina(page);
  await page.evaluate(() => { window.r = undefined; SqDialogo.confirmar({ titulo: 'Eliminar', mensaje: '¿Seguro?', tono: 'peligro', aceptar: 'Eliminar' }).then((v) => { window.r = v; }); });
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeFocused();   // al eliminar, el foco empieza en lo seguro
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => window.r)).toBe(false);
  await page.evaluate(() => { SqDialogo.pedir({ titulo: 'Año', valor: '2026' }).then((v) => { window.r = v; }); });
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.r)).toBe('2026');
  await page.evaluate(() => { SqDialogo.aviso('Listo').then((v) => { window.r = v; }); });
  await expect(page.locator('.sq-propio .sq-x')).toBeHidden();
  await page.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.locator('.sq-propio')).toHaveCount(0);
});

test('las ventanas dentro de Shadow DOM también entran', async ({ page }) => {
  await abrirPagina(page);
  await page.evaluate(() => {
    const h = document.body.appendChild(document.createElement('div'));
    const r = h.attachShadow({ mode: 'open' });
    r.innerHTML = '<style>.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}.card{width:400px}</style><div class="ov"><div class="card"><h2>Panel</h2><p>Texto</p><button>Cerrar</button></div></div>';
  });
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body.lastElementChild.shadowRoot.querySelector('.card')).borderTopLeftRadius)).toBe('32px');
});

test('cada página carga el sistema y ningún cuadro fijo queda fuera', async ({ page }) => {
  const velos = leer('dialogos.js').match(/const VELOS = \[([\s\S]*?)\]\.join/)[1];
  const selector = [...velos.matchAll(/'([^']+)'/g)].map((m) => m[1]).join(',');
  for (const p of PAGINAS) {
    const html = leer(p);
    expect(html, p).toContain('dialogos.css');
    expect(html, p).toContain('dialogos.js');
    await page.setContent(html.replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, ''));
    const fuera = await page.evaluate((sel) => [...document.querySelectorAll('[aria-modal="true"]')]
      .filter((d) => !d.closest(sel) && !d.closest('.cs-pantalla')     // las pantallas de carga no son cuadros
        && !d.closest('#profileDropdown, #topNotifDropdown, #archivosDropdown'))   // ni los menús de la cabecera del celular
      .map((d) => d.id || d.className), selector);
    expect(fuera, p).toEqual([]);
  }
});

test('no vuelven los cuadros nativos del navegador', () => {
  const nativos = /(^|[^\w.$])(window\.)?(confirm|alert|prompt)\(/;
  const malos = [];
  for (const f of fs.readdirSync(RAIZ).filter((n) => n.endsWith('.js') && !/assets|^build|^sw\.js|config|dev-server/.test(n))) {
    leer(f).split('\n').forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l) || /empieza con SIREVAQ1/.test(l)) return;   // el último corre dentro de CeNSIA, no en SIREVAQ
      if (nativos.test(l.replace(/\/\/.*$/, ''))) malos.push(`${f}:${i + 1}`);
    });
  }
  expect(malos).toEqual([]);
});
