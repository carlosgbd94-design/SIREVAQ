// Si la red falla justo al pedir un archivo, el service worker solo puede responder con lo que guardó al
// instalarse. Si falta alguno de la página principal, se pinta a medias (volvía el diseño anterior).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const leer = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('el respaldo sin red guarda todos los scripts y hojas propias de index.html', async () => {
  const html = leer('index.html').replace(/<!--[\s\S]*?-->/g, '');
  const sw = leer('sw.js');
  const lista = sw.slice(sw.indexOf('STATIC_ASSETS = ['), sw.indexOf('];', sw.indexOf('STATIC_ASSETS = [')));
  const guardados = new Set([...lista.matchAll(/'\.\/([^'?]*)/g)].map((m) => m[1]));
  const usados = [
    ...html.matchAll(/<script[^>]*\ssrc="(?!https?:|\/\/|data:)([^"?]+)/g),
    ...html.matchAll(/<link[^>]*\shref="(?!https?:|\/\/|data:)([^"?]+\.css)/g)
  ].map((m) => m[1].replace(/^\.?\//, ''));
  expect(usados.length).toBeGreaterThan(20);
  expect([...new Set(usados)].filter((u) => !guardados.has(u))).toEqual([]);
  // y todo lo de la lista existe: uno mal escrito se quedaría sin guardar en silencio
  expect([...guardados].filter((g) => g && !fs.existsSync(path.join(__dirname, '..', g)))).toEqual([]);
});
