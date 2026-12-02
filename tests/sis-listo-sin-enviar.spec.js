// SINBA-SIS: (1) la UNIDAD ve un aviso claro cuando su información está guardada y cuadra pero NO la ha enviado
// (guardar no es enviar); (2) el Seguimiento del municipal muestra el nombre de la persona que elaboró el SIS,
// no el usuario técnico (CLUES_NOMBRE) con el que entró la unidad.
// Página real (biovac.html) con el Supabase simulado de tests/fixtures/fake-biovac.js.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

async function abrir(page, rol) {
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  page.on('dialog', (d) => d.accept());
  await page.addInitScript((r) => { window.__FAKE_ROL__ = r; }, rol);
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#campoPeriodo', { state: 'attached' });
  await page.waitForTimeout(1500);
}

// UNIDAD QTSSA000001 con su captura del mes en BORRADOR y el servidor diciendo si cuadra y si el envío está abierto.
async function prepararUnidad(page, { cuadra, envioAbierto }) {
  await page.evaluate(async ({ cuadra, envioAbierto }) => {
    const F = window.__FAKE;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    estado.perfil = { id: 'u1', rol: 'UNIDAD', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', usuario: 'prueba' };
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push({ id: 'c1', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', mes, anio, estado: 'BORRADOR', valores: {}, ajustes: {}, capturado_por: 'MARIA LOPEZ RUIZ', sin_movimiento: true });
    const real = estado.db;
    estado.db = new Proxy(real, { get(t, p) {
      if (p === 'rpc') return async (n, a) => {
        if (n === 'sis06p_comparativo') return { data: [{ clues: 'QTSSA000001', etiqueta: 'BCG', paloteo: 10, aplicado: cuadra ? 10 : 7, coincide: cuadra }], error: null };
        if (n === 'sis06p_ventana_envio') return { data: [{ dentro_prellenado: true, dentro_envio: envioAbierto, inicio_prellenado: '2026-09-23', inicio_envio: '2026-09-30', fin_envio: '2026-10-07' }], error: null };
        return t.rpc(n, a);
      };
      return t[p];
    } });
    document.getElementById('panelSIS06P').style.display = 'block';
    await SIS06PBiovac.init();
    document.getElementById('selUsuario').value = 'MARIA LOPEZ RUIZ';
    SIS06PBiovac.actualizarDock();
  }, { cuadra, envioAbierto });
}

test.use({ viewport: { width: 1400, height: 1000 } });

test('UNIDAD: guardado y cuadrado pero sin enviar -> aviso fuerte con «Enviar ahora» y el botón de la barra late', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await prepararUnidad(page, { cuadra: true, envioAbierto: true });
  const aviso = page.locator('#sisListoEnviar');
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText('NO lo has enviado');
  await expect(aviso).toContainText('Guardar no es enviar');
  await expect(aviso.locator('[data-enviar-ahora]')).toBeVisible();
  await expect(page.locator('#dockEstadoDetalle')).toContainText('falta ENVIAR');
  await expect(page.locator('#btnEnviarSIS06P')).toHaveClass(/dock-pulso/);
});

test('UNIDAD: cuadra y está guardado pero el envío aún no abre -> aviso tranquilo, sin botón', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await prepararUnidad(page, { cuadra: true, envioAbierto: false });
  const aviso = page.locator('#sisListoEnviar');
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText('guardar no es enviar');
  await expect(aviso.locator('[data-enviar-ahora]')).toHaveCount(0);
  await expect(page.locator('#btnEnviarSIS06P')).not.toHaveClass(/dock-pulso/);
});

test('UNIDAD: si no cuadra el paloteo con el Movimiento, no se anuncia como listo', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await prepararUnidad(page, { cuadra: false, envioAbierto: true });
  await expect(page.locator('#sisListoEnviar')).toBeHidden();
  await expect(page.locator('#sisAlertaDiferencias')).toBeVisible();
});

