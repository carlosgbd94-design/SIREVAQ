// ZONAS POR COLONIA: datos estáticos (JSON válidos y completos), panel «Zonas» por rol y página zonas.html
// (permisos, guardado en la tabla zonas_colonias y botón de volver) con una base simulada.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test.setTimeout(60000);
const RAIZ = path.join(__dirname, '..');
const leerJson = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets', 'zonas', f), 'utf8'));
const PEDRO = 'QTSSA001863';   // Pedro Escobedo: 159 colonias del ERO y 1 comunidad

// Base simulada: perfiles, unidades y zonas_colonias, con registro de escrituras.
const FAKE_SUPABASE = `(function(){
  const perfil = window.__perfil, filas = (window.__filas || []).slice(), unidades = window.__unidades || [];
  window.__w = [];
  function q(tabla){
    const st = { f: {}, op: 'select', filas: null, ids: null };
    const api = {
      select(){ return api; }, order(){ return api; }, limit(){ return api; }, range(){ return api; },
      eq(k, v){ st.f[k] = v; return api; },
      in(k, v){ st.in = [k, v]; return api; },
      upsert(rows){ st.op = 'upsert'; st.filas = rows; return api; },
      delete(){ st.op = 'delete'; return api; },
      maybeSingle(){ return Promise.resolve({ data: tabla === 'perfiles' ? perfil : null, error: null }); },
      then(res, rej){
        if (tabla === 'escuelas_ajustes') {
          window.__aj = window.__aj || [];
          let o = { data: [], error: null };
          if (st.op === 'upsert') { window.__w.push(['aj-upsert', [].concat(st.filas)]); [].concat(st.filas).forEach(r => { const i = window.__aj.findIndex(x => x.clave === r.clave); const f = Object.assign({ updated_at: '2026-12-14T10:00:00Z' }, r); if (i >= 0) window.__aj[i] = f; else window.__aj.push(f); }); }
          else if (st.op === 'delete') { window.__w.push(['aj-delete', st.f.clave]); window.__aj = window.__aj.filter(x => x.clave !== st.f.clave); }
          else o = { data: window.__aj.filter(r => !st.f.clues || r.clues === st.f.clues), error: null };
          return Promise.resolve(o).then(res, rej);
        }
        let out;
        if (st.op === 'upsert') { window.__w.push(['upsert', st.filas]); st.filas.forEach(r => { const i = filas.findIndex(x => x.id === r.id); if (i >= 0) filas[i] = Object.assign(filas[i], r); else filas.push(r); }); out = { data: null, error: null }; }
        else if (st.op === 'delete') { window.__w.push(['delete', st.in && st.in[1]]); (st.in ? st.in[1] : []).forEach(id => { const i = filas.findIndex(x => x.id === id); if (i >= 0) filas.splice(i, 1); }); out = { data: null, error: null }; }
        else if (tabla === 'unidades') { out = { data: unidades.filter(u => !st.in || st.in[1].includes(u.clues)), error: null }; }
        else if (tabla === 'zonas_colonias') { out = { data: filas.filter(r => !st.f.clues || r.clues === st.f.clues), error: null }; }
        else out = { data: [], error: null };
        return Promise.resolve(out).then(res, rej);
      },
    };
    return api;
  }
  window.__db = { auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } } }) }, from: q };
  window.supabase = { createClient: () => window.__db };
})();`;

async function prepararPagina(page, perfil, { filas = [], unidades = [] } = {}) {
  await page.route('**/vendor/supabase-js-2.117.2.js', (route) => route.fulfill({ contentType: 'application/javascript', body: FAKE_SUPABASE }));
  await page.addInitScript((d) => { window.__perfil = d.perfil; window.__filas = d.filas; window.__unidades = d.unidades; }, { perfil, filas, unidades });
}
const PERFIL = (rol, extra) => ({ id: 'u1', usuario: 'prueba', rol, activo: 'SI', clues: null, municipio: null, municipio_asignado: null, municipios_allowed: null, ...extra });

test.describe('datos estáticos', () => {
  test('los JSON son válidos (sin NaN) y consistentes entre sí', () => {
    const resumen = leerJson('resumen.json'), ero = leerJson('ero.json'), dib = leerJson('dibujo.json');
    const claves = Object.keys(resumen);
    expect(claves.length).toBe(68);
    const enDibujo = new Set(dib.unidades.map((u) => u.clues));
    for (const cl of claves) {
      expect(enDibujo.has(cl), cl).toBe(true);
      expect(ero.unidades[cl], cl).toBeTruthy();
      expect(resumen[cl].k.length).toBe(ero.unidades[cl].colonias.length);
      expect(resumen[cl].c.length).toBe(ero.unidades[cl].filas.length);
      for (const [n, est] of resumen[cl].k) { expect(n).toBeTruthy(); expect(['b', 'a', 'p', 'n']).toContain(est); }
    }
    const total = claves.reduce((a, c) => a + resumen[c].k.length, 0);
    expect(total).toBe(972);
  });

  test('el caso de Pedro Escobedo coincide con lo que se explicó a la unidad', () => {
    const r = leerJson('resumen.json')[PEDRO];
    expect(r.u).toBe('Pedro Escobedo');
    expect(r.k.length).toBe(159);
    expect(r.c.filter((x) => x[2] !== 'U').length).toBe(1);
  });
});

