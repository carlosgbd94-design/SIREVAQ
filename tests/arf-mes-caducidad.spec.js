// A.R.F.: el lote que caduca en el mes todavía se puede liberar; al desechar Moderna se reparte niño/adulto.
// Página real con el Supabase simulado.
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
async function conArf(page, caducidad) {
  await abrir(page);
  await pintar(page);
  await page.evaluate((cad) => {
    const base = estado.renglones[2];
    estado.movimiento.mes = 12;
    estado.movimiento.fecha_corte = '2026-12-31';
    estado.renglones = [{ ...base, id: '9', categoria: 'ARF', existencia_anterior_frascos: 33, existencia_final_frascos: 33, biovac_lotes: { ...base.biovac_lotes, numero_lote: '3062813', caducidad: cad } }];
    window.__rpc = [];
    const db = estado.db;
    estado.db = { from: db.from, rpc: async (nombre, args) => { window.__rpc.push([nombre, args]); return { data: null, error: { message: 'simulado' } }; } };
    render();
  }, caducidad);
}

test('A.R.F. que caduca este mes: conserva Dictamen favorable y «Mover» a Normal', async ({ page }) => {
  await conArf(page, '2026-12-31');
  await expect(page.locator('tr.categoria-arf .badge-vencido')).toContainText('Caduca este mes');
  await page.locator('[data-action="toggle-resolver"][data-renglon="9"]').click();
  await expect(page.locator('[data-panel-arf="9"] input[value="REUTILIZAR"]')).toBeEnabled();
  await expect(page.locator('[data-panel-arf="9"] input[value="REUTILIZAR"]')).toBeChecked();
  await expect(page.locator('[data-reparto-arf]')).toBeHidden();
  await expect(page.locator('[data-panel-mover="9"] [data-mover-destino] option[value="NORMAL"]')).toHaveCount(1);
});

test('A.R.F. de un mes anterior: solo se desecha, repartiendo 0.25 y 0.5 mL', async ({ page }) => {
  await conArf(page, '2026-11-30');
  await expect(page.locator('[data-panel-mover="9"] [data-mover-destino] option[value="NORMAL"]')).toHaveCount(0);
  await page.locator('[data-action="toggle-resolver"][data-renglon="9"]').click();
  const panel = page.locator('[data-panel-arf="9"]');
  await expect(panel.locator('input[value="REUTILIZAR"]')).toBeDisabled();
  await expect(panel.locator('[data-arf-adulto]')).toHaveValue('165');
  await panel.locator('[data-arf-nino]').fill('30');
  await expect(panel.locator('[data-arf-adulto]')).toHaveValue('150');
  await panel.locator('[data-action="confirmar-resolver-arf"]').click();
  await page.locator('#modalOverlay').getByRole('button', { name: 'Desechar' }).click();
  await expect.poll(() => page.evaluate(() => window.__rpc.filter((c) => c[0] === 'biovac_dictamen_arf').map((c) => [c[1].p_resultado, c[1].p_dosis_fraccionada]))).toEqual([['DESECHAR', 30]]);
});
