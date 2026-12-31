// Resumen del año de la unidad (recap_anual.js): a quién le sale, qué muestra y cuándo deja de salir.
// Sobre la página real, con la base simulada.
const { test, expect } = require('@playwright/test');

// Sin la marca que apaga lo que se abre solo.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 1366, height: 700 } });

async function abrirPagina(page, { rol = 'UNIDAD', hoy = '2027-01-05T10:00:00', visto = false } = {}) {
  await page.clock.setSystemTime(new Date(hoy));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof getYearMedals === 'function' && window.supabase, null, { timeout: 20000 });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(({ rol, visto }) => {
    /* eslint-disable no-undef */
    const filas = [5, 6, 7, 8, 9, 10, 11, 12].map((m) => ({ mes: `2026-${String(m).padStart(2, '0')}`, clues: 'AAA', bio_semanas_ok: 4, cons_semanas_ok: 3, pedido_mensual: m !== 8, ebio: 4, econs: 4 }));
    window.supabase.rpc = async (n) => ({ data: n === 'get_year_medal_inputs_rpc' ? filas : {}, error: null });
    window.supabase.from = (t) => {
      const data = t === 'influenza_capturas' ? [{ valores: { r12: 10, r13: 5 } }] : t === 'covid_capturas' ? [{ valores: { PFIZER: { c4: 4 }, MODERNA: { c1: 3 } } }] : [];
      const q = { maybeSingle: async () => ({ data: { unidad: 'Unidad de prueba' }, error: null }), then: (r) => r({ data, error: null }) };
      for (const k of ['select', 'eq', 'order', 'in', 'gte', 'lte', 'limit', 'neq', 'range', 'single', 'ilike', 'or', 'not', 'is', 'lt', 'gt', 'filter']) q[k] = () => q;
      return q;
    };
    window.supabase.auth.getSession = async () => ({ data: { session: { user: { user_metadata: visto ? { guias: { recap2026: '1' } } : {} } } }, error: null });
    window.__vistos = [];
    window.VistoUsuario.una = async (clave) => { window.__vistos.push(clave); return true; };
    TOKEN = 'tok';
    USER = { usuario: 'prueba', rol, clues: 'AAA', municipio: 'Querétaro' };
    document.getElementById('loginWrapper').style.display = 'none';
    for (const id of ['rightColumn', 'welcomeBlock', 'bCumplimiento', 'mainHeader']) {
      const n = document.getElementById(id);
      if (n) { n.classList.remove('hidden', 'hide'); n.style.display = ''; }
    }
  }, { rol, visto });
  await page.waitForTimeout(2500);
}

const pildora = (page) => page.locator('#hmIsla .isla-abre[aria-label^="Tu 2026"]');

test('UNIDAD: la píldora abre el resumen, centrado y horizontal, y al llegar al final queda visto', async ({ page }) => {
  await abrirPagina(page);
  await pildora(page).click();
  const caja = page.locator('.recap-caja');
  await expect(caja).toContainText('¡Gracias,');
  await page.waitForTimeout(900);
  const r = await caja.boundingBox();
  expect(r.width).toBeGreaterThan(r.height);
  expect(Math.abs(r.x - (1366 - r.x - r.width))).toBeLessThan(12);

  const textos = [];
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(1900);
    textos.push(await page.locator('.recap-escena').innerText());
  }
  const todo = textos.join('\n');
  expect(todo).toContain('6 pedidos mensuales'); // de junio a diciembre, menos agosto; mayo no cuenta
  expect(todo).toMatch(/15\s+dosis de influenza/);
  expect(todo).toMatch(/7\s+dosis contra COVID-19/);
  expect(await page.evaluate(() => window.__vistos)).toContain('recap2026');

  await page.locator('.recap-fin').click();
  await expect(page.locator('#recapVelo')).toHaveCount(0);
});

for (const [caso, opciones] of [
  ['perfil que no es de unidad', { rol: 'MUNICIPAL' }],
  ['ya lo vio', { visto: true }],
  ['pasado el 31 de enero', { hoy: '2027-02-01T10:00:00' }],
]) {
  test(`no sale: ${caso}`, async ({ page }) => {
    await abrirPagina(page, opciones);
    await expect(pildora(page)).toHaveCount(0);
    await expect(page.locator('#recapVelo')).toHaveCount(0);
  });
}
