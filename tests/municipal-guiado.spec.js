// Cierre mensual guiado del MUNICIPAL (municipal_guiado.js) sobre biovac.html real,
// con un Supabase simulado (tests/fixtures/fake-biovac.js). Cubre los 4 pasos,
// los puntos de avance, la navegación entre unidades, el paso automático a la
// siguiente por validar y la habilitación del CSV oficial.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FAKE = fs.readFileSync(path.join(__dirname, 'fixtures', 'fake-biovac.js'), 'utf8');
const RUIDO = /sentry|favicon|Failed to load resource|net::ERR|ERR_BLOCKED|Manifest|preload|fonts\.g|googleapis|unpkg|gstatic|cdn|ResizeObserver|DevTools|posthog/i;

async function abrir(page, rol) {
  const errores = [];
  page.on('pageerror', (e) => errores.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('CONSOLE: ' + m.text().slice(0, 240)); });
  page.on('dialog', (d) => d.accept());
  await page.route(/unpkg\.com\/@supabase\/supabase-js/, (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE }));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com/, (r) => r.abort());
  await page.clock.setFixedTime(new Date('2026-10-15T12:00:00'));   // fija el periodo que se reporta (septiembre) sin importar cuándo corra la prueba
  if (rol) await page.addInitScript((r) => { window.__FAKE_ROL__ = r; }, rol);
  await page.goto('/biovac.html', { waitUntil: 'load' });
  await page.waitForSelector('#dockPasosMun', { timeout: 15000 });
  return errores;
}
const fake = (page, expr) => page.evaluate(`(() => { const F = window.__FAKE; return ${expr}; })()`);

test.use({ viewport: { width: 1400, height: 1000 } });

