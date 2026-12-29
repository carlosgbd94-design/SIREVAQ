// La tipografía de SIREVAQ se define solo en fuentes.css (Inter para texto, Poppins para títulos, como en el login).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const PANTALLAS = ['index.html', 'mobile.html', 'biovac.html', 'biovac_jurisdiccion.html', 'requisiciones.html',
  'mi-unidad.html', 'zonas.html', 'reset.html', 'privacidad.html'];
// Exportaciones, impresión, guías para compartir y bocetos tienen sus propias fuentes.
const FUERA = /^(build-|guias_|instructivo_|novedades_|biovac_print|logo_|reference|demo_|pdf_|auditoria_console|rda_pdf|export_manager|diagnostico_red\.html|unidades_covid|fuentes\.css)|_export/;

test('cada pantalla carga fuentes.css y las mismas fuentes', () => {
  const urls = new Set();
  for (const p of PANTALLAS) {
    const html = leer(p);
    expect(html, p).toContain('href="fuentes.css?v=');
    for (const m of html.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?family=(?!Material)[^"']+/g)) urls.add(m[0]);
  }
  expect([...urls]).toHaveLength(1);
});

test('ninguna pantalla escribe el nombre de una fuente: usa las variables', () => {
  const literal = /(?:font-family\s*:\s*|(?<![\w.-])font\s*:[^;{}\n'"`]*?\d(?:px|em|rem)(?:\/[\d.]+)?\s+)\\?['"]?(?:Inter|Poppins|Plus Jakarta|Nunito|Rubik|monospace|ui-monospace)\b/;
  const impresion = /@page|body\{margin:0;background:#fff;color:#0f172a;font:10pt/; // plan de trabajo impreso
  const fallos = [];
  for (const f of fs.readdirSync(RAIZ).filter((f) => /\.(css|js|html)$/.test(f) && !FUERA.test(f))) {
    leer(f).split('\n').forEach((l, i) => { if (literal.test(l) && !impresion.test(l)) fallos.push(`${f}:${i + 1}`); });
  }
  expect(fallos).toEqual([]);
});
