// El clima de la cabecera no debe desaparecer cuando Open-Meteo agota su límite diario.
const { test, expect } = require('@playwright/test');

const MET = { properties: { timeseries: [{ time: '2026-12-09T23:00:00Z', data: {
  instant: { details: { air_temperature: 24.1, wind_speed: 2.6 } },
  next_1_hours: { summary: { symbol_code: 'partlycloudy_night' } } } }] } };

async function abrir(page, { openMeteo, met }) {
  const pedidos = { openMeteo: 0, met: 0 };
  await page.clock.setFixedTime(new Date('2026-12-09T23:10:00Z'));
  await page.route(/api\.open-meteo\.com/, (r) => { pedidos.openMeteo++; return r.fulfill(openMeteo); });
  await page.route(/api\.met\.no/, (r) => { pedidos.met++; return r.fulfill(met); });
  await page.route('**/clima_vacio.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>clima</title>' }));
  await page.goto('/clima_vacio.html');
  await page.addScriptTag({ path: 'clima_fuente.js' });
  return pedidos;
}
const agotado = { status: 429, json: { error: true } };

test('con el límite de Open-Meteo agotado usa MET Norway y no repite la consulta', async ({ page }) => {
  const pedidos = await abrir(page, { openMeteo: agotado, met: { json: MET } });
  const lecturas = await page.evaluate(async () => {
    const juntas = await Promise.all([window.SirevaqClimaFuente(), window.SirevaqClimaFuente()]);
    return [...juntas, await window.SirevaqClimaFuente()];
  });
  for (const c of lecturas) expect(c).toEqual({ temp: 24, code: 2, isDay: false, viento: 9 });
  expect(pedidos).toEqual({ openMeteo: 1, met: 1 });
});

test('si fallan las dos fuentes sirve la última lectura reciente; sin ninguna, nada inventado', async ({ page }) => {
  await abrir(page, { openMeteo: agotado, met: { status: 500, body: '' } });
  expect(await page.evaluate(() => window.SirevaqClimaFuente())).toBeNull();
  await page.evaluate(() => localStorage.setItem('sirevaq_clima', JSON.stringify({ t: Date.now() - 3600000, c: { temp: 18, code: 0, isDay: true, viento: 3 } })));
  expect(await page.evaluate(() => window.SirevaqClimaFuente())).toEqual({ temp: 18, code: 0, isDay: true, viento: 3 });
});
