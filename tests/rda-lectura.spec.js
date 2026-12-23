// "Lectura del corte" de Indicadores RDA (rda_analisis.js en Node + rda_lectura_ui.js en una página mínima).
// Las cifras esperadas se calculan a mano aquí, no con el módulo.
const { test, expect } = require('@playwright/test');
const path = require('path');
const A = require('../rda_analisis.js');

// pob_menor_1 = 1200 -> meta anual 1200*0.0833*12 = 1199.52; a 10 meses la meta al corte es 999.6
const U = (clues, municipio, pob, dosis) => ({
  clues, nombre: 'U ' + clues, municipio,
  pob_menor_1: pob, pob_1_ano: pob, pob_4_anos: pob,
  bcg_dosis: dosis, hepb_0_7_dosis: dosis, hexa_3_dosis: dosis, rota_2_dosis: dosis, neumo_2_dosis: dosis, // x5 / 4
  hexa_ref_dosis: dosis, neumo_ref_dosis: dosis, srp_2_dosis: dosis,                                         // x3 / 3
  dpt_4_dosis: dosis
});
const UNIDADES = [
  U('A', 'QUERETARO', 1200, 200),   // eq <1: 1000/4... = 5*200/4 = 250
  U('B', 'QUERETARO', 1200, 800),   // eq <1: 1000 -> ~100 % del corte
  U('C', 'CORREGIDORA', 600, 100),
  U('D', 'CORREGIDORA', 600, 400),
  U('E', 'MARQUÉS', 600, 600),
  U('F', 'HUIMILPAN', 600, 300),
  U('H', 'HOSPITALES', 0, 50)        // sin población meta: no entra al semáforo
];

test('motor: avance, brecha, semáforo, ritmo y proyección coinciden con el cálculo a mano', () => {
  const r = A.analiza(UNIDADES, 10, { anio: 2026 });
  const g = r.grupos.find((x) => x.key === 'cuatro'); // divisor 1: eq = dpt
  const pob = 1200 + 1200 + 600 * 4;                  // 4800
  const meta = pob * 0.0833 * 10;                     // 3998.4
  const eq = 200 + 800 + 100 + 400 + 600 + 300 + 50;  // 2450 (el hospital suma dosis)
  expect(g.meta).toBeCloseTo(meta, 6);
  expect(g.eq).toBe(eq);
  expect(g.avance).toBeCloseTo(eq / meta * 100, 6);
  expect(g.unidadesConMeta).toBe(6);                  // el hospital no entra
  expect(g.ritmo).toBeCloseTo(eq / 10, 6);
  expect(g.proyeccion).toBeCloseTo(eq + eq / 10 * 2, 6);
  expect(g.anual).toBeCloseTo(pob * 0.0833 * 12, 6);
  expect(g.ritmoNecesario).toBeCloseTo((pob * 0.0833 * 12 - eq) / 2, 6);
  expect(g.factorRitmo).toBeCloseTo(g.ritmoNecesario / g.ritmo, 6);
  // semáforo: cortes 95 / 75 -> B (800 de 999.6) y D (400 de 499.8) = 80 % regulares; E (600 de 499.8) óptimo; A, C y F críticas
  expect(g.niveles).toEqual({ optimo: 1, regular: 2, critico: 3 });
  // la mayor brecha es A: 999.6 - 200
  expect(g.topBrecha[0].clues).toBe('A');
  expect(g.topBrecha[0].brecha).toBeCloseTo(1199.52 / 12 * 10 - 200, 4);
  // E superó su meta: no tiene brecha
  expect(g.topBrecha.some((f) => f.clues === 'E')).toBe(false);
  // los municipios se ordenan por brecha, y HOSPITALES no aparece (sin meta)
  expect(g.municipios[0].municipio).toBe('QUERETARO');
  expect(g.municipios.some((m) => m.municipio === 'HOSPITALES')).toBe(false);
});

test('motor: al cierre de año no hay ritmo pendiente ni proyección distinta; con 2025 se agrega el grupo de 6 años', () => {
  const r = A.analiza(UNIDADES, 12, { anio: 2025 });
  expect(r.grupos.map((g) => g.key)).toEqual(['menor1', 'uno', 'cuatro', 'seis']);
  const g = r.grupos[2];
  expect(g.restantes).toBe(0);
  expect(g.ritmoNecesario).toBeNull();
  expect(g.proyeccion).toBeCloseTo(g.eq, 6);
});

