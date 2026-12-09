// Correcciones de Jurisdicción: con muchas quedan plegadas para no tapar la revisión del mes.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');

async function abrir(page, rol) {
  await page.clock.setFixedTime(new Date(2026, 11, 7, 12, 0));
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  if (rol) await page.addInitScript((r) => { window.__FAKE_ROL__ = r; }, rol);
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#campoPeriodo', { state: 'attached' });
  await page.waitForTimeout(1500); // el arranque consulta sus propias correcciones; se pintan las de prueba después
}

async function pintar(page, cuantas) {
  await page.evaluate((n) => {
    estado.correccionesPendientes = Array.from({ length: n }, (_, i) => ({
      correccion_id: 'c' + i, biologico: 'BCG', numero_lote: 'L' + i, categoria: 'NORMAL', mes: 11, anio: 2026,
      campo: 'dosis_desechadas', valor_anterior: 0, valor_nuevo: 1, usuario: 'ADMINISTRADOR', creado_en: '2026-12-04T10:00:00Z', motivo: 'Prueba'
    }));
    renderCorreccionesPendientes();
  }, cuantas);
}

test('Correcciones: muchas se pliegan con un botón; pocas se ven de una vez', async ({ page }) => {
  await abrir(page);

  const lista = page.locator('#alertaCorreccionesLista');
  const boton = page.locator('#btnVerCorrecciones');
  await pintar(page, 12);
  await expect(lista).toBeHidden();
  await expect(boton).toHaveText(/Ver los 12 cambios/);
  await boton.click();
  await expect(lista).toBeVisible();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await boton.click();
  await expect(lista).toBeHidden();

  await pintar(page, 2);
  await expect(lista).toBeVisible();
  await expect(boton).toBeHidden();
});

test('Correcciones: Jurisdicción solo consulta las de unidades, sin darlas por revisadas', async ({ page }) => {
  await abrir(page, 'JURISDICCIONAL');
  await pintar(page, 2);
  await expect(page.locator('#alertaCorreccionesTitulo')).toHaveText('2 corrección(es) de revisión sin confirmar en las unidades');
  await expect(page.locator('#alertaCorreccionesNota')).not.toContainText('tu unidad');
  await expect(page.locator('#btnReconocerTodasCorrecciones')).toBeHidden();
  await expect(page.locator('[data-action="reconocer-correccion"]')).toHaveCount(0);
});