test('Municipal: cierre guiado en 4 pasos', async ({ page }) => {
  const errores = await abrir(page);

  // --- Paso 1: envíos --------------------------------------------------------
  await expect(page.locator('body')).toHaveClass(/mun-guiado/);
  await expect(page.locator('#dockPasosMun .hoja-tab')).toHaveCount(4);
  await expect(page.locator('#dockHojas')).toBeHidden();
  await expect(page.locator('#selUsuario')).toBeHidden();                    // el municipal ya no ve campos que no le sirven
  await expect(page.locator('#wrapUnidadRevision')).toBeHidden();                     // las 6 pestañas viejas ya no estorban
  await expect(page.locator('#rutaMes .ruta-paso')).toHaveCount(4);
  await expect(page.locator('#munEnvios .mun-unidad')).toHaveCount(4);
  await expect(page.locator('#munEnvios button.pt')).toHaveCount(4);
  await expect(page.locator('#munEnvios button.pt.parcial')).toHaveCount(2);   // por validar
  await expect(page.locator('#munEnvios button.pt.completo')).toHaveCount(1);
  await expect(page.locator('#munCtaSiguiente')).toContainText('(2)');
  await page.click('.mun-chip[data-filtro="ENVIADO"]');
  await expect(page.locator('#munEnvios .mun-unidad')).toHaveCount(2);
  await page.click('.mun-chip[data-filtro="todas"]');
  await expect(page.locator('#pildoraMun1')).toHaveText('3/4');

  // --- Paso 2: revisión unidad por unidad -------------------------------------
  await page.click('#munCtaSiguiente');
  await expect(page.locator('#munBarraRevision')).toBeVisible();
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Alfa');
  await expect(page.locator('#selUnidadRevision')).toHaveValue('un-a');
  await expect(page.locator('#panelSIS06P')).toBeVisible();
  await page.click('#munNext');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Beta');
  await expect(page.locator('#selUnidadRevision')).toHaveValue('un-b');
  await page.click('#munNext');   // las flechas recorren las unidades; al validar se salta solo a la siguiente
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Gamma');
  await page.selectOption('#munRevSelect', 'QTSSA000004');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Delta');
  await page.click('#munBarraRevision .mun-hoja[data-hoja="btnSeccionCEH"]');
  await expect(page.locator('#panelCEH')).toBeVisible();
  await expect(page.locator('#munBarraRevision .mun-hoja[data-hoja="btnSeccionCEH"]')).toHaveClass(/activo/);

  // Validar de verdad (botón de la barra + confirmación): se abre sola la siguiente por validar
  await page.click('#munBarraRevision .pt[data-clues="QTSSA000001"]');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Alfa');
  await expect(page.locator('#btnMarcarValidado')).toBeVisible();
  await page.click('#btnMarcarValidado');
  await page.click('#modalBtnAceptar');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Gamma');
  await expect(page.locator('#pildoraMun2')).toHaveText('2/4');
  expect(await fake(page, "F.seg.find((f) => f.clues === 'QTSSA000001').estado")).toBe('VALIDADO');

  // --- Paso 3: concentrado ----------------------------------------------------
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="3"]');
  await expect(page.locator('#panelMunConcentrado')).toBeVisible();
  await expect(page.locator('#munBarraRevision')).toBeHidden();
  await expect(page.locator('#panelSIS06P')).toBeHidden();
  await expect(page.locator('#munConcComparativo')).toContainText('C.S. Gamma');   // la única que aún tiene diferencia
  // Tres fases en orden, cada archivo con su botón de descarga en la misma pantalla
  await expect(page.locator('#panelMunConcentrado .mun-fase')).toHaveCount(3);
  await expect(page.locator('#munVerifEstado')).toContainText('por revisar');
  // Una sola caja de pendientes: dice qué falta y cada renglón lleva directo a donde se arregla; el paso 3 de la ruta lo refleja
  await expect(page.locator('#munPendientes')).toContainText('por resolver antes de entregar');
  await expect(page.locator('#munPendientes [data-pend-ir="munDetConciliacion"]')).toContainText('paloteo distinto a su Movimiento');
  await expect(page.locator('#rutaMes .ruta-paso[data-mpaso="3"]')).toHaveClass(/alerta/);
  await page.click('#munPendientes [data-pend-ir="munDetConciliacion"]');
  await expect(page.locator('#munDetConciliacion')).toHaveAttribute('open', '');
  await expect(page.locator('#panelMunConcentrado [data-descarga]')).toHaveCount(4);
  // La conciliación de biológico vive aquí con los demás archivos: abre su ventana con el municipio ya elegido
  await page.click('#panelMunConcentrado [data-descarga="conciliacion"]');
  const dlgConc = page.getByRole('dialog', { name: /Conciliación de biológico 2026/ });
  await expect(dlgConc).toBeVisible();
  await expect(dlgConc.locator('#concMun')).toHaveValue('QUERETARO');
  await page.keyboard.press('Escape');
  await expect(dlgConc).toHaveCount(0);
  await expect(page.locator('#panelMunConcentrado [data-descarga="conc"]')).toBeEnabled();
  await expect(page.locator('#panelMunConcentrado [data-descarga="csv"]')).toBeDisabled();   // faltan unidades por validar
  await expect(page.locator('#munMovEstadoFase')).toContainText('Sin iniciar');
  await expect(page.locator('#rutaMes .ruta-paso[aria-current="step"]')).toContainText('Concentrado');
  if (process.env.GUARDAR_CAPTURAS) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(process.env.GUARDAR_CAPTURAS, 'paso3.png'), fullPage: true }); }
  await page.click('#munVerMovimiento');
  await expect(page.locator('#munMovBarra')).toBeVisible();
  await expect(page.locator('#munMovBarra .mun-guia li')).toHaveCount(3);
  await expect(page.locator('#munMovExcel')).toBeVisible();
  await expect(page.locator('#munMovSigue .qs-ceja')).toHaveText('Qué te toca');
  await expect(page.locator('#munMovSigue h3')).not.toBeEmpty();
  if (process.env.GUARDAR_CAPTURAS) await page.screenshot({ path: path.join(process.env.GUARDAR_CAPTURAS, 'movimiento.png') });
  await page.click('#munVolverConcentrado');
  await expect(page.locator('#panelMunConcentrado')).toBeVisible();
  // Teclado: los pasos de arriba responden a Enter
  // locator.press = enfocar + Enter en un solo paso, y se espera a que la ruta se asiente antes de seguir: la barra de pasos
  // se vuelve a pintar tras cada cambio de paso, y un focus() suelto podía quedar en un botón ya reemplazado (Enter perdido).
  await expect(page.locator('#munPendientes')).not.toHaveClass(/carga/);   // el concentrado ya terminó de revisar (no repinta la ruta a media prueba)
  await page.locator('#rutaMes .ruta-paso[data-mpaso="1"]').press('Enter');
  await expect(page.locator('#munEnvios')).toBeVisible();
  await expect(page.locator('#rutaMes .ruta-paso[aria-current="step"]')).toContainText('Envíos');
  // La barra se vuelve a dibujar sola cuando llegan datos: quien va con teclado no debe perder el foco ni el Enter.
  await page.locator('#rutaMes .ruta-paso[data-mpaso="3"]').focus();
  await page.evaluate(() => window.MunicipalGuiado.refrescarFilas());
  await expect(page.locator('#rutaMes .ruta-paso[data-mpaso="3"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panelMunConcentrado')).toBeVisible();
  await expect(page.locator('#panelMunConcentrado h2')).toBeFocused();

  // --- Paso 4: entrega --------------------------------------------------------
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="4"]');
  await expect(page.locator('#panelMunEntrega')).toBeVisible();
  await expect(page.locator('#munCheck li').first()).toContainText('2 de 4');
  await expect(page.locator('#munDescargarCSV')).toBeDisabled();             // faltan unidades por validar
  await fake(page, 'F.validarTodas()');
  await page.selectOption('#selMes', { index: 0 });
  await page.selectOption('#selMes', { index: 9 });
  await expect(page.locator('#munDescargarCSV')).toBeEnabled();
  await expect(page.locator('#munPublicar')).toHaveCount(0);                  // «Cargar a indicadores» es solo de Jurisdicción/Admin
  await expect(page.locator('#munCheck li.ok')).toHaveCount(3);              // validadas, paloteo=Movimiento y Movimientos de las unidades guardados
  await expect(page.locator('#munCheckAbiertas')).toContainText('Ninguna unidad tiene el Movimiento abierto en corrección');
  await expect(page.locator('#munCheck li.aviso')).toContainText('informativo');   // recibido vs requisición no bloquea

  // Ayuda contextual
  await page.click('#panelMunEntrega [data-ayuda="mun_entrega"]');
  await expect(page.locator('#ayudaOverlay.abierto')).toBeVisible();
  await page.keyboard.press('Escape');

  expect(errores).toEqual([]);
});

