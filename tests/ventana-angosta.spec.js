// index.html en una ventana angosta de escritorio (400 px): los teléfonos van a mobile.html, esto es zoom alto o media
// pantalla. Y «Mi unidad» siguiendo el cambio de claro/oscuro con el panel ya dibujado.
const { test, expect } = require('@playwright/test');

async function entrar(page, rol) {
  await page.route(/\.supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.setViewportSize({ width: 1200, height: 800 });   // en un equipo táctil, cargar angosto redirige a mobile.html
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.activateOpsTab === 'function' && typeof window.cargarDiagnosticoUnidad !== 'undefined', null, { timeout: 20000 });
  await page.evaluate((r) => {
    document.getElementById('loginWrapper')?.style.setProperty('display', 'none', 'important');
    USER = { rol: r, usuario: 'tester', nombre: 'Tester', clues: 'QTSSA012923', unidad: 'Satélite', municipio: 'QUERÉTARO', municipiosAllowed: ['*'] };
    AppState.rol = r;
    window.__diagnosticoUnidadInit = false;
    const col = document.getElementById('rightColumn'); col.classList.remove('hidden'); col.style.display = '';
  }, rol);
}

async function angosta(page, pestana) {
  await entrar(page, 'ADMIN');
  await page.setViewportSize({ width: 400, height: 800 });
  await page.evaluate((t) => {
    activateOpsTab(t);
    document.querySelectorAll('#filterSepararMuniContainer,#filterMunicipioContainer').forEach((e) => { e.style.display = ''; });
  }, pestana);
}

// Un control cabe en su píldora si su centro coincide con el de la caja y no se sale por los lados
const acomodo = (page, id) => page.evaluate((i) => {
  const e = document.getElementById(i), c = e.parentElement;
  const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(), ico = c.querySelector('.material-symbols-rounded');
  return {
    centrado: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) <= 1,
    dentro: a.left >= b.left - 1 && a.right <= b.right + 1,
    trasElIcono: !ico || a.left >= ico.getBoundingClientRect().right - 1,
    alto: Math.round(b.height)
  };
}, id);
const BIEN = { centrado: true, dentro: true, trasElIcono: true, alto: 36 };

test('Total de aplicaciones: el valor de cada filtro queda dentro de su campo y no encima del icono', async ({ page }) => {
  await angosta(page, 'CONCENTRADO');
  await expect(page.locator('#concFilterAnio')).toBeVisible();
  for (const id of ['concFilterAnio', 'concFilterMesIni', 'concFilterMesFin', 'concFilterMunicipio', 'concSearchUnidad']) {
    await expect.poll(() => acomodo(page, id), { message: id }).toEqual(BIEN);
  }
});

test('Métricas: la casilla «Separar por municipio» y su texto van juntos dentro de su píldora', async ({ page }) => {
  await angosta(page, 'HISTORY');
  await expect(page.locator('#histSepararMunicipio')).toBeVisible();
  await expect.poll(() => acomodo(page, 'histSepararMunicipio')).toMatchObject({ centrado: true, dentro: true, alto: 36 });
  const caja = await page.locator('#histSepararMunicipio').boundingBox();
  const texto = await page.locator('label[for="histSepararMunicipio"]').boundingBox();
  const pildora = await page.locator('#histSepararMunicipio').locator('..').boundingBox();
  expect(caja.width).toBeLessThanOrEqual(20);
  expect(texto.x).toBeGreaterThan(caja.x + caja.width);
  expect(texto.y + texto.height).toBeLessThanOrEqual(pildora.y + pildora.height + 1);
});

test('Indicadores RDA: usa el panel de tarjetas de siempre y nada se sale a lo ancho', async ({ page }) => {
  await angosta(page, 'RDA');
  await expect(page.locator('#rdaDashboardPanel')).toBeVisible();
  await expect(page.locator('#rdaMobileDashboard')).toHaveCount(0);
  await expect(page.locator('#rdaFilterEsquema')).toBeAttached();
  await expect.poll(() => page.evaluate(() => {
    const t = document.getElementById('rdaDashboardPanel').getBoundingClientRect();
    return [...document.querySelectorAll('#rdaFilterGroup *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > t.right + 1; }).map((e) => e.id || e.tagName);
  })).toEqual([]);
});

test('Mi unidad: al cambiar claro/oscuro con el panel ya dibujado, el panel cambia también', async ({ page }) => {
  await entrar(page, 'UNIDAD');
  await page.evaluate(() => document.getElementById('tabUNIDAD_MIUNIDAD').click());
  const host = page.locator('#panelMIUNIDAD #diagnosticoUnidadHost');
  await expect(host).toBeAttached({ timeout: 15000 });
  await expect(host).not.toHaveClass(/\bdark\b/);
  await page.evaluate(() => toggleTheme());
  await expect(host).toHaveClass(/\bdark\b/);
  await page.evaluate(() => toggleTheme());
  await expect(host).not.toHaveClass(/\bdark\b/);
});

test('Indicadores RDA: el alcance y el cierre del subtítulo no se aprietan ni se salen de su recuadro', async ({ page }) => {
  await angosta(page, 'RDA');
  await page.evaluate(() => {
    document.getElementById('rdaScopeLabel').textContent = 'Jurisdicción Sanitaria 1 (4 municipios)';
    document.getElementById('rdaCierreLabel').textContent = 'Esquema Básico (0-8 años) | Cierre: Noviembre';
  });
  await expect.poll(() => page.evaluate(() => {
    const a = document.getElementById('rdaScopeLabel').getBoundingClientRect();
    const c = document.getElementById('rdaCierreLabel'), b = c.getBoundingClientRect();
    return { textoDentro: c.scrollHeight <= c.clientHeight + 1, sinEncimarse: b.top >= a.bottom - 1 || b.left >= a.right - 1, ancho: b.width > 150 };
  })).toEqual({ textoDentro: true, sinEncimarse: true, ancho: true });
});
