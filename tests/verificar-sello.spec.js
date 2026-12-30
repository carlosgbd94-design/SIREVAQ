// @ts-check
// Sello del plan: la página pública que abre el QR y el documento impreso. La base va simulada.
const { test, expect } = require('@playwright/test');
const DU = require('../diagnostico_unidad.js');
const RAW = require('./fixtures/diagnostico_satelite.js');

const CODIGO = 'A'.repeat(43);
const documento = { tipo: 'Plan de trabajo', anio: 2027, clues: 'QTSSA012923', unidad: 'SATELITE', municipio: 'QUERÉTARO', actividades: 15, personal: '4', objetivo: '<img src=x onerror=alert(1)>' };
const cadena = [{ paso: 'Autorizó', nombre: 'Jefatura', cargo: 'Jurisdicción Sanitaria No. 1', cuando: '2026-12-30T16:30:00Z' }];

async function abre(page, respuesta) {
  const pedidos = [];
  await page.route('**/rest/v1/rpc/plan_sello_verificar', (r) => { pedidos.push(r.request().postDataJSON()); return r.fulfill(respuesta); });
  await page.goto(`/verificar.html#${CODIGO}`);
  return pedidos;
}

test.describe('Verificación del sello', () => {
  test('vigente: muestra los datos como texto y manda el código en el cuerpo', async ({ page }) => {
    const pedidos = await abre(page, { json: { estado: 'valido', folio: 'ABC', documento, cadena } });
    await expect(page.getByRole('heading', { name: 'Documento válido' })).toBeVisible();
    await expect(page.locator('dd', { hasText: '<img src=x' })).toBeVisible();
    expect(await page.locator('main img').count()).toBe(0);
    expect(pedidos).toEqual([{ p_codigo: CODIGO }]);
  });

  test('sustituido, anulado, falso y sin servicio se distinguen', async ({ page }) => {
    const casos = [
      [{ json: { estado: 'sustituido', folio: 'ABC', folioVigente: 'XYZ', anuladoEl: '2026-12-30T17:00:00Z', documento, cadena } }, 'Sello sustituido'],
      [{ json: { estado: 'sustituido', folio: 'ABC', folioVigente: null, anuladoEl: '2026-12-30T17:00:00Z', documento, cadena } }, 'Sello anulado'],
      [{ json: { estado: 'invalido' } }, 'Documento no válido'],
      [{ status: 500, body: '' }, 'No se pudo verificar']
    ];
    for (const [respuesta, titulo] of casos) {
      await page.unrouteAll(); await page.goto('about:blank');
      await abre(page, respuesta);
      await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
    }
  });

  test('el plan autorizado imprime folio, QR y nombres del sello; sin autorizar, no', () => {
    const a = DU.analiza(DU.prepara(JSON.parse(JSON.stringify(RAW)))), plan = DU.armaPlan({}, {});
    const sello = { folio: 'F123', sello: 'abc', qr: '<svg data-qr></svg>', cadena: [{}, { cargo: 'Revisión municipal' }, { cargo: 'Jurisdicción Sanitaria No. 1' }] };
    const con = DU.documentoPlan(a, plan, {}, { estado: 'autorizado', autorizado_por: 'Jefatura', sello }, {}, new Date(2026, 11, 30));
    for (const t of ['folio F123', '<svg data-qr>', 'Jefatura', 'Revisión municipal']) expect(con).toContain(t);
    expect(DU.documentoPlan(a, plan, {}, { estado: 'validado', sello }, {}, new Date(2026, 11, 30))).not.toContain('F123');
  });
});
