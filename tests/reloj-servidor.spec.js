// reloj_servidor.js: los bloqueos de captura se calculan con la hora del servidor aunque la del equipo esté mal.
const { test, expect } = require('@playwright/test');

const SERVIDOR = Date.parse('2026-12-16T18:00:00Z');

async function preparar(page, { equipo, falla = false }) {
  await page.clock.setFixedTime(new Date(equipo));
  await page.addInitScript(() => { window.__SIREVAQ_RELOJ_PRUEBA = true; });
  await page.route('**/rest/v1/rpc/hora_servidor', (r) =>
    falla ? r.abort() : r.fulfill({ json: SERVIDOR, headers: { 'Access-Control-Allow-Origin': '*' } }));
  await page.route('**/reloj-prueba.html', (r) => r.fulfill({
    contentType: 'text/html',
    body: '<!DOCTYPE html><script src="/reloj_servidor.js"></script>',
  }));
  await page.goto('/reloj-prueba.html');
}
const dia = (page) => page.evaluate(() => new Date().toISOString().slice(0, 10)).catch(() => 'recargando');

for (const [caso, equipo] of [
  ['atrasado once meses', '2026-01-05T18:00:00Z'],
  ['adelantado un mes', '2027-01-20T18:00:00Z'],
  ['adelantado un solo día', '2026-12-17T18:00:00Z'],
]) {
  test(`equipo ${caso}: manda la fecha del servidor`, async ({ page }) => {
    await preparar(page, { equipo });
    await expect.poll(() => dia(page)).toBe('2026-12-16');
  });
}

test('equipo con la hora bien: no se corrige nada', async ({ page }) => {
  await preparar(page, { equipo: '2026-12-16T18:00:20Z' });
  await page.waitForFunction(() => window.SirevaqReloj && window.SirevaqReloj.verificado());
  expect(await page.evaluate(() => window.SirevaqReloj.desfase())).toBe(0);
});

test('sin conexión con la base se usa la última diferencia conocida', async ({ page }) => {
  const equipo = Date.parse('2026-01-05T18:00:00Z');
  await page.addInitScript((d) => { localStorage.setItem('sirevaq_desfase_reloj', String(d)); }, SERVIDOR - equipo);
  await preparar(page, { equipo, falla: true });
  expect(await dia(page)).toBe('2026-12-16');
});

test('una fecha escrita a mano no se altera', async ({ page }) => {
  // Con otro día la página se recarga una vez: hay que esperar la ya recargada, o la recarga interrumpe la lectura.
  await page.addInitScript(() => {
    window.__cargas = Number(sessionStorage.getItem('cargas') || 0) + 1;
    sessionStorage.setItem('cargas', String(window.__cargas));
  });
  await preparar(page, { equipo: '2026-01-05T18:00:00Z' });
  await page.waitForFunction(() => window.__cargas === 2 && window.SirevaqReloj && window.SirevaqReloj.verificado());
  expect(await dia(page)).toBe('2026-12-16');
  expect(await page.evaluate(() => [
    new Date('2026-03-04T12:00:00Z').toISOString(), new Date(2026, 2, 4) instanceof Date,
  ])).toEqual(['2026-03-04T12:00:00.000Z', true]);
});

for (const pagina of ['index', 'mobile', 'biovac', 'biovac_jurisdiccion', 'biovac_print', 'requisiciones', 'mi-unidad', 'zonas', 'reset']) {
  test(`${pagina}.html carga el reloj antes que cualquier otro script`, async () => {
    const html = require('fs').readFileSync(`${__dirname}/../${pagina}.html`, 'utf8');
    expect(html.match(/<script\b[^>]*>/i)[0]).toContain('reloj_servidor.js');
  });
}
