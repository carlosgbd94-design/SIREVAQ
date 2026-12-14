// Notificaciones en escritorio: borrar y leer se pintan AL INSTANTE (sin pantalla de carga ni confirmación),
// el servidor se entera por detrás, «Deshacer» devuelve el aviso y «Marcar visibles» manda UNA sola petición.
// Supabase se intercepta con un PostgREST simulado en memoria (sin sesión real).
const { test, expect } = require('@playwright/test');

const RUIDO = /sentry|favicon|Failed to load resource|net::ERR|ERR_BLOCKED|Manifest|preload|fonts\.g|googleapis|unpkg|gstatic|cdn|posthog|ResizeObserver|DevTools|lucide|navigator\.vibrate/i;

function creaServidor(estado) {
  const reqs = [];
  const tabla = (n) => (estado.db[n] = estado.db[n] || []);
  const cond = (col, op, val) => {
    if (op === 'eq') return (r) => String(r[col]) === val;
    if (op === 'in') {
      const lista = val.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, ''));
      return (r) => lista.includes(r[col] == null ? 'null' : String(r[col]));
    }
    return () => true;
  };
  const filtros = (url) => {
    const fns = [];
    for (const [k, v] of url.searchParams.entries()) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
      const m = v.match(/^(eq|in)\.(.*)$/s);
      if (m) fns.push(cond(k, m[1], m[2]));
    }
    return (r) => fns.every((f) => f(r));
  };
  return {
    reqs,
    async manejar(route) {
      const req = route.request();
      const url = new URL(req.url());
      const m = req.method();
      const accept = req.headers()['accept'] || '';
      const prefer = req.headers()['prefer'] || '';
      const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'content-range': '0-0/*' }, body: JSON.stringify(body) });
      if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (url.pathname.startsWith('/auth/v1')) return json(200, { user: null, session: null });
      if (!url.pathname.startsWith('/rest/v1/')) return json(200, {});
      const nombre = url.pathname.replace('/rest/v1/', '');
      let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) { /* sin cuerpo */ }
      reqs.push({ m, nombre, q: url.search, body });
      if (nombre.startsWith('rpc/')) return json(200, null);
      const filas = tabla(nombre);
      const pasa = filtros(url);
      if (m === 'GET' || m === 'HEAD') {
        let out = filas.filter(pasa);
        const ord = url.searchParams.get('order');
        if (ord) { const [c, d] = ord.split('.'); out = [...out].sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (d === 'desc' ? -1 : 1)); }
        const lim = url.searchParams.get('limit'); if (lim) out = out.slice(0, Number(lim));
        if (accept.includes('vnd.pgrst.object')) return out.length === 1 ? json(200, out[0]) : json(406, { code: 'PGRST116', message: 'sin fila', details: '' });
        return json(200, out);
      }
      if (m === 'POST') {
        const rows = Array.isArray(body) ? body : [body];
        rows.forEach((r) => {
          const i = nombre === 'notificaciones_perfil' ? filas.findIndex((f) => f.notificacion_id === r.notificacion_id && f.usuario === r.usuario) : -1;
          if (i >= 0) Object.assign(filas[i], r); else filas.push({ ...r });
        });
        return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      }
      if (m === 'PATCH') {
        const tocadas = filas.filter(pasa);
        tocadas.forEach((r) => Object.assign(r, body));
        if (prefer.includes('return=representation')) return json(200, tocadas);
        return route.fulfill({ status: 204 });
      }
      return json(200, []);
    }
  };
}

const aviso = (id, hora) => ({
  id, created_ts: `2026-12-10T${hora}:00:00+00:00`, created_date: '2026-12-10', from_usuario: 'admin', from_rol: 'ADMIN',
  target_scope: 'GLOBAL', type: 'INFO', title: `Aviso ${id}`, message: `Texto ${id}`
});

