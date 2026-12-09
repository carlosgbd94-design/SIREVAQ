// El panel de notificaciones no debe parpadear al abrir: la lista idéntica no se reconstruye y no se
// oculta con visibility mientras se acomoda (eso disparaba una transición en cada botón).
const { test, expect } = require('@playwright/test');

test('abrir las notificaciones no reconstruye la lista ni dispara transiciones de visibilidad', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.showToast === 'function' && document.getElementById('topNotifDropdown'), null, { timeout: 20000 });
  const r = await page.evaluate(async () => {
    const boton = document.getElementById('btnTopNotifications');
    const caja = document.getElementById('topNotifDropdown');
    const lista = document.getElementById('topNotifListWrap');
    const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
    boton.click();
    await esperar(500);
    const primero = lista.firstElementChild;
    boton.click();
    boton.click();
    await esperar(40);
    const visibilidad = caja.getAnimations({ subtree: true }).filter((a) => a.transitionProperty === 'visibility').length;
    return { abierto: caja.style.display, hay: !!primero, igual: primero === lista.firstElementChild, visibilidad };
  });
  expect(r).toEqual({ abierto: 'block', hay: true, igual: true, visibilidad: 0 });
});