test.describe('panel «Zonas» en SIREVAQ', () => {
  async function abrir(page, usuario, opciones = {}) {
    await page.goto('/zonas.css');
    await page.evaluate(() => { document.body.innerHTML = '<div id="host"></div>'; });
    await page.evaluate((d) => { window.__filas = d.filas; window.__unidades = d.unidades; window.__perfil = null; }, { filas: opciones.filas || [], unidades: opciones.unidades || [] });
    await page.evaluate(FAKE_SUPABASE);
    await page.addScriptTag({ path: path.join(RAIZ, 'zonas_panel.js') });
    await page.evaluate((u) => {
      window.__toasts = [];
      window.ZonasPanel.init({ getClient: () => window.supabase.createClient(), getUser: () => u, toast: (m, k) => window.__toasts.push([m, k]) });
      window.ZonasPanel.mount(document.getElementById('host'));
    }, usuario);
  }
  const dentro = (page, sel) => page.locator('#host').locator(sel);

  test('UNIDAD ve directo su ficha, sin lista de otras unidades, con lo ya delimitado', async ({ page }) => {
    const fila = { clues: PEDRO, nombre: '2 de Abril', ero: '2 de Abril', ok: false, src: 'denue' };
    await abrir(page, { rol: 'UNIDAD', clues: PEDRO }, { filas: [fila] });
    await expect(dentro(page, 'h2')).toHaveText('Pedro Escobedo');
    await expect(dentro(page, '.back')).toHaveCount(0);
    await expect(dentro(page, '.tile >> nth=1')).toContainText('159');          // colonias del ERO
    await expect(dentro(page, '.tile >> nth=2 >> b')).toHaveText('0');           // listas (el borrador sin confirmar no cuenta)
    await expect(dentro(page, '.item:has-text("2 de Abril") .chip')).toContainText('Revisar borrador');
    await expect(dentro(page, 'button >> text=Abrir mapa y marcar colonias')).toBeVisible();
  });

  test('confirmada cuenta como confirmada y por delimitar baja', async ({ page }) => {
    const fila = { clues: PEDRO, nombre: '2 de Abril', ero: '2 de Abril', ok: true, src: 'denue' };
    await abrir(page, { rol: 'UNIDAD', clues: PEDRO }, { filas: [fila] });
    await expect(dentro(page, '.item:has-text("2 de Abril") .chip')).toHaveText('Lista');
    await expect(dentro(page, '.bar')).toHaveAttribute('aria-label', '1% de las colonias listas');
  });

  test('MUNICIPAL ve solo las unidades de su municipio y puede abrir una ficha y volver', async ({ page }) => {
    const resumen = leerJson('resumen.json');
    const marques = Object.keys(resumen).filter((c) => resumen[c].m === 'Marques');
    const unidades = Object.keys(resumen).map((c) => ({ clues: c, municipio: resumen[c].m.toUpperCase() }));
    await abrir(page, { rol: 'MUNICIPAL', municipio_asignado: 'MARQUES' }, { unidades });
    await expect(dentro(page, '.lista .row:not(.cab2)')).toHaveCount(marques.length);
    await dentro(page, '.lista .row:not(.cab2) >> nth=0').click();
    await expect(dentro(page, '.back')).toBeVisible();
    await dentro(page, '.back button').click();
    await expect(dentro(page, '.lista .row:not(.cab2)')).toHaveCount(marques.length);
  });

  test('VISUALIZADOR ve todas las unidades y el botón dice «Ver el mapa»', async ({ page }) => {
    await abrir(page, { rol: 'VISUALIZADOR_JURISDICCIONAL' });
    await expect(dentro(page, '.lista .row:not(.cab2)')).toHaveCount(68);
    await expect(dentro(page, 'button >> text=Ver el mapa')).toBeVisible();
    const resumen = leerJson('resumen.json');
    const conPedro = Object.values(resumen).filter((r) => r.u.toLowerCase().includes('pedro')).length;
    await dentro(page, 'input[type=search]').fill('pedro');
    await expect(dentro(page, '.lista .row:not(.cab2)')).toHaveCount(conPedro);
  });
});

