// Concentrado de Avances de la Temporada invernal (Influenza y COVID-19): las cuentas por municipio y por Jurisdicción.
// No levanta toda la app: monta #secInfluenzaAvances de index.html y el bloque de influenza_module.js con datos simulados.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const modulo = fs.readFileSync(path.join(raiz, 'influenza_module.js'), 'utf8');
const seccion = html.slice(
  html.indexOf('<div id="secInfluenzaAvances"'),
  html.indexOf('<!-- SECCIÓN 2'));
const bloque = modulo.slice(
  modulo.indexOf('// ─── Concentrado de Avances (Influenza y COVID-19)'),
  modulo.indexOf('function renderUnitDetail('));
const iPeso = modulo.indexOf('function metaPesoRubro');
const accesores = modulo.slice(modulo.indexOf('function esCovid()'), modulo.indexOf('}', iPeso) + 1);

const DATOS = `
  var USER = { rol: window.__ROL__ };
  var _vacuna = window.__VAC__;
  var _marcaCovid = 'MODERNA';
  var _campaignConfig = { fecha_inicio: '2026-10-12', fecha_fin: '2027-04-02' };
  var influenzaHoy = function () { return '2026-10-23'; };
  var influenzaSemanaAbre = function (f) { return f; };
  var generateCampaignWeeks = function () { return [{ semana: 42, fecha: '2026-10-16' }, { semana: 43, fecha: '2026-10-23' }, { semana: 44, fecha: '2026-10-30' }]; };
  var infMuniEtiqueta = function (m) { return String(m).toUpperCase() === 'MARQUES' ? 'EL MARQUÉS' : m; };
  var INFLUENZA_RUBROS = [{ id: 'r1' }];
  var DOSIS_POR_FRASCO = 10;
  var INF_MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var FRASCO_DESTINOS = [{ id: 'QUERETARO' }, { id: 'HENM', label: 'HENM', clues: 'H1', hospital: true }];
  var _adminChart = null, _adminInfluenzaTrendChart = null, _adminInfluenzaBreakdownChart = null;
  var exportConcentradoSimpleExcel = function () {}, exportConcentradoDetalladoUnidadesExcel = function () {};
  var _allUnidades = [
    { clues: 'Q1', unidad: 'UMQ UNO', municipio: 'QUERETARO' },
    { clues: 'H1', unidad: 'HENM', municipio: 'QUERETARO' },
    { clues: 'C1', unidad: 'CORREGIDORA UNO', municipio: 'CORREGIDORA' }
  ];
  var _adminMetasArray = [
    { clues: 'Q1', municipio: 'QUERETARO', metas: { r1: 1000 } },
    { clues: 'H1', municipio: 'HENM', metas: { r1: 500 } },
    { clues: 'C1', municipio: 'CORREGIDORA', metas: { r1: 400 } }
  ];
  var _adminCapturasArray = [
    { clues: 'Q1', fecha: '2026-10-16', valores: { r1: 100 } },
    { clues: 'Q1', fecha: '2026-10-23', valores: { r1: 200 } },
    { clues: 'H1', fecha: '2026-10-23', valores: { r1: 50 } },
    { clues: 'C1', fecha: '2026-10-23', valores: { r1: 40 } }
  ];
  // Los frascos de los hospitales se registran con el municipio del hospital (HENM), no el de la unidad: se cuentan por CLUES.
  var _adminFrascosArray = [
    { clues: 'Q1', municipio: 'QUERETARO', cantidad_frascos: 20 },
    { clues: 'H1', municipio: 'HENM', cantidad_frascos: 5 },
    { clues: 'C1', municipio: 'CORREGIDORA', cantidad_frascos: 10 }
  ];
  var _covidMetasArray = [
    { clues: 'Q1', municipio: 'QUERETARO', metas: { c1: 100, c3: 100 } },
    { clues: null, municipio: 'HENM', metas: { c3: 60 } }
  ];
  var _covidCapturasAll = [
    { clues: 'Q1', fecha: '2026-10-23', valores: { MODERNA: { c1: 40, c3: 30 }, PFIZER: { c3: 10 } } },
    { clues: 'H1', fecha: '2026-10-23', valores: { MODERNA: { c3: 20 }, PFIZER: {} } }
  ];
  var _covidDesechadasAll = [];
  var _covidFrascosAll = [
    { clues: 'Q1', marca: 'MODERNA', cantidad_frascos: 10 },
    { clues: 'Q1', marca: 'PFIZER', cantidad_frascos: 5 }
  ];
  var infCapturasVista = function () { return esCovid() ? _covidCapturasAll : _adminCapturasArray; };
`;

