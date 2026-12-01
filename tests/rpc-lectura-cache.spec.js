// Capa de fetch de main.js (_bootDedupeFetch): las RPC de lectura costosas (sis06p_comparativo, etc.) con los
// mismos parametros comparten UNA sola peticion al servidor y se reutilizan 15 s; cualquier escritura vacia
// la cache (al empezar y al terminar) y los errores no se guardan. Existe porque el 1-dic-2026 el cierre de mes
// agoto la memoria de la instancia Micro con decenas de unidades pidiendo lo mismo a la vez.
// Se extrae el bloque de main.js y se evalua con un fetch simulado.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8').split('\r\n').join('\n');
const inicio = src.indexOf('const _BOOT_DEDUPE_MS');
const fin = src.indexOf('window.supabase = window.supabase.createClient(SUPABASE_URL');
const bloque = src.slice(inicio, fin);

const URL_COMP = 'https://x.supabase.co/rest/v1/rpc/sis06p_comparativo';

async function montar(page) {
  await page.goto('/__blank_rpc');
  await page.evaluate((code) => {
    window.__n = 0;
    window.__falla = false;
    window.fetch = (url, init) => {
      window.__n++;
      const ok = !window.__falla;
      return new Promise((r) => setTimeout(() => r(new Response(JSON.stringify([{ n: window.__n }]), { status: ok ? 200 : 500, headers: { 'content-type': 'application/json' } })), 30));
    };
    // eslint-disable-next-line no-eval
    (0, eval)('(function(){' + code + '\nwindow.__f = _bootDedupeFetch; })();');
  }, bloque);
}

const llamar = (page, url, body) => page.evaluate(async ({ url, body }) => {
  const r = await window.__f(url, { method: 'POST', headers: { Authorization: 'Bearer a' }, body });
  return { status: r.status, json: await r.json(), n: window.__n };
}, { url, body });

test.beforeEach(async ({ page }) => {
  await page.route('**/__blank_rpc', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }));
});

test('peticiones identicas y simultaneas hacen UNA sola llamada al servidor', async ({ page }) => {
  await montar(page);
  const r = await page.evaluate(async (url) => {
    const b = JSON.stringify({ p_mes: 11, p_anio: 2026, p_clues: 'A' });
    const res = await Promise.all([1, 2, 3, 4, 5].map(() => window.__f(url, { method: 'POST', headers: { Authorization: 'Bearer a' }, body: b }).then((x) => x.json())));
    return { n: window.__n, iguales: new Set(res.map((x) => JSON.stringify(x))).size };
  }, URL_COMP);
  expect(r.n).toBe(1);
  expect(r.iguales).toBe(1);
});

test('parametros o usuario distintos NO comparten respuesta', async ({ page }) => {
  await montar(page);
  await llamar(page, URL_COMP, JSON.stringify({ p_clues: 'A' }));
  const r = await llamar(page, URL_COMP, JSON.stringify({ p_clues: 'B' }));
  expect(r.n).toBe(2);
  const otro = await page.evaluate(async (url) => {
    await window.__f(url, { method: 'POST', headers: { Authorization: 'Bearer OTRO' }, body: JSON.stringify({ p_clues: 'A' }) });
    return window.__n;
  }, URL_COMP);
  expect(otro).toBe(3);
});

test('se reutiliza al repetir y una ESCRITURA la invalida (no se ve dato anterior)', async ({ page }) => {
  await montar(page);
  const b = JSON.stringify({ p_clues: 'A' });
  await llamar(page, URL_COMP, b);
  expect((await llamar(page, URL_COMP, b)).n).toBe(1);
  await page.evaluate(() => window.__f('https://x.supabase.co/rest/v1/biovac_renglones?id=eq.1', { method: 'PATCH', body: '{}' }));
  const r = await llamar(page, URL_COMP, b);
  expect(r.n).toBe(3); // 1 lectura + 1 PATCH + 1 lectura nueva
  await page.evaluate(() => window.__f('https://x.supabase.co/rest/v1/rpc/sis06p_enviar_para_validacion', { method: 'POST', body: '{}' }));
  expect((await llamar(page, URL_COMP, b)).n).toBe(5);
});

test('los errores no se guardan: el siguiente intento vuelve al servidor', async ({ page }) => {
  await montar(page);
  const b = JSON.stringify({ p_clues: 'A' });
  await page.evaluate(() => { window.__falla = true; });
  expect((await llamar(page, URL_COMP, b)).status).toBe(500);
  await page.evaluate(() => { window.__falla = false; });
  const r = await llamar(page, URL_COMP, b);
  expect(r.status).toBe(200);
  expect(r.n).toBe(2);
});

test('las RPC que no estan en la lista (escrituras) nunca se guardan', async ({ page }) => {
  await montar(page);
  const url = 'https://x.supabase.co/rest/v1/rpc/sis06p_enviar_para_validacion';
  await llamar(page, url, '{}');
  expect((await llamar(page, url, '{}')).n).toBe(2);
});
