// Recortes de consultas repetidas (cierre de mes 2026-12-31). Se prueban sobre el código real de main.js:
//  1) el cumplimiento del mes se vuelve a leer solo si este equipo guardó una captura (o venció su plazo);
//  2) ya no hay sondeo automático de las capturas de hoy de la unidad;
//  3) calendario y aperturas se recuerdan unos minutos para la unidad.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8').replace(/\r\n/g, '\n');
const trozo = main.slice(main.indexOf('// MEMORIA DE ESTADO'), main.indexOf('// FIN MEMORIA DE ESTADO'));

function crear() {
  const reloj = { t: 1000 };
  const api = new Function('Date', `${trozo}; return { MEMORIA_ESTADO, conMemoria, olvidarMemoriaEstado };`)({ now: () => reloj.t });
  let lecturas = 0;
  const leer = async () => ++lecturas;
  return { ...api, reloj, leer };
}

test('cumplimiento: se reutiliza hasta que este equipo escribe una captura', async () => {
  const m = crear();
  expect(await m.conMemoria('mes', 'u|2026-12-31', Infinity, m.leer)).toBe(1);
  m.reloj.t += 3600000;
  expect(await m.conMemoria('mes', 'u|2026-12-31', Infinity, m.leer)).toBe(1);
  for (const [i, url] of ['rest/v1/consumibles?on_conflict=id', 'rest/v1/biologicos_pedido', 'rest/v1/rpc/guardar_existencia', 'rest/v1/existencia_detalle?clues=eq.X'].entries()) {
    m.olvidarMemoriaEstado(`https://x.supabase.co/${url}`);
    expect(await m.conMemoria('mes', 'u|2026-12-31', Infinity, m.leer)).toBe(i + 2);
  }
  m.olvidarMemoriaEstado('https://x.supabase.co/rest/v1/notificaciones');
  expect(await m.conMemoria('mes', 'u|2026-12-31', Infinity, m.leer)).toBe(5);
  expect(await m.conMemoria('mes', 'u|2027-01-01', Infinity, m.leer)).toBe(6); // cambió el día
});

test('el plazo vence y un error no se queda guardado', async () => {
  const m = crear();
  expect(await m.conMemoria('aperturas', 'k', 300000, m.leer)).toBe(1);
  m.reloj.t += 299000;
  expect(await m.conMemoria('aperturas', 'k', 300000, m.leer)).toBe(1);
  m.reloj.t += 2000;
  expect(await m.conMemoria('aperturas', 'k', 300000, m.leer)).toBe(2);
  await expect(m.conMemoria('mes', 'k', Infinity, async () => { throw new Error('504'); })).rejects.toThrow('504');
  expect(await m.conMemoria('mes', 'k', Infinity, m.leer)).toBe(3);
});

test('las aperturas se olvidan si este equipo las cambia', async () => {
  const m = crear();
  await m.conMemoria('aperturas', 'k', 300000, m.leer);
  m.olvidarMemoriaEstado('https://x.supabase.co/rest/v1/aperturas_existencia?fecha=eq.2026-12-31');
  expect(await m.conMemoria('aperturas', 'k', 300000, m.leer)).toBe(2);
});

test('la app usa la memoria en «unitstatus» y ya no sondea las capturas de hoy', () => {
  expect(main).toMatch(/conMemoria\(\s*'mes'/);
  expect(main).toMatch(/conMemoria\(\s*'aperturas'/);
  expect(main).toContain('olvidarMemoriaEstado(url)');
  expect(main).not.toContain('watchUnidadTodayRealtime');
});

test('en la app real: la unidad no repite las consultas del mes hasta que guarda una captura', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-15T10:00:00'));
  const reqs = [];
  await page.route(/\.supabase\.co\//, (route) => {
    const req = route.request(); const url = new URL(req.url()); const nombre = url.pathname.replace('/rest/v1/', '');
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    reqs.push(nombre); 
    const unaFila = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    const cuerpo = nombre === 'rpc/get_server_today' ? '2026-10-15' : (nombre === 'unidades' ? [{ clues: 'C1', unidad: 'Uno', municipio: 'CORREGIDORA', activo: 'SI' }] : (unaFila ? null : []));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/*', 'access-control-allow-origin': '*' }, body: JSON.stringify(cuerpo) });
  });
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof supabaseRequest === 'function', null, { timeout: 20000 });
  await page.evaluate(() => {
    USER = { rol: 'UNIDAD', usuario: 'uni', nombre: 'Uni', clues: 'C1', unidad: 'Uno', municipio: 'CORREGIDORA' };
    TOKEN = 'token-prueba';
  });
  const estado = () => page.evaluate(async () => (await supabaseRequest('unitstatus', { action: 'unitstatus' })).ok);
  const cuenta = (n) => reqs.filter((x) => x === n).length;
  const foto = () => ({ pedidos: cuenta('biologicos_pedido'), aperturas: cuenta('aperturas_existencia') });

  reqs.length = 0;
  expect(await estado()).toBe(true);
  const una = foto();
  expect(una.pedidos).toBeGreaterThan(0);
  expect(una.aperturas).toBe(1);
  expect(await estado()).toBe(true);
  expect(foto()).toEqual(una);

  await page.evaluate(() => window.supabase.from('consumibles').upsert({ id: 'x', clues: 'C1' }));
  expect(await estado()).toBe(true);
  expect(foto().pedidos).toBe(una.pedidos * 2);
  expect(foto().aperturas).toBe(1);
});

test('supervisión: Pinol, Resumen e Historial ya no se sondean; las notificaciones sí siguen', () => {
  const ux = main.slice(main.indexOf('function startRealtimeUX()'), main.indexOf('async function initWeather('));
  expect(ux.match(/setInterval\(/g)).toHaveLength(1);
  expect(ux).toContain('loadNotifications(');
  expect(main).not.toContain('watchCaptureSummaryRealtime');
  expect(main).not.toContain('watchHistoryRealtimeLight');
  expect(main).toContain('watchPinolRealtime(); // insignia');
});
