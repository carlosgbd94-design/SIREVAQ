// DIAGNÓSTICO DE RED DE FRÍO: reglas de los campos, exportación sobre la plantilla oficial (unidad · municipio · jurisdicción)
// y el panel de captura con una base simulada (alcance por rol, guardar, agregar, solo lectura).
const { test, expect } = require('@playwright/test');
const path = require('path');
const ExcelJS = require('exceljs');
const C = require('../red_frio_campos.js');
const X = require('../red_frio_export.js');

test.setTimeout(60000);
const RAIZ = path.join(__dirname, '..');
const PLANTILLA = path.join(RAIZ, 'Formatos', 'red_frio_plantilla.xlsx');

const UNIDADES = [
  { clues: 'QTSSA001315', nombre: 'LA CAÑADA', municipio: 'MARQUES' },
  { clues: 'QTSSA001332', nombre: 'AMAZCALA', municipio: 'MARQUES' },
  { clues: 'QTSSA000830', nombre: 'SANTA BARBARA', municipio: 'CORREGIDORA' },
  { clues: 'QTSSA001793', nombre: 'JURICA', municipio: 'QUERETARO' },
];
const REFRI = { domicilio: 'AV DEL MARQUES S/N', funciona: 'SI', cumple: 'SI', condiciones: C.LISTAS.CONDICIONES[0], marca: 'OJEDA', modelo: 'RVBM-500-TS', serie: 'A1',
  fecha_adq: '2024-09-09', vol_l: 500, congelador: 'SI', alimentacion: 'ELÉCTRICA', proteccion: 'REGULADOR DE VOLTAJE', calibrados: 'SI', alarma: 'AMBAS', mantenimiento: 'NO' };
const EQUIPOS = [
  { id: 'e1', clues: 'QTSSA001315', tipo: 'REFRIGERADOR', datos: REFRI, created_at: '2026-06-01T00:00:00Z' },
  { id: 'e2', clues: 'QTSSA001315', tipo: 'REFRIGERADOR', datos: { ...REFRI, serie: 'A2', funciona: 'NO' }, created_at: '2026-06-02T00:00:00Z' },
  { id: 'e3', clues: 'QTSSA001332', tipo: 'REFRIGERADOR', datos: { ...REFRI, serie: 'B1' }, created_at: '2026-06-01T00:00:00Z' },
  { id: 'e4', clues: 'QTSSA000830', tipo: 'REFRIGERADOR', datos: { ...REFRI, serie: 'C1' }, created_at: '2026-06-01T00:00:00Z' },
  { id: 't1', clues: 'QTSSA001315', tipo: 'TERMOS', datos: { t9: 8, t9_mal: 1, t45: 2, t45_mal: 2, t_vastago: 4, t_lineal: 1 }, created_at: '2026-06-01T00:00:00Z' },
  { id: 'c1', clues: 'QTSSA001315', tipo: 'CONGELADOR', datos: { marca: 'CRIOTEC', vol_l: 328.68 }, created_at: '2026-06-01T00:00:00Z' },
];