async function montar(page, rol, vac) {
  await page.goto('/reference.html');
  await page.evaluate(() => { document.body.innerHTML = ''; });
  await page.evaluate(([h, r, v]) => {
    window.__ROL__ = r; window.__VAC__ = v;
    document.body.innerHTML = h;
    document.getElementById('adminInfluenzaMuni').innerHTML = '<option value="QUERETARO">Q</option><option value="CORREGIDORA">C</option>';
    // Admin/Jurisdicción: populateInfluenzaAdminFilters agrega «Todos los municipios y hospitales» como primera opción
    if (r === 'ADMIN' || r === 'JURISDICCIONAL') document.getElementById('adminInfluenzaMuni').insertAdjacentHTML('afterbegin', '<option value="__JURIS__">Todos los municipios y hospitales</option>');
    if (r === 'ADMIN' || r === 'JURISDICCIONAL') document.getElementById('adminInfluenzaMuni').insertAdjacentHTML('beforeend', '<option value="__HOSP__HENM">HENM (hospital)</option>');
    document.getElementById('adminInfluenzaMuni').value = 'QUERETARO';
    // Semanas de la campaña: del primer viernes al último
    const semanas = '<option value="2026-10-16">Sem 42</option><option value="2026-10-23">Sem 43</option><option value="2026-10-30">Sem 44</option>';
    document.getElementById('adminInfluenzaSemanaInicio').innerHTML = semanas;
    document.getElementById('adminInfluenzaSemanaFin').innerHTML = semanas;
    document.getElementById('adminInfluenzaSemanaFin').value = '2026-10-30';
  }, [seccion, rol, vac]);
  await page.addScriptTag({ path: path.join(raiz, 'covid_frascos.js') });
  await page.addScriptTag({ path: path.join(raiz, 'covid_captura.js') });
  await page.addScriptTag({ content: DATOS + accesores + bloque + '\nwindow.__render = renderAvancesAndConcentrados;' });
}

const kpis = (page) => page.locator('#muniFrascosAnalisisBox .kpiCard').allInnerTexts();
const celdas = (page, clues) => page.locator(`#adminInfluenzaMunicipalTbody tr[data-clues="${clues}"] td`).allInnerTexts();

test('Municipio de Querétaro (Influenza): suma sus unidades y deja fuera al hospital, que es un destino aparte', async ({ page }) => {
  await montar(page, 'MUNICIPAL', 'INFLUENZA');
  await page.evaluate(() => window.__render());
  const k = await kpis(page);
  expect(k[0]).toContain('30%');                  // 300 de 1,000 (sin el hospital)
  expect(k[0]).toMatch(/300 de 1,000/i);
  expect(k[2]).toContain('20');                    // los 5 frascos del hospital no cuentan aquí
  expect(k[2]).toContain('200');
  expect(k[3]).toContain('-100');                  // entregó 200 dosis y aplicó 300
  expect(await page.locator('#adminInfluenzaMunicipalTbody tr[data-clues="H1"]').count()).toBe(0);
  expect(k[3].toLowerCase()).toContain('aplicó más de lo entregado');
  const q1 = await celdas(page, 'Q1');
  expect(q1[2]).toContain('1,000');
  expect(q1[3]).toContain('300');
  expect(q1[4]).toContain('30%');
  const total = await page.locator('#adminInfluenzaMunicipalTbody tr').last().innerText();
  expect(total).toContain('1,000');
  expect(total).toContain('300');
});

test('Orden de la tabla: por municipio y, dentro de cada uno, por CLUES (no por nombre)', async ({ page }) => {
  await montar(page, 'ADMIN', 'INFLUENZA');
  // «ZETA» va primero por CLUES (A0) aunque alfabéticamente sería la última; lo mismo en Corregidora
  await page.evaluate(() => {
    _allUnidades.push({ clues: 'A0', unidad: 'ZETA', municipio: 'QUERETARO' }, { clues: 'B0', unidad: 'ALFA', municipio: 'CORREGIDORA' }, { clues: 'A9', unidad: 'ZZ', municipio: 'CORREGIDORA' });
    _adminMetasArray.push({ clues: 'A0', municipio: 'QUERETARO', metas: { r1: 10 } }, { clues: 'B0', municipio: 'CORREGIDORA', metas: { r1: 10 } }, { clues: 'A9', municipio: 'CORREGIDORA', metas: { r1: 10 } });
  });
  const orden = async () => page.locator('#adminInfluenzaMunicipalTbody tr[data-clues]').evaluateAll((trs) => trs.map((t) => t.dataset.clues));
  await page.selectOption('#adminInfluenzaMuni', '__JURIS__');
  await page.evaluate(() => window.__render());
  // Jurisdicción: Querétaro, luego Corregidora; cada grupo por CLUES
  expect(await orden()).toEqual(['A0', 'Q1', 'A9', 'B0', 'C1', 'H1']);
  await page.selectOption('#adminInfluenzaMuni', 'QUERETARO');
  await page.evaluate(() => window.__render());
  expect(await orden()).toEqual(['A0', 'Q1']);   // municipal: solo CLUES
});

