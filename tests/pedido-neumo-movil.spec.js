// Pedidos extraordinarios en la app móvil (mobile.html): mismo PostgREST simulado en red, sesión sembrada.
const { test, expect } = require('@playwright/test');

const RUIDO = /sentry|favicon|Failed to load resource|net::ERR|ERR_BLOCKED|Manifest|preload|fonts\.g|googleapis|unpkg|gstatic|cdn|posthog|ResizeObserver|DevTools|lucide|navigator\.vibrate/i;

// --- PostgREST mínimo ------------------------------------------------------------------------------
function creaServidor(estado) {
  const reqs = [];
  const tabla = (n) => (estado.db[n] = estado.db[n] || []);

  function parseOr(expr) {
    // "a.eq.1,and(b.gte.2,c.lte.3,d.in.(MENSUAL,null))" -> función fila => bool
    const partes = []; let prof = 0; let acc = '';
    for (const ch of expr) {
      if (ch === '(') prof++; if (ch === ')') prof--;
      if (ch === ',' && prof === 0) { partes.push(acc); acc = ''; } else acc += ch;
    }
    if (acc) partes.push(acc);
    const fns = partes.map((p) => {
      if (p.startsWith('and(')) { const sub = parseOr(p.slice(4, -1)); return (r) => sub.every((f) => f(r)); }
      const m = p.match(/^([a-z_]+)\.(eq|gte|lte|gt|lt|in|is)\.(.*)$/);
      return cond(m[1], m[2], m[3]);
    });
    fns.isOr = true;
    return fns;
  }
  function cond(col, op, val) {
    const num = (v) => v;
    if (op === 'eq') return (r) => String(r[col]) === val;
    if (op === 'gte') return (r) => r[col] != null && String(r[col]) >= val;
    if (op === 'lte') return (r) => r[col] != null && String(r[col]) <= val;
    if (op === 'gt') return (r) => r[col] != null && String(r[col]) > val;
    if (op === 'lt') return (r) => r[col] != null && String(r[col]) < val;
    if (op === 'is') return (r) => (val === 'null' ? r[col] == null : String(r[col]) === val);
    if (op === 'in') {
      const lista = val.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, ''));
      return (r) => lista.includes(r[col] == null ? 'null' : String(r[col]));
    }
    return () => true;
  }
  function filtros(url) {
    const fns = [];
    for (const [k, v] of url.searchParams.entries()) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
      if (k === 'or') { const alts = parseOr(v.replace(/^\(|\)$/g, '')); fns.push((r) => alts.some((f) => f(r))); continue; }
      if (k === 'and') { const alts = parseOr(v.replace(/^\(|\)$/g, '')); fns.push((r) => alts.every((f) => f(r))); continue; }
      const neg = v.startsWith('not.');
      const m = (neg ? v.slice(4) : v).match(/^(eq|gte|lte|gt|lt|in|is)\.(.*)$/s);
      if (!m) continue;
      const f = cond(k, m[1], m[2]);
      fns.push(neg ? (r) => !f(r) : f);
    }
    return (r) => fns.every((f) => f(r));
  }

  return {
    reqs,
    async manejar(route) {
      const req = route.request();
      const url = new URL(req.url());
      const m = req.method();
      const accept = req.headers()['accept'] || '';
      const json = (status, body, extra = {}) => route.fulfill({ status, contentType: 'application/json', headers: { 'content-range': '0-0/*', ...extra }, body: JSON.stringify(body) });
      if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (url.pathname.startsWith('/auth/v1')) return json(200, { user: null, session: null });
      if (!url.pathname.startsWith('/rest/v1/')) return json(200, {});
      const nombre = url.pathname.replace('/rest/v1/', '');
      let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) { /* sin cuerpo */ }
      reqs.push({ m, nombre, q: url.search, body });

      if (nombre.startsWith('rpc/')) {
        const fn = nombre.slice(4);
        const h = estado.rpc[fn];
        if (!h) return json(200, null);
        const out = await h(body || {}, estado);
        if (out && out.__error) return json(400, { message: out.__error, code: 'P0001' });
        return json(200, out === undefined ? null : out);
      }
      const filas = tabla(nombre);
      const pasa = filtros(url);
      if (m === 'GET' || m === 'HEAD') {
        let out = filas.filter(pasa);
        const ord = url.searchParams.get('order');
        if (ord) { const [c, d] = ord.split('.'); out = [...out].sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (d === 'desc' ? -1 : 1)); }
        const lim = url.searchParams.get('limit'); if (lim) out = out.slice(0, Number(lim));
        if (accept.includes('vnd.pgrst.object')) {
          return out.length === 1 ? json(200, out[0]) : json(406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `${out.length} rows` });
        }
        return json(200, out);
      }
      if (m === 'DELETE') { const quedan = filas.filter((r) => !pasa(r)); estado.db[nombre] = quedan; return route.fulfill({ status: 204 }); }
      if (m === 'POST') { const rows = Array.isArray(body) ? body : [body]; rows.forEach((r) => filas.push({ ...r })); return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); }
      if (m === 'PATCH') { filas.filter(pasa).forEach((r) => Object.assign(r, body)); return route.fulfill({ status: 204 }); }
      return json(200, []);
    }
  };
}


const idx = (reqs, nombre, m) => reqs.filter((r) => r.nombre === nombre && (!m || r.m === m));