test.describe('reglas de los campos', () => {
  test('normaliza listas, SI/NO, números y fechas; ignora claves ajenas', () => {
    const d = C.normalizar('REFRIGERADOR', { funciona: 'si ', marca: 'ojeda', vol_l: '500', condiciones: 'Regular (con variaciones…', fecha_adq: new Date('2024-09-09T00:00:00Z'), basura: 1,
      alimentacion: 'electrica', cond_elec: 'Regular (con variaciones de voltaje frecuentes e interrupciones esporadicas del suminsitro eléctrico que duran menos de 48 horas)' });
    expect(d.funciona).toBe('SI');
    expect(d.marca).toBe('OJEDA');
    expect(d.vol_l).toBe(500);
    expect(d.fecha_adq).toBe('2024-09-09');
    expect(d.alimentacion).toBe('ELÉCTRICA');
    expect(d.condiciones).toBe(C.LISTAS.CONDICIONES[1]);
    expect(d.cond_elec).toBe(C.LISTAS.COND_ELEC[1]);
    expect(d.basura).toBeUndefined();
  });

  test('capacidad útil = 50 % del volumen; termos en mal estado no pueden pasar del total', () => {
    expect(C.capUtil(500)).toBe(250);
    expect(C.capUtil('')).toBeNull();
    expect(C.validar('TERMOS', { t9: 2, t9_mal: 3 }).errores.length).toBe(1);
    expect(C.validar('TERMOS', { t9_mal: 1 }).errores.length).toBe(1);
    expect(C.validar('TERMOS', { t9: 4, t9_mal: 1 }).errores).toEqual([]);
    expect(C.validar('CONGELADOR', { tmin: 8, tmax: -1 }).errores.length).toBe(1);
  });

  test('avance cuenta solo lo obligatorio y avisa incoherencias', () => {
    const a = C.avance('REFRIGERADOR', REFRI);
    expect(a.total).toBeGreaterThan(15);
    expect(a.faltan.length).toBeGreaterThan(0); // faltan datos de termómetros
    expect(a.faltan.some((f) => /Comentarios/.test(f))).toBe(false);
    expect(C.validar('REFRIGERADOR', { fecha_adq: '1905-07-10' }).avisos.length).toBe(1);
    expect(C.validar('REFRIGERADOR', { funciona: 'NO', condiciones: C.LISTAS.CONDICIONES[0] }).avisos.length).toBe(1);
  });

  test('la fecha de adquisición solo es obligatoria en los OJEDA RVBM-500 y «desconocida» cuenta como capturada', () => {
    const falta = (d) => C.avance('REFRIGERADOR', d).faltan.includes('Fecha de adquisición');
    expect(falta({ marca: 'OJEDA', modelo: 'RVBM-500 TS' })).toBe(true);
    expect(falta({ marca: 'OJEDA', modelo: 'RVBM-500TS' })).toBe(true);
    expect(falta({ marca: 'OJEDA', modelo: 'RVBM-500 TS', fecha_desc: 'SI' })).toBe(false);
    expect(falta({ marca: 'OJEDA', modelo: 'RVBM-500 TS', fecha_adq: '2024-09-09' })).toBe(false);
    expect(falta({ marca: 'DELCA', modelo: 'REB450' })).toBe(false);
    expect(C.avance('CONGELADOR', {}).faltan.includes('Fecha de adquisición')).toBe(false);
    const fila = C.filaExport('CONGELADOR', { fecha_desc: 'SI' }, {});
    expect(fila).toContain('DESCONOCIDA');
  });

  test('cada tipo exporta tantas columnas como el formato oficial', () => {
    expect(C.TIPOS.REFRIGERADOR.cols.length).toBe(30); // B..AE
    expect(C.TIPOS.CONGELADOR.cols.length).toBe(26);   // B..AA
    expect(C.TIPOS.VEHICULO.cols.length).toBe(19);     // B..T
    expect(C.TIPOS.TERMOS.cols.length).toBe(17);       // B..R
    expect(C.TIPOS.DATALOGGER.cols.length).toBe(11);   // B..L
    for (const t of C.ORDEN_TIPOS) for (const k of C.TIPOS[t].cols) if (!k.startsWith('_')) expect(C.TIPOS[t].campos.some((c) => c.k === k), `${t}.${k}`).toBe(true);
  });
});

test.describe('exportación sobre la plantilla oficial', () => {
  async function leer(buf) { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf); return wb; }
  const hoja = (wb, n) => wb.worksheets.find((w) => w.name.startsWith(n + '.'));
  const plantilla = () => require('fs').readFileSync(PLANTILLA);

  test('la plantilla trae las hojas 4 a 8 con los encabezados oficiales', async () => {
    const wb = await leer(plantilla());
    for (const n of ['4', '5', '6', '7', '8']) expect(hoja(wb, n), `hoja ${n}`).toBeTruthy();
    expect(String(hoja(wb, '4').getCell('H2').value)).toMatch(/DOMICILIO/);
    expect(String(hoja(wb, '7').getCell('I2').value)).toMatch(/TERMOS NORMADOS/);
  });

  test('una unidad: solo sus equipos, con datos de la unidad antepuestos', async () => {
    const u = UNIDADES.filter((x) => x.clues === 'QTSSA001315');
    const buf = await X.generar(X.armarModelo(u, EQUIPOS), { ExcelJS, plantilla: plantilla() });
    const wb = await leer(buf);
    const r = hoja(wb, '4');
    expect(r.getCell('A3').value).toBe(1);
    expect(r.getCell('B3').value).toBe('QUERETARO');
    expect(r.getCell('C3').value).toBe('MARQUES');
    expect(r.getCell('D3').value).toBe('SSA');
    expect(r.getCell('E3').value).toBe('JURISDICCION SANITARIA 1');
    expect(r.getCell('F3').value).toBe('LA CAÑADA');
    expect(r.getCell('G3').value).toBe('QTSSA001315');
    expect(r.getCell('M3').value).toBe('OJEDA');
    expect(r.getCell('Q3').value).toBe(500);
    expect(r.getCell('R3').value).toBe(250);          // capacidad útil calculada
    expect(r.getCell('L3').value instanceof Date).toBe(true);
    expect(r.getCell('O4').value).toBe('A2');          // segundo refrigerador de la misma unidad
    expect(r.getCell('G5').value).toBeNull();          // no hay más
    const t = hoja(wb, '7');
    expect(t.getCell('I3').value).toBe(8);
    expect(t.getCell('J3').value).toBe(1);
    expect(t.getCell('K3').value).toBe(2);
    expect(t.getCell('Q3').value).toBe(1);
    expect(hoja(wb, '5').getCell('L3').value).toBe('CRIOTEC');
  });

  test('municipio y jurisdicción: consolidado ordenado por municipio y unidad', async () => {
    const marques = UNIDADES.filter((x) => x.municipio === 'MARQUES');
    const m1 = X.armarModelo(marques, EQUIPOS);
    expect(m1.totales.REFRIGERADOR).toBe(3);
    expect(m1.unidades).toBe(2);
    const todo = X.armarModelo(UNIDADES, EQUIPOS);
    expect(todo.totales.REFRIGERADOR).toBe(4);
    // CORREGIDORA va antes que MARQUES (orden de la jurisdicción)
    expect(todo.hojas.REFRIGERADOR[0].clues).toBe('QTSSA000830');
    const wb = await leer(await X.generar(todo, { ExcelJS, plantilla: plantilla() }));
    const r = hoja(wb, '4');
    expect(r.getCell('C3').value).toBe('CORREGIDORA');
    expect(r.getCell('C6').value).toBe('MARQUES');
    expect(r.getCell('G7').value).toBeNull();
  });

  test('no se cuelan equipos de unidades fuera del alcance', () => {
    const m = X.armarModelo(UNIDADES.filter((x) => x.clues === 'QTSSA001332'), EQUIPOS);
    expect(m.totales.REFRIGERADOR).toBe(1);
    expect(m.totales.TERMOS).toBe(0);
  });

  test('más renglones que la plantilla: hereda el formato y no truena', async () => {
    const muchos = Array.from({ length: 320 }, (_, i) => ({ id: 'x' + i, clues: 'QTSSA001315', tipo: 'DATALOGGER', datos: { marca_modelo: 'M' + i, funciona: 'SI' }, created_at: '2026-06-01T00:00:00Z' }));
    const wb = await leer(await X.generar(X.armarModelo(UNIDADES, muchos), { ExcelJS, plantilla: plantilla() }));
    expect(hoja(wb, '8').getCell('H322').value).toBe('M319');
  });
});

