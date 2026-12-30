// «Mi unidad» vive dentro de index.html como una sección más de la botonera (Captura · Indicadores · Zonas · Mi unidad),
// ya no en la tarjeta de perfil ni en una página aparte; sus acciones salen en la píldora inferior.
const { test, expect } = require('@playwright/test');

async function entrar(page, rol) {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.activateOpsTab === 'function' && typeof window.cargarDiagnosticoUnidad !== 'undefined', null, { timeout: 20000 });
  await page.evaluate((r) => {
    const login = document.getElementById('loginWrapper'); if (login) login.style.display = 'none';
    USER = { rol: r, usuario: 'tester', nombre: 'Tester', clues: 'QTSSA012923', unidad: 'Satélite', municipio: 'QUERÉTARO', municipiosAllowed: ['*'] };
    AppState.rol = r;
    window.__diagnosticoUnidadInit = false;
    const col = document.getElementById('rightColumn'); col.classList.remove('hidden'); col.style.display = '';   // lo que hace la sesión real al entrar
  }, rol);
}

const abierto = (page) => page.evaluate(() => {
  const p = document.getElementById('panelMIUNIDAD');
  const h = p && p.querySelector('#diagnosticoUnidadHost');
  const s = h && h.shadowRoot;
  return {
    visible: !!p && getComputedStyle(p).display !== 'none',
    host: !!h, panel: !!h && h.classList.contains('en-panel'),
    sinVolver: !!s && !s.querySelector('.volver'), sinCerrar: !!s && !s.querySelector('.x'),
    ventana: !!s && getComputedStyle(s.querySelector('.ov')).position
  };
});

test.describe('Mi unidad como panel de la página principal', () => {
  test.use({ viewport: { width: 1360, height: 900 } });

  test('el perfil ya no trae «Mi unidad» y el panel y su pestaña existen en la página', async ({ page }) => {
    await entrar(page, 'UNIDAD');
    expect(await page.locator('#profileDiagSection, #btnProfileDiagnostico').count()).toBe(0);
    expect(await page.locator('#tabUNIDAD_MIUNIDAD').count()).toBe(1);
    expect(await page.locator('#tabOPS_MIUNIDAD').count()).toBe(1);
    expect(await page.locator('#panelMIUNIDAD').count()).toBe(1);
  });

  for (const [rol, pestana] of [['UNIDAD', 'tabUNIDAD_MIUNIDAD'], ['MUNICIPAL', 'tabOPS_MIUNIDAD']]) {
    test(`${rol}: al elegir la pestaña se dibuja dentro de la página, sin ventana ni botón de volver`, async ({ page }) => {
      await entrar(page, rol);
      await page.evaluate((p) => { document.getElementById(p).click(); }, pestana);
      await expect.poll(async () => (await abierto(page)).host, { timeout: 15000 }).toBe(true);
      const r = await abierto(page);
      expect(r).toMatchObject({ visible: true, panel: true, sinVolver: true, sinCerrar: true, ventana: 'static' });
    });
  }

  test('openDiagnosticoUnidad (botones «Ver mi plan de trabajo», etc.) abre la sección en la misma página', async ({ page }) => {
    await entrar(page, 'UNIDAD');
    await page.evaluate(() => window.openDiagnosticoUnidad());
    await expect.poll(async () => (await abierto(page)).host, { timeout: 15000 }).toBe(true);
    expect(page.url()).toContain('index.html');
  });

  test('sus botones (guardar, imprimir… y Actualizar/Descargar Excel de Red de frío) salen en la píldora inferior', async ({ page }) => {
    await entrar(page, 'UNIDAD');
    await page.evaluate(() => document.getElementById('tabUNIDAD_MIUNIDAD').click());
    await expect.poll(async () => (await abierto(page)).host, { timeout: 15000 }).toBe(true);
    // botones como los dibujan los módulos: uno de la barra propia y dos de Red de frío (shadow root anidado)
    await page.evaluate(() => {
      const raiz = document.querySelector('#panelMIUNIDAD #diagnosticoUnidadHost').shadowRoot;
      const b = document.createElement('button'); b.className = 'dock-btn pdb'; b.type = 'button';
      b.innerHTML = '<span class="material-symbols-rounded">print</span><span class="hoja-nombre">Imprimir plan</span>';
      raiz.querySelector('.dock').append(b); raiz.querySelector('.dock').style.display = '';
      const f = document.createElement('div'); f.setAttribute('data-frio', '');
      const h = document.createElement('div'); f.append(h); raiz.querySelector('.shell').append(f);
      const sr = h.attachShadow({ mode: 'open' });
      sr.innerHTML = '<div class="cab"><div class="tools"><button class="btn sec" type="button" id="rfAct"><span class="material-symbols-rounded">refresh</span>Actualizar</button><button class="btn sec" type="button" id="rfXls"><span class="material-symbols-rounded">download</span>Descargar Excel de la unidad</button></div></div>';
      window.__clics = []; sr.getElementById('rfAct').onclick = () => window.__clics.push('act'); sr.getElementById('rfXls').onclick = () => window.__clics.push('xls');
    });
    await page.waitForTimeout(1500);
    const pildora = page.locator('#ndAcciones');
    await expect(pildora.locator('button[aria-label^="Actualizar"]:visible')).toHaveCount(1, { timeout: 8000 });
    await expect(pildora.locator('button[aria-label^="Descargar"]:visible')).toHaveCount(1);
    await pildora.locator('button[aria-label^="Descargar"]:visible').click();
    expect(await page.evaluate(() => window.__clics)).toEqual(['xls']);
  });
});
