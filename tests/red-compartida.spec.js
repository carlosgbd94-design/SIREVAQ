const { test, expect } = require('@playwright/test');
const path = require('path');

// red_compartida.js: lo que BIOVAC pide repetido a la base se contesta con la respuesta que ya llegó.
// Se prueba con un fetch de mentira que cuenta cuántas peticiones salen de verdad.

const BASE = 'https://x.supabase.co/rest/v1/';

async function preparar(page) {
  await page.setContent('<!doctype html><title>red</title>');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'red_compartida.js') });
  await page.evaluate((base) => {
    window.salidas = [];
    window.respuesta = () => ({ status: 200, body: '[]' });
    window.reloj = 1000;
    const real = async (url, init) => {
      window.salidas.push(((init && init.method) || 'GET') + ' ' + url.replace(base, ''));
      const r = window.respuesta(url);
      return new Response(r.body, { status: r.status });
    };
    const f = window.SirevaqRed.crear({ fetch: real, ahora: () => window.reloj });
    window.pedir = (ruta, init) => f(base + ruta, init || { method: 'GET', headers: { Authorization: 'Bearer a' } });
    window.rpc = (nombre, args, token) => f(base + 'rpc/' + nombre, {
      method: 'POST', body: JSON.stringify(args || {}), headers: { Authorization: 'Bearer ' + (token || 'a') }
    });
  }, BASE);
}
const salidas = (page) => page.evaluate(() => window.salidas.length);

test('la misma comparación pedida dos veces (o a la vez) sale una sola vez', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    const [a, b] = await Promise.all([rpc('sis06p_comparativo', { p: 1 }), rpc('sis06p_comparativo', { p: 1 })]);
    await a.text(); await b.text(); // cada quien puede leer su copia
    reloj += 5000;
    await (await rpc('sis06p_comparativo', { p: 1 })).text();
  });
  expect(await salidas(page)).toBe(1);
});

test('a los 15 segundos, con otros datos o con otra sesión se vuelve a preguntar', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await rpc('covid_cuadre_marcas', { p: 1 });
    await rpc('covid_cuadre_marcas', { p: 2 });
    await rpc('covid_cuadre_marcas', { p: 1 }, 'b');
    reloj += 15001;
    await rpc('covid_cuadre_marcas', { p: 1 });
  });
  expect(await salidas(page)).toBe(4);
});

test('cualquier guardado olvida las comparaciones; leer la hora o un get_ no', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await rpc('sis06p_comparativo');
    await rpc('hora_servidor');
    await rpc('get_server_today');
    await rpc('sis06p_comparativo');
  });
  expect(await salidas(page)).toBe(3);
  await page.evaluate(async () => {
    await pedir('biovac_renglones?id=eq.1', { method: 'PATCH', body: '{}', headers: {} });
    await rpc('sis06p_comparativo');
  });
  expect(await salidas(page)).toBe(5);
});

test('un catálogo fijo se pide una vez aunque se guarde en otra tabla', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await pedir('sis_biovac_mapa?select=*');
    await pedir('biovac_renglones?id=eq.1', { method: 'PATCH', body: '{}', headers: {} });
    reloj += 60000;
    await pedir('sis_biovac_mapa?select=*');
  });
  expect(await salidas(page)).toBe(2);
});

test('escribir en el catálogo lo olvida, y también caduca a los 10 minutos', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await pedir('sis_variables_mapeo?anio=eq.2026');
    await pedir('sis_variables_mapeo', { method: 'POST', body: '{}', headers: {} });
    await pedir('sis_variables_mapeo?anio=eq.2026');
    reloj += 10 * 60000 + 1;
    await pedir('sis_variables_mapeo?anio=eq.2026');
  });
  expect(await salidas(page)).toBe(4);
});

test('los datos que sí cambian se piden siempre', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await pedir('biovac_renglones?movimiento_id=eq.1');
    await pedir('biovac_renglones?movimiento_id=eq.1');
    await pedir('sis06p_capturas?clues=eq.X');
    await pedir('sis06p_capturas?clues=eq.X');
  });
  expect(await salidas(page)).toBe(4);
});

test('sincronizar el recibido solo olvida si de verdad cambió algo', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    respuesta = (url) => url.includes('sincronizar')
      ? { status: 200, body: '{"renglones_actualizados":0,"lotes_nuevos":0,"recibido_sin_respaldo_en_cero":0}' }
      : { status: 200, body: '[]' };
    await rpc('sis06p_comparativo');
    await rpc('biovac_sincronizar_recibido_unidad');
    await rpc('sis06p_comparativo');
  });
  expect(await salidas(page)).toBe(2);
  await page.evaluate(async () => {
    respuesta = () => ({ status: 200, body: '{"renglones_actualizados":2}' });
    await (await rpc('biovac_sincronizar_recibido_unidad')).json();
    await rpc('sis06p_comparativo');
  });
  expect(await salidas(page)).toBe(4);
});