// ── Panel de captura (módulo en el navegador, con una base simulada) ─────────────────────────────────────────────
function dbSimulada(estado) {
  return `(() => {
    const E = ${JSON.stringify(estado)};
    const tablas = { unidades: E.unidades.map((u) => ({ clues: u.clues, municipio: u.municipio, unidad: u.nombre, activo: 'SI' })), red_frio_equipos: E.equipos.map((x) => ({ ...x })), red_frio_envios: (E.envios || []).map((x) => ({ ...x })) };
    window.__escrituras = [];
    window.__db = { from(t) {
      const fil = []; let modo = 'select'; let payload = null;
      const q = {
        select() { return q; }, order() { return q; },
        eq(c, v) { fil.push((f) => f[c] === v); return q; },
        range(d, h) { return Promise.resolve({ data: (tablas[t] || []).filter((f) => fil.every((fn) => fn(f))).slice(d, h + 1), error: null }); },
        insert(p) { modo = 'insert'; payload = p; return q; },
        update(p) { modo = 'update'; payload = p; return q; },
        upsert(p) { modo = 'upsert'; payload = p; return q; },
        delete() { modo = 'delete'; return q; },
        single() { return run(); },
        then(ok, mal) { return (modo === 'select' ? Promise.resolve({ data: (tablas[t] || []).filter((f) => fil.every((fn) => fn(f))), error: null }) : run()).then(ok, mal); },
      };
      function run() {
        if (modo === 'insert') { const fila = { id: 'srv' + (tablas[t].length + 1), created_at: new Date().toISOString(), ...payload }; tablas[t].push(fila); window.__escrituras.push(['insert', fila]); return Promise.resolve({ data: fila, error: null }); }
        if (modo === 'upsert') { const i = tablas[t].findIndex((x) => x.clues === payload.clues); if (i >= 0) tablas[t][i] = { ...tablas[t][i], ...payload }; else tablas[t].push({ ...payload }); window.__escrituras.push(['upsert', { ...payload }]); return Promise.resolve({ data: { ...payload }, error: null }); }
        if (modo === 'update') { const f = (tablas[t] || []).find((x) => fil.every((fn) => fn(x))); Object.assign(f, payload); window.__escrituras.push(['update', f]); return Promise.resolve({ data: f, error: null }); }
        if (modo === 'delete') { const i = tablas[t].findIndex((x) => fil.every((fn) => fn(x))); if (i >= 0) tablas[t].splice(i, 1); window.__escrituras.push(['delete']); return Promise.resolve({ error: null }); }
        return Promise.resolve({ data: null, error: null });
      }
      return q;
    } };
  })();`;
}

// Los mismos equipos con todos sus datos obligatorios llenos (para poder enviar la revisión)
const valorDe = (c) => (c.t === 'sino' ? 'SI' : c.t === 'sel' ? c.lista[0] : c.t === 'num' || c.t === 'int' ? 1 : c.t === 'fecha' ? '2024-01-15' : 'X');
const completar = (equipos) => equipos.map((e) => {
  const datos = { ...e.datos };
  C.TIPOS[e.tipo].campos.filter((c) => c.t !== 'calc' && (!c.opt || c.req)).forEach((c) => { if (datos[c.k] == null || datos[c.k] === '') datos[c.k] = valorDe(c); });
  return { ...e, datos };
});
const COMPLETOS = () => {
  const lista = completar(EQUIPOS);
  UNIDADES.filter((u) => !lista.some((e) => e.clues === u.clues && e.tipo === 'TERMOS'))
    .forEach((u) => lista.push(...completar([{ id: 'termos-' + u.clues, clues: u.clues, tipo: 'TERMOS', datos: {}, created_at: '2026-06-01T00:00:00Z' }])));
  return lista;
};