const FILAS_SEG = `[
  { clues: 'QTSSA003595', unidad: 'U 1', municipio: 'QUERETARO', estado: 'ENVIADO', enviado_en: '2026-11-02T10:00:00Z', paloteo_dosis: 5, movimiento_lotes: 1, movimiento_estado: 'CERRADO', diferencias: 0, correcciones_pendientes: 0, capturado_por: 'ANA PEREZ LOPEZ', enviado_por: 'QTSSA003595_UMME_SAN_PEDRITO' },
  { clues: 'QTSSA003596', unidad: 'U 2', municipio: 'QUERETARO', estado: 'ENVIADO', enviado_en: '2026-11-02T10:00:00Z', paloteo_dosis: 5, movimiento_lotes: 1, movimiento_estado: 'CERRADO', diferencias: 0, correcciones_pendientes: 0, capturado_por: null, enviado_por: 'QTSSA003596_LA_GOTERA' },
  { clues: 'QTSSA003597', unidad: 'U 3', municipio: 'QUERETARO', estado: 'ENVIADO', enviado_en: '2026-11-02T10:00:00Z', paloteo_dosis: 5, movimiento_lotes: 1, movimiento_estado: 'CERRADO', diferencias: 0, correcciones_pendientes: 0, capturado_por: 'QTSSA003597_X_Y', enviado_por: 'Luis Gómez' }
]`;

async function pintarSeguimiento(page) {
  await page.evaluate(async (filas) => {
    const real = estado.db;
    const datos = eval(filas);
    estado.db = new Proxy(real, { get(t, p) {
      if (p === 'rpc') return async (n, a) => (n === 'sis06p_resumen_seguimiento' ? { data: datos, error: null } : t.rpc(n, a));
      return t[p];
    } });
    await SIS06PDashboard.render();
  }, FILAS_SEG);
}

for (const [rol, contenedor] of [['ADMIN', '#seguimientoTbody'], ['MUNICIPAL', '#munEnvios']]) {
  test(`Seguimiento (${rol}): «Enviado por» muestra a la persona (responsable), no el usuario técnico de la unidad`, async ({ page }) => {
    await abrir(page, rol);
    await pintarSeguimiento(page);
    const cuerpo = page.locator(contenedor);
    await expect(cuerpo).toContainText('Enviado por ANA PEREZ LOPEZ');
    await expect(cuerpo).toContainText('Enviado por responsable sin nombre');
    await expect(cuerpo).toContainText('Enviado por Luis Gómez');
    await expect(cuerpo).not.toContainText('UMME_SAN_PEDRITO');
    await expect(cuerpo).not.toContainText('LA_GOTERA');
  });
}

test('Seguimiento (ADMIN): orden Corregidora, Huimilpan, Marqués, hospitales, Querétaro y por CLUES dentro de cada uno', async ({ page }) => {
  await abrir(page, 'ADMIN');
  await page.evaluate(async () => {
    const f = (clues, municipio) => ({ clues, unidad: clues, municipio, estado: 'ENVIADO', enviado_en: '2026-11-02T10:00:00Z', paloteo_dosis: 1, movimiento_lotes: 1, movimiento_estado: 'CERRADO', diferencias: 0, correcciones_pendientes: 0, capturado_por: 'ANA PEREZ', enviado_por: 'x' });
    const datos = [f('QTSSA000003', 'QUERETARO'), f('QTSSA002901', 'NHG'), f('QTSSA000900', 'MARQUES'), f('QTSSA000953', 'HUIMILPAN'), f('QTSSA000854', 'CORREGIDORA'), f('QTSSA000830', 'CORREGIDORA')];
    const real = estado.db;
    estado.db = new Proxy(real, { get(t, p) { if (p === 'rpc') return async (n, a) => (n === 'sis06p_resumen_seguimiento' ? { data: datos, error: null } : t.rpc(n, a)); return t[p]; } });
    await SIS06PDashboard.render();
  });
  const claves = await page.locator('#seguimientoTbody tr td:nth-child(2)').allTextContents();
  expect(claves.map((c) => c.trim())).toEqual(['QTSSA000830', 'QTSSA000854', 'QTSSA000953', 'QTSSA000900', 'QTSSA002901', 'QTSSA000003']);
});

