// Diagnóstico de la unidad (diagnostico_unidad.js): motor y textos con datos reales de Satélite (SIS 2025-2026, corte octubre)
// y la ventana con un cliente simulado (carga, elegir causa/compromiso, guardar, cerrar).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const DU = require('../diagnostico_unidad.js');
const RAW = require('./fixtures/diagnostico_satelite.js');
const clonar = (o) => JSON.parse(JSON.stringify(o));
const MODULO = fs.readFileSync(path.join(__dirname, '..', 'diagnostico_unidad.js'), 'utf8');

test.describe('Motor (sin navegador)', () => {
  const D = DU.prepara(clonar(RAW)), a = DU.analiza(D);

  test('ordena por dosis que faltan y coincide con el RDA (misma fórmula)', () => {
    expect(a.G.map((g) => g.id)).toEqual(['ref', 'cierre', 'dpt', 'nac']);
    expect(a.G.map((g) => Math.round(g.falta))).toEqual([666, 500, 249, 518]);
    // coberturas del panel RDA para Satélite al corte de octubre (÷4 en menores de 1 año, ÷3 en 1 año)
    const c = DU.coberturas(D, false);
    expect(Math.round(c.m1 * 100)).toBe(84);
    expect(Math.round(c.a1 * 100)).toBe(63);
    expect(Math.round(c.a4 * 100)).toBe(58);
  });

  test('cohortes: refuerzo contra la 3ª de hace 12 meses (mes sin captura estimado) y SRP 2ª contra la 1ª de hace 6', () => {
    expect(a.h3lag).toBe(508);
    expect(a.s1lag).toBe(588);
  });

  test('el 2025 no es comparable: falta junio y la BCG de toda la jurisdicción estuvo en cero', () => {
    expect(DU.anteriorComparable(D)).toBe(false);
    const q = DU.hallazgos(a).map((h) => h.a);
    expect(q).toContain('Junio 2025 sin captura');
    expect(q.some((t) => t.startsWith('BCG: 4 meses en cero (julio–octubre 2025)'))).toBe(true);
    const bcg = DU.hallazgos(a).find((h) => h.a.startsWith('BCG'));
    expect(bcg.b).toContain('toda la jurisdicción');
    expect(bcg.b).toContain('1,817');
  });

  test('pares: mismo municipio y tamaño parecido; el denominador atípico queda fuera del ranking', () => {
    const p = DU.paresDe(D, a);
    expect(p.lista.map((r) => r.c).sort()).toEqual(['P1', 'P2', 'QTSSA012923'].sort());
    expect(p.fuera.map((r) => r.c)).toContain('P3');
    expect(p.lista.some((r) => r.c === 'P4')).toBe(false); // 5000 > 2.5 veces
  });

  test('el cambio de población ≥ 15% se explica como cambio de denominador', () => {
    const r = clonar(RAW); r.pob['2026'][0] = 450;
    const q = DU.hallazgos(DU.analiza(DU.prepara(r))).find((h) => h.t === 'v');
    expect(q.a).toContain('−35%'.replace('−', '-'));
    expect(q.b).toContain('denominador');
  });

  test('corte temprano (marzo) y unidad sin población no se rompen ni escriben NaN', () => {
    const r = clonar(RAW); r.mes = 3;
    const h = DU.contenidoHtml(DU.analiza(DU.prepara(r)), {});
    expect(h).not.toMatch(/NaN|undefined|Infinity/);
    const s = clonar(RAW); s.pob['2026'] = [0, 0, 0];
    const t = DU.contenidoHtml(DU.analiza(DU.prepara(s)), {});
    expect(t).toContain('no tiene población asignada');
    expect(t).not.toMatch(/NaN|undefined|Infinity/);
  });

  test('el HTML completo no trae valores inválidos y escapa los nombres', () => {
    const r = clonar(RAW); r.nombre = '<img src=x onerror=alert(1)>';
    const h = DU.contenidoHtml(DU.analiza(DU.prepara(r)), {});
    expect(h).not.toMatch(/NaN|undefined|Infinity/);
    expect(h).not.toContain('<img src=x');
    expect(h).toContain('&lt;img');
  });
});

