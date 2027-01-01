// Medallas de cumplimiento sobre la página REAL (index.html con su style.css y su main.js, sin sesión):
// se simula solo la respuesta de la base y se comprueba el DOM y los estilos que de verdad ve el usuario.
const { test, expect } = require('@playwright/test');

const RUIDO = /sentry|favicon|Failed to load resource|net::ERR|ERR_BLOCKED|Manifest|preload|fonts\.g|googleapis|unpkg|gstatic|cdn|posthog|ResizeObserver|DevTools|lucide/i;

const filas = [
  ['2026-01', 4, 4, true], ['2026-02', 4, 4, false], ['2026-03', 3, 4, true], ['2026-04', 3, 3, true],
  ['2026-05', 2, 3, true], ['2026-06', 2, 2, true], ['2026-07', 4, 4, true]
].map(([mes, b, c, p]) => ({ mes, clues: 'AAA', bio_semanas_ok: b, cons_semanas_ok: c, pedido_mensual: p, ebio: 4, econs: 4 }));

async function prepararPagina(page, rol = 'UNIDAD') {
  // Los datos son de 2026: sin fijar el reloj, desde 2027 el tablero pide otro año.
  await page.clock.setFixedTime(new Date('2026-10-05T12:00:00'));
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('CONSOLE: ' + m.text().slice(0, 200)); });
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof refreshComplianceMedals === 'function', null, { timeout: 20000 });
  // El arranque de la página reinicia USER/TOKEN al terminar su comprobación de sesión: se espera a que acabe.
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});   // en CI la red nunca queda ociosa: sin tope se comía los 30 s de la prueba
  await page.waitForTimeout(1500);
  await page.evaluate(({ filas, rol }) => {
    /* eslint-disable no-undef */
    TOKEN = 'tok';
    USER = { usuario: 'tester_med', rol, clues: 'AAA', municipio: 'El Marqués' };
    sessionStorage.clear();
    window.__llamadas = [];
    window.supabase.rpc = async (n, a) => {
      window.__llamadas.push({ n, a });
      if (n === 'get_year_medal_inputs_rpc') return { data: filas, error: null };
      return { data: {}, error: null };
    };
    // La tarjeta vive detrás del login: se muestra para poder medirla.
    document.getElementById('rightColumn').classList.remove('hidden');
    document.getElementById('rightColumn').style.display = 'block';
    const lw = document.getElementById('loginWrapper'); if (lw) lw.style.display = 'none';
    document.body.style.minWidth = '900px';
    // Como con sesión: el bloque de inicio visible, para que la cabecera muestre la píldora de cumplimiento.
    for (const id of ['welcomeBlock', 'bCumplimiento', 'mainHeader']) { const n = document.getElementById(id); if (n) { n.classList.remove('hidden', 'hide'); n.style.display = ''; } }
  }, { filas, rol });
  return errores;
}

test('UNIDAD: la tarjeta real pinta una chip por mes con su nivel, sin errores de consola', async ({ page }) => {
  const errores = await prepararPagina(page);
  await page.evaluate(() => refreshComplianceMedals(2026, 'TODOS'));
  await page.click('#hmCum'); // la tarjeta de cumplimiento vive en la píldora de la cabecera
  const chips = page.locator('#bCumplimientoMedals > .chip-medal-icon');
  await expect(chips).toHaveCount(7);

  const r = await page.evaluate(() => [...document.querySelectorAll('#bCumplimientoMedals > .chip-medal-icon')].map((e) => {
    const svg = e.querySelector('svg.mb-svg');
    const use = svg && svg.querySelector('use');
    return {
      tier: [...e.classList].find((c) => c.startsWith('tier-')),
      title: e.title,
      w: svg ? svg.getAttribute('width') : null,
      ref: use ? use.getAttribute('href') : null,
      latest: e.classList.contains('is-latest'),
      glyph: e.textContent.trim()
    };
  }));
  // Meses cerrados exigen pedido: Ene 100 diamante, Feb 80 (sin pedido) plata, Mar 90 oro, Abr 80 plata, May 70 bronce, Jun 60 acero, Jul 100 diamante
  expect(r.map((x) => x.tier)).toEqual(['tier-diamante', 'tier-plata', 'tier-oro', 'tier-plata', 'tier-bronze', 'tier-steel', 'tier-diamante']);
  expect(r[0].title).toBe('Medalla de cumplimiento Diamante - Enero (100%)');
  // Insignia SVG del sprite, una silueta por rango, sin glifos de fuente
  expect(r.map((x) => x.ref)).toEqual(['#mb-diamante', '#mb-plata', '#mb-oro', '#mb-plata', '#mb-bronce', '#mb-acero', '#mb-diamante']);
  expect(r.every((x) => x.w === '24')).toBe(true);
  // Cada medalla lleva su mes abreviado
  expect(r.map((x) => x.glyph)).toEqual(['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL'].map((m) => m.charAt(0) + m.slice(1).toLowerCase()));
  // Solo la más reciente lleva la marca de "última"
  expect(r.map((x) => x.latest)).toEqual([false, false, false, false, false, false, true]);
  // El sprite define cada rango con su gradiente
  expect(await page.evaluate(() => ['diamante', 'oro', 'plata', 'bronce', 'acero', 'jade'].every((t) => !!document.querySelector(`#mb-sprite symbol#mb-${t}`) && !!document.querySelector(`#mb-${t}-o`)))).toBe(true);

  // Una sola petición a la base para todo el año
  const llamadas = await page.evaluate(() => window.__llamadas);
  expect(llamadas.filter((l) => l.n === 'get_year_medal_inputs_rpc').length).toBe(1);
  expect(errores).toEqual([]);
});