test('motor: titulares con ritmo, concentración, municipio y unidad; sin unidades no inventa nada', () => {
  const r = A.analiza(UNIDADES, 10, { anio: 2026 });
  const txt = r.titulares.map((t) => t.texto).join('\n');
  expect(txt).toMatch(/Quedan 2 meses/);
  expect(txt).toMatch(/QUERETARO aporta \d+ %/);
  expect(txt).toMatch(/es la unidad con más rezago/);
  expect(A.analiza([], 10, {}).titulares).toEqual([]);
});

test('pantalla: pinta una tarjeta por grupo, semáforo y la unidad con más rezago; con una sola unidad omite listas', async ({ page }) => {
  await page.setContent('<div id="rdaDashboardContent"><div id="rdaKpiGrid"></div><div id="rdaAnalysisGrid"></div></div>');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_analisis.js') });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_lectura_ui.js') });
  await page.evaluate((u) => window.renderRdaLectura(u, 10, 2026), UNIDADES);
  await expect(page.locator('#rdaLecturaCorte .rl-card')).toHaveCount(3);
  await expect(page.locator('#rdaLecturaCorte')).toContainText('Corte a octubre · 10 de 12 meses');
  await expect(page.locator('.rl-card[data-rl="cuatro"] .rl-semaforo .rl-seg')).toHaveCount(3);
  await expect(page.locator('.rl-card[data-rl="cuatro"] .rl-fila').first()).toContainText('U A');
  // una sola unidad: sin semáforo ni lista de rezago
  await page.evaluate((u) => window.renderRdaLectura([u], 10, 2026), UNIDADES[0]);
  await expect(page.locator('#rdaLecturaCorte .rl-card')).toHaveCount(3);
  await expect(page.locator('#rdaLecturaCorte .rl-semaforo')).toHaveCount(0);
  await expect(page.locator('#rdaLecturaCorte .rl-fila')).toHaveCount(0);
  // no queda duplicado al repintar y se puede quitar
  expect(await page.locator('#rdaLecturaCorte').count()).toBe(1);
  await page.evaluate(() => window.removeRdaLectura());
  expect(await page.locator('#rdaLecturaCorte').count()).toBe(0);
});

test('motor: esquemas de solo dosis — reparto por biológico, municipio, unidades sin dosis y concentración', () => {
  const us = [
    { clues: 'A', nombre: 'UA', municipio: 'Q', adol_hb: 10, adol_sr: 90, adol_vph: 0, adol_td: 0, adol_tdpa: 0 },
    { clues: 'B', nombre: 'UB', municipio: 'Q', adol_hb: 0, adol_sr: 100, adol_vph: 0, adol_td: 0, adol_tdpa: 0 },
    { clues: 'C', nombre: 'UC', municipio: 'M', adol_hb: 0, adol_sr: 0, adol_vph: 0, adol_td: 0, adol_tdpa: 0 }
  ];
  const r = A.analizaDosis(us, 'adultos');
  expect(r.total).toBe(200);
  expect(r.bios.find((b) => b.label === 'SR').total).toBe(190);
  expect(r.bios.find((b) => b.label === 'SR').share).toBeCloseTo(95, 6);
  expect(r.bios.find((b) => b.label === 'SR').aplicaron).toBe(2);
  expect(r.bios.find((b) => b.label === 'HepB').aplicaron).toBe(1);
  expect(r.municipios[0]).toMatchObject({ municipio: 'Q', dosis: 200, unidades: 2 });
  expect(r.sinDosis.map((u) => u.clues)).toEqual(['C']);
  expect(r.titulares.map((t) => t.texto).join('\n')).toMatch(/SR es el biológico que más pesa: 95 %/);
  expect(r.titulares.map((t) => t.texto).join('\n')).toMatch(/1 de 3 unidades no registran ninguna dosis de este esquema: UC/);
  expect(A.analizaDosis(us, 'basico')).toBeNull();
});