async function abrirPanel(page, rol, usuario, envios, equipos) {
  await page.setContent('<!doctype html><html><body><div id="host"></div></body></html>');
  for (const f of ['red_frio_campos.js', 'red_frio_export.js', 'red_frio.js']) await page.addScriptTag({ path: path.join(RAIZ, f) });
  await page.evaluate(dbSimulada({ unidades: UNIDADES, equipos: equipos || EQUIPOS, envios: envios || [] }));
  await page.evaluate((u) => {
    window.__toasts = [];
    window.RedFrio.init({ getClient: () => window.__db, getUser: () => u, toast: (m, k) => window.__toasts.push([m, k]) });
    window.RedFrio.mount(document.getElementById('host'));
  }, { rol, usuario: 'prueba', ...usuario });
}
const dentro = (page, sel) => page.locator(`#host >> ${sel}`);


test.describe('el Excel y el panel capturan lo mismo', () => {
  // Para cada columna del libro oficial (fila 2 de la plantilla) se comprueba que el campo que la llena es el que su encabezado pide.
  const ESPERADO = {
    _ent: /ENTIDAD/, _mun: /MUNICIPIO/, _inst: /INSTITUCI/, _jur: /JURISDICCI/, _nombre: /NOMBRE DEL ESTABLECIMIENTO/, _clues: /CLUES/, domicilio: /DOMICILIO/,
    funciona: /FUNCIONA ACTUALMENTE/, cumple: /CAR.CTERISTICAS NORMATIVAS/, cond_elec: /INSTALACI.N/, fecha_adq: /ADQUISICI|FEHA/, marca: /MARCA/, modelo: /MODELO/, serie: /SERIE/,
    pies3: /PIES C/, vol_l: /VOLUMEN TOTAL EN LITROS/, cap_util: /CAPACIDAD .TIL/, congelador: /CONGELADOR/, alimentacion: /ALIMENTACI/, proteccion: /PROTECCI.N EL.CTRICA/,
    t_vastago: /V.STAGO/, t_lineal: /LINEAL/, t_digital: /DIGITAL/, termografo: /GRAFICADOR/, datalogger: /DATA LOGGER/, calibrados: /CALIBRADOS/, alarma: /ALARMA/,
    mantenimiento: /mantenimientos vigentes/i, condiciones: /Condiciones del (equipo|veh)/i, comentarios: /Comentarios/i, almacena: /ALMACENA/, tmin: /M.N.MA EN LA QUE/, tmax: /M.XIMA EN LA QUE/,
    instrumentos: /INSTRUMENTOS DE MEDICI.N/, nivel: /NIVEL/, institucion: /INSTITUCI/, cap_l: /CAPACIDAD TOTAL/, congelacion: /CONGELACI.N/, respaldo: /RESPALDO/, visualizador: /VISUALIZADOR/,
    t9: /CANTIDAD DE TERMOS .*9 LITROS/, t9_mal: /9 LITROS.*MAL ESTADO/, t45: /CANTIDAD DE TERMOS .*45/, t45_mal: /45 LITROS.*MAL ESTADO/, t90: /CANTIDAD DE TERMOS .*90/, t90_mal: /90 LITROS.*MAL ESTADO/,
    t_laser: /LASER/, marca_modelo: /MARCA Y MODELO/, calibracion: /CALIBRACI.N VIGENTE/,
  };
  const HOJA = { REFRIGERADOR: '4', CONGELADOR: '5', VEHICULO: '6', TERMOS: '7', DATALOGGER: '8' };
  test('cada columna del libro oficial la llena el campo que su encabezado pide', async () => {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(PLANTILLA);
    for (const tipo of C.ORDEN_TIPOS) {
      const ws = wb.worksheets.find((w) => w.name.startsWith(HOJA[tipo] + '.'));
      C.TIPOS[tipo].cols.forEach((k, i) => {
        const enc = String(ws.getRow(2).getCell(i + 2).value || '');
        expect(enc, `${tipo} columna ${i + 2} (${k})`).toMatch(ESPERADO[k]);
      });
      expect(ws.getRow(2).getCell(C.TIPOS[tipo].cols.length + 2).value, `${tipo}: sobran columnas en el libro`).toBeFalsy();
    }
  });
  test('todo lo que el panel pide por equipo tiene su columna en el libro (nada se captura en vano)', () => {
    for (const tipo of C.ORDEN_TIPOS) {
      const colsSet = new Set(C.TIPOS[tipo].cols);
      const huerfanos = C.TIPOS[tipo].campos.filter((c) => !colsSet.has(c.k)).map((c) => c.k);
      // solo estos son auxiliares del panel (no tienen columna propia): se anotan en Comentarios o controlan otro campo
      expect(huerfanos.filter((k) => !['compartido', 'fecha_desc'].includes(k)), tipo).toEqual([]);
    }
  });
});

