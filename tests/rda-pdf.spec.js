// PDF de Indicadores RDA (rda_pdf.js): siempre carta, ligero, nada fuera de la hoja y sin renglones huérfanos.
const { test, expect } = require('@playwright/test');
const path = require('path');

const JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

async function preparar(page) {
  await page.setContent('<!doctype html><meta charset="utf-8">');
  await page.addScriptTag({ url: JSPDF });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'rda_pdf.js') });
}

// Dibuja un modelo y devuelve qué texto cayó en qué hoja y dónde.
const dibujar = (page, unidades, columnasExtra = 0) => page.evaluate(([n, extra]) => {
  const textos = [];
  const Base = window.jspdf.jsPDF;
  const Espia = function (op) {
    const doc = new Base(op), original = doc.text.bind(doc);
    doc.text = (t, x, y, o) => {
      const hoja = doc.internal.getCurrentPageInfo().pageNumber;
      [].concat(t).forEach((s, i) => {
        const w = doc.getTextWidth(String(s)), al = (o && o.align) || 'left';
        const x0 = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x;
        textos.push({ hoja, s: String(s), x0, x1: x0 + w, y });
      });
      return original(t, x, y, o);
    };
    return doc;
  };
  Espia.prototype = Base.prototype;
  Object.assign(Espia, Base);
  const columnas = ['< 1 AÑO', '1 AÑO', '4 AÑOS', ...Array.from({ length: extra }, (_, i) => 'BIOLÓGICO ' + i), 'FALTAN', 'META AL CORTE', 'APLICADAS (EQUIV.)'];
  const celdas = () => columnas.map((c, i) => (i < 3 + extra ? '78.4%' : '1,234'));
  const filas = [{ grupo: 'CORREGIDORA' }];
  for (let i = 1; i <= n; i++) {
    if (i % 23 === 0) filas.push({ grupo: 'MUNICIPIO ' + i });
    filas.push({ clues: 'QT' + String(i).padStart(6, '0'), nombre: i % 5 ? 'Centro de salud ' + i : 'Centro de salud con un nombre larguísimo que necesita dos renglones ' + i, celdas: celdas() });
  }
  if (n > 1) filas.push({ clues: 'TOTAL', nombre: 'JURISDICCIONAL · JS 1', celdas: celdas(), total: true });
  const doc = window.RdaPdf.dibujar(Espia, {
    titulo: 'Indicadores analíticos RDA', subtitulo: 'Esquema básico | Jurisdicción Sanitaria 1', corte: 'Octubre',
    tarjetas: [{ etiqueta: 'Meta al corte', valor: '6,909' }, { etiqueta: 'Aplicadas', valor: '5,208' }],
    tira: columnas.slice(0, 3 + extra).map((c) => ({ etiqueta: c, valor: '78.4%' })),
    graficas: [
      { titulo: 'Avance total', categorias: ['< 1 año', '1 año', '4 años'], series: [{ nombre: 'Aplicadas', color: '#5eead4', datos: [1, 2, 3] }, { nombre: 'Meta al corte', color: '#cbd5e1', datos: [4, 5, 6] }], notas: ['25%', '40%', '50%'] },
      { titulo: 'Top unidades', horizontal: true, sufijo: '%', categorias: Array.from({ length: 40 }, (_, i) => 'Unidad con nombre bastante largo número ' + i), series: [{ nombre: 'Avance', color: '#0ea5e9', datos: Array.from({ length: 40 }, (_, i) => 140 - i) }] }
    ],
    columnas, filas
  });
  const hojas = [];
  for (let i = 1; i <= doc.internal.getNumberOfPages(); i++) {
    doc.setPage(i);
    hojas.push([Math.round(doc.internal.pageSize.getWidth() * 10) / 10, Math.round(doc.internal.pageSize.getHeight() * 10) / 10]);
  }
  return { hojas, textos, bytes: doc.output('arraybuffer').byteLength };
}, [unidades, columnasExtra]);

for (const [n, extra] of [[1, 0], [3, 0], [42, 0], [190, 0], [60, 7]]) {
  test(`carta horizontal, sin salirse ni partir unidades (${n} unidades, ${3 + extra} columnas)`, async ({ page }) => {
    await preparar(page);
    const r = await dibujar(page, n, extra);
    for (const h of r.hojas) expect(h).toEqual([279.4, 215.9]);
    for (const t of r.textos) {
      expect(t.x0, t.s).toBeGreaterThanOrEqual(5);
      expect(t.x1, t.s).toBeLessThanOrEqual(274.4);
      expect(t.y, t.s).toBeLessThanOrEqual(212);
    }
    const porHoja = r.hojas.map((_, i) => r.textos.filter((t) => t.hoja === i + 1 && /^QT\d{6}$/.test(t.s)).length);
    expect(porHoja.reduce((a, b) => a + b, 0)).toBe(n);
    // ninguna hoja con una sola unidad colgando (salvo que el reporte sea de una sola)
    if (n > 1) for (const c of porHoja.slice(1)) expect(c).toBeGreaterThan(1);
    if (n === 1) expect(r.hojas).toHaveLength(1);
    if (n === 42) expect(r.hojas.length).toBeLessThanOrEqual(3);
    expect(r.bytes).toBeLessThan(400 * 1024);
  });
}