test('un error no se recuerda', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    respuesta = () => ({ status: 500, body: '{}' });
    await rpc('sis06p_comparativo');
    await pedir('sis_biovac_mapa?select=*');
    respuesta = () => ({ status: 200, body: '[]' });
    await rpc('sis06p_comparativo');
    await pedir('sis_biovac_mapa?select=*');
  });
  expect(await salidas(page)).toBe(4);
});

test('olvidar() (aviso de tiempo real) obliga a preguntar de nuevo', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await rpc('sis06p_comparativo');
    SirevaqRed.olvidar();
    await rpc('sis06p_comparativo');
  });
  expect(await salidas(page)).toBe(2);
});

test('las páginas de BIOVAC crean su cliente con la red compartida', async () => {
  const fs = require('fs');
  const leer = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  for (const f of ['biovac_ui.js', 'biovac_jurisdiccion_ui.js']) {
    expect(leer(f), f).toContain('SirevaqRed.opciones()');
  }
  for (const f of ['biovac.html', 'biovac_jurisdiccion.html']) {
    expect(leer(f), f).toMatch(/red_compartida\.js\?v=\d+/);
  }
});

// Catálogos que sobreviven a recargar o volver a entrar (sessionStorage de la pestaña), por usuario.
const jwt = (sub) => 'x.' + Buffer.from(JSON.stringify({ sub })).toString('base64url') + '.y';

async function otraCarga(page, token) {
  // cada «carga de página» es una instancia nueva de la red, con el mismo almacén de la pestaña
  await page.evaluate(({ base, token }) => {
    window.hora = window.hora || 1000000;
    window.almacen = window.almacen || (() => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; }, claves: () => [...m.keys()] }; })();
    const real = async (url, init) => { window.salidas.push(url.replace(base, '')); return new Response('[{"a":1}]', { status: 200, headers: { 'content-range': '0-0/*' } }); };
    const f = window.SirevaqRed.crear({ fetch: real, ahora: () => window.reloj, almacen: window.almacen, hora: () => window.hora });
    window.pedir = (ruta, init) => f(base + ruta, init || { method: 'GET', headers: { Authorization: 'Bearer ' + token } });
  }, { base: BASE, token });
}

test('al volver a entrar, el catálogo sale de la pestaña y no de la base', async ({ page }) => {
  await preparar(page);
  await otraCarga(page, jwt('u1'));
  await page.evaluate(async () => { await (await pedir('biovac_bloques_catalogo?select=*')).json(); });
  await otraCarga(page, jwt('u1'));
  const r = await page.evaluate(async () => {
    const res = await pedir('biovac_bloques_catalogo?select=*');
    return { datos: await res.json(), rango: res.headers.get('content-range'), claves: almacen.claves().join(' ') };
  });
  expect(await salidas(page)).toBe(1);
  expect(r.datos).toEqual([{ a: 1 }]);
  expect(r.rango).toBe('0-0/*');
  expect(r.claves).not.toContain(jwt('u1'));
});

test('otro usuario, o pasados 10 minutos, sí se pregunta', async ({ page }) => {
  await preparar(page);
  await otraCarga(page, jwt('u1'));
  await page.evaluate(async () => { await (await pedir('sis_config?select=*')).text(); });
  await otraCarga(page, jwt('u2'));
  await page.evaluate(async () => { await (await pedir('sis_config?select=*')).text(); });
  await otraCarga(page, jwt('u1'));
  await page.evaluate(async () => { hora += 10 * 60000 + 1; await (await pedir('sis_config?select=*')).text(); });
  expect(await salidas(page)).toBe(3);
});

test('escribir en un catálogo borra también lo guardado en la pestaña', async ({ page }) => {
  await preparar(page);
  await otraCarga(page, jwt('u1'));
  await page.evaluate(async () => {
    await (await pedir('biovac_unidades?select=*')).text();
    await pedir('biovac_unidades?id=eq.1', { method: 'PATCH', body: '{}', headers: {} });
  });
  await otraCarga(page, jwt('u1'));
  await page.evaluate(async () => { await (await pedir('biovac_unidades?select=*')).text(); });
  expect(await salidas(page)).toBe(3);
});

test('las fechas de la ventana de envío no se vuelven a pedir de inmediato', async ({ page }) => {
  await preparar(page);
  await page.evaluate(async () => {
    await rpc('sis06p_ventana_envio', { p: 1 });
    await rpc('sis06p_ventana_envio', { p: 1 });
  });
  expect(await salidas(page)).toBe(1);
});
