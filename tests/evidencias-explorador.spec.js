// Explorador de evidencias (escritorio): trae TODOS los archivos de la categoría (el RPC cortaba en 100),
// abre y cambia de pestaña al instante con lo ya consultado y actualiza por detrás sin pantalla de carga.
// Supabase se intercepta con un RPC simulado en memoria.
const { test, expect } = require('@playwright/test');

const RUIDO = /sentry|favicon|Failed to load resource|net::ERR|ERR_BLOCKED|Manifest|preload|fonts\.g|googleapis|unpkg|gstatic|cdn|posthog|ResizeObserver|DevTools|lucide|navigator\.vibrate/i;

function archivos(categoria, n) {
  return Array.from({ length: n }, (_, i) => ({
    name: `${categoria}/CURSO_A/QTSSA00000${(i % 5) + 1}_UNIDAD_${(i % 5) + 1}/archivo_${i}.pdf`,
    bucket_id: 'sirevaq-evidencias',
    created_at: '2026-11-01T10:00:00+00:00',
    updated_at: `2026-11-${String((i % 27) + 1).padStart(2, '0')}T10:00:00+00:00`,
    public_url: `https://ejemplo.test/${i}.pdf`
  }));
}

async function preparar(page) {
  const rpc = [];
  const datos = { Evidencia_de_capacitaciones: archivos('Evidencia_de_capacitaciones', 141), Supervision: archivos('Supervision', 3) };
  const unidades = [1, 2, 3, 4, 5].map((i) => ({ clues: `QTSSA00000${i}`, unidad: `UNIDAD ${i}`, municipio: 'QUERETARO', activo: 'SI' }));
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('CONSOLE: ' + m.text().slice(0, 200)); });
  await page.route(/\.supabase\.co\//, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/*' }, body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (url.pathname.startsWith('/auth/v1') || !url.pathname.startsWith('/rest/v1/')) return json({ user: null, session: null });
    const nombre = url.pathname.replace('/rest/v1/', '');
    let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) { /* sin cuerpo */ }
    if (nombre === 'rpc/get_evidences_list_by_category') {
      rpc.push(body);
      const todos = datos[body.category_name] || [];
      // Como el servidor real: respeta p_max_rows (por omisión 100) y luego el tope de PostgREST por bloque
      const tope = todos.slice(0, body.p_max_rows ?? 100);
      const off = Number(url.searchParams.get('offset') || 0);
      const lim = Number(url.searchParams.get('limit') || 1000);
      await new Promise((ok) => setTimeout(ok, 150)); // la red tarda un poco
      return json(tope.slice(off, off + lim));
    }
    if (nombre === 'unidades') return json(unidades);
    return json([]);
  });
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.supabaseRequest === 'function' || typeof supabaseRequest === 'function', null, { timeout: 20000 });
  await page.evaluate(() => {
    const login = document.getElementById('loginWrapper'); if (login) login.style.display = 'none';
    USER = { rol: 'JURISDICCIONAL', usuario: 'ana', nombre: 'Ana', municipio: 'QUERETARO' };
    TOKEN = 'token-prueba';
  });
  return { rpc, errores };
}

const abierto = (page) => page.evaluate(() => document.getElementById('archivosDropdown').style.display === 'flex');
const abrir = (page) => page.evaluate(() => toggleArchivosDropdown());
const cerrar = (page) => page.evaluate(() => toggleArchivosDropdown());
const overlay = (page) => page.evaluate(() => document.getElementById('overlay')?.classList.contains('show') || false);
const tarjetas = (page) => page.evaluate(() => [...document.querySelectorAll('#archivosTableWrap .evd-grupo-card')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()));

test.describe('Explorador de evidencias', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('trae todos los archivos (141) y no la lista cortada en 100', async ({ page }) => {
    const { rpc, errores } = await preparar(page);
    await abrir(page);
    await expect.poll(() => tarjetas(page)).toEqual([expect.stringContaining('141 archivos')]);
    expect(rpc[0].p_max_rows).toBeGreaterThanOrEqual(1000);
    expect(errores).toEqual([]);
  });

  test('abre sin pantalla de carga y en la segunda apertura pinta al instante sin volver a pedir', async ({ page }) => {
    const { rpc, errores } = await preparar(page);
    await abrir(page);
    expect(await overlay(page)).toBe(false);
    await expect.poll(() => tarjetas(page)).toHaveLength(1);
    const pedidos = rpc.length;
    await cerrar(page);
    const r = await page.evaluate(() => {
      toggleArchivosDropdown();
      // Antes de cualquier espera: ya está pintado con lo guardado
      return { tarjetas: document.querySelectorAll('#archivosTableWrap .evd-grupo-card').length, overlay: document.getElementById('overlay')?.classList.contains('show') || false };
    });
    expect(r).toEqual({ tarjetas: 1, overlay: false });
    await page.waitForTimeout(400);
    expect(rpc.length).toBe(pedidos); // lo guardado seguía fresco
    expect(errores).toEqual([]);
  });

  test('cambiar de pestaña y volver usa lo guardado; «Actualizar» sí consulta de nuevo', async ({ page }) => {
    const { rpc, errores } = await preparar(page);
    await abrir(page);
    await expect.poll(() => tarjetas(page)).toHaveLength(1);
    await page.evaluate(() => document.querySelector('.evd-tab[data-category="Supervision"]').click());
    await expect.poll(() => rpc.length).toBe(2);
    await page.evaluate(() => document.querySelector('.evd-tab[data-category="Evidencia_de_capacitaciones"]').click());
    const alVolver = await page.evaluate(() => document.querySelectorAll('#archivosTableWrap .evd-grupo-card').length);
    expect(alVolver).toBe(1);        // al instante, sin esperar la red
    await page.waitForTimeout(400);
    expect(rpc.length).toBe(2);      // y sin volver a pedir
    await page.evaluate(() => document.getElementById('btnRefreshArchivos').click());
    await expect.poll(() => rpc.length).toBe(3);
    expect(await overlay(page)).toBe(false);
    expect(errores).toEqual([]);
  });
});