test.describe('equipos compartidos y Caravanas', () => {
  test('el equipo compartido se anota en comentarios al exportar y no se pierde al normalizar', () => {
    const d = C.normalizar('REFRIGERADOR', { compartido: 'umme', marca: 'OJEDA' });
    expect(d.compartido).toBe('UMME');
    const fila = C.filaExport('REFRIGERADOR', d, { clues: 'X', nombre: 'UMME AMBULANCIA 1', municipio: 'QUERETARO' });
    expect(fila[fila.length - 1]).toBe('Equipo compartido por todas las UMME');
  });
});

test.describe('panel de captura', () => {
  test('UNIDAD ve directo su ficha, solo su unidad, y guarda un cambio', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await expect(dentro(page, 'h2')).toHaveText('LA CAÑADA');
    await expect(dentro(page, '.tab.on')).toContainText('Refrigeradores');
    await expect(dentro(page, '.tab.on .n')).toHaveText('2');
    // otras unidades no aparecen: sin botón "← Unidades"
    await expect(dentro(page, '.back')).toHaveCount(0);
    await dentro(page, '.eqh >> nth=0').click();
    await dentro(page, '.eq >> nth=0 >> input[id$="-modelo"]').fill('RVBM-999');
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[0]).toBe('update');
    expect(w[1].datos.modelo).toBe('RVBM-999');
    expect(w[1].datos.marca).toBe('OJEDA'); // no pierde lo que ya tenía
  });

  test('UNIDAD agrega un datalogger nuevo y se inserta con su CLUES', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.tab >> text=Dataloggers').click();
    await dentro(page, 'button >> text=Agregar datalogger').click();
    await dentro(page, 'input[id$="-marca_modelo"]').fill('TESTO 174');
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[0]).toBe('insert');
    expect(w[1].clues).toBe('QTSSA001315');
    expect(w[1].tipo).toBe('DATALOGGER');
    expect(w[1].datos.marca_modelo).toBe('TESTO 174');
  });

  test('un error de consistencia bloquea el guardado', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.tab >> text=Congeladores').click();
    await dentro(page, 'input[id$="-tmin"]').fill('8');
    await dentro(page, 'input[id$="-tmax"]').fill('-1');
    await dentro(page, '[data-guardar]').click();
    expect(await page.evaluate(() => window.__escrituras.length)).toBe(0);
    expect(await page.evaluate(() => window.__toasts.length)).toBe(1);
  });

  test('termos: buenos + desgastados = total, y el total es lo que se guarda', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.tab >> text=Termos y termómetros').click();
    await expect(dentro(page, 'input[id$="-t9_ok"]')).toHaveValue('7');     // 8 en total, 1 desgastado
    await expect(dentro(page, 'input[id$="-t9_mal"]')).toHaveValue('1');
    await dentro(page, 'input[id$="-t9_ok"]').fill('10');
    await expect(dentro(page, '[data-total="t9"] b')).toHaveText('11');
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[1].datos.t9).toBe(11);
    expect(w[1].datos.t9_mal).toBe(1);
  });

  test('la fecha de adquisición se puede marcar como desconocida y deja de estar pendiente', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.tab >> text=Congeladores').click();
    await expect(dentro(page, '.f[data-k="fecha_adq"]')).not.toHaveClass(/pend/); // en congeladores no es obligatoria
    await dentro(page, 'input[id$="-fecha_adq-desc"]').check();
    await expect(dentro(page, 'input[id$="-fecha_adq"]')).toBeDisabled();
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    expect((await page.evaluate(() => window.__escrituras[0]))[1].datos.fecha_desc).toBe('SI');
  });


  test('la fecha se captura como DD-MMM-AA y solo se acepta con día, mes y año', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.riel .tab >> text=Congeladores').click();
    const f = dentro(page, 'input[id$="-fecha_adq"]');
    await f.fill('sep-24'); await f.blur();                                 // sin día: no se acepta
    await expect(dentro(page, '.f[data-k="fecha_adq"]')).toHaveClass(/malo/);
    await f.fill('09/09/2024'); await f.blur();
    await expect(f).toHaveValue('09-SEP-24');
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    expect((await page.evaluate(() => window.__escrituras[0]))[1].datos.fecha_adq).toBe('2024-09-09');
  });

  test('con datos faltantes no se puede enviar: se explica, se marca como NO enviada y lleva al pendiente', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await expect(dentro(page, '[data-enviar]')).toHaveAttribute('aria-disabled', 'true');
    await expect(dentro(page, '.dock-estado')).toContainText('NO enviada · falta');
    await expect(dentro(page, '.envio-linea')).toContainText('primero completa');
    await dentro(page, '[data-enviar]').click({ force: true });
    expect(await page.evaluate(() => window.__escrituras.length)).toBe(0);
    expect((await page.evaluate(() => window.__toasts[0]))[0]).toContain('No se envió');
  });

  test('una unidad sin su ficha de termos no puede enviar', async ({ page }) => {
    const equipos = COMPLETOS().filter((e) => !(e.clues === 'QTSSA001332' && e.tipo === 'TERMOS'));
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001332', unidad: 'AMAZCALA', municipio: 'MARQUES' }, [], equipos);
    await expect(dentro(page, '[data-enviar]')).toHaveAttribute('aria-disabled', 'true');
    await expect(dentro(page, '.tab[data-tipo="TERMOS"]')).toContainText('Por llenar');
    await dentro(page, '[data-enviar]').click({ force: true });
    await expect(dentro(page, '.tab.on')).toContainText('Termos');
    expect(await page.evaluate(() => window.__escrituras.length)).toBe(0);
  });

  test('un envío anterior con datos pendientes no cuenta como enviado', async ({ page }) => {
    const envios = [{ clues: 'QTSSA001315', enviado_at: '2026-12-01T10:00:00Z', enviado_por: 'LA CAÑADA', equipos: 4, pendientes: 1 }];
    await abrirPanel(page, 'MUNICIPAL', { municipio: 'MARQUES', municipios_allowed: ['MARQUES'] }, envios, COMPLETOS());
    await dentro(page, '.conm button >> text=Seguimiento de envíos').click();
    await expect(dentro(page, '.cinta')).toContainText('0 de 2');
    await expect(dentro(page, '.srow >> nth=0')).toContainText('Incompleta: debe enviarse de nuevo');
    await dentro(page, '.filtro button >> text=Incompletas').click();
    await expect(dentro(page, '.srow')).toHaveCount(1);
  });

  test('UNIDAD envía su revisión; con cambios sin guardar el envío está apagado', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' }, [], COMPLETOS());
    await expect(dentro(page, '.envio-linea')).toContainText('Aún no has enviado');
    await dentro(page, '.eqh >> nth=0').click();
    await dentro(page, '.eq >> nth=0 >> input[id$="-modelo"]').fill('X');
    await expect(dentro(page, '[data-enviar]')).toBeDisabled();
    await dentro(page, '[data-descartar]').click();
    await expect(dentro(page, '[data-enviar]')).toBeEnabled();
    await dentro(page, '[data-enviar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[0]).toBe('upsert');
    expect(w[1].clues).toBe('QTSSA001315');
    expect(w[1].equipos).toBe(4);
    expect(w[1].pendientes).toBe(0);
    await expect(dentro(page, '.envio-linea')).toContainText('Enviada');
  });

  test('MUNICIPAL monitorea qué unidades ya enviaron, cuáles cambiaron después y cuáles faltan', async ({ page }) => {
    const envios = [
      { clues: 'QTSSA001315', enviado_at: '2026-12-01T10:00:00Z', enviado_por: 'LA CAÑADA', equipos: 4, pendientes: 0 },
      { clues: 'QTSSA001332', enviado_at: '2026-05-01T10:00:00Z', enviado_por: 'AMAZCALA', equipos: 1, pendientes: 2 }, // enviada antes de que se tocara su refrigerador
    ];
    await abrirPanel(page, 'MUNICIPAL', { municipio: 'MARQUES', municipios_allowed: ['MARQUES'] }, envios, completar(EQUIPOS));
    await dentro(page, '.conm button >> text=Seguimiento de envíos').click();
    await expect(dentro(page, 'h2')).toHaveText('Seguimiento de envíos');
    await expect(dentro(page, '.srow')).toHaveCount(2);
    await expect(dentro(page, '.cinta')).toContainText('1 de 2');
    await expect(dentro(page, '.srow >> nth=0')).toContainText('LA CAÑADA');                     // orden: municipio y CLUES
    await expect(dentro(page, '.srow >> nth=0')).toContainText('Enviada');
    await expect(dentro(page, '.srow >> nth=1')).toContainText('AMAZCALA');
    await expect(dentro(page, '.srow >> nth=1')).toContainText('Con cambios después de enviar');
    await dentro(page, '.filtro button >> text=Sin enviar').click();
    await expect(dentro(page, '.srow')).toHaveCount(0);
    await dentro(page, '.filtro button >> text=Con cambios').click();
    await expect(dentro(page, '.srow')).toHaveCount(1);
    await dentro(page, '.srow').click();                                     // de ahí se abre la ficha de la unidad
    await expect(dentro(page, 'h2')).toHaveText('AMAZCALA');
  });


  test('eliminar un equipo guardado pide confirmación y lo borra', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await expect(dentro(page, '.tab.on .n')).toHaveText('2');
    await dentro(page, '.eqh >> nth=0').click();
    await dentro(page, '.eq >> nth=0 >> text=Eliminar equipo').click();
    expect(await page.evaluate(() => window.__escrituras.length)).toBe(0);     // todavía no: primero confirma
    await dentro(page, '.eq >> nth=0 >> button >> text=Sí, eliminar').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    expect((await page.evaluate(() => window.__escrituras[0]))[0]).toBe('delete');
    await expect(dentro(page, '.tab.on .n')).toHaveText('1');
  });

  test('un equipo nuevo vacío no se guarda; con un dato sí, y hereda el domicilio de la unidad', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await dentro(page, '.riel .tab >> text=Congeladores').click();
    await dentro(page, 'button.add').click();
    await expect(dentro(page, '.eq >> nth=1 >> input[id$="-domicilio"]')).toHaveValue('AV DEL MARQUES S/N');
    await dentro(page, '[data-guardar]').click();
    expect(await page.evaluate(() => window.__escrituras.length)).toBe(0);
    expect(await page.evaluate(() => window.__toasts.length)).toBe(1);
    await dentro(page, '.eq >> nth=1 >> input[id$="-marca"]').fill('ELEMENT');
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[0]).toBe('insert');
    expect(w[1].datos.marca).toBe('ELEMENT');
  });

  test('la ficha de termos que se abre sola no cuenta como cambios; al capturar se inserta', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001332', unidad: 'AMAZCALA', municipio: 'MARQUES' });
    await dentro(page, '.riel .tab >> text=Termos y termómetros').click();
    await expect(dentro(page, '[data-guardar]')).toBeDisabled();
    await expect(dentro(page, '[data-descartar]')).toBeHidden();
    await expect(dentro(page, '[data-enviar]')).toHaveAttribute('aria-disabled', 'true'); // faltan los datos de termos
    await dentro(page, 'input[id$="-t9_ok"]').fill('3');
    await expect(dentro(page, '[data-guardar]')).toBeEnabled();
    await dentro(page, '[data-guardar]').click();
    await expect.poll(() => page.evaluate(() => window.__escrituras.length)).toBe(1);
    const w = await page.evaluate(() => window.__escrituras[0]);
    expect(w[0]).toBe('insert');
    expect(w[1].tipo).toBe('TERMOS');
    expect(w[1].datos.t9).toBe(3);
    expect(w[1].datos.t9_mal).toBe(0);
  });

  test('MUNICIPAL ve solo las unidades de su municipio', async ({ page }) => {
    await abrirPanel(page, 'MUNICIPAL', { municipio: 'MARQUES', municipios_allowed: ['MARQUES'] });
    await expect(dentro(page, '.urow:not(.hd)')).toHaveCount(2);
    await expect(dentro(page, 'text=LA CAÑADA')).toBeVisible();
    await expect(dentro(page, 'text=SANTA BARBARA')).toHaveCount(0);
    await dentro(page, 'button.btn >> text=Exportar').click();
    await expect(dentro(page, 'button[role=menuitem] >> text=Descargar Excel de mi municipio')).toBeVisible();
    await dentro(page, '.urow:not(.hd) >> nth=0').click();
    await expect(dentro(page, '.back')).toBeVisible(); // puede regresar a la lista
  });

  test('JURISDICCIONAL ve todo (con almacén) y filtra por municipio; el visualizador no edita', async ({ page }) => {
    await abrirPanel(page, 'JURISDICCIONAL', {});
    await expect(dentro(page, '.urow:not(.hd)')).toHaveCount(UNIDADES.length + 1); // + almacén jurisdiccional
    await dentro(page, 'select').selectOption('CORREGIDORA');
    await expect(dentro(page, '.urow:not(.hd)')).toHaveCount(1);
    await dentro(page, 'button.btn >> text=Exportar').click();
    await expect(dentro(page, 'button[role=menuitem] >> text=Descargar Excel de CORREGIDORA')).toBeVisible();

    await abrirPanel(page, 'VISUALIZADOR_JURISDICCIONAL', {});
    await dentro(page, '.urow:not(.hd) >> text=LA CAÑADA').click();
    await dentro(page, '.eqh >> nth=0').click();
    await expect(dentro(page, '[data-guardar]')).toHaveCount(0);
    await expect(dentro(page, '.eq >> nth=0 >> input[id$="-modelo"]')).toBeDisabled();
    await expect(dentro(page, 'button >> text=Agregar refrigerador')).toHaveCount(0);
  });
});