test('Responsable: una sola palabra o el usuario técnico no cuentan como nombre para enviar', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await prepararUnidad(page, { cuadra: true, envioAbierto: true });
  const r = await page.evaluate(() => {
    estado.perfil.usuario = 'QTSSA000001_C_S_ALFA';
    const inp = document.getElementById('selUsuario');
    const sal = {};
    inp.value = 'Maria'; sal.una = responsableElaboracion();
    inp.value = 'QTSSA000001_C_S_ALFA'; sal.tecnico = responsableElaboracion();
    inp.value = 'Maria Lopez'; sal.completo = responsableElaboracion();
    return sal;
  });
  expect(r).toEqual({ una: '', tecnico: '', completo: 'Maria Lopez' });
});

test('SIS-06-P: los totales de COVID-19 salen de los reportes semanales y no se pueden teclear en la hoja', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  const r = await page.evaluate(async () => {
    const F = window.__FAKE;
    document.getElementById('selMes').value = '10';
    document.getElementById('selAnio').value = '2026';
    estado.perfil = { id: 'u1', rol: 'UNIDAD', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', usuario: 'Maria Lopez Ruiz' };
    F.tables.sis_variables.length = 0;
    F.tables.sis_variables.push({ id: 'v1', activo: true, orden: 1, biologico: 'COVID-19', fila_excel: 105, clave_general: 'VCV38', grupo_poblacional: 'DE 6 A 59 MESES', dosis: 'PRIMERA' },
      { id: 'v2', activo: true, orden: 2, biologico: 'COVID-19', fila_excel: 109, clave_general: 'VCV16', grupo_poblacional: 'REFUERZO', dosis: '60 AÑOS Y MÁS' });
    F.tables.covid_capturas = [
      { id: 'c1', clues: 'QTSSA000001', fecha: '2026-10-23', anio_campana: 2026, valores: { MODERNA: { c1: 10, c4: 30 }, PFIZER: { c4: 5 } } },
      { id: 'c2', clues: 'QTSSA000001', fecha: '2026-10-30', anio_campana: 2026, valores: { MODERNA: { c1: 2, c4: 20 } } }
    ];
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push({ id: 'c1', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', mes: 10, anio: 2026, estado: 'BORRADOR', valores: { 105: { total: 999 } }, ajustes: {} });
    document.getElementById('panelSIS06P').style.display = 'block';
    await SIS06PBiovac.init();
    const t = (f) => document.getElementById('sisb_' + f + '_total');
    return { v105: t(105) && t(105).value, ro105: t(105) && t(105).readOnly, v109: t(109) && t(109).value, ro109: t(109) && t(109).readOnly };
  });
  expect(r).toEqual({ v105: '12', ro105: true, v109: '55', ro109: true });
  // fijar las casillas no cuenta como cambio de la persona: ni chip de «cambios sin guardar» ni aviso al salir
  await expect(page.locator('#sis06pChipSinGuardar')).toBeHidden();
});

test('SIS-06-P: la UNIDAD ve «Editar mis semanas de COVID-19» y lo abre aquí mismo, sin salir del SIS', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await page.evaluate(async () => {
    const F = window.__FAKE;
    document.getElementById('selMes').value = '10'; document.getElementById('selAnio').value = '2026';
    estado.perfil = { id: 'u1', rol: 'UNIDAD', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', usuario: 'Maria Lopez Ruiz' };
    F.tables.sis_variables.length = 0;
    F.tables.sis_variables.push({ id: 'v1', activo: true, orden: 1, biologico: 'COVID-19', fila_excel: 105, clave_general: 'VCV38', grupo_poblacional: 'DE 6 A 59 MESES', dosis: 'PRIMERA' });
    F.tables.covid_capturas = [];
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push({ id: 'c1', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', mes: 10, anio: 2026, estado: 'BORRADOR', valores: {}, ajustes: {} });
    document.getElementById('panelSIS06P').style.display = 'block';
    await SIS06PBiovac.init();
  });
  const btn = page.locator('[data-ir-covid]');
  await expect(btn).toHaveCount(1);
  await btn.evaluate((b) => b.click());
  await expect(page.locator('#detalleSISOverlay')).toHaveClass(/abierto/);
  await expect(page.locator('#detalleSISTitulo')).toContainText('COVID-19');
  expect(page.url()).toContain('biovac.html');
});

test('Municipal: si una lectura lenta de la unidad anterior termina al último, no pisa la unidad nueva (botón Validar y estado correctos)', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  const r = await page.evaluate(async () => {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const F = window.__FAKE;
    F.tables.sis_variables.length = 0;
    estado.unidadesClues = [
      { id: 'ua', clues: 'QTSSA00000A', nombre: 'Unidad A', municipio: 'QUERETARO' },
      { id: 'ub', clues: 'QTSSA00000B', nombre: 'Unidad B', municipio: 'QUERETARO' }];
    const sel = document.getElementById('selUnidadRevision');
    sel.innerHTML = '<option value="ua">A</option><option value="ub">B</option>';
    const caps = { 'QTSSA00000A': { id: 'ca', clues: 'QTSSA00000A', mes, anio, estado: 'VALIDADO', valores: {}, ajustes: {} }, 'QTSSA00000B': { id: 'cb', clues: 'QTSSA00000B', mes, anio, estado: 'ENVIADO', valores: {}, ajustes: {} } };
    const real = estado.db;
    estado.db = new Proxy(real, { get(t, p) {
      if (p === 'from') return (tabla) => {
        if (tabla !== 'sis06p_capturas') return t.from(tabla);
        return { select() { return { eq(_c, v) { return new Promise((res) => setTimeout(() => res({ data: [caps[v]], error: null }), v === 'QTSSA00000A' ? 700 : 30)); } }; } };
      };
      return t[p];
    } });
    document.getElementById('panelSIS06P').style.display = 'block';
    sel.value = 'ua';
    const pA = SIS06PBiovac.init();   // lenta
    sel.value = 'ub';
    const pB = SIS06PBiovac.init();   // rápida: es la que manda
    await Promise.all([pA, pB]);
    return { badge: document.getElementById('sis06pBadgeEstado').textContent, validar: getComputedStyle(document.getElementById('btnMarcarValidado')).display };
  });
  expect(r.badge.toLowerCase()).toContain('enviado');
  expect(r.validar).not.toBe('none');
});

test('Corrección de Movimiento: el resumen de cambios sale solo y en palabras sencillas', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  const frases = await page.evaluate(() => {
    estado.biologicos = [{ id: 'b1', clave: 'BCG', nombre_excel: 'BCG' }];
    const antes = { r1: { id: 'r1', biovac_lotes: { biologico_id: 'b1', numero_lote: 'L1' }, existencia_anterior_frascos: 1, aplicadas_a: 5 } };
    const despues = [{ id: 'r1', biovac_lotes: { biologico_id: 'b1', numero_lote: 'L1' }, existencia_anterior_frascos: 2, aplicadas_a: 5 }];
    return resumenCambiosCorreccion(antes, despues);
  });
  expect(frases).toEqual(['Se editó la existencia anterior de BCG (lote L1), de 1 a 2']);
});

test('Chips de hojas (municipal): sin cambios no hay punto amarillo; con cambios sin guardar sí', async ({ page }) => {
  await abrir(page, 'MUNICIPAL');
  await page.waitForSelector('#dockPasosMun', { timeout: 15000 });
  await page.click('#munCtaSiguiente');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.locator('#munBarraRevision .mun-hoja-pildora.punto')).toHaveCount(0);
  await page.evaluate(() => { const el = document.querySelector('input[id^="sisb_"]'); if (el) { el.value = '3'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
  await page.waitForTimeout(400);
  await expect(page.locator('#munBarraRevision .mun-hoja-pildora.punto')).toHaveCount(1);
});

test('Resumen de unidades (municipal): «Copiar pendientes de enviar» copia solo las que faltan, por CLUES', async ({ page }) => {
  await page.addInitScript(() => { window.__copiado = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copiado = t; } }, configurable: true }); });
  await abrir(page, 'MUNICIPAL');
  await page.waitForSelector('#munEnvios .mun-unidad', { timeout: 15000 });
  const sin = await page.locator('#munEnvios .mun-unidad.vacio').count();
  const btn = page.locator('#munCopiarPendientes');
  await expect(btn).toHaveAttribute('aria-label', new RegExp(`${sin} unidades`));
  await btn.click();
  const texto = await page.evaluate(() => window.__copiado);
  expect(texto).toMatch(/\*SINBA-SIS de \w+ \d{4}\*/);
  expect(texto).toContain('*unidades de salud*');
  await expect(btn).toHaveClass(/copiado/);   // el logo de WhatsApp pasó a «copiar»
  expect(texto.split('\n').filter((l) => l.startsWith('•')).length).toBe(sin);
  const clues = await page.locator('#munEnvios .mun-unidad.vacio').evaluateAll((els) => els.map((e) => e.dataset.clues));
  clues.forEach((c) => expect(texto).toContain(c));
  const enviadas = await page.locator('#munEnvios .mun-unidad:not(.vacio)').evaluateAll((els) => els.map((e) => e.dataset.clues));
  enviadas.forEach((c) => expect(texto).not.toContain(c));
});