test('tabla de detalle: columna FALTAN, filtros por nivel, búsqueda y rótulo de municipio que el PDF no lee como texto', async ({ page }) => {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(__dirname, '..', 'rda_ui.js'), 'utf8');
  const cuerpo = src.slice(src.indexOf('function _rdaTablaTools'), src.indexOf('// ══════════ EXPORT'));
  expect(cuerpo.length).toBeGreaterThan(500);
  await page.setContent(`<div id="rdaTableContainer"><table id="rdaDetailTable"><thead></thead><tbody id="rdaDetailTbody"></tbody></table></div><span id="rdaTableCount"></span>`);
  // _tablaTools inserta su barra antes del contenedor: necesita un padre
  await page.evaluate(() => { const c = document.getElementById('rdaTableContainer'); const w = document.createElement('div'); c.parentNode.insertBefore(w, c); w.appendChild(c); w.appendChild(document.getElementById('rdaTableCount')); });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_analisis.js') });
  await page.addScriptTag({ content: `var _rdaState={esquema:'basico',vistaBasico:'esquema',sortCol:null,sortAsc:false};var _rdaCache={maxMes:10,anio:2026};var USER={rol:'JURISDICCIONAL'};${cuerpo};window.__render=function(u){renderTable(u,'basico',{cobertura_menor1:50,cobertura_uno:50,cobertura_cuatro:50,cobertura_seis:0});};` });
  const U = (clues, muni, pob, dosis) => ({ clues, nombre: 'U ' + clues, municipio: muni, pob_menor_1: pob, pob_1_ano: pob, pob_4_anos: pob,
    bcg_dosis: dosis, hepb_0_7_dosis: dosis, hexa_3_dosis: dosis, rota_2_dosis: dosis, neumo_2_dosis: dosis, hexa_ref_dosis: dosis, neumo_ref_dosis: dosis, srp_2_dosis: dosis, dpt_4_dosis: dosis });
  // meta al corte por grupo = pob * 0.0833 * 10; con pob 1200 -> 999.6, así que dosis 1000 (~100 %), 800 (~80 %), 100 (~10 %)
  const unidades = [U('A', 'QUERETARO', 1200, 1000), U('B', 'QUERETARO', 1200, 800), U('C', 'CORREGIDORA', 1200, 100)];
  await page.evaluate((u) => window.__render(u), unidades);
  const heads = await page.locator('#rdaDetailTable thead th').allInnerTexts();
  expect(heads.slice(-3)).toEqual(['FALTAN', 'META AL CORTE', 'APLICADAS (EQUIV.)']);
  expect(await page.locator('#rdaDetailTbody tr.rt-fila').count()).toBe(3);
  // el rótulo del municipio es UNA celda con solo el nombre (el PDF lo toma como encabezado de grupo); el resumen va en data-resumen
  const grupo = page.locator('#rdaDetailTbody tr.rt-grupo td').first();
  expect(await grupo.innerText()).toBe('CORREGIDORA');
  expect(await grupo.getAttribute('data-resumen')).toMatch(/1 unidad · 1 crítica/);
  // faltan = meta - aplicadas: C -> 999.6*3 - 100*? (equivalentes: dosis*5/4 + dosis*3/3 + dosis = 3.25*dosis)
  const filaC = page.locator('#rdaDetailTbody tr.rt-fila', { hasText: 'U C' });
  const metaC = Math.round(1200 * 0.0833 * 10 * 3), aplC = Math.round(100 * 5 / 4 + 100 + 100);
  expect(await filaC.locator('td').nth(6).innerText()).toBe((metaC - aplC).toLocaleString('es-MX'));
  // la unidad que superó su meta muestra "+excedente" en vez de un faltante
  const filaA = page.locator('#rdaDetailTbody tr.rt-fila', { hasText: 'U A' });
  expect(await filaA.locator('td').nth(6).innerText()).toMatch(/^\+/);
  // chips: críticas = C solamente (A ~ 100 % óptima, B ~ 80 % regular)
  await expect(page.locator('#rdaTablaTools .rt-chip[data-n="critico"]')).toContainText('1');
  await page.locator('#rdaTablaTools .rt-chip[data-n="critico"]').click();
  expect(await page.locator('#rdaDetailTbody tr.rt-fila').count()).toBe(1);
  await expect(page.locator('#rdaTableCount')).toHaveText('1 de 3 unidades');
  await page.locator('#rdaTablaTools .rt-chip[data-n=""]').click();
  await page.locator('#rdaTablaBusca').fill('u b');
  expect(await page.locator('#rdaDetailTbody tr.rt-fila').count()).toBe(1);
  // la barra de herramientas no entra a las exportaciones
  expect(await page.locator('#rdaTablaTools').getAttribute('class')).toContain('rda-no-export');
  // la fila de total sigue siendo de 3 celdas de texto + columnas y es la última
  expect(await page.locator('#rdaDetailTbody tr[data-rda-total]').count()).toBe(1);
});