test('Jurisdicción: el botón suma los municipios con subtotales y total; solo lo ven Admin y Jurisdicción', async ({ page }) => {
  await montar(page, 'ADMIN', 'INFLUENZA');
  await page.evaluate(() => window.__render());
  await expect(page.locator('#adminInfluenzaMuni option[value="__JURIS__"]')).toHaveText('Todos los municipios y hospitales');
  await page.selectOption('#adminInfluenzaMuni', '__JURIS__');
  await page.evaluate(() => window.__render());
  const k = await kpis(page);
  expect(k[0]).toContain('20.5%');                 // 390 de 1,900
  expect(k[0]).toMatch(/390 de 1,900/i);
  expect(k[2]).toContain('35');                    // 20 + 5 + 10
  const total = await page.locator('#adminInfluenzaMunicipalTbody tr').last().innerText();
  expect(total).toContain('TOTAL JURISDICCIÓN');
  expect(total).toContain('1,900');
  const filas = await page.locator('#adminInfluenzaMunicipalTbody tr').allInnerTexts();
  expect(filas.filter((t) => t.includes('subtotal')).length).toBe(2);   // Querétaro y Corregidora
  expect(filas.filter((t) => /HENM · hospital/i.test(t)).length).toBe(1);   // el hospital va aparte, con su subtotal
  await page.evaluate(() => infSoltarTodos());   // al salir de Avances «Todos» vuelve al municipio real
  expect(await page.locator('#adminInfluenzaMuni').inputValue()).toBe('QUERETARO');

  await montar(page, 'MUNICIPAL', 'INFLUENZA');
  await page.evaluate(() => window.__render());
  await expect(page.locator('#adminInfluenzaMuni option[value="__JURIS__"]')).toHaveCount(0);   // el municipal no la tiene
});

test('Hospital: el filtro Municipio lo ofrece aparte y suma solo sus dosis; al salir de Avances vuelve al municipio', async ({ page }) => {
  await montar(page, 'ADMIN', 'INFLUENZA');
  await page.selectOption('#adminInfluenzaMuni', '__HOSP__HENM');
  await page.evaluate(() => window.__render());
  const k = await kpis(page);
  expect(k[0]).toMatch(/50 de 500/i);              // HENM: aplicó 50 de una meta de 500
  expect(await page.locator('#muniFrascosAnalisisBox').innerText()).toContain('HENM (hospital)');
  await page.evaluate(() => infSoltarTodos());
  expect(await page.locator('#adminInfluenzaMuni').inputValue()).toBe('QUERETARO');
});

test('COVID-19: dosis equivalentes de 0.5 mL (la pediátrica cuenta la mitad), frascos por marca y meta del hospital en su destino', async ({ page }) => {
  await montar(page, 'ADMIN', 'COVID');
  await page.evaluate(() => window.__render());
  // Querétaro sin el hospital. Meta: Q1 = 100/2 + 100 = 150. Aplicadas: Q1 = 40/2 + 30 + 10 = 60.
  let k = await kpis(page);
  expect(k[0]).toContain('40%');
  expect(k[0]).toMatch(/60 de 150/i);
  // Jurisdicción: el hospital (meta en el destino = 60) va aparte; aplicó 20 → 80 de 210
  await page.selectOption('#adminInfluenzaMuni', '__JURIS__');
  await page.evaluate(() => window.__render());
  k = await kpis(page);
  expect(k[0]).toContain('38.1%');
  expect(k[0]).toMatch(/80 de 210/i);
  // Frascos: Q1 = 10 Moderna (5 dosis) + 5 Pfizer (6 dosis) = 80 dosis eq.
  expect(k[2]).toContain('15');
  expect(k[2]).toContain('80');
  const h1 = await celdas(page, 'H1');
  expect(h1[2]).toContain('60');                   // meta del hospital tomada del destino
  await expect(page.locator('#dropdownExportInfluenzaContainer')).toBeVisible();   // COVID-19 exporta lo mismo que Influenza
});

