// usuarios_legacy ya no es legible desde el navegador: las listas de destinatarios salen de la RPC usuarios_para_aviso.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const raiz = path.join(__dirname, '..');

test('ninguna pantalla lee la tabla vieja de usuarios', () => {
  const culpables = fs.readdirSync(raiz)
    .filter((f) => /\.(js|html)$/.test(f))
    .filter((f) => /from\(\s*['"`]usuarios_legacy['"`]\s*\)/.test(fs.readFileSync(path.join(raiz, f), 'utf8')));
  expect(culpables).toEqual([]);
});