test.describe('listado de la jurisdicción', () => {
  test('las unidades van separadas por municipio, los avisos dicen qué atender y los botones quedan alineados', async ({ page }) => {
    await abrirPanel(page, 'JURISDICCIONAL', {});
    await expect(dentro(page, '.mun-cab h3 >> nth=0')).toHaveText('CORREGIDORA');
    await expect(dentro(page, '.mun-cab h3 >> nth=1')).toHaveText('MARQUES');
    await expect(dentro(page, '.ulist')).not.toContainText('Revisar equipos');
    const tops = await dentro(page, '.cab .tools .btn').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
  });

  test('una ficha cerrada no deja asomar nada de su contenido', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await expect.poll(() => dentro(page, '.eq >> nth=0 >> .acc').evaluate((a) => a.getBoundingClientRect().height)).toBe(0);
  });

  test('los hospitales no entran en la red de frío', async ({ page }) => {
    await abrirPanel(page, 'JURISDICCIONAL', {});
    await expect(dentro(page, '.urow >> nth=0')).toBeVisible();
    await page.evaluate(() => window.__db.from('unidades').insert({ clues: 'QTSSA001740', municipio: 'QUERETARO', unidad: 'HENM', activo: 'SI' }).single());
    await dentro(page, '[data-actualizar]').click();
    await expect(dentro(page, '[data-actualizar]')).toBeEnabled();
    await expect(dentro(page, '.ulist')).not.toContainText('HENM');
  });

  test('el perfil de un hospital solo ve el aviso de que no participa', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA002901', unidad: 'NHGQ', municipio: 'QUERETARO' });
    await expect(dentro(page, '.vacia')).toContainText('Los hospitales no participan');
    await expect(dentro(page, '[data-enviar]')).toHaveCount(0);
  });

  test('las caravanas (UMME y FAM) no tienen refrigeradores ni congeladores', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA012561', unidad: 'UMME AMBULANCIA 1', municipio: 'QUERETARO' });
    await expect(dentro(page, '.tab.on')).toContainText('Termos');
    await expect(dentro(page, '.tab[data-tipo="REFRIGERADOR"]')).toHaveCount(0);
    await expect(dentro(page, '.tab[data-tipo="CONGELADOR"]')).toHaveCount(0);
    await expect(dentro(page, '.aviso')).toContainText('no tienen refrigeradores');
  });

  test('en las oficinas, los equipos de vacunas y los de unidades móviles van separados (pantalla y Excel)', async ({ page }) => {
    const oficinas = [
      { id: 'v1', clues: 'QTSSA012154', tipo: 'REFRIGERADOR', datos: { marca: 'OJEDA', serie: 'VAC-1' }, created_at: '2026-06-01T00:00:00Z' },
      { id: 'm1', clues: 'QTSSA012154', tipo: 'REFRIGERADOR', datos: { marca: 'OJEDA', serie: 'MOV-1', compartido: 'UMME' }, created_at: '2026-06-01T00:00:00Z' },
    ];
    await abrirPanel(page, 'JURISDICCIONAL', {}, [], oficinas);
    await dentro(page, '.urow >> text=OFICINAS').click();
    await expect(dentro(page, '.mun-cab h3 >> nth=0')).toHaveText('De vacunas (Jurisdicción)');
    await expect(dentro(page, '.mun-cab h3 >> nth=1')).toHaveText('De las unidades médicas móviles');
    const nombres = X.armarModelo([{ clues: 'QTSSA012154', nombre: 'OFICINAS DE LA JURISDICCIÓN', municipio: 'QUERETARO', almacen: true }], oficinas)
      .hojas.REFRIGERADOR.map((f) => f.valores[C.TIPOS.REFRIGERADOR.cols.indexOf('_nombre')]);
    expect(nombres.sort()).toEqual(['OFICINAS DE LA JURISDICCIÓN', 'UNIDADES MEDICAS MOVILES J1']);
  });

  test('«Actualizar» vuelve a leer la base sin recargar la página y no borra lo que está sin guardar', async ({ page }) => {
    await abrirPanel(page, 'UNIDAD', { clues: 'QTSSA001315', unidad: 'LA CAÑADA', municipio: 'MARQUES' });
    await page.evaluate(() => window.__db.from('red_frio_equipos').insert({ clues: 'QTSSA001315', tipo: 'DATALOGGER', datos: { marca_modelo: 'NUEVO' } }).single());
    await dentro(page, '[data-actualizar]').click();
    await expect(dentro(page, '.tab[data-tipo="DATALOGGER"] .n')).toHaveText('1');
    await dentro(page, '.eqh >> nth=0').click();
    await dentro(page, '.eq >> nth=0 >> input[id$="-modelo"]').fill('SIN GUARDAR');
    await dentro(page, '[data-actualizar]').click();
    await expect(dentro(page, '.eq >> nth=0 >> input[id$="-modelo"]')).toHaveValue('SIN GUARDAR');
    expect(await page.evaluate(() => window.__toasts.at(-1)[0])).toContain('Guarda o descarta');
  });
});

