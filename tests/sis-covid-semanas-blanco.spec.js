// SINBA-SIS, revisores: una unidad que envió sin ningún reporte semanal de COVID-19 (octubre-2026 tecleado a mano).
// La hoja muestra lo enviado y el editor ofrece las semanas del mes en blanco; solo se guarda la que reciba dosis.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

test.use({ viewport: { width: 1400, height: 1000 } });

test('Revisor: sin semanas capturadas el editor de COVID-19 las muestra en blanco y solo guarda la que tenga dosis', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-12T12:00:00'));
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => { window.__FAKE_ROL__ = 'MUNICIPAL'; });
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#campoPeriodo', { state: 'attached' });
  await page.waitForTimeout(1500);

  await page.evaluate(async () => {
    const F = window.__FAKE;
    estado.perfil = Object.assign({}, estado.perfil, { rol: 'MUNICIPAL' });
    document.getElementById('selUnidadRevision').value = 'un-a';
    document.getElementById('selMes').value = '10';
    document.getElementById('selAnio').value = '2026';
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push({ id: 'c1', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', mes: 10, anio: 2026, estado: 'VALIDADO', valores: {}, ajustes: {}, updated_at: '2026-11-03T00:00:00Z' });
    F.tables.covid_capturas = [];
    F.tables.campanas = [{ id: 'k1', nombre: 'Campaña Influenza 2026-2027', fecha_inicio: '2026-10-01', fecha_fin: '2027-04-30' }];
    window.__upserts = [];
    const real = estado.db;
    estado.db = new Proxy(real, { get(t, p) {
      if (p === 'from') return (tabla) => {
        const api = t.from(tabla);
        if (tabla === 'covid_capturas') api.upsert = async (rec) => { window.__upserts.push(rec); return { error: null }; };
        return api;
      };
      return t[p];
    } });
    await SIS06PBiovac.init();
    await SIS06PBiovac.abrirEditorCovid();
  });

  await expect(page.locator('#detalleSISOverlay')).toHaveClass(/abierto/);
  const semanas = page.locator('.ed-th-sem');
  expect(await semanas.count()).toBeGreaterThan(1);
  await expect(page.locator('.ed-vacio')).toContainText('se muestran en blanco');
  await expect(page.locator('.ed-nueva')).toHaveCount(0);

  await page.locator('.ed-cov-in[data-m="MODERNA"][data-r="c3"]').first().fill('3');
  await page.locator('#detalleSISPie button', { hasText: 'Guardar cambios' }).click();
  await expect.poll(() => page.evaluate(() => window.__upserts.length)).toBe(1);
  await page.waitForTimeout(500);
  const up = await page.evaluate(() => window.__upserts);
  expect(up.length).toBe(1);   // las semanas en blanco no se guardan como «sin movimiento»
  expect(up[0].valores.MODERNA.c3).toBe(3);
  expect(up[0].sin_movimiento).toBe(false);
});

test('Revisor: si el mes ya se entregó, el editor avisa que la hoja SIS-06-P no cambia', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-12T12:00:00'));
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__FAKE_ROL__ = 'ADMIN'; });
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#campoPeriodo', { state: 'attached' });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const F = window.__FAKE;
    estado.perfil = Object.assign({}, estado.perfil, { rol: 'ADMIN' });
    document.getElementById('selUnidadRevision').value = 'un-a';
    document.getElementById('selMes').value = '10';
    document.getElementById('selAnio').value = '2026';
    F.tables.sis06p_capturas.length = 0;
    F.tables.sis06p_capturas.push({ id: 'c1', clues: 'QTSSA000001', unidad: 'C.S. Alfa', municipio: 'QUERETARO', mes: 10, anio: 2026, estado: 'VALIDADO', valores: {}, ajustes: {} });
    F.tables.covid_capturas = [];
    F.tables.sis_config = [{ clave: 'sis_mes_entregado_hasta', valor: '2026-10-01' }];
    F.tables.campanas = [{ id: 'k1', nombre: 'Campaña Influenza 2026-2027', fecha_inicio: '2026-10-01', fecha_fin: '2027-04-30' }];
    await SIS06PBiovac.init();
    await SIS06PBiovac.abrirEditorCovid();
  });
  await expect(page.locator('.ed-entregado')).toContainText('no modifica la hoja SIS-06-P');
  await expect(page.locator('.ed-vacio').last()).not.toContainText('quedará con la suma');
});