async function preparar(page, perfil = []) {
  const estado = { db: { notificaciones: [aviso('N1', '10:00'), aviso('N2', '11:00'), aviso('N3', '12:00')], notificaciones_perfil: perfil } };
  const srv = creaServidor(estado);
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('CONSOLE: ' + m.text().slice(0, 200)); });
  await page.route(/\.supabase\.co\//, (r) => srv.manejar(r));
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.supabaseRequest === 'function' || typeof supabaseRequest === 'function', null, { timeout: 20000 });
  await page.evaluate(async () => {
    const login = document.getElementById('loginWrapper'); if (login) login.style.display = 'none';
    USER = { rol: 'UNIDAD', usuario: 'ana', nombre: 'Ana', clues: 'QTSSA001921', unidad: 'PIE DE GALLO', municipio: 'QUERETARO', municipiosAllowed: ['QUERETARO'] };
    TOKEN = 'token-prueba';
    await loadNotifications({ silent: true });
  });
  return { estado, srv, errores };
}

const tarjetas = (page) => page.evaluate(() => [...document.querySelectorAll('#topNotifListWrap .notifCard')].map((c) => c.dataset.id).sort());

test.describe('Notificaciones fluidas (escritorio)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('borrar: desaparece al instante, sin confirmación ni pantalla de carga, y se guarda por detrás', async ({ page }) => {
    const { estado, srv, errores } = await preparar(page);
    expect(await tarjetas(page)).toEqual(['N1', 'N2', 'N3']);

    const r = await page.evaluate(() => {
      const p = deleteNotificationFlow('N2');
      // Lo que se ve ANTES de que el servidor conteste
      return {
        ids: [...document.querySelectorAll('#topNotifListWrap .notifCard')].map((c) => c.dataset.id).sort(),
        dialogo: (() => { const b = document.querySelector('#btnGenericConfirmAccept'); return !!b && b.offsetParent !== null && b.getBoundingClientRect().height > 0; })(),
        overlay: document.getElementById('overlay')?.classList.contains('show') || false,
        p: (window.__p = p) && true
      };
    });
    expect(r.ids).toEqual(['N1', 'N3']);
    expect(r.dialogo).toBe(false);
    expect(r.overlay).toBe(false);
    await page.evaluate(() => window.__p);
    await expect(page.locator('.toast-new .toast-action-btn')).toHaveText('Deshacer');

    const escritura = srv.reqs.filter((q) => q.nombre === 'notificaciones_perfil' && q.m === 'POST');
    expect(escritura).toHaveLength(1);
    expect(escritura[0].body[0]).toMatchObject({ notificacion_id: 'N2', usuario: 'ana', deleted: true });
    expect(estado.db.notificaciones_perfil[0].deleted).toBe(true);
    expect(errores).toEqual([]);
  });

  test('«Deshacer» devuelve el aviso y lo restaura en el servidor', async ({ page }) => {
    const { estado, errores } = await preparar(page);
    await page.evaluate(() => deleteNotificationFlow('N1'));
    expect(await tarjetas(page)).toEqual(['N2', 'N3']);
    await page.locator('.toast-new .toast-action-btn').click();
    await expect.poll(() => tarjetas(page)).toEqual(['N1', 'N2', 'N3']);
    await expect.poll(() => estado.db.notificaciones_perfil.find((p) => p.notificacion_id === 'N1')?.deleted).toBe(false);
    expect(errores).toEqual([]);
  });

  test('leer: se marca al instante y el eco del servidor no recarga la bandeja', async ({ page }) => {
    const { srv, errores } = await preparar(page);
    const antes = srv.reqs.filter((q) => q.nombre === 'notificaciones' && q.m === 'GET').length;
    const r = await page.evaluate(() => {
      const p = markNotificationReadFlow('N3');
      window.__p = p;
      return LIVE_STATE.notifications.find((n) => n.id === 'N3').status;
    });
    expect(r).toBe('READ');
    await page.evaluate(() => window.__p);
    await page.waitForTimeout(700); // más que el retardo del tiempo real (350 ms)
    expect(srv.reqs.filter((q) => q.nombre === 'notificaciones' && q.m === 'GET').length).toBe(antes);
    expect(errores).toEqual([]);
  });

  test('«Marcar visibles» manda una sola petición con todos los avisos', async ({ page }) => {
    const { srv, errores } = await preparar(page);
    await page.evaluate(() => markVisibleNotificationsReadFlow());
    const posts = srv.reqs.filter((q) => q.nombre === 'notificaciones_perfil' && q.m === 'POST');
    expect(posts).toHaveLength(1);
    expect(posts[0].body.map((b) => b.notificacion_id).sort()).toEqual(['N1', 'N2', 'N3']);
    const sin = await page.evaluate(() => LIVE_STATE.notifications.filter((n) => n.status !== 'READ').length);
    expect(sin).toBe(0);
    expect(errores).toEqual([]);
  });

  test('si el servidor falla al borrar, el aviso vuelve a la bandeja y se avisa', async ({ page }) => {
    const { errores } = await preparar(page);
    await page.route(/\/rest\/v1\/notificaciones_perfil/, (r) => (r.request().method() === 'POST'
      ? r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'caído' }) })
      : r.fallback()));
    await page.evaluate(() => deleteNotificationFlow('N1'));
    await expect.poll(() => tarjetas(page)).toEqual(['N1', 'N2', 'N3']);
    await expect(page.locator('.toast-new.bad').last()).toBeVisible();
    expect(errores.filter((e) => !/500|caído/.test(e))).toEqual([]);
  });

  test('leer o borrar una tarjeta no reconstruye las demás (conservan su nodo)', async ({ page }) => {
    const { errores } = await preparar(page);
    const r = await page.evaluate(async () => {
      const nodo = (id) => document.querySelector(`#topNotifListWrap .notifCard[data-id="${id}"]`);
      await new Promise((ok) => setTimeout(ok, 1500)); // que termine de asentarse el arranque
      const antes = { n1: nodo('N1'), n3: nodo('N3') };
      window.__p = deleteNotificationFlow('N2');
      const igual1 = nodo('N1') === antes.n1 && nodo('N3') === antes.n3;
      await window.__p;
      await new Promise((ok) => setTimeout(ok, 400)); // la tarjeta borrada termina de plegarse
      return { igual1, n2: !!nodo('N2'), tras: nodo('N1') === antes.n1 };
    });
    expect(r).toEqual({ igual1: true, n2: false, tras: true });
    expect(errores).toEqual([]);
  });

  test('«Solo no leídas» filtra desde que carga y «Actualizar» gira sin pantalla de carga', async ({ page }) => {
    const { errores } = await preparar(page, [{ notificacion_id: 'N1', usuario: 'ana', status: 'READ', deleted: false }]);
    const r = await page.evaluate(async () => {
      const todas = document.querySelectorAll('#topNotifListWrap .notifCard').length;
      ONLY_UNREAD_NOTIFS = true;
      rerenderNotificationsFromState();
      await new Promise((ok) => setTimeout(ok, 400));
      const soloNuevas = [...document.querySelectorAll('#topNotifListWrap .notifCard')].map((c) => c.dataset.id).sort();
      ONLY_UNREAD_NOTIFS = false;
      const btn = document.getElementById('btnTopNotifRefresh');
      btn.click();
      const girando = btn.classList.contains('isBusy');
      const overlay = document.getElementById('overlay')?.classList.contains('show') || false;
      return { todas, soloNuevas, girando, overlay };
    });
    expect(r.todas).toBe(3);
    expect(r.soloNuevas).toEqual(['N2', 'N3']);
    expect(r.girando).toBe(true);
    expect(r.overlay).toBe(false);
    await expect.poll(() => page.evaluate(() => document.getElementById('btnTopNotifRefresh').classList.contains('isBusy'))).toBe(false);
    expect(errores).toEqual([]);
  });
});