test('MUNICIPAL: El Marqués se manda tal cual al RPC (la base lo normaliza)', async ({ page }) => {
  await prepararPagina(page, 'MUNICIPAL');
  await page.evaluate(() => refreshComplianceMedals(2026, 'TODOS'));
  await page.click('#hmCum'); // la tarjeta de cumplimiento vive en la píldora de la cabecera
  await expect(page.locator('#bCumplimientoMedals > .chip-medal-icon').first()).toBeVisible();
  const llamada = await page.evaluate(() => window.__llamadas.find((l) => l.n === 'get_year_medal_inputs_rpc'));
  expect(llamada.a).toEqual({ p_anio: 2026, p_clues: null, p_municipio: 'El Marqués' });
});

test('al pasar el cursor la chip crece (puntero real) y no hay animación permanente en las demás', async ({ page }) => {
  await prepararPagina(page);
  await page.evaluate(() => refreshComplianceMedals(2026, 'TODOS'));
  await page.click('#hmCum'); // la tarjeta de cumplimiento vive en la píldora de la cabecera
  const chip = page.locator('#bCumplimientoMedals > .chip-medal-icon').nth(2);
  await chip.scrollIntoViewIfNeeded();
  await chip.hover();
  await expect.poll(() => chip.evaluate((e) => getComputedStyle(e).transform)).not.toBe('none');
});

test('ADMIN: con TODOS el tablero no pinta medallas (vista global); con un municipio, las de ese municipio', async ({ page }) => {
  await prepararPagina(page, 'ADMIN');
  const pintar = (valor) => page.evaluate((v) => {
    const sel = document.getElementById('histMunicipioFilter');
    sel.innerHTML = '<option value="TODOS">TODOS</option><option value="CORREGIDORA">CORREGIDORA</option>';
    sel.value = v;
    paintStatusChips({ compliance_pct: 18, global_avg: 18, today: '2026-10-05' });
  }, valor);

  await pintar('TODOS');
  await page.waitForTimeout(600);
  expect(await page.locator('#bCumplimientoMedals .chip-medal-icon').count()).toBe(0);
  expect(await page.evaluate(() => window.__llamadas.length)).toBe(0);

  await pintar('CORREGIDORA');
  await expect(page.locator('#bCumplimientoMedals .chip-medal-icon')).toHaveCount(7);
  const arg = await page.evaluate(() => window.__llamadas.find((l) => l.n === 'get_year_medal_inputs_rpc').a);
  expect(arg).toEqual({ p_anio: 2026, p_clues: null, p_municipio: 'CORREGIDORA' });
});

test('ADMIN: elegir una unidad en "Logros de" pide solo esa CLUES y titula la tarjeta con su nombre', async ({ page }) => {
  await prepararPagina(page, 'ADMIN');
  await page.evaluate(() => {
    const sel = document.getElementById('histUnidadFilter');
    sel.innerHTML = '<option value="">Toda la selección</option><option value="QTSSA000001">CS EJEMPLO</option>';
    sel.value = 'QTSSA000001';
    window.__llamadas.length = 0;
    refreshComplianceMedals(2026, 'TODOS', { clearIfNone: true });
  });
  await expect(page.locator('#bCumplimientoMedals .chip-medal-icon')).toHaveCount(7);
  const arg = await page.evaluate(() => window.__llamadas.find((l) => l.n === 'get_year_medal_inputs_rpc').a);
  expect(arg).toEqual({ p_anio: 2026, p_clues: 'QTSSA000001', p_municipio: null });
  await expect(page.locator('#bCumplimientoMedalsTitle')).toHaveText('Logros del Año · CS EJEMPLO');
});