test.describe('Plan de trabajo (sin navegador)', () => {
  const D = DU.prepara(clonar(RAW)), a = DU.analiza(D);

  test('de octubre en adelante se planea el año siguiente', () => {
    expect(DU.anioPlan(D)).toBe(2027);
    expect(DU.anioPlan({ M: 6, y: 2026 })).toBe(2026);
  });

  test('metas: 95% en cada biológico, en dosis por mes', () => {
    const m = DU.metasPlan(a);
    expect(m.map((r) => r.k)).toContain('bcg');
    expect(m.every((r) => r.meta === 0.95)).toBe(true);
    for (const r of m) {
      expect(r.porMes).toBe(Math.ceil(a.pob(r.k) * 0.0833 * r.meta - 1e-9));
      expect(r.faltan).toBe(Math.max(0, r.porMes - r.ritmo));
    }
  });

  test('el cronograma sugerido suma los compromisos elegidos sin duplicarlos', () => {
    const base = DU.armaPlan(null, {});
    const con = DU.armaPlan(base, { 'm|ref': ['Aviso a la madre a los 12 y 18 meses'], 'c|ref': ['No regresan a la cita'] });
    expect(con.acts).toHaveLength(base.acts.length + 1);
    expect(DU.armaPlan(con, { 'm|ref': ['Aviso a la madre a los 12 y 18 meses'] }).acts).toHaveLength(con.acts.length);
  });

  test('lo guardado se respeta y se descartan meses o estados inválidos', () => {
    const p = DU.armaPlan({ recursos: 'un termo', acts: [{ id: 'x', t: 'Mía', m: { 3: 'h', 4: 'p', 13: 'p', 5: 'zz' } }] }, {});
    expect(p.acts).toEqual([{ id: 'x', e: 'Propia', t: 'Mía', r: '', m: { 3: 'h', 4: 'p' } }]);
    expect(DU.avancePlan(p)).toEqual({ total: 2, hechas: 1, pct: 50 });
  });

  test('trae todo el contenido del plan, repartido en cinco pasos', () => {
    const h = DU.planHtml(a, DU.armaPlan(null, {}), true, new Date(2027, 2, 1));
    for (const t of ['Análisis de situación', 'Mapa epidemiológico', 'Objetivos y metas', 'Estrategias y tácticas', 'Recursos e insumos', 'Cronograma 2027', 'Seguimiento y evaluación']) expect(h).toContain(t);
    expect(h).not.toMatch(/NaN|undefined|Infinity/);
  });

  test('cinco pasos, los datos que faltan y las firmas que solo pone cada cuenta', () => {
    const vacio = DU.armaPlan(null, {});
    expect(DU.pendientesPlan(vacio)).toEqual([4, 1, 1, 5, 2]);
    const meta = { estado: 'validado', validado_por: 'Coord. Municipal', validado_at: '2026-12-16' };
    const h = DU.planHtml(a, vacio, false, new Date(2027, 2, 1), {}, false, meta, 5);
    expect((h.match(/data-sec=/g) || []).length).toBe(5);
    expect(h).toContain('Coord. Municipal');
    expect(h).not.toContain('data-campo="reviso"');
    expect(h).not.toContain('data-campo="autorizo"');
  });

  test('autoriza Jurisdicción, y solo después del visto bueno municipal', () => {
    expect(DU.permisosPlan('JURISDICCIONAL', 'validado', true)).toMatchObject({ autorizar: true });
    expect(DU.permisosPlan('JURISDICCIONAL', 'enviado', true)).toMatchObject({ autorizar: false });
    expect(DU.permisosPlan('MUNICIPAL', 'validado', true)).toMatchObject({ autorizar: false });
    expect(DU.permisosPlan('UNIDAD', 'autorizado', true)).toMatchObject({ editar: false, avance: true });
    // autorizado y sellado: definitivo, ni la Jurisdicción lo edita ni lo devuelve
    expect(DU.permisosPlan('JURISDICCIONAL', 'autorizado', true)).toMatchObject({ editar: false, devolver: false });
  });

  test('indicadores del año pasado: la SRP 2ª de 2025 no se compara (era a los 6 años)', () => {
    const f = DU.indicadoresPlan(a);
    expect(f.find((r) => r.k === 's2').cA).toBeNull();
    expect(f.find((r) => r.k === 'h3').cA).toBeGreaterThan(0);
  });

  test('capacidad instalada sale del diagnóstico de red de frío', () => {
    expect(DU.resumenFrio([
      { tipo: 'REFRIGERADOR', datos: { funciona: 'SI', vol_l: 500 } }, { tipo: 'REFRIGERADOR', datos: { funciona: 'NO', vol_l: 300 } },
      { tipo: 'CONGELADOR', datos: {} }, { tipo: 'TERMOS', datos: { t9: 9, t45: 4, t9_mal: 3 } }
    ])).toMatchObject({ refri: 2, refriMal: 1, litros: 500, cong: 1, termos: 13, termosMal: 3 });
  });

  test('mapa: colonias sin duplicar, sin la ciudad completa, y escuelas solo dentro de sus contornos', () => {
    const areas = DU.areasDe({
      colonias: [{ n: 'Camelinas', d: { r: [[[20, -100], [20, -99], [21, -99], [21, -100]]] } }, { n: 'CAMELINAS', pt: [20, -100] }, { n: 'Patria', pt: [20.6, -100.4] }],
      filas: [{ n: 'Santiago de Querétaro' }, { n: 'El Nabo', g: { type: 'Point', coordinates: [-100.3, 20.7] } }]
    });
    expect(areas.map((x) => x.nombre)).toEqual(['Camelinas', 'Patria', 'El Nabo']);
    expect(areas[2].pt).toEqual([20.7, -100.3]);
    const e = DU.escuelasDe(areas, { tipos: ['Preescolar'], d: [[20.5, -99.5, 0, 1, 'DENTRO', 'X', '', '', '', '', 80], [25, -99.5, 0, 1, 'FUERA', 'X', '', '', '', '', 90]] });
    expect(e).toEqual([{ nombre: 'DENTRO', tipo: 'Preescolar', colonia: 'X', alumnos: 80 }]);
  });

  test('riesgo y campos guardados se conservan; un riesgo inválido se descarta', () => {
    const p = DU.armaPlan({ campos: { rh_vac: '3', objetivo: '' }, riesgo: { Camelinas: 'a', Patria: 'zz' } }, {});
    expect(p.campos).toEqual({ rh_vac: '3' });
    expect(p.riesgo).toEqual({ Camelinas: 'a' });
  });

  test('el HTML del plan escapa lo escrito por la unidad', () => {
    const p = DU.armaPlan({ recursos: '</textarea><img src=x>', acts: [{ id: 'x', t: '<b>x</b>', r: '"><img src=y>' }] }, {});
    const h = DU.planHtml(a, p, true, new Date(2027, 2, 1));
    expect(h).not.toMatch(/<img src=|NaN|undefined|Infinity/);
    expect(h).toContain('&lt;b&gt;x');
  });
});