test('motor: comparativa 2025 vs 2026 — mejoran/estables/caen con banda de 3 puntos y rankings sin unidades de población mínima', () => {
  const mk = (clues, pob, dosis) => ({ clues, nombre: 'U' + clues, municipio: 'Q', pob_menor_1: pob, pob_1_ano: pob, pob_4_anos: pob, dpt_4_dosis: dosis });
  // grupo de 4 años (divisor 1). 2025 completo (12 meses) y 2026 a 10: meta = pob*0.0833*meses
  const u25 = [mk('A', 1200, 600), mk('B', 1200, 600), mk('C', 1200, 600), mk('D', 4, 1)];
  const u26 = [mk('A', 1200, 900), mk('B', 1200, 600), mk('C', 1200, 100), mk('D', 4, 3), mk('E', 1200, 50)];
  const r = A.comparaAnios(u25, u26, 12, 10);
  const g = r.grupos.find((x) => x.key === 'cuatro');
  expect(g.comparables).toBe(4);                       // E no existía en 2025
  // A: 600/(1200*.0833*12)=50.0% -> 900/(1200*.0833*10)=90.0% (+40); B: 50.0% -> 60.0% (+10); C: 50.0% -> 10.0% (-40); D: 20.8% -> 90.1% (meta < 30 en 2025)
  expect(g.mejoran).toBe(3);
  expect(g.caen).toBe(1);
  expect(g.estables).toBe(0);
  expect(g.mejores[0].clues).toBe('A');                // D no entra a los rankings (meta mínima < 30)
  expect(g.mejores.some((f) => f.clues === 'D')).toBe(false);
  expect(g.peores[0].clues).toBe('C');
  expect(g.peores[0].delta).toBeCloseTo(100 / (1200 * 0.0833 * 10) * 100 - 600 / (1200 * 0.0833 * 12) * 100, 6);
});

test('motor: vista por biológico — avance de cada biológico con su meta, nivel, y los de varias dosis fuera de los más/menos avanzados', () => {
  const mk = (clues, pob, o) => ({ clues, nombre: 'U' + clues, municipio: 'Q', pob_menor_1: pob, pob_1_ano: pob, pob_4_anos: pob, bcg_dosis: 0, hepb_0_7_dosis: 0, rota_2_dosis: 0, dpt_4_dosis: 0, srp_1_dosis: 0, srp_2_dosis: 0, ...o });
  // pob 1200 -> meta al corte (10 meses) 999.6
  const us = [mk('A', 1200, { bcg_dosis: 1000, hepb_0_7_dosis: 100, hexa_1_dosis: 1000, hexa_2_dosis: 1000, hexa_3_dosis: 1000, dpt_4_dosis: 800 }),
              mk('B', 1200, { bcg_dosis: 500, hepb_0_7_dosis: 100, dpt_4_dosis: 800 })];
  const r = A.analizaBiologicos(us, 10);
  const por = Object.fromEntries(r.bios.map((b) => [b.key, b]));
  expect(por.v1.meta).toBeCloseTo(2 * 999.6, 6);
  expect(por.v1.avance).toBeCloseTo(1500 / (2 * 999.6) * 100, 6);       // BCG 75.04 % -> regular
  expect(por.v1.nivel).toBe('regular');
  expect(por.v2.nivel).toBe('critico');                                  // HepB 10 %
  expect(por.v4.multi).toBe(true);
  expect(por.v4.avance).toBeCloseTo(3000 / (2 * 999.6) * 100, 6);       // suma 3 dosis: puede pasar de 100 %
  expect(por.v9.niveles).toEqual({ optimo: 0, regular: 2, critico: 0 }); // DPT 800/999.6 = 80 % en ambas
  // más/menos avanzado se eligen entre los de una dosis: Rotavirus (0 %, el primero de los empatados) y DPT (80 %), no Hexavalente (150 %)
  const txt = r.titulares.map((t) => t.texto).join('\n');
  expect(txt).toMatch(/más rezagado es Rotavirus \(0 %\); el más avanzado, DPT \(80 %\)/);
  expect(txt).not.toMatch(/más avanzado, Hexavalente/);
});

test('motor: Neumocócica no cuenta dos veces la 20v — neumo_2/neumo_ref ya la traen; solo neumo_c1 se suma aparte', () => {
  // 604 de 13v + 64 de 20v en la 2.ª dosis = 668 que ya vienen en neumo_2; neumo_c2 es detalle (64) y no se suma otra vez.
  const u = { clues: 'N', nombre: 'N', municipio: 'X', pob_menor_1: 1200, pob_1_ano: 1200, pob_4_anos: 1200,
    neumo_1_dosis: 600, neumo_2_dosis: 668, neumo_c1_dosis: 10, neumo_c2_dosis: 64,
    neumo_ref_dosis: 90 + 82, neumo_c3_dosis: 82 };
  const r = A.analizaBiologicos([u], 10);
  const por = Object.fromEntries(r.bios.map((b) => [b.key, b]));
  expect(por.v6.dosis).toBe(600 + 668 + 10);
  expect(por.v7.dosis).toBe(172);
});