function estadoMovil() {
  return {
    db: {
      perfiles: [{ id: 'u1', usuario: 'ana', nombre: 'Ana', rol: 'UNIDAD', clues: 'QTSSA000830', unidad: 'Santa Bárbara', municipio: 'CORREGIDORA', activo: 'SI' }],
      biologicos_catalogo: [{ biologico: 'NEUMOCOCICA 13', orden_biologico: 1 }, { biologico: 'NEUMOCOCICA 20', orden_biologico: 2 }],
      biologicos_params: [
        { clues: 'QTSSA000830', biologico: 'NEUMOCOCICA 13', min_dosis: 1, max_dosis: 41, promedio_frascos: 8, activo: 'SI' },
        { clues: 'QTSSA000830', biologico: 'NEUMOCOCICA 20', min_dosis: 0, max_dosis: 0, promedio_frascos: 0, activo: 'SI' }
      ],
      pedidos_extraordinarios: [], biologicos_pedido: [], calendario_pedidos: []
    },
    rpc: {}
  };
}

async function abrirMovil(page, estado, ahora) {
  const srv = creaServidor(estado);
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('CONSOLE: ' + m.text().slice(0, 200)); });
  page.on('dialog', (d) => d.accept());
  await page.route(/\.supabase\.co\//, (r) => srv.manejar(r));
  await page.clock.setFixedTime(new Date(ahora));
  await page.addInitScript(() => {
    localStorage.setItem('sb-utclfqjietlxzlorxhrs-auth-token', JSON.stringify({
      access_token: 'aaa.bbb.ccc', token_type: 'bearer', expires_in: 31536000, expires_at: Math.floor(Date.now() / 1000) + 31536000, refresh_token: 'r',
      user: { id: 'u1', email: 'ana@x.mx', user_metadata: {} }
    }));
  });
  await page.goto('/mobile.html', { waitUntil: 'load' });
  await page.waitForSelector('#mainApp:not(.hidden)', { timeout: 20000 });
  await page.click('.dock-item[data-panel="BIO"]');
  await page.waitForTimeout(800);
  return { srv, errores };
}

async function llenarYGuardar(page) {
  await page.evaluate(() => {
    document.getElementById('nombreBIO').value = 'Ana';
    document.querySelectorAll('#bioCardsContainer input[data-field]').forEach((i) => { i.value = '10'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  });
  await page.waitForTimeout(300);
  for (let k = 0; k < 4; k++) {   // el guardado puede pedir confirmar avisos
    await page.evaluate(() => document.getElementById('hubSaveBtn').click());
    await page.waitForTimeout(500);
    const ok = page.locator('button:has-text("Confirmar"), button:has-text("Guardar de todos modos"), button:has-text("Aceptar")').first();
    if (await ok.isVisible().catch(() => false)) await ok.click().catch(() => {});
  }
}

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
test('Neumo 13 y 20 juntas en móvil: pedir 10+10 con promedio 8 no marca faltante (aunque el catálogo no traiga id)', async ({ page }) => {
  const e = estadoMovil();
  const { errores } = await abrirMovil(page, e, '2026-10-22T12:00:00');
  const estado = () => page.evaluate(() => [...document.querySelectorAll('#bioCardsContainer .biologic-card')].map((c) => c.querySelector('.stock-val-badge').textContent));
  const cards = page.locator('#bioCardsContainer .biologic-card');
  await cards.nth(0).locator('.stepper-btn').nth(3).click();
  await cards.nth(0).locator('input').nth(1).fill('');
  for (let k = 0; k < 10; k++) await cards.nth(0).locator('.stepper-btn').nth(3).click();
  for (let k = 0; k < 10; k++) await cards.nth(1).locator('.stepper-btn').nth(3).click();
  expect((await estado()).join('|')).not.toContain('Faltan');
});

test('pedido ya guardado: cada biológico recupera sus cantidades aunque el catálogo no traiga id', async ({ page }) => {
  const e = estadoMovil();
  const base = { clues: 'QTSSA000830', fecha_pedido_programada: '2026-10-22', fecha_captura: '2026-10-22', tipo_pedido: 'MENSUAL', capturado_por: 'Ana' };
  e.db.biologicos_pedido = [{ id: 'p1', ...base, biologico: 'NEUMOCOCICA 13', pedido_frascos: 10, existencia_actual_frascos: 0 }, { id: 'p2', ...base, biologico: 'NEUMOCOCICA 20', pedido_frascos: 20, existencia_actual_frascos: 3 }];
  const { errores } = await abrirMovil(page, e, '2026-10-22T12:00:00');
  const vals = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#bioCardsContainer .biologic-card')].map((c) => [c.querySelector('.card-title').textContent.trim(), [c.querySelector('.bio-exist-input').value, c.querySelector('.bio-ped-input').value]])));
  expect(vals['NEUMOCOCICA 13']).toEqual(['0', '10']);
  expect(vals['NEUMOCOCICA 20']).toEqual(['3', '20']);
  const r = await page.evaluate(() => [...document.querySelectorAll('#bioCardsContainer .biologic-card')].map((c) => [c.querySelector('.card-title').textContent.trim(), c.querySelector('.bio-ped-input').id]));
  expect(new Set(r.map((x) => x[1])).size).toBe(r.length);   // ids de DOM únicos
  expect(errores).toEqual([]);
});
