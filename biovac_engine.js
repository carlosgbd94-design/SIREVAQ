// ============================================================================
// BioVac — Motor de reglas, espejo en JS de biovac_calc_existencia_final()
// (supabase/biovac_engine.sql). Uso: preview instantáneo en la UI antes de
// guardar. El valor que realmente queda guardado siempre lo calcula el
// trigger en la base de datos -- este módulo nunca es la fuente de verdad.
// ============================================================================

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BiovacEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function calcExistenciaFinal(p) {
    const presentacion = p.presentacion;
    const dosisPorFrasco = p.dosisPorFrascoOverride != null ? p.dosisPorFrascoOverride : p.dosisPorFrasco;
    const reglaEspecial = p.reglaEspecial;
    const anterior = Number(p.existenciaAnterior) || 0;
    const recibido = Number(p.recibido) || 0;
    const aplicadasA = Number(p.aplicadasA) || 0;
    const aplicadasB = Number(p.aplicadasB) || 0;
    const desechadasA = Number(p.desechadasA) || 0;
    const desechadasB = Number(p.desechadasB) || 0;

    let aplicadas, desechadas;
    if (reglaEspecial === 'SPLIT_DOSE') {
      aplicadas = aplicadasA / 2 + aplicadasB;
      desechadas = desechadasA / 2 + desechadasB;
    } else {
      aplicadas = aplicadasA + aplicadasB;
      desechadas = desechadasA + desechadasB;
    }

    if (presentacion === 'UNIDOSIS') {
      return (anterior + recibido) - (aplicadas + desechadas);
    }
    const dosis = dosisPorFrasco || 1;
    return ((anterior + recibido) * dosis - (aplicadas + desechadas)) / dosis;
  }

  // --- Orden de los lotes por fecha de recepción (los más viejos primero) ---
  // La fecha de un lote es la de su primera llegada a ese destino: la de Requisiciones y, para lo que venía de antes,
  // el primer mes en que aparece en sus Movimientos. Empates: caducidad y número de lote.
  const claveLote = (biologicoId, numero) => `${biologicoId}::${String(numero || '').trim().toUpperCase()}`;
  const fechaDeMes = (anio, mes) => `${anio}-${String(mes).padStart(2, '0')}-01`;

  function anotar(mapa, clave, fecha) {
    if (!mapa.has(clave) || fecha < mapa.get(clave)) mapa.set(clave, fecha);
  }

  function combinarFechas(requisicion, historial) {
    const fechas = new Map(historial);
    requisicion.forEach((fecha, clave) => {
      const primerMes = fechas.get(clave);
      if (!primerMes || fecha.slice(0, 7) <= primerMes.slice(0, 7)) fechas.set(clave, fecha);
    });
    return fechas;
  }

  async function traerTodas(consulta) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await consulta().order('id').range(desde, desde + 999);
      if (error) throw error;
      filas.push(...(data || []));
      if (!data || data.length < 1000) return filas;
    }
  }

  const SELECCION_REPARTO = 'id, requi_requisiciones ( anio, mes, fecha_envio ), requi_catalogo_biologicos ( biovac_biologico_id ), requi_lotes ( numero_lote )';

  function fechasDeReparto(filas) {
    const mapa = new Map();
    filas.forEach((f) => {
      const rq = f.requi_requisiciones, cat = f.requi_catalogo_biologicos, lote = f.requi_lotes;
      if (!rq || !cat || !cat.biovac_biologico_id || !lote) return;
      anotar(mapa, claveLote(cat.biovac_biologico_id, lote.numero_lote), rq.fecha_envio || fechaDeMes(rq.anio, rq.mes));
    });
    return mapa;
  }

  // unidadId: Movimiento de una unidad, municipio u hospital. Sin unidadId: concentrado jurisdiccional.
  // Si algo no se puede leer, esa fuente se omite: el orden nunca impide ver el Movimiento.
  async function cargarFechasRecepcion(db, { unidadId } = {}) {
    const intentar = async (fn) => { try { return await fn(); } catch (e) { return new Map(); } };
    if (!unidadId) {
      return intentar(async () => fechasDeReparto(await traerTodas(() => db.from('requi_items_jurisdiccion').select(SELECCION_REPARTO).gt('cantidad_surtida', 0))));
    }
    const [requisicion, historial] = await Promise.all([
      intentar(async () => {
        const { data: u } = await db.from('biovac_unidades').select('clues, municipio').eq('id', unidadId).maybeSingle();
        if (!u) return new Map();
        if (String(u.clues || '').startsWith('JS1-')) {
          return fechasDeReparto(await traerTodas(() => db.from('requi_distribucion_municipio').select(SELECCION_REPARTO).eq('municipio', u.municipio).gt('cantidad', 0)));
        }
        const { data: ru } = await db.from('requi_unidades').select('id').eq('clues', u.clues).maybeSingle();
        if (!ru) return new Map();
        return fechasDeReparto(await traerTodas(() => db.from('requi_distribucion_unidad').select(SELECCION_REPARTO).eq('unidad_id', ru.id).gt('cantidad', 0)));
      }),
      intentar(async () => {
        const { data: movs, error } = await db.from('biovac_movimientos').select('id, anio, mes').eq('unidad_id', unidadId);
        if (error || !movs || !movs.length) return new Map();
        const mesDe = new Map(movs.map((m) => [m.id, fechaDeMes(m.anio, m.mes)]));
        const filas = await traerTodas(() => db.from('biovac_renglones').select('id, movimiento_id, biovac_lotes ( biologico_id, numero_lote )').in('movimiento_id', movs.map((m) => m.id)));
        const mapa = new Map();
        filas.forEach((f) => {
          if (!f.biovac_lotes || !mesDe.has(f.movimiento_id)) return;
          anotar(mapa, claveLote(f.biovac_lotes.biologico_id, f.biovac_lotes.numero_lote), mesDe.get(f.movimiento_id));
        });
        return mapa;
      })
    ]);
    return combinarFechas(requisicion, historial);
  }

  function ordenarPorRecepcion(renglones, fechas) {
    const datos = (r) => {
      const l = r.biovac_lotes || {};
      return [(fechas && fechas.get(claveLote(l.biologico_id, l.numero_lote))) || '', String(l.caducidad || '9999'), String(l.numero_lote || '')];
    };
    return (renglones || []).slice().sort((a, b) => {
      const x = datos(a), y = datos(b);
      return x[0].localeCompare(y[0]) || x[1].localeCompare(y[1]) || x[2].localeCompare(y[2]);
    });
  }

  return { calcExistenciaFinal, claveLote, combinarFechas, cargarFechasRecepcion, ordenarPorRecepcion };
});
