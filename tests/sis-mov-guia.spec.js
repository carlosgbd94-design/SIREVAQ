// Movimiento de Biológico, ayudas para la UNIDAD (sis_mov_guia.js): pendientes con «Ir», lote en negativo, A.R.F. apartado
// y COVID-19 «de las semanas a las columnas». Página real con el Supabase simulado.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

async function abrir(page) {
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#campoPeriodo', { state: 'attached' });
  await page.waitForTimeout(1500);
}

async function pintar(page) {
  await page.evaluate(() => {
    const fila = (id, bio, n, ant, o = {}) => ({ id, categoria: o.cat || 'NORMAL', existencia_anterior_frascos: ant, recibido_frascos: 0, aplicadas_a: o.a || 0, aplicadas_b: 0, desechadas_a: 0, desechadas_b: 0, existencia_final_frascos: ant, observaciones: null, biovac_lotes: { id: 'l' + id, numero_lote: n, caducidad: '2028-03-31', biologico_id: bio, dosis_por_frasco_override: null } });
    const bio = (id, clave, nombre, orden, dpf, regla) => ({ id, clave, nombre_excel: nombre, bloque_id: 'b1', orden_en_bloque: orden, presentacion: 'FRASCO', dosis_por_frasco: dpf, regla_especial: regla || null, vigente_desde: '2020-01-01', vigente_hasta: null });
    estado.perfil = { rol: 'UNIDAD', clues: 'QTSSA000001', usuario: 'prueba' };
    estado.bloques = [{ id: 'b1' }];
    estado.biologicos = [bio('srp', 'SRP', 'SRP', 1, 1), bio('mod', 'COVID_MODERNA', 'COVID-19 Moderna', 2, 5, 'SPLIT_DOSE')];
    estado.renglones = [fila('1', 'srp', 'LOTE-A', 10, { a: 14 }), fila('2', 'srp', 'LOTE-ARF', 3, { cat: 'ARF' }), fila('3', 'mod', 'LOTE-M', 20)];
    estado.ultimasEdicionesJurisdiccion = new Map();
    estado.sis06pTotales = { SRP: { paloteo: 14, claves: ['SRP'], etiqueta: 'SRP' }, COVID_MODERNA: { paloteo: 15, claves: ['COVID_MODERNA'], etiqueta: 'COVID-19' } };
    estado.movimiento = { id: 'm1', estado: 'BORRADOR', anio: 2026, mes: 11, unidad_id: 'un-a', fecha_corte: '2026-11-30' };
    estado.anteriorEditable = false;
    // las casillas se guardan solas al salir: escritura simulada que sí responde
    estado.db = { from: () => { const api = { update: () => api, eq: () => api, select: () => api, single: async () => ({ data: { existencia_final_frascos: 1 }, error: null }), maybeSingle: async () => ({ data: null, error: null }), then: (ok) => Promise.resolve({ data: [], error: null }).then(ok) }; return api; }, rpc: async () => ({ data: [], error: null }) };
    window.SIS06PBiovac.covidMovimiento = () => ({ semanas: 2, modNino: 10, modAdulto: 10, pfizer: 0 });
    document.getElementById('btnSeccionMovimiento').classList.add('activo');
    render();
  });
}

test.use({ viewport: { width: 1400, height: 900 } });
// El Movimiento de las pruebas es de nov-2026: el reloj se fija en diciembre, cuando el mes que se reporta por omisión es noviembre.
test.beforeEach(async ({ page }) => { await page.clock.install({ time: new Date('2026-12-05T12:00:00') }); });

test('Pendientes: el lote en negativo sale primero, con «Ir» a su casilla, y se quita al corregirlo', async ({ page }) => {
  await abrir(page);
  await pintar(page);
  const panel = page.locator('#movPendientes');
  await expect(panel.locator('li').first()).toContainText('LOTE-A quedó en negativo');
  await expect(page.locator('tr.mg-negativa')).toContainText('4 dosis más de las que había (10)');
  await panel.locator('li').first().locator('.mg-ir').click();
  const casilla = page.locator('input[data-renglon="1"][data-campo="aplicadas_a"]');
  await expect(casilla).toBeFocused();
  await casilla.fill('10');
  await expect(page.locator('tr.mg-negativa')).toHaveCount(0);
  await expect(panel).not.toContainText('negativo');
  await expect(panel).toContainText('SRP: faltan 4 dosis por anotar');
});

test('A.R.F. no ofrece casillas de aplicadas: dice que está apartado', async ({ page }) => {
  await abrir(page);
  await pintar(page);
  await expect(page.locator('tr.categoria-arf .mg-apartado')).toContainText('no se aplica');
  await expect(page.locator('input[data-renglon="2"][data-campo^="aplicadas"]')).toHaveCount(0);
});

test('COVID-19: cada columna dice cuántas van según las semanas, sin rellenar nada', async ({ page }) => {
  await abrir(page);
  await pintar(page);
  const filas = page.locator('.mg-covid tbody tr');
  await expect(filas.nth(0)).toContainText('Faltan 10');
  const nino = page.locator('input[data-renglon="3"][data-campo="aplicadas_a"]');
  await expect(nino).toHaveValue('');
  await nino.fill('10');
  await expect(filas.nth(0)).toContainText('Listo');
  await expect(filas.nth(1)).toContainText('Faltan 10');
  await expect(page.locator('#movPendientes')).toContainText('COVID-19 Moderna 0.5 mL: faltan 10 dosis');
});

test('COVID-19: el recuadro habla de su vacuna y solo menciona la suma cuando no cuadra', async ({ page }) => {
  await abrir(page);
  await pintar(page);
  const caja = page.locator('[data-sis06p-compara="mod"]');
  await expect(caja).toContainText('Moderna todavía no coincide: faltan 10 dosis de 0.25 mL');
  await expect(caja).not.toContainText('paloteo');
  await page.locator('input[data-renglon="3"][data-campo="aplicadas_a"]').fill('10');
  await page.locator('input[data-renglon="3"][data-campo="aplicadas_b"]').fill('10');
  await expect(caja).toContainText('Moderna coincide con tus reportes semanales: 10 dosis de 0.25 mL y 10 dosis de 0.5 mL.');
  await expect(caja).not.toContainText('suma');            // 10/2 + 10 = 15 = SIS-06-P
});

test('Frasco abierto de COVID-19: sale en pendientes con cuántas sobran y «Ir» lleva a desechadas', async ({ page }) => {
  await abrir(page);
  await pintar(page);
  await page.evaluate(() => {
    estado.biologicos[1].presentacion = 'MULTIDOSIS';
    estado.biologicos[1].frasco_desecho_mismo_dia = true;
    estado.renglones[2].aplicadas_b = 3;
    render();
  });
  const item = page.locator('#movPendientes li', { hasText: 'queda un frasco abierto' });
  await expect(item).toContainText('LOTE-M');
  await expect(item).toContainText('Sobran 2 dosis de 0.5 mL (o 4 de 0.25 mL)');
  await item.locator('.mg-ir').click();
  const casilla = page.locator('input[data-renglon="3"][data-campo="desechadas_a"]');
  await expect(casilla).toBeFocused();
  await casilla.fill('4');
  await expect(item).toHaveCount(0);
});