test.describe('Visto bueno e impresión (sin navegador)', () => {
  const D = DU.prepara(clonar(RAW)), a = DU.analiza(D);

  test('la unidad edita en borrador o devuelto, no mientras se revisa, y validado solo marca avance', () => {
    expect(DU.permisosPlan('UNIDAD', null, false)).toMatchObject({ editar: true, enviar: false });
    expect(DU.permisosPlan('UNIDAD', 'borrador', true)).toMatchObject({ editar: true, enviar: true, validar: false });
    expect(DU.permisosPlan('UNIDAD', 'devuelto', true)).toMatchObject({ editar: true, enviar: true });
    expect(DU.permisosPlan('UNIDAD', 'enviado', true)).toMatchObject({ editar: false, avance: false, enviar: false, validar: false });
    expect(DU.permisosPlan('UNIDAD', 'validado', true)).toMatchObject({ editar: false, avance: true, devolver: false });
  });

  test('el municipal valida o devuelve y nunca edita; el visualizador solo consulta', () => {
    expect(DU.permisosPlan('MUNICIPAL', 'enviado', true)).toMatchObject({ editar: false, enviar: false, validar: true, devolver: true });
    expect(DU.permisosPlan('MUNICIPAL', 'validado', true)).toMatchObject({ validar: false, devolver: true });
    expect(DU.permisosPlan('MUNICIPAL', 'borrador', true)).toMatchObject({ validar: false, devolver: false });
    expect(Object.values(DU.permisosPlan('VISUALIZADOR_JURISDICCIONAL', 'enviado', true)).some(Boolean)).toBe(false);
  });

  test('la lista de planes agrupa por municipio y dentro va por CLUES', () => {
    const h = DU.unidadesPlanHtml([
      { clues: 'QTSSA000009', nombre: 'ALFA', municipio: 'QUERÉTARO', estado: 'enviado' },
      { clues: 'QTSSA000002', nombre: 'ZETA', municipio: 'QUERÉTARO', estado: null },
      { clues: 'QTSSA000005', nombre: 'BETA', municipio: 'CORREGIDORA', estado: 'validado' }
    ], 2027);
    expect([...h.matchAll(/data-abrir="([^"]+)"/g)].map((m) => m[1])).toEqual(['QTSSA000005', 'QTSSA000002', 'QTSSA000009']);
    expect(h).toContain('Sin plan');
    // filtro por estado: deja solo esos; un estado sin planes no filtra nada
    const filas = [{ clues: 'QTSSA000009', nombre: 'ALFA', municipio: 'Q', estado: 'enviado' }, { clues: 'QTSSA000002', nombre: 'ZETA', municipio: 'Q', estado: null }];
    expect([...DU.unidadesPlanHtml(filas, 2027, 'enviado').matchAll(/data-abrir="([^"]+)"/g)].map((m) => m[1])).toEqual(['QTSSA000009']);
    expect([...DU.unidadesPlanHtml(filas, 2027, 'autorizado').matchAll(/data-abrir=/g)]).toHaveLength(2);
  });

  test('las observaciones del municipio se escapan', () => {
    const h = DU.avisoEstadoHtml({ estado: 'devuelto', observaciones: '<img src=x>' }, 'UNIDAD', false);
    expect(h).toContain('&lt;img');
    expect(h).not.toContain('<img');
  });

  test('el documento impreso trae sus secciones, lo capturado y las firmas, sin valores rotos', () => {
    const plan = DU.armaPlan({ campos: { t_casa: 'Dos rondas <b>en marzo</b>', elaboro: 'Enf. Ana', elaboro_cargo: 'Responsable de vacunación' }, recursos: 'Un termo' }, {});
    const h = DU.documentoPlan(a, plan, {}, { estado: 'validado', validado_por: 'Coord. Municipal', validado_at: '2026-12-16' }, {}, new Date(2026, 11, 16));
    for (const t of ['Programa de Vacunación Universal', 'Introducción', 'Objetivos', 'Análisis de situación', 'Mapa epidemiológico', 'Metas', 'Estrategias y tácticas', 'Recursos e insumos', 'Cronograma de actividades 2027', 'Seguimiento y evaluación', 'Enf. Ana', 'Coord. Municipal', 'Un termo']) expect(h).toContain(t);
    expect(h).toContain('Dos rondas &lt;b&gt;en marzo');
    expect(h).not.toMatch(/NaN|undefined|Infinity|\bOPS\b|cuadernillo|dPT/);
  });
});

test.describe('Mi unidad', () => {
  test('Red de frío aparece solo en junio y diciembre', () => {
    const vistos = Array.from({ length: 12 }, (_, m) => DU.temporadaFrio(new Date(2026, m, 15)));
    expect(vistos.flatMap((v, m) => (v ? [m + 1] : []))).toEqual([6, 12]);
  });

  test('aviso de pendientes: plan devuelto para la unidad, planes por revisar para el municipal', async () => {
    const hoy = new Date(2026, 11, 16);
    const unidad = (estado) => ({ from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ data: [{ estado }] }) }) }) }) });
    const muni = (estados) => ({ rpc: async () => ({ data: estados.map((estado) => ({ estado })) }) });
    expect(await DU.pendiente(unidad('devuelto'), 'UNIDAD', 'X', hoy)).toBe('Te devolvieron tu plan de trabajo');
    // el año del plan llega bien a la consulta (de octubre en adelante es el siguiente)
    const pedidos = [];
    const espia = { from: () => ({ select: () => ({ eq: () => ({ eq: async (_c, anio) => { pedidos.push(anio); return { data: [] }; } }) }) }) };
    await DU.pendiente(espia, 'UNIDAD', 'X', hoy);
    await DU.pendiente(espia, 'UNIDAD', 'X', new Date(2026, 2, 10));
    expect(pedidos).toEqual([2027, 2026]);
    expect(await DU.pendiente(unidad('validado'), 'UNIDAD', 'X', hoy)).toBeNull();
    expect(await DU.pendiente(muni(['enviado', 'enviado', 'validado']), 'MUNICIPAL', null, hoy)).toBe('2 planes de trabajo por revisar');
    expect(await DU.pendiente(muni([null]), 'MUNICIPAL', null, hoy)).toBeNull();
    expect(await DU.pendiente({}, 'ADMIN', null, hoy)).toBeNull();
  });
});