test('Jurisdicción en Movimiento: el cierre guiado trabaja con los hospitales', async ({ page }) => {
  const errores = await abrir(page, 'JURISDICCIONAL');

  // Paso 1: solo los hospitales, revisables; los municipios se consultan en el concentrado
  await expect(page.locator('#tituloPagina')).toHaveText('SINBA-SIS · Cierre de hospitales');
  await expect(page.locator('#munEnvios .mun-otro')).toHaveCount(0);              // los municipios ya no se listan aquí
  await expect(page.locator('#munEnvios .mun-aviso a[href="biovac_jurisdiccion.html"]')).toBeVisible();   // van al concentrado
  // y siempre hay un regreso visible al concentrado jurisdiccional (de donde llega la jurisdicción)
  await expect(page.locator('#munVolverJuris')).toBeVisible();
  await expect(page.locator('#munVolverJuris')).toHaveAttribute('href', 'biovac_jurisdiccion.html');
  await expect(page.locator('#munVolverJuris')).toContainText('Volver al concentrado jurisdiccional');
  // accesibilidad: navegación con nombre, ubicación actual marcada, objetivo táctil de 44 px y orden lógico (debajo de "Volver a SIREVAQ")
  await expect(page.locator('nav#munUbicacion')).toHaveAttribute('aria-label', 'Ubicación en el SINBA-SIS');
  await expect(page.locator('nav#munUbicacion [aria-current="page"]')).toHaveText('Cierre de hospitales');
  expect((await page.locator('#munVolverJuris').boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.querySelector('a.volver').nextElementSibling.id)).toBe('munUbicacion');
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('munUbicacion')).position)).toBe('sticky');
  await page.locator('#munVolverJuris').focus();
  await expect(page.locator('#munVolverJuris')).toBeFocused();
  await expect(page.locator('#munEnvios .mun-unidad')).toHaveCount(2);            // NHGQ y HENM
  await expect(page.locator('#pildoraMun1')).toHaveText('1/2');
  await expect(page.locator('#munCtaSiguiente')).toContainText('(1)');
  await expect(page.locator('#munSigueJuris h3')).toContainText('Te toca validar');
  await expect(page.locator('#munSigueJuris [data-qs="revisar"]')).toBeVisible();

  // Paso 2: solo se navega entre hospitales
  await page.click('#munCtaSiguiente');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('NHGQ');
  await expect(page.locator('#munRevSelect option')).toHaveCount(2);
  await expect(page.locator('#selUnidadRevision')).toHaveValue('un-h1');
  await page.click('#munNext');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('HENM');

  // Paso 3: el Movimiento de la jurisdicción vive en su propia página
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="3"]');
  await expect(page.locator('#panelMunConcentrado a[href="biovac_jurisdiccion.html"]')).toBeVisible();
  await expect(page.locator('#munVerMovimiento')).toHaveCount(0);
  await expect(page.locator('#panelMunConcentrado .mun-chip')).toHaveCount(2);     // NHG y HENM

  // Paso 4: entrega por hospital
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="4"]');
  await expect(page.locator('#munCheck li').first()).toContainText('0 de 1');
  await expect(page.locator('#munDescargarCSV')).toBeDisabled();
  await expect(page.locator('#munPublicar')).toBeVisible();                       // Jurisdicción sí puede cargar a indicadores a mano
  expect(errores).toEqual([]);
});

