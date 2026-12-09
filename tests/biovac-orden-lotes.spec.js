// Movimiento de Biológico: los lotes van por fecha de recepción, los más viejos primero (biovac_engine.js).
const { test, expect } = require('@playwright/test');
const E = require('../biovac_engine.js');

const renglon = (lote, caducidad = '2027-06-30') => ({ biovac_lotes: { biologico_id: 'bcg', numero_lote: lote, caducidad } });
const nombres = (lista) => lista.map((r) => r.biovac_lotes.numero_lote);

// Supabase simulado: cada tabla devuelve sus filas, sin importar los filtros.
function baseSimulada(tablas) {
  return {
    from(tabla) {
      const filas = tablas[tabla] || [];
      const q = {
        select: () => q, eq: () => q, gt: () => q, in: () => q, order: () => q,
        range: async () => ({ data: filas, error: null }),
        maybeSingle: async () => ({ data: filas[0] || null, error: null }),
        then: (ok, mal) => Promise.resolve({ data: filas, error: null }).then(ok, mal)
      };
      return q;
    }
  };
}

test('El lote que llegó primero va arriba; los empates se resuelven por caducidad y número', () => {
  const fechas = new Map([[E.claveLote('bcg', 'NUEVO'), '2026-11-09'], [E.claveLote('bcg', 'VIEJO'), '2026-05-01']]);
  const lista = [renglon('nuevo'), renglon('B2', '2027-01-31'), renglon('VIEJO'), renglon('A1', '2027-01-31')];
  fechas.set(E.claveLote('bcg', 'A1'), '2026-10-14').set(E.claveLote('bcg', 'B2'), '2026-10-14');
  expect(nombres(E.ordenarPorRecepcion(lista, fechas))).toEqual(['VIEJO', 'A1', 'B2', 'nuevo']);
});

test('Se usa la fecha de Requisiciones, salvo que el lote ya viniera de un mes anterior', async () => {
  const reparto = (lote, anio, mes, fecha) => ({
    requi_requisiciones: { anio, mes, fecha_envio: fecha },
    requi_catalogo_biologicos: { biovac_biologico_id: 'bcg' },
    requi_lotes: { numero_lote: lote }
  });
  const db = baseSimulada({
    biovac_unidades: [{ clues: 'QTSSA000001', municipio: 'QUERETARO' }],
    requi_unidades: [{ id: 'ru1' }],
    requi_distribucion_unidad: [reparto('PRIMERO', 2026, 11, '2026-11-09'), reparto('SEGUNDO', 2026, 11, '2026-11-23'), reparto('ARRASTRE', 2026, 11, '2026-11-02')],
    biovac_movimientos: [{ id: 'sep', anio: 2026, mes: 9 }, { id: 'nov', anio: 2026, mes: 11 }],
    biovac_renglones: [
      { movimiento_id: 'sep', biovac_lotes: { biologico_id: 'bcg', numero_lote: 'ARRASTRE' } },
      { movimiento_id: 'nov', biovac_lotes: { biologico_id: 'bcg', numero_lote: 'PRIMERO' } },
      { movimiento_id: 'nov', biovac_lotes: { biologico_id: 'bcg', numero_lote: 'SEGUNDO' } }
    ]
  });
  const fechas = await E.cargarFechasRecepcion(db, { unidadId: 'u1' });
  const lista = [renglon('SEGUNDO'), renglon('PRIMERO'), renglon('ARRASTRE')];
  expect(nombres(E.ordenarPorRecepcion(lista, fechas))).toEqual(['ARRASTRE', 'PRIMERO', 'SEGUNDO']);
});

test('Si no se pueden leer las fechas, el Movimiento se muestra igual (orden por caducidad)', async () => {
  const db = { from() { throw new Error('sin permiso'); } };
  const fechas = await E.cargarFechasRecepcion(db, { unidadId: 'u1' });
  const lista = [renglon('TARDE', '2027-09-30'), renglon('PRONTO', '2027-02-28')];
  expect(nombres(E.ordenarPorRecepcion(lista, fechas))).toEqual(['PRONTO', 'TARDE']);
});