test.describe('Ventana', () => {
  async function abrir(page, rol = 'UNIDAD', opts) {
    await page.setContent('<!doctype html><html><body><div id="x">app</div></body></html>');
    await page.evaluate((o) => { window.__upserts = []; window.__deletes = []; window.__opts = o; }, opts);
    await page.addScriptTag({ content: MODULO });
    await page.evaluate(({ raw, rol }) => {
      const cli = {
        rpc: async (n, args) => { window.__rpc = { n, args }; return { data: raw, error: null }; },
        from: (t) => ({
          select: () => {
            const q = {
              eq: () => q, order: () => q,
              then: (ok) => ok({ data: t === 'unidades_medicas' ? [{ clues: 'QTSSA012923', nombre: 'SATELITE', municipio: 'QUERÉTARO' }, { clues: 'QTSSA001740', nombre: 'HOSPITAL', municipio: 'QUERÉTARO' }] : [], error: null })
            };
            return q;
          },
          upsert: async (rows, o) => { window.__upserts.push({ t, rows, o }); return { error: null }; },
          delete: () => { const q = { eq: () => q, in: async (c, v) => { window.__deletes.push({ t, c, v }); return { error: null }; } }; return q; }
        })
      };
      window.DiagnosticoUnidad.init({ getClient: () => cli, getUser: () => ({ rol, usuario: 'prueba', clues: 'QTSSA012923' }), toast: (m) => { window.__toast = m; } });
      window.DiagnosticoUnidad.open(window.__opts);
    }, { raw: clonar(RAW), rol });
    await page.waitForFunction(() => document.getElementById('diagnosticoUnidadHost')?.shadowRoot.querySelector('.hero'));
  }
  const S = '(document.getElementById("diagnosticoUnidadHost").shadowRoot)';

  test('en celular «Mi unidad» no ofrece el plan de trabajo ni imprimir', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await abrir(page, 'UNIDAD', { pagina: { volver: 'mobile.html' } });
    const r = await page.evaluate((S) => { const s = eval(S); return { tabs: [...s.querySelectorAll('.tab')].map((t) => t.dataset.tab), imprimir: s.querySelector('[data-imprimir]').hidden }; }, S);
    expect(r).toEqual({ tabs: ['diag'], imprimir: true });
  });

  test('UNIDAD: pide su propia CLUES, muestra el corte y no ofrece selector', async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate((S) => { const s = eval(S); return { rpc: window.__rpc, corte: s.querySelector('[data-corte]').textContent, sel: !!s.querySelector('select'), h1: s.querySelector('h1').innerText }; }, S);
    expect(r.rpc).toEqual({ n: 'get_diagnostico_unidad', args: { p_clues: 'QTSSA012923' } });
    expect(r.corte).toBe('Corte: octubre 2026');
    expect(r.sel).toBe(false);
    expect(r.h1).toContain('capta bien pero no completa');
  });

  test('supervisor: selector de unidades sin hospitales', async ({ page }) => {
    await abrir(page, 'JURISDICCIONAL');
    const o = await page.evaluate((S) => [...eval(S).querySelectorAll('option')].map((x) => x.value), S);
    expect(o).toEqual(['QTSSA012923']);
  });

  test('elegir causa y compromiso habilita Guardar y manda una fila por prioridad; Escape cierra', async ({ page }) => {
    await abrir(page);
    await page.evaluate((S) => {
      const s = eval(S);
      s.querySelector('.chips[data-k="c|ref"] .chip').click();
      s.querySelector('.chips[data-k="m|ref"] .chip').click();
      s.querySelector('.chips[data-k="m|cierre"] .chip').click();
    }, S);
    const antes = await page.evaluate((S) => { const s = eval(S); return { dis: s.querySelector('[data-guardar]').disabled, txt: s.querySelector('[data-dock-txt]').textContent }; }, S);
    expect(antes.dis).toBe(false);
    expect(antes.txt).toContain('2 prioridades');
    await page.evaluate((S) => eval(S).querySelector('[data-guardar]').click(), S);
    await page.waitForFunction(() => window.__upserts.length === 1);
    const up = await page.evaluate(() => window.__upserts[0]);
    expect(up.t).toBe('diagnostico_compromisos');
    expect(up.o).toEqual({ onConflict: 'clues,anio,mes,grupo' });
    const ref = up.rows.find((x) => x.grupo === 'ref'), cie = up.rows.find((x) => x.grupo === 'cierre');
    expect(ref).toMatchObject({ clues: 'QTSSA012923', anio: 2026, mes: 10, causas: ['No regresan a la cita'], compromisos: ['Búsqueda en cartilla de quienes no volvieron'], usuario: 'prueba' });
    expect(cie.causas).toEqual([]);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => !!document.getElementById('diagnosticoUnidadHost'))).toBe(false);
  });

  test('plan de trabajo: marcar un mes cumplido, poner responsable y guardar', async ({ page }) => {
    await abrir(page);
    await page.evaluate((S) => eval(S).querySelector('[data-tab="plan"]').click(), S);
    const r = await page.evaluate((S) => {
      const s = eval(S);
      s.querySelector('[data-fila="0"][data-mes="1"]').click();
      const i = s.querySelector('[data-resp="0"]'); i.value = 'Enfermería'; i.dispatchEvent(new Event('input', { bubbles: true }));
      const out = { av: s.querySelector('[data-avance]').textContent, btn: s.querySelector('[data-guardar]').getAttribute('aria-label') };
      s.querySelector('[data-guardar]').click();
      return out;
    }, S);
    expect(r.btn).toBe('Guardar plan de trabajo');
    expect(r.av).toContain('1 de ');
    await page.waitForFunction(() => window.__upserts.length === 1);
    const up = await page.evaluate(() => window.__upserts[0]);
    expect(up.t).toBe('diagnostico_plan');
    expect(up.o).toEqual({ onConflict: 'clues,anio' });
    expect(up.rows[0]).toMatchObject({ clues: 'QTSSA012923', anio: 2027, usuario: 'prueba' });
    expect(up.rows[0].datos.acts[0]).toMatchObject({ id: 'censo', r: 'Enfermería', m: { 1: 'h' } });
  });

  test('plan de trabajo: agregar y quitar una actividad propia', async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate((S) => {
      const s = eval(S);
      s.querySelector('[data-tab="plan"]').click();
      const n = () => s.querySelectorAll('.gtr:not(.gth)').length, antes = n();
      s.querySelector('[data-nueva]').value = 'Feria de la salud'; s.querySelector('[data-agregar]').click();
      const con = n();
      s.querySelector(`[data-quitar="${con - 1}"]`).click();
      return [antes, con, n()];
    }, S);
    expect(r).toEqual([15, 16, 15]);
  });

  test('plan de trabajo: un rol de consulta no puede editar ni guardar', async ({ page }) => {
    await abrir(page, 'MUNICIPAL');
    const r = await page.evaluate((S) => {
      const s = eval(S);
      s.querySelector('[data-tab="plan"]').click();
      return { guardar: s.querySelector('[data-guardar]').hidden, celdas: [...s.querySelectorAll('.gtb')].every((b) => b.disabled), agregar: !!s.querySelector('[data-agregar]') };
    }, S);
    expect(r).toEqual({ guardar: true, celdas: true, agregar: false });
  });

  test('quitar todo lo elegido de una prioridad ya guardada la borra', async ({ page }) => {
    await abrir(page);
    await page.evaluate((S) => { const s = eval(S); s.querySelector('.chips[data-k="m|ref"] .chip').click(); s.querySelector('[data-guardar]').click(); }, S);
    await page.waitForFunction(() => window.__upserts.length === 1);
    await page.evaluate((S) => { const s = eval(S); s.querySelector('.chips[data-k="m|ref"] .chip').click(); s.querySelector('[data-guardar]').click(); }, S);
    await page.waitForFunction(() => window.__deletes.length === 1);
    expect(await page.evaluate(() => window.__deletes[0])).toMatchObject({ t: 'diagnostico_compromisos', c: 'grupo', v: ['ref'] });
  });
});