test('El SIS abre en el mes que se reporta (el anterior) y el selector lo explica', async ({ page }) => {
  await abrir(page);
  const esperado = await page.evaluate(() => {
    const d = new Date();
    return d.getMonth() === 0 ? { mes: 12, anio: d.getFullYear() - 1 } : { mes: d.getMonth(), anio: d.getFullYear() };
  });
  await expect(page.locator('#selMes')).toHaveValue(String(esperado.mes));
  await expect(page.locator('#selAnio')).toHaveValue(String(esperado.anio));
  await expect(page.locator('#chipPeriodo')).toContainText('mes que se reporta');
  await expect(page.locator('#chipPeriodo')).toHaveClass(/reporta/);
  // El mes en curso se distingue como "aún no se reporta"
  const actual = await page.evaluate(() => new Date().getMonth() + 1);
  await page.selectOption('#selMes', String(actual));
  if (actual !== esperado.mes) await expect(page.locator('#chipPeriodo')).toContainText('mes en curso');
});

test('Municipal: la barra de abajo lleva entre pasos y no hay botones repetidos de Volver/Continuar dentro del concentrado ni la entrega', async ({ page }) => {
  await abrir(page);
  // Paso 2 -> volver a la lista de unidades (paso 1)
  await page.click('#munCtaSiguiente');
  await expect(page.locator('#munBarraRevision')).toBeVisible();
  await page.click('#munVolverLista');
  await expect(page.locator('#munEnvios .mun-unidad')).toHaveCount(4);
  // La barra de abajo es el único camino entre pasos (sin botones repetidos dentro de cada paso)
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="3"]');
  await expect(page.locator('#panelMunConcentrado')).toBeVisible();
  await expect(page.locator('#munVolverUnidades, #munIrEntrega, #munVolverConcentradoEnt')).toHaveCount(0);
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="1"]');
  await expect(page.locator('#munEnvios .mun-unidad')).toHaveCount(4);
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="4"]');
  await expect(page.locator('#panelMunEntrega')).toBeVisible();
  await expect(page.locator('#munVolverConcentradoEnt')).toHaveCount(0);
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="3"]');
  await expect(page.locator('#panelMunConcentrado')).toBeVisible();
});

