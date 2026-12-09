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

test.describe('Ventana', () => {
  async function abrir(page, rol = 'UNIDAD') {
    await page.setContent('<!doctype html><html><body><div id="x">app</div></body></html>');
    await page.evaluate(() => { window.__upserts = []; window.__deletes = []; });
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
      window.DiagnosticoUnidad.open();
    }, { raw: clonar(RAW), rol });
    await page.waitForFunction(() => document.getElementById('diagnosticoUnidadHost')?.shadowRoot.querySelector('.hero'));
  }
  const S = '(document.getElementById("diagnosticoUnidadHost").shadowRoot)';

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

  test('quitar todo lo elegido de una prioridad ya guardada la borra', async ({ page }) => {
    await abrir(page);
    await page.evaluate((S) => { const s = eval(S); s.querySelector('.chips[data-k="m|ref"] .chip').click(); s.querySelector('[data-guardar]').click(); }, S);
    await page.waitForFunction(() => window.__upserts.length === 1);
    await page.evaluate((S) => { const s = eval(S); s.querySelector('.chips[data-k="m|ref"] .chip').click(); s.querySelector('[data-guardar]').click(); }, S);
    await page.waitForFunction(() => window.__deletes.length === 1);
    expect(await page.evaluate(() => window.__deletes[0])).toMatchObject({ t: 'diagnostico_compromisos', c: 'grupo', v: ['ref'] });
  });
});