test('COVID-19 por marca: aplicado del mes y acumulado de Moderna y Pfizer por separado, sin redondear', async ({ page }) => {
  const datos = (loc) => loc.evaluateAll((trs) => trs.map((tr) => [tr.querySelector('th').textContent.trim(), ...[...tr.querySelectorAll('td')].map((td) => [td.querySelector('b').textContent, td.querySelector('small').textContent])]));
  await montar(page, 'ADMIN', 'COVID');
  // Querétaro sin el hospital: Moderna 70 dosis (40 pediátricas + 30 adultos = 50 equiv.), Pfizer 10; frascos 10 y 5
  await page.evaluate(() => window.__render());
  await expect(page.locator('.cvm-fila-marca')).toHaveCount(2);        // una fila por marca, no dos tarjetas grandes
  await expect(page.locator('.cvm-res thead')).toContainText('Aplicadas en octubre 2026');
  let [m, f] = await datos(page.locator('.cvm-fila-marca'));
  expect(m).toEqual(['Moderna', ['70', '50 eq.'], ['70', '50 eq.'], ['10', '50 dosis'], ['0', 'según Movimiento'], ['0', '0 frascos']]);
  expect(f).toEqual(['Pfizer', ['10', '10 eq.'], ['10', '10 eq.'], ['5', '30 dosis'], ['0', 'según Movimiento'], ['20', '3.33 frascos']]);   // resguardo 30 - 10
  // Una pediátrica suelta cuenta media dosis: ya no se redondea
  await page.evaluate(() => { _covidCapturasAll.push({ clues: 'Q1', fecha: '2026-10-30', valores: { MODERNA: { c1: 1 }, PFIZER: {} } }); window.__render(); });
  [m] = await datos(page.locator('.cvm-fila-marca'));
  expect(m[1]).toEqual(['71', '50.5 eq.']);
  // Detalle por grupo: plegado por omisión; Pfizer no aplica a 6-59 meses
  await expect(page.locator('.cvm-det')).not.toHaveAttribute('open', '');
  await page.click('.cvm-det summary');
  const fila = await page.locator('.cvm-grp tbody tr').first().innerText();
  expect(fila).toContain('6 a 59 meses');
  expect(fila).toContain('—');
  // El selector de mes cambia lo "aplicado del mes" (noviembre: sin reportes) y conserva el acumulado
  await page.evaluate(() => { generateCampaignWeeks = function () { return [{ semana: 43, fecha: '2026-10-23' }, { semana: 47, fecha: '2026-11-20' }]; }; window.__render(); });
  await page.selectOption('#covMesSel', '2026-11');
  await expect(page.locator('.cvm-res thead')).toContainText('Aplicadas en noviembre 2026');
  [m] = await datos(page.locator('.cvm-fila-marca'));
  expect(m[1]).toEqual(['0', '0 eq.']);                                // mes en 0
  expect(m[2][0]).toBe('71');                                          // y el acumulado sigue ahí
});

test('COVID-19 por unidad: Moderna y Pfizer por separado, con aviso de la marca agotada; Influenza conserva sus columnas', async ({ page }) => {
  await montar(page, 'MUNICIPAL', 'COVID');
  await page.evaluate(() => window.__render());
  // Q1 Moderna: 10 frascos = 50 dosis, aplicó 40/2 + 30 = 50 (agotada). Pfizer: 5 frascos = 30 dosis, aplicó 10.
  const q1 = (await celdas(page, 'Q1')).map((t) => t.replace(/\s+/g, ' ').trim());
  expect(q1.slice(5)).toEqual(['10', '50', '0 agotado', '5', '10', '20']);
  await expect(page.locator('#adminInfluenzaMunicipalTbody tr[data-clues="Q1"] td[data-abasto="poco"]')).toHaveCount(1);
  const thead = page.locator('#adminInfluenzaMunicipalTableContainer thead');
  await expect(thead).toContainText('Moderna · 5 por frasco');
  await expect(thead).toContainText('Pfizer · 6 por frasco');
  expect((await kpis(page))[2]).toContain('Moderna 10 · Pfizer 5');
  // una dosis más de la que le entregaron: en rojo
  await page.evaluate(() => { _covidCapturasAll.push({ clues: 'Q1', fecha: '2026-10-30', valores: { MODERNA: { c3: 1 }, PFIZER: {} } }); window.__render(); });
  await expect(page.locator('#adminInfluenzaMunicipalTbody tr[data-clues="Q1"] td[data-abasto="excede"]')).toContainText('-1');
  // al volver a Influenza regresa su cabecera
  await page.evaluate(() => { _vacuna = 'INFLUENZA'; window.__render(); });
  await expect(thead).toContainText('Equivalente');
  await expect(thead).not.toContainText('Pfizer');
  expect((await celdas(page, 'Q1')).length).toBe(7);
});
