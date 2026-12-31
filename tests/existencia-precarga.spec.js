// La existencia precargada de la semana anterior no se pierde al guardar consumibles antes que ella (San Pedro Huimilpan,
// 26-nov y 3-dic-2026: el refresco tras guardar vaciaba la tabla). index.html real, Supabase simulado en la red.
const { test, expect } = require('@playwright/test');

const CLUES = 'QTSSA001040';
const det = (biologico, lote, cantidad) => ({ clues: CLUES, fecha: '2026-11-26', biologico, lote, cantidad, caducidad: '2027-12-31', fecha_recepcion: '2026-10-06', tipo: 'REQUISICION', capturado_por: 'ANA' });

async function preparar(page) {
  const db = {
    existencia_detalle: [det('HEXAVALENTE', 'HX1', 41), det('BCG', 'BCG1', 5)],
    biologicos_existencia: [{ clues: CLUES, fecha: '2026-11-26', capturado_por: 'ANA' }],
    consumibles: []
  };
  await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  await page.route(/\.supabase\.co\//, (route) => {
    const url = new URL(route.request().url());
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (!url.pathname.startsWith('/rest/v1/')) return json({});
    const tabla = url.pathname.replace('/rest/v1/', '');
    if (route.request().method() === 'POST' && db[tabla]) { db[tabla].push(JSON.parse(route.request().postData())); return json([]); }
    let filas = db[tabla] || [];
    for (const [col, v] of url.searchParams.entries()) {
      const [op, val] = [v.slice(0, v.indexOf('.')), v.slice(v.indexOf('.') + 1)];
      if (op === 'eq') filas = filas.filter((r) => String(r[col]) === val);
      if (op === 'lt') filas = filas.filter((r) => String(r[col]) < val);
    }
    if ((route.request().headers().accept || '').includes('vnd.pgrst.object')) return json(filas[0] || null);
    return json(filas);
  });
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof reloadTodayState === 'function', null, { timeout: 20000 });
  await page.evaluate(async (clues) => {
    USER = { rol: 'UNIDAD', usuario: 'ana', nombre: 'Ana', clues, unidad: 'SAN PEDRO HUIMILPAN', municipio: 'HUIMILPAN' };
    window.USER = USER;
    TOKEN = 'token-prueba';
    await reloadTodayState(true);
  }, CLUES);
}

const cantidades = (page) => page.locator('#srCaptureTbody .sr-cantidad-input').evaluateAll((els) => els.map((e) => e.value));
// La escritura pasa por el cliente real: así se vacía el deduplicado de lecturas del arranque, como en producción.
const guardoConsumibles = (page) => page.evaluate(async (clues) => {
  await window.supabase.from('consumibles').insert({ clues, fecha: '2026-12-03', capturado_por: 'ANA', srp_dosis: 3, sr_dosis: 0 });
}, CLUES);

test('guardar consumibles no borra la existencia precargada ni lo editado sin guardar', async ({ page }) => {
  await preparar(page);
  expect(await cantidades(page)).toEqual(['41', '5']);
  await page.evaluate(() => { document.querySelector('#srCaptureTbody .sr-cantidad-input').value = '30'; });
  await guardoConsumibles(page);
  await page.evaluate(() => refreshAfterMutation({ touchToday: true }));
  expect(await cantidades(page)).toEqual(['30', '5']);
  await expect(page.locator('#srp_dosis')).toHaveValue('3');
});

test('ya no hay sondeo: lo editado sin guardar no se toca solo', async ({ page }) => {
  await preparar(page);
  await page.evaluate(() => { document.querySelector('#srCaptureTbody .sr-cantidad-input').value = '30'; });
  await guardoConsumibles(page);
  expect(await page.evaluate(() => typeof watchUnidadTodayRealtime)).toBe('undefined');
  expect(await cantidades(page)).toEqual(['30', '5']);
});