test('Resumen de unidades en el celular: las tarjetas caben en la pantalla y nada queda cortado', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await abrir(page, 'MUNICIPAL');
  await page.waitForSelector('#munEnvios .mun-unidad', { timeout: 15000 });
  const r = await page.evaluate(() => {
    const card = document.querySelector('#munEnvios .mun-unidad');
    card.querySelector('.mun-u-txt b').textContent = 'CENTRO DE SALUD SAN ANTONIO DE LA PUNTA CON NOMBRE MUY LARGO';
    card.querySelector('.mun-u-txt small').textContent = 'QTSSA001822 · Validado por Ana María Ramírez Munguía, 1 dic · sin movimiento';
    const grid = document.querySelector('#munEnvios .mun-grid').getBoundingClientRect();
    const fuera = [...document.querySelectorAll('#munEnvios .mun-unidad, #munEnvios .mun-pill')].filter((e) => e.getBoundingClientRect().right > grid.right + 1).length;
    const cortados = [...card.querySelectorAll('.mun-u-txt b, .mun-u-txt small')].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
    return { fuera, cortados, desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  expect(r.fuera).toBe(0);
  expect(r.cortados).toBe(0);
  expect(r.desborde).toBeLessThanOrEqual(0);
});

for (const [cuadra, clase] of [[false, true], [true, false]]) {
  test(`Municipal: «Validar» ${cuadra ? 'no se marca' : 'se marca en rojo con ≠'} cuando el paloteo ${cuadra ? 'cuadra' : 'no cuadra'} con el Movimiento`, async ({ page }) => {
    await abrir(page, 'MUNICIPAL');
    await page.evaluate(async (cuadra) => {
      const F = window.__FAKE;
      const mes = Number(document.getElementById('selMes').value);
      const anio = Number(document.getElementById('selAnio').value);
      F.tables.sis_variables.length = 0;
      estado.unidadesClues = [{ id: 'ua', clues: 'QTSSA00000A', nombre: 'Unidad A', municipio: 'QUERETARO' }];
      const sel = document.getElementById('selUnidadRevision');
      sel.innerHTML = '<option value="ua">A</option>';
      F.tables.sis06p_capturas.length = 0;
      F.tables.sis06p_capturas.push({ id: 'ca', clues: 'QTSSA00000A', unidad: 'Unidad A', municipio: 'QUERETARO', mes, anio, estado: 'ENVIADO', valores: {}, ajustes: {} });
      const real = estado.db;
      estado.db = new Proxy(real, { get(t, p) {
        if (p === 'rpc') return async (n, a) => (n === 'sis06p_comparativo'
          ? { data: [{ clues: 'QTSSA00000A', etiqueta: 'BCG', paloteo: 10, aplicado: cuadra ? 10 : 7, coincide: cuadra }], error: null }
          : t.rpc(n, a));
        return t[p];
      } });
      document.getElementById('panelSIS06P').style.display = 'block';
      sel.value = 'ua';
      await SIS06PBiovac.init();
    }, cuadra);
    const btn = page.locator('#btnMarcarValidado');
    if (clase) await expect(btn).toHaveClass(/con-diferencias/);
    else await expect(btn).not.toHaveClass(/con-diferencias/);
  });
}