test('Municipal: una unidad que no envía se deja "sin envío" (con motivo) y no bloquea; se puede deshacer', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#pildoraMun1')).toHaveText('3/4');
  // Beta (borrador, sin enviar) -> abrirla y continuar sin ella
  await page.click('#munEnvios .mun-unidad[data-clues="QTSSA000002"]');
  await expect(page.locator('#munBarraRevision .mun-rev-unidad b')).toHaveText('C.S. Beta');
  await page.click('#munSinEnvio');
  await expect(page.locator('#modalTitulo')).toHaveText('Continuar sin esta unidad');
  await page.click('#modalBtnAceptar');                                   // sin motivo no avanza
  await expect(page.locator('#modalOverlay')).toHaveClass(/abierto/);
  await page.fill('#modalInputMotivo', 'Falla de internet en la unidad');
  await page.click('#modalBtnAceptar');
  await expect(page.locator('#munQuitarSinEnvio')).toBeVisible();
  await expect(page.locator('#pildoraMun1')).toHaveText('3/3');           // ya no se espera su envío
  await page.click('#munVolverLista');
  await expect(page.locator('#munEnvios .mun-unidad[data-clues="QTSSA000002"] .mun-pill.omitida')).toHaveText('Sin envío');
  await expect(page.locator('#munEnvios .mun-unidad[data-clues="QTSSA000002"]')).toContainText('Falla de internet');
  // Deshacer
  await page.click('#munEnvios .mun-unidad[data-clues="QTSSA000002"]');
  await page.click('#munQuitarSinEnvio');
  await expect(page.locator('#munSinEnvio')).toBeVisible();
  await expect(page.locator('#pildoraMun1')).toHaveText('3/4');
});

test('CSV para estadística: muestra la pantalla "Generando CSV" con avance y los clics repetidos no lo duplican', async ({ page }) => {
  await abrir(page);
  await page.click('#dockPasosMun .hoja-tab[data-mpaso="4"]');
  await fake(page, 'F.validarTodas()');
  await page.selectOption('#selMes', { index: 0 });
  await page.selectOption('#selMes', { index: 9 });
  await expect(page.locator('#munDescargarCSV')).toBeEnabled();

  // El servidor tarda (un municipio grande son ~15,000 filas por bloques): se simula una lectura lenta con avance.
  await page.evaluate(() => {
    window.__llamadasCSV = 0;
    window.SIS_CSV.filasDeMunicipio = async (db, muni, mes, anio, onProgreso) => {
      window.__llamadasCSV++;
      await new Promise((r) => setTimeout(r, 600)); onProgreso(1000);
      await new Promise((r) => setTimeout(r, 600)); onProgreso(2110);
      return [];   // sin filas: termina con aviso y sin descargar nada
    };
  });
  await page.click('#munDescargarCSV');
  const pantalla = page.locator('#sisGenCsv');
  await expect(pantalla).toBeVisible();
  await expect(pantalla).toContainText('Generando CSV para estadística');
  await expect(page.locator('#sisGenCsvAvance')).toContainText('1,000 filas', { timeout: 3000 });
  // La pantalla cubre todo: un segundo clic directo al botón no llega, y aunque se forzara no duplica la generación
  await page.locator('#munDescargarCSV').dispatchEvent('click');
  await expect(pantalla).toBeHidden({ timeout: 5000 });
  expect(await page.evaluate(() => window.__llamadasCSV)).toBe(1);
});