// ── «Cuánto falta» por unidad y unidades por debajo de lo esperable para su tamaño ──
test('motor: cada unidad trae su ritmo y el ritmo que necesita para cerrar el año al 100 %', () => {
  const r = A.analiza(UNIDADES, 10, { anio: 2026 });
  const g = r.grupos.find((x) => x.key === 'cuatro');
  const a = g.filas.find((f) => f.clues === 'A');     // pob 1200, 200 dosis (divisor 1)
  expect(a.ritmoUnidad).toBeCloseTo(200 / 10, 6);
  expect(a.necesarioMes).toBeCloseTo((1200 * 0.0833 * 12 - 200) / 2, 6);
  const e = g.filas.find((f) => f.clues === 'E');      // ya rebasó la meta anual: no necesita nada
  expect(e.necesarioMes).toBeCloseTo(Math.max(0, (600 * 0.0833 * 12 - 600) / 2), 6);
  // al cierre del año no hay meses restantes
  const c = A.analiza(UNIDADES, 12, { anio: 2026 }).grupos.find((x) => x.key === 'cuatro');
  expect(c.filas[0].necesarioMes).toBeNull();
});

test('motor: marca solo la unidad que se aleja de lo esperable para su tamaño y no cambia ninguna cobertura', () => {
  const us = [];
  for (let i = 0; i < 30; i++) {
    const pob = 300 + i * 40, dosis = Math.round(pob * 0.0833 * 10 * (i === 3 ? 0.3 : 0.9));
    us.push({ clues: 'C' + i, nombre: 'U' + i, municipio: 'M', pob_menor_1: pob, pob_1_ano: pob, pob_4_anos: pob,
      bcg_dosis: 0, hepb_0_7_dosis: 0, hexa_3_dosis: 0, rota_2_dosis: 0, neumo_2_dosis: 0, hexa_ref_dosis: 0, neumo_ref_dosis: 0, srp_2_dosis: 0, dpt_4_dosis: dosis });
  }
  const g = A.analiza(us, 10, { anio: 2026 }).grupos.find((x) => x.key === 'cuatro');
  expect(g.atipicas.lista.map((x) => x.clues)).toEqual(['C3']);
  // menos de 6 unidades: no hay lectura
  const pocas = A.analiza(us.slice(0, 5), 10, { anio: 2026 }).grupos.find((x) => x.key === 'cuatro');
  expect(pocas.atipicas.lista).toEqual([]);
  // la cobertura del grupo sale igual que antes: dosis ÷ meta
  const eq = us.reduce((s, u) => s + u.dpt_4_dosis, 0), meta = us.reduce((s, u) => s + u.pob_4_anos, 0) * 0.0833 * 10;
  expect(g.avance).toBeCloseTo(eq / meta * 100, 6);
});

test('pantalla: con una sola unidad la lectura va sin párrafos ni «×», con ritmo y necesario, y una sola entrada a «Mi plan de trabajo»', async ({ page }) => {
  await page.setContent('<div id="rdaDashboardContent"><div id="rdaKpiGrid"></div><div id="rdaAnalysisGrid"></div></div>');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_analisis.js') });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_lectura_ui.js') });
  await page.evaluate(() => { window.__abierto = null; window.openDiagnosticoUnidad = (c) => { window.__abierto = c; }; });
  await page.evaluate((u) => window.renderRdaLectura([u], 10, 2026), UNIDADES[0]);
  const host = page.locator('#rdaLecturaCorte');
  await expect(host.locator('.rl-card')).toHaveCount(3);
  await expect(host.locator('.rl-tit')).toHaveCount(0);
  await expect(host.locator('.rl-pista-txt')).toHaveCount(0);
  await expect(host).not.toContainText('×');
  await expect(host).not.toContainText('Proyección al cierre');
  await expect(host.locator('.rl-ritmo').first()).toContainText('Ritmo actual');
  await expect(host.locator('.rl-ritmo').first()).toContainText('Necesario para 100 %');
  await expect(host.locator('[data-rl-plan]')).toHaveCount(1);
  await host.locator('[data-rl-plan]').click();
  expect(await page.evaluate(() => window.__abierto)).toBe('A');
  // las cifras no cambian: mismo ritmo necesario que calcula el motor
  const necesario = await page.evaluate((u) => window.RdaAnalisis.analiza([u], 10, { anio: 2026 }).grupos[0].ritmoNecesario, UNIDADES[0]);
  await expect(host.locator('.rl-ritmo b').nth(1)).toHaveText(Math.round(necesario).toLocaleString('es-MX'));
});
