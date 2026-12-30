// El QR del repositorio de Drive se dibuja dentro de la app: el enlace de la carpeta no sale a ningún servicio externo.
const { test, expect } = require('@playwright/test');
const qrcode = require('../vendor/qrcode-generator-2.0.4.js');

const ENLACE = 'https://drive.google.com/drive/folders/1YUldgn8gpb18OYcbyp1sBG6BRJ2hvy4D?usp=sharing';
const MARGEN = 4;

test('el QR de Drive se genera en el navegador y codifica el enlace', async ({ page }) => {
  const externas = [];
  await page.route(/api\.qrserver\.com/, (ruta) => { externas.push(ruta.request().url()); return ruta.abort(); });
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof window.openDriveQRModal === 'function');
  await page.evaluate(() => window.openDriveQRModal());

  const esperado = qrcode(0, 'H');
  esperado.addData(ENLACE);
  esperado.make();
  const n = esperado.getModuleCount();

  // Se compara módulo por módulo, salvo el círculo del centro que tapa el logo de Drive.
  const diferencias = () => page.evaluate(({ n, margen, matriz }) => {
    const lienzo = document.getElementById('qrDriveCanvas');
    const ctx = lienzo.getContext('2d');
    const celda = lienzo.width / (n + margen * 2);
    let malos = 0;
    for (let f = 0; f < n; f++) {
      for (let c = 0; c < n; c++) {
        const x = (c + margen + 0.5) * celda;
        const y = (f + margen + 0.5) * celda;
        if (Math.hypot(x - lienzo.width / 2, y - lienzo.height / 2) < lienzo.width * 0.075 + 6) continue;
        const oscuro = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data[0] < 128;
        if (oscuro !== matriz[f][c]) malos++;
      }
    }
    return malos;
  }, { n, margen: MARGEN, matriz: Array.from({ length: n }, (_, f) => Array.from({ length: n }, (_, c) => esperado.isDark(f, c))) });

  await expect.poll(diferencias).toBe(0);
  expect(externas).toEqual([]);
});

for (const [nombre, viewport] of [['escritorio bajo', { width: 1600, height: 700 }], ['celular', { width: 360, height: 640 }]]) {
  test(`el cuadro del QR cabe completo en ${nombre}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    // En una PC con pantalla táctil, index.html angosto redirige a mobile.html (que no tiene este cuadro).
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 0 }));
    await page.goto('/index.html');
    await page.waitForFunction(() => typeof window.openDriveQRModal === 'function' && window.SqDialogo);
    await page.evaluate(() => window.openDriveQRModal());

    const caja = page.locator('#modalDriveQR .sq-dlg');
    await expect(caja).toBeVisible();
    await expect.poll(() => page.locator('#qrDriveCanvas').evaluate((c) => c.width)).toBe(456);
    const c = await caja.boundingBox();
    const qr = await page.locator('#qrDriveCanvas').boundingBox();
    expect(qr.width).toBeLessThanOrEqual(261); // la entrada del cuadro escala unas décimas
    expect(Math.round(qr.width)).toBe(Math.round(qr.height));
    expect(qr.x).toBeGreaterThan(c.x);
    expect(qr.x + qr.width).toBeLessThan(c.x + c.width);
    // Todo a la vista, sin desplazar: título, «×», código y botones.
    for (const sel of ['#modalDriveQRTitle', '#btnCloseDriveQR', '#qrDriveCanvas', '#btnCopyDriveLink', '#btnDownloadDriveQR']) {
      const b = await page.locator(sel).boundingBox();
      expect(b.y, sel).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height, sel).toBeLessThanOrEqual(viewport.height);
      expect(b.x + b.width, sel).toBeLessThanOrEqual(c.x + c.width);
    }
    await page.locator('#btnCloseDriveQR').click();
    await expect(caja).toBeHidden();
  });
}
