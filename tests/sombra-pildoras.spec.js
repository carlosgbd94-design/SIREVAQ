// Las píldoras flotantes de ABAJO llevan la sombra amplia (--vd-sombra-baja); las cabeceras, --vd-sombra.
// Si agregas una barra inferior nueva, añádela a BARRAS.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const leer = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const BAJA = leer('dock_glass.css').match(/--vd-sombra-baja:\s*([^;}]+)/)[1].trim();

const BARRAS = [
  ['dock_glass.css', 'box-shadow: var(--vd-sombra-baja)', 2],   // botonera y acciones (SIS, Requisiciones, Mi unidad)
  ['vidrio_paginas.css', 'box-shadow: var(--vd-sombra-baja)', 1],
  ['zonas.css', 'html:root .clave{box-shadow:var(--vd-sombra-baja)}', 1],
  ['nav_dock.js', `var(--vd-sombra-baja, ${BAJA})`, 2],          // botonera y acciones de la página principal
  ['red_frio.js', `var(--vd-sombra-baja, ${BAJA})`, 1],
  ['movil_muestra.js', `var(--vd-sombra-baja, ${BAJA})`, 1]     // barra de paneles del móvil
];

test('todas las barras inferiores usan la misma sombra', () => {
  for (const [archivo, texto, veces] of BARRAS) {
    expect(leer(archivo).split(texto).length - 1, archivo).toBe(veces);
  }
  expect(leer('zonas.css')).toContain(`--vd-sombra-baja:${BAJA}`);
});