test.describe('página zonas.html', () => {
  test('UNIDAD: solo su unidad; revisa un borrador, lo confirma y lo quita; ve qué hacer con una por dibujar', async ({ page }) => {
    await prepararPagina(page, PERFIL('UNIDAD', { clues: PEDRO }));
    await page.goto('/zonas.html?u=QTSSA012923');   // intenta abrir otra unidad: se ignora
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('#uni option')).toHaveCount(1);
    await expect(page.locator('#uni')).toBeDisabled();
    await expect(page.locator('#uni')).toHaveValue(PEDRO);
    await expect(page.locator('#rolTag')).toHaveText('Unidad');
    await expect(page.locator('#volver')).toHaveAttribute('href', 'index.html?zonas=1');
    await expect(page.locator('#accion h3')).toHaveText('Elige una colonia');
    await expect(page.locator('#gP')).toContainText('de 159 colonias listas');
    // borrador: se revisa y se confirma
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await expect(page.locator('#accion h3')).toContainText('Revisa');
    await page.locator('[data-act=conf]').click();
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(1);
    const w = await page.evaluate(() => window.__w[0]);
    expect(w[0]).toBe('upsert');
    expect(w[1][0].clues).toBe(PEDRO);
    expect(w[1][0].src).toBe('denue');
    expect(w[1][0].ok).toBe(true);
    expect(w[1][0].geom.rings.length).toBeGreaterThan(0);
    await expect(page.locator('#sync')).toHaveText('Guardado en SIREVAQ');
    await expect(page.locator('#accion h3')).toContainText('está lista');
    await expect(page.locator('#gP')).toContainText('1 de 159');
    await expect(page.locator('#modo [data-act=ajustar]')).toBeVisible();   // una sola parte: se ajusta sin recargar
    // la quita
    await page.locator('[data-act=quitar]').click();
    await page.locator('#dlg .btn.peligro').click();
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(2);
    expect(await page.evaluate(() => window.__w[1][0])).toBe('delete');
    // una por dibujar: se explica y se puede empezar y cancelar
    await page.locator('.filtro[data-f=dib]').click();
    await page.locator('.fila >> nth=0').click();
    await expect(page.locator('#accion h3')).toContainText('Dibuja');
    await page.locator('[data-act=dib]').click();
    await expect(page.locator('#accion h3')).toContainText('Dibujando');
    await page.locator('[data-act=cancelar]').click();
    await expect(page.locator('#accion h3')).toContainText('Dibuja');
  });

  test('VISUALIZADOR: ve todas las unidades pero no puede dibujar, confirmar ni borrar', async ({ page }) => {
    await prepararPagina(page, PERFIL('VISUALIZADOR_JURISDICCIONAL'));
    await page.goto('/zonas.html?u=' + PEDRO);
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('#uni option')).toHaveCount(68);
    await expect(page.locator('#rolTag')).toContainText('solo consulta');
    await expect(page.locator('body')).toHaveClass(/ro/);
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await expect(page.locator('#accion h3')).toContainText('Revisa');
    await expect(page.locator('[data-act]')).toHaveCount(0);
    await expect(page.locator('.leaflet-draw')).toHaveCount(0);
    expect(await page.evaluate(() => window.__w.length)).toBe(0);
  });

  const abrirUnidad = async (page, filas) => {
    await prepararPagina(page, PERFIL('UNIDAD', { clues: PEDRO }), { filas });
    await page.goto('/zonas.html?u=' + PEDRO);
    await expect(page.locator('#app')).toBeVisible();
  };
  const fila = (page, nombre) => page.locator('.fila', { has: page.locator('.nom', { hasText: new RegExp('^' + nombre) }) }).first();
  const clicsMapa = async (page, puntos) => {
    await page.waitForTimeout(900);   // termina el desplazamiento y el zoom
    // el panel flota sobre el mapa: los puntos se reparten en la parte libre (a la derecha del panel, bajo la barra y sobre la de acciones)
    const c = await page.locator('#map').boundingBox();
    const x0 = await page.evaluate(() => { const l = document.querySelector('.side').getBoundingClientRect(); return innerWidth > 980 ? l.right + 30 : 0; });
    const ax = x0 + 20, aw = c.width - ax - 100, ay = c.y + 150, ah = c.height - 150 - 150;
    for (const [fx, fy] of puntos) { await page.mouse.click(ax + aw * fx, ay + ah * fy); await page.waitForTimeout(250); }
  };

  test('nombres parecidos son colonias distintas y se avisa cuando comparten borrador', async ({ page }) => {
    await abrirUnidad(page, [{ clues: PEDRO, id: 'x1', nombre: 'La Cruz', ero: 'La Cruz', ok: true, src: 'denue', geom: { rings: [[[20.59, -100.39], [20.592, -100.39], [20.592, -100.388]]] } }]);
    await page.locator('#buscar').fill('la cruz');
    await expect(fila(page, 'La Cruz').locator('.est')).toHaveText('Lista');
    await expect(fila(page, 'Barrio La Cruz').locator('.est')).not.toHaveText('Lista');
    await expect(page.locator('#gP')).toContainText('1 de 159');
    await fila(page, 'Barrio La Cruz').click();
    await expect(page.locator('#modo small')).toContainText('mismo contorno');
  });

  test('confirmar de golpe no incluye los borradores repetidos y pide confirmación en la propia página', async ({ page }) => {
    await abrirUnidad(page, []);
    const texto = await page.locator('[data-act=todos]').textContent();
    const n = Number(texto.match(/\d+/)[0]);
    expect(n).toBeLessThan(124);   // 124 borradores, menos los que comparten contorno
    await page.locator('[data-act=todos]').click();
    await page.locator('#dlg button[value=no]').click();
    expect(await page.evaluate(() => window.__w.length)).toBe(0);
    await page.locator('[data-act=todos]').click();
    await page.locator('#dlg button[value=si]').click();
    await expect(page.locator('#sync')).toHaveText('Guardado en SIREVAQ');
    expect(await page.evaluate(() => window.__w[0][1].length)).toBe(n);
  });

  test('dibujar con «Terminar», ajustar el contorno y quitar un punto', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    await abrirUnidad(page, []);
    await page.locator('.filtro[data-f=dib]').click();
    await page.locator('.fila >> nth=0').click();
    const nombre = (await page.locator('.fila.on .nom').textContent()).trim();
    await page.locator('[data-act=dib]').click();
    await clicsMapa(page, [[0.3, 0.25], [0.7, 0.25]]);
    await page.locator('[data-act=terminar]').click();
    await expect(page.locator('#sync')).toContainText('tres puntos');
    await clicsMapa(page, [[0.7, 0.5], [0.4, 0.55]]);
    await page.locator('[data-act=deshacer]').click();
    await page.locator('[data-act=terminar]').click();
    await expect(page.locator('#accion h3')).toContainText('está lista');
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(1);
    const guardada = await page.evaluate(() => window.__w[0][1][0]);
    expect(guardada.ero).toBe(nombre);
    expect(guardada.geom.rings[0].length).toBe(3);
    await page.locator('[data-act=ajustar]').click();
    await expect(page.locator('#modo .kick')).toHaveText('Modo ajuste');
    await expect(page.locator('.leaflet-editing-icon').first()).toBeVisible();
    await page.waitForTimeout(1400);   // termina el vuelo del mapa hacia la colonia
    const p = await page.locator('.leaflet-editing-icon').first().boundingBox();
    await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2);
    await page.mouse.down();
    await page.mouse.move(p.x - 30, p.y - 20, { steps: 8 });
    await page.mouse.up();
    await page.locator('[data-act=guardarAjuste]').click();
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(2);
    expect(await page.evaluate(() => window.__w[1][1][0].geom.rings[0])).not.toEqual(guardada.geom.rings[0]);
    await expect(page.locator('.leaflet-editing-icon')).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test('lo que se marca mientras se está guardando también llega a la base', async ({ page }) => {
    await abrirUnidad(page, []);
    await page.evaluate(() => {   // la primera subida tarda
      const orig = window.__db.from.bind(window.__db); let primera = true;
      window.__db.from = (t) => {
        const q = orig(t); const up = q.upsert;
        q.upsert = (rows) => {
          const r = up(rows);
          if (primera) { primera = false; const then = r.then; r.then = (a, b) => new Promise((ok) => setTimeout(ok, 1500)).then(() => then.call(r, a, b)); }
          return r;
        };
        return q;
      };
    });
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await page.locator('[data-act=conf]').click();
    await page.waitForTimeout(900);   // la primera subida va en camino
    await page.locator('#modo [data-act=sig]').click();
    await page.locator('#modo [data-act=conf]').click();
    await expect(page.locator('#sync')).toHaveText('Guardado en SIREVAQ', { timeout: 8000 });
    const subidas = await page.evaluate(() => window.__w.flatMap((w) => w[1].map((r) => r.ero)));
    expect(new Set(subidas).size).toBe(2);
  });

  test('diseño «mapa primero»: el mapa ocupa toda la pantalla, el panel flota y se pliega; en teléfono es una hoja que sube y baja', async ({ page }) => {
    await abrirUnidad(page, []);
    const vp = page.viewportSize();
    const mapa = await page.locator('#map').boundingBox();
    expect(Math.round(mapa.width)).toBe(vp.width);
    expect(Math.round(mapa.height)).toBe(vp.height);
    const panel = page.locator('.side');
    await expect(panel).toBeVisible();
    expect((await panel.boundingBox()).width).toBeLessThan(vp.width / 2);
    await page.locator('.panel-tog').click();
    await expect(panel).toBeHidden();
    await expect(page.locator('.panel-tog')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('.panel-tog').click();
    await expect(panel).toBeVisible();
    // teléfono: la hoja asoma abajo y el asa la sube
    await page.setViewportSize({ width: 390, height: 780 });
    await page.waitForTimeout(600);
    await expect(page.locator('.side')).toHaveAttribute('data-hoja', 'asoma');
    const y0 = (await page.locator('.side').boundingBox()).y;
    await page.locator('.asa').click();
    await expect(page.locator('.side')).toHaveAttribute('data-hoja', 'media');
    await expect.poll(async () => (await page.locator('.side').boundingBox()).y).toBeLessThan(y0 - 100);
  });

  test('en teléfono, al elegir una colonia se ven el mapa y sus botones, sin desborde', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await abrirUnidad(page, []);
    await page.locator('.asa').click();   // la hoja asoma abajo: se sube para ver la lista
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await expect(page.locator('#modo [data-act=conf]')).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  // ---- herramientas del mapa (zonas_herramientas.js)
  const CUADRO = [[20.59, -100.39], [20.592, -100.39], [20.592, -100.388], [20.59, -100.388]];
  const colonia = (id, nombre, ring) => ({ clues: PEDRO, id, nombre, ero: nombre, ok: true, geom: { rings: [ring] } });

  test('herramientas: la barra del mapa busca coordenadas, mide, cambia de fondo y abre pantalla completa', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    await abrirUnidad(page, []);
    await expect(page.locator('#herr .hb')).toHaveCount(5);
    // buscar por coordenadas (sin red)
    await page.locator('[data-h=buscar]').click();
    await page.locator('#buscaQ').fill('20.5925, -100.3900');
    await page.locator('#buscaGo').click();
    await expect.poll(() => page.evaluate(() => +map.getCenter().lat.toFixed(4))).toBe(20.5925);
    await page.locator('#buscaQ').fill('10.0, -50.0');
    await page.locator('#buscaGo').click();
    await expect(page.locator('#buscaRes')).toContainText('fuera de Querétaro');
    // medir: 0.009° de latitud ≈ 1 km
    await page.locator('[data-h=medir]').click();
    await expect(page.locator('#medidaTxt')).toContainText('empezar a medir');
    await page.evaluate(() => { const c = map.getCenter(); map.fire('click', { latlng: L.latLng(c.lat, c.lng) }); map.fire('click', { latlng: L.latLng(c.lat + 0.009, c.lng) }); });
    await expect(page.locator('#medidaTxt')).toHaveText('Distancia: 1.00 km');
    await page.locator('[data-h=medirUndo]').click();
    await expect(page.locator('#medidaTxt')).toContainText('siguiente punto');
    await page.locator('[data-h=medirX]').click();
    await expect(page.locator('#medida')).toBeHidden();
    // capas: satélite, anillos, zona más cercana, AGEB por viviendas
    await page.locator('[data-cr=sat]').click();
    await expect(page.locator('.mapwrap')).toHaveClass(/sat/);
    await page.locator('[data-cr=ani]').click();
    await expect(page.locator('.anillo-et span')).toHaveText(['500 m', '1.00 km', '2.00 km', '5.00 km']);
    await page.locator('[data-h=capas]').click();
    await page.locator('#hVor').check();
    await page.locator('#hAgeb').check();
    await expect(page.locator('#vAgeb')).toBeChecked();
    await expect(page.locator('#escalaAgeb')).toBeVisible();
    // pantalla completa y Escape
    await page.locator('[data-h=pantalla]').click();
    await expect(page.locator('.mapcard')).toHaveClass(/pant/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.mapcard')).not.toHaveClass(/pant/);
    expect(errores).toEqual([]);
  });

  test('herramientas: la capa de escuelas y guarderías del DENUE muestra las que están a 5 km', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    await abrirUnidad(page, []);
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toContainText('a 5 km');
    await expect(page.locator('#leyEsc')).toContainText('DENUE-INEGI');
    const n = await page.locator('#leyEsc b').innerText();
    expect(parseInt(n, 10)).toBeGreaterThan(5);
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toBeHidden();
    expect(errores).toEqual([]);
  });

  test('panel: botones de capas a la vista (escuelas, centros vecinos) y guía plegada con su botón', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    await abrirUnidad(page, []);
    await expect(page.locator('#queEs')).toBeHidden();
    await page.locator('#ayudaBtn').click();
    await expect(page.locator('#queEs')).toBeVisible();
    await page.locator('[data-cr=vec]').click();
    await expect(page.locator('[data-cr=vec]')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('.et-vec').count()).toBeGreaterThan(3);
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toContainText('a 5 km');
    await page.locator('[data-cr=sat]').click();
    await expect(page.locator('.mapwrap')).toHaveClass(/sat/);
    await page.locator('[data-cr=vec]').click();
    await expect(page.locator('.et-vec')).toHaveCount(0);
    await expect(page.locator('#anilloTxt')).toHaveText(/%$/);
    expect(errores).toEqual([]);
  });

  test('con la capa de escuelas encendida, un clic real sobre una colonia la sigue eligiendo y un clic sobre una escuela abre su ficha', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    await abrirUnidad(page, []);
    // punto de pantalla DENTRO de un contorno de borrador, lejos de cualquier botón del mapa
    const punto = await page.evaluate(() => {
      const r = document.querySelector('#map').getBoundingClientRect();
      const lays = Object.values(layerDe).filter((l) => l.getBounds && l._parts && l._containsPoint);
      for (const l of lays) {
        const b = l.getBounds(), a = map.latLngToContainerPoint(b.getNorthWest()), c = map.latLngToContainerPoint(b.getSouthEast());
        for (let x = Math.max(a.x, 90); x < Math.min(c.x, r.width - 110); x += 3) for (let y = Math.max(a.y, 70); y < Math.min(c.y, r.height - 70); y += 3) if (l._containsPoint(map.containerPointToLayerPoint(L.point(x, y)))) return { x: r.left + x, y: r.top + y };
      }
      return null;
    });
    expect(punto).not.toBeNull();
    await page.mouse.click(punto.x, punto.y);
    await expect(page.locator('#accion h3')).not.toHaveText('Elige una colonia');   // línea base: sin la capa
    await page.evaluate(() => { elegir(null); fitUnit(); });
    await page.waitForTimeout(1200);
    await expect(page.locator('#accion h3')).toHaveText('Elige una colonia');
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toContainText('a 5 km');
    await page.waitForTimeout(1800);   // deja terminar el ajuste de vista al encender la capa
    const p2 = await page.evaluate(() => {
      const r = document.querySelector('#map').getBoundingClientRect();
      const lays = Object.values(layerDe).filter((l) => l.getBounds && l._parts && l._containsPoint);
      const puntos = [...document.querySelectorAll('#map path.leaflet-interactive')].map((e) => e.getBoundingClientRect());
      for (const l of lays) {
        const b = l.getBounds(), a = map.latLngToContainerPoint(b.getNorthWest()), c = map.latLngToContainerPoint(b.getSouthEast());
        for (let x = Math.max(a.x, 90); x < Math.min(c.x, r.width - 110); x += 3) for (let y = Math.max(a.y, 70); y < Math.min(c.y, r.height - 70); y += 3) {
          if (![[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([dx, dy]) => l._containsPoint(map.containerPointToLayerPoint(L.point(x + dx, y + dy))))) continue;   // bien adentro, no en el borde
          const px = r.left + x, py = r.top + y;
          if (puntos.some((q) => px > q.left - 6 && px < q.right + 6 && py > q.top - 6 && py < q.bottom + 6)) continue;   // sin escuela encima
          const el = document.elementFromPoint(px, py);
          if (!el || el.tagName !== 'CANVAS' || !el.parentElement.className.includes('overlay')) continue;   // debe quedar a la vista, no bajo la leyenda ni los botones
          return { x: px, y: py };
        }
      }
      return null;
    });
    expect(p2).not.toBeNull();
    await page.mouse.click(p2.x, p2.y);
    await expect(page.locator('#accion h3')).not.toHaveText('Elige una colonia');   // con la capa encendida también
    // clic real sobre el punto de una escuela
    await page.evaluate(() => elegir(null));
    const esc = await page.evaluate(() => {
      const r = document.querySelector('#map').getBoundingClientRect();
      const e = [...document.querySelectorAll('#map path.leaflet-interactive')].filter((p) => { const b = p.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === p; }).map((p) => p.getBoundingClientRect()).find((b) => b.left > r.left + 90 && b.right < r.right - 110 && b.top > r.top + 80 && b.bottom < r.bottom - 80 && b.width < 20);
      return e ? { x: e.left + e.width / 2, y: e.top + e.height / 2 } : null;
    });
    expect(esc).not.toBeNull();
    await page.mouse.click(esc.x, esc.y);
    await expect(page.locator('.leaflet-popup .pe h4')).toBeVisible();
    await expect(page.locator('.leaflet-popup .pe')).toContainText('Dirección');
    await expect(page.locator('.leaflet-popup .pe')).not.toContainText('Personal ocupado');   // solo importan los alumnos
    // la leyenda es un interruptor por tipo: ocultar uno quita sus puntos y «Mostrar todas» los regresa
    const puntos = () => page.locator('#map .leaflet-paneEsc-pane path.leaflet-interactive').count();
    const todos = await puntos();
    await page.locator('.leaflet-popup-close-button').click();
    const tipo = page.locator('#leyEsc .le-t').first();
    await tipo.click();
    await expect(page.locator('#leyEsc .le-t.off')).toHaveCount(1);
    expect(await puntos()).toBeLessThan(todos);
    await page.locator('#leyEsc .le-todas').click();
    await expect(page.locator('#leyEsc .le-t.off')).toHaveCount(0);
    expect(await puntos()).toBe(todos);
    expect(errores).toEqual([]);
  });

  test('herramientas: la ficha de una colonia con borrador da superficie, distancia, viviendas y niños', async ({ page }) => {
    await abrirUnidad(page, []);
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    const ficha = page.locator('#accion .ficha');
    await expect(ficha).toContainText('Superficie');
    await expect(ficha).toContainText('Distancia a tu unidad');
    await expect(ficha).toContainText('Viviendas (censo)');
    await expect(ficha).toContainText('Niños de 0 a 2 años');
    await expect(page.locator('[data-herr=importar]')).toBeVisible();
  });

  test('herramientas: «Revisión de tu trabajo» avisa de contornos encimados o lejanos', async ({ page }) => {
    await abrirUnidad(page, [colonia('a1', 'Colonia A', CUADRO), colonia('a2', 'Colonia B', CUADRO),
      colonia('a3', 'Colonia C', [[20.95, -100.1], [20.952, -100.1], [20.952, -100.098]])]);
    const rev = page.locator('#revCard');
    await expect(rev).toBeVisible();
    await expect(rev).toContainText('se encima');
    await expect(rev).toContainText('«Colonia C» queda a');
    await rev.locator('[data-sel]').first().click();
    await expect(page.locator('#modo')).toBeVisible();   // «Ver» elige la colonia con el problema
    await page.locator('#modo [data-cerrar]').click();
  });

  test('herramientas: sin contornos listos no hay revisión; con uno sano dice «Sin observaciones»', async ({ page }) => {
    await abrirUnidad(page, []);
    await expect(page.locator('#revCard')).toBeHidden();
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await page.locator('[data-act=conf]').click();
    await expect(page.locator('#revCard')).toBeVisible();
    await expect(page.locator('#revCard h3')).toHaveText(/Sin observaciones|Revisa/);
  });

  test('herramientas: importar un contorno GeoJSON lo guarda como colonia lista; fuera de Querétaro se rechaza', async ({ page }) => {
    await abrirUnidad(page, []);
    await page.locator('.filtro[data-f=dib]').click();
    await page.locator('.fila >> nth=0').click();
    const nombre = (await page.locator('.fila.on .nom').textContent()).trim();
    const poly = (pts) => Buffer.from(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [pts.concat([pts[0]])] } }] }));
    // fuera de Querétaro
    await expect(page.locator('#archContorno')).toBeAttached();
    await page.waitForTimeout(600);   // el panel de la colonia termina de dibujarse; si se redibuja justo después de elegir el archivo, el evento se pierde
    await page.setInputFiles('#archContorno', { name: 'lejos.geojson', mimeType: 'application/json', buffer: poly([[-99.1, 19.4], [-99.1, 19.41], [-99.09, 19.41]]) });
    await expect(page.locator('#sync')).toContainText('fuera de Querétaro');
    expect(await page.evaluate(() => window.__w.length)).toBe(0);
    // válido (lng, lat)
    await page.setInputFiles('#archContorno', { name: 'bien.geojson', mimeType: 'application/json', buffer: poly([[-100.39, 20.59], [-100.39, 20.592], [-100.388, 20.592], [-100.388, 20.59]]) });
    await expect(page.locator('#dlg')).toContainText(`«${nombre}»`);
    await page.locator('#dlg button[value=si]').click();
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(1);
    const fila = await page.evaluate(() => window.__w[0][1][0]);
    expect(fila.ero).toBe(nombre);
    expect(fila.ok).toBe(true);
    expect(fila.src).toBeNull();
    expect(fila.geom.rings[0].length).toBe(4);
    expect(fila.geom.rings[0][0]).toEqual([20.59, -100.39]);   // se guarda como [lat, lng]
    await expect(page.locator('#accion h3')).toContainText('está lista');
  });

  test('herramientas: importar un KML con un polígono', async ({ page }) => {
    await abrirUnidad(page, []);
    await page.locator('.filtro[data-f=dib]').click();
    await page.locator('.fila >> nth=0').click();
    const kml = '<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>-100.39,20.59,0 -100.39,20.592,0 -100.388,20.592,0 -100.39,20.59,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>';
    await expect(page.locator('#archContorno')).toBeAttached();
    await page.waitForTimeout(600);   // el panel de la colonia termina de dibujarse; si se redibuja justo después de elegir el archivo, el evento se pierde
    await page.setInputFiles('#archContorno', { name: 'c.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) });
    await page.locator('#dlg button[value=si]').click();
    await expect.poll(() => page.evaluate(() => window.__w.length)).toBe(1);
    expect(await page.evaluate(() => window.__w[0][1][0].geom.rings[0].length)).toBe(3);
  });

  test('herramientas: el perfil de consulta puede medir y ver la ficha, pero no importar ni quitar', async ({ page }) => {
    await prepararPagina(page, PERFIL('VISUALIZADOR_JURISDICCIONAL'));
    await page.goto('/zonas.html?u=' + PEDRO);
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('#herr .hb')).toHaveCount(5);
    await expect(page.locator('#clr')).toBeHidden();
    await page.locator('.filtro[data-f=conf]').click();
    await page.locator('.fila >> nth=0').click();
    await expect(page.locator('#accion .ficha')).toContainText('Superficie');
    await expect(page.locator('[data-herr=importar]')).toHaveCount(0);
    await expect(page.locator('#archContorno')).toHaveCount(0);
    expect(await page.evaluate(() => window.__w.length)).toBe(0);
  });

  test('herramientas: en teléfono la barra y los paneles no desbordan', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await abrirUnidad(page, []);
    await page.locator('[data-h=capas]').click();
    const caja = await page.locator('#popCapas').boundingBox();
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(390);
    await page.locator('[data-h=buscar]').click();
    await expect(page.locator('#popCapas')).toBeHidden();
    const b = await page.locator('#busca').boundingBox();
    expect(b.x + b.width).toBeLessThanOrEqual(390);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('sin sesión regresa a SIREVAQ', async ({ page }) => {
    await page.route('**/vendor/supabase-js-2.117.2.js', (route) => route.fulfill({ contentType: 'application/javascript',
      body: 'window.supabase={createClient:()=>({auth:{getSession:()=>Promise.resolve({data:{session:null}})}})};' }));
    await page.goto('/zonas.html');
    await expect(page).toHaveURL(/index\.html/);
  });
  test('escuelas.json: niñas y niños suman el total de alumnos y preescolar/primaria traen desglose', async ({ page }) => {
    const r = await page.request.get('/assets/zonas/escuelas.json');
    const j = await r.json();
    const con = j.d.filter((x) => x[12] != null);
    expect(con.length).toBeGreaterThan(500);
    expect(con.every((x) => x[12] + x[13] === x[10])).toBe(true);
    const porGrado = j.d.filter((x) => x[14]);
    expect(porGrado.length).toBeGreaterThan(500);
    expect(porGrado.every((x) => x[14].length === [3, 6, 3][x[2]] && x[14].reduce((t, g) => t + g[0], 0) === x[12] && x[14].reduce((t, g) => t + g[1], 0) === x[13])).toBe(true);   // cada grado cuadra con el total
    for (const t of [0, 1]) {   // Preescolar y Primaria
      const n = j.d.filter((x) => x[2] === t && x[10] != null), c = n.filter((x) => x[12] != null);
      expect(c.length / n.length).toBeGreaterThan(0.95);
    }
  });

  test('escuelas que comparten domicilio: un solo punto con el número y una lista que se despliega', async ({ page }) => {
    const r = await (await page.request.get('/assets/zonas/escuelas.json')).json();
    const g = new Map();
    r.d.forEach((x) => { const k = x[0].toFixed(5) + ',' + x[1].toFixed(5); g.set(k, (g.get(k) || 0) + 1); });
    const apiladas = [...g.values()].filter((n) => n > 1);
    expect(apiladas.length).toBeGreaterThan(20);   // existen domicilios con varias escuelas (p. ej. Hidalgo 48, Centro)
    expect(r.d.some((x) => /MAT JOSEFA ORTIZ DE DOMINGUEZ/.test(x[4]))).toBe(true);
  });

  test('la unidad corrige niñas y niños de una escuela: se guarda, se refleja en la ficha y se puede volver al dato de la SEP', async ({ page }) => {
    const errores = []; page.on('pageerror', (e) => errores.push(e.message));
    page.on('dialog', (d) => d.accept());
    await abrirUnidad(page, []);
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toContainText('a 5 km');
    await page.waitForTimeout(1500);
    const clave = await page.evaluate(() => {
      let f = null;
      H_ESC: for (const l of Object.values(map._layers)) {
        if (l._claves && l._claves.length === 1 && l.getPopup && l.getPopup() && map.getBounds().contains(l.getLatLng()) && /6\.º/.test(l.getPopup().getContent())) { f = l; break H_ESC; }
      }
      map.setView(f.getLatLng(), 16, { animate: false });
      f.openPopup();
      return f._claves[0];
    });
    await expect(page.locator('.leaflet-popup .pe-grados')).toBeVisible();
    await page.locator('.leaflet-popup [data-esc-edit]').click();
    const campos = page.locator('.leaflet-popup .pe-form input');
    await expect(campos).toHaveCount(12);
    await campos.nth(0).fill('7x');           // las letras se descartan
    await expect(campos.nth(0)).toHaveValue('7');
    await campos.nth(1).fill('5');
    await expect(page.locator('.leaflet-popup [data-tm]')).not.toHaveText('0');
    await page.locator('.leaflet-popup .pe-form [type=submit]').click();
    await expect.poll(() => page.evaluate(() => (window.__w || []).filter((w) => w[0] === 'aj-upsert').length)).toBe(1);
    const fila = await page.evaluate(() => window.__w.find((w) => w[0] === 'aj-upsert')[1][0]);
    expect(fila.clave).toBe(clave);
    expect(fila.clues).toBe(PEDRO);
    expect(fila.grados.length).toBe(6);
    expect(fila.grados[0]).toEqual([5, 7]);   // [niños, niñas]
    expect(fila.sep && fila.sep.t).toBeGreaterThan(0);   // queda el dato de la SEP original
    await expect(page.locator('.leaflet-popup .pe-aj')).toContainText('Corregido por la unidad');
    // «Volver al dato de la SEP»
    await page.locator('.leaflet-popup [data-esc-edit]').click();
    await page.locator('.leaflet-popup [data-esc-reset]').click();
    await page.getByRole('button', { name: 'Quitar corrección' }).click();
    await expect.poll(() => page.evaluate(() => (window.__w || []).some((w) => w[0] === 'aj-delete'))).toBe(true);
    await expect(page.locator('.leaflet-popup .pe-aj')).toHaveCount(0);
    expect(errores).toEqual([]);
  });
  test('el perfil de solo consulta no ve el botón para corregir alumnos', async ({ page }) => {
    await prepararPagina(page, PERFIL('VISUALIZADOR_JURISDICCIONAL'));
    await page.goto('/zonas.html?u=' + PEDRO);
    await expect(page.locator('#app')).toBeVisible();
    await page.locator('[data-cr=esc]').click();
    await expect(page.locator('#leyEsc')).toContainText('a 5 km');
    await page.waitForTimeout(1500);
    const hay = await page.evaluate(() => Object.values(map._layers).some((l) => l._claves && l.getPopup && l.getPopup() && /data-esc-edit/.test(l.getPopup().getContent())));
    expect(hay).toBe(false);
  });

});