test('CARAVANAS solo ve la ficha de termos y termómetros de las oficinas de la Jurisdicción', async ({ page }) => {
  await page.setContent('<!doctype html><html><body><div id="host"></div></body></html>');
  for (const f of ['red_frio_campos.js', 'red_frio_export.js', 'red_frio.js']) await page.addScriptTag({ path: path.join(RAIZ, f) });
  await page.evaluate(dbSimulada({ unidades: UNIDADES, equipos: [...EQUIPOS, { id: 'j1', clues: 'QTSSA012154', tipo: 'TERMOS', datos: { t9: 65 }, created_at: '2026-06-01T00:00:00Z' }] }));
  await page.evaluate(() => {
    window.RedFrio.init({ getClient: () => window.__db, getUser: () => ({ rol: 'CARAVANAS', usuario: 'c', clues: 'QTSSA012154' }), toast() {} });
    window.RedFrio.mount(document.getElementById('host'));
  });
  await expect(dentro(page, 'h2')).toHaveText('OFICINAS DE LA JURISDICCIÓN');
  await expect(dentro(page, '.tab')).toHaveCount(0); // un solo tipo: sin pestañas
  await expect(dentro(page, '.eq')).toContainText('Termos y termómetros');
  await expect(dentro(page, 'input[id$="-t9_ok"]')).toHaveValue('65');
});

test.describe('app móvil', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('ya no tiene botón propio en el perfil (vive en Mi unidad) y el módulo carga', async ({ page }) => {
    await page.goto('/mobile.html', { waitUntil: 'load' });
    await expect(page.locator('#btnRedFrioMobile')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => typeof (window.RedFrio && window.RedFrio.openModal) + '/' + typeof window.openRedFrio)).toBe('function/function');
  });
});