test('plan: usa la población del año que se planea y la conserva desde que se envía', () => {
  const r = clonar(RAW), y = Number(r.anio);
  r.mes = 11;
  r.pob[String(y + 1)] = [200, 210, 220];
  const D = DU.prepara(r), a = DU.analiza(D);
  expect(D.pobPlan).toEqual({ anio: y + 1, v: [200, 210, 220] });
  expect(a.pobPlan('h1')).toBe(200);
  const datos = { poblacion: { anio: y, v: [90, 91, 92] } };
  DU.fijaPoblacion(D, datos, { estado: 'enviado' });
  expect(a.pobPlan('h1')).toBe(90);
  DU.fijaPoblacion(D, datos, { estado: 'devuelto' });
  expect(a.pobPlan('h1')).toBe(200);
  expect(DU.armaPlan(datos, {}).poblacion).toEqual(datos.poblacion);
});

test('plan: avisa de población más reciente solo mientras no se firma', () => {
  const r = clonar(RAW), y = Number(r.anio);
  r.mes = 11;
  r.pob[String(y + 1)] = [200, 210, 220];
  const D = DU.prepara(r), datos = { poblacion: { anio: y, v: [90, 91, 92] } };
  for (const [estado, hay] of [['enviado', true], ['validado', true], ['autorizado', false]]) {
    DU.fijaPoblacion(D, datos, { estado });
    expect(DU.poblacionNueva(D, { estado })).toBe(hay);
  }
});

test('plan: datos del año que planea, indicadores del anterior, y sin eso no se firma', () => {
  const r = clonar(RAW), y = Number(r.anio), plan = y + 1;
  const sinPob = DU.prepara(clonar(RAW), plan);
  expect(sinPob.plan).toBe(plan);
  expect(DU.motivoNoFirma(sinPob)).toContain(`población ${plan}`);
  r.pob[String(plan)] = [200, 210, 220];
  Object.values(r.s[String(y)]).forEach((m) => { m[11] = null; });
  expect(DU.motivoNoFirma(DU.prepara(r, plan))).toContain(`Falta cerrar ${y}`);
  Object.values(r.s[String(y)]).forEach((m) => { m[11] = 0; });
  expect(DU.motivoNoFirma(DU.prepara(r, plan))).toBe('');
});
