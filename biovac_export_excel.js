// ============================================================================
// BioVac — Exportador a Excel, 100% fiel a "MoViMiEnTo De BiOlOgICo 2026.xlsx"
//
// Estrategia: la plantilla real (biovac_plantilla.xlsx) tiene un número FIJO
// de renglones por bloque, pero el motor permite un número VARIABLE de lotes
// por mes -- por eso no se puede solo "llenar celdas" del archivo original.
//
// En su lugar: se capturan del propio archivo (una sola vez, antes de tocar
// nada) los estilos de celda reales (fuente, bordes, formato de número) y el
// bloque de encabezado institucional completo (12 filas, con sus fusiones),
// se limpia todo lo que hay debajo del encabezado, y se reconstruye fila por
// fila con el número exacto de lotes de cada bloque -- aplicando esos
// mismos estilos y fusiones capturados, y las MISMAS fórmulas que usa el
// Excel original (unidosis / multidosis / dosis fraccionada), no valores
// fijos. Los logos, márgenes y orientación de página vienen intactos del
// archivo real (nunca se tocan).
// ============================================================================

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('exceljs'));
  } else {
    root.BiovacExportExcel = factory(root.ExcelJS);
  }
})(typeof self !== 'undefined' ? self : this, function (ExcelJS) {

  // En el navegador ExcelJS llega a petición (excel_libs.js): se resuelve al usarlo, no al cargar este archivo.
  async function libroNuevo() {
    const global = typeof self !== 'undefined' ? self : null;
    if (!ExcelJS && global && !global.ExcelJS && global.ensureLibsLoaded) await global.ensureLibsLoaded('exceljs');
    const Lib = ExcelJS || (global && global.ExcelJS);
    if (!Lib) throw new Error('No cargó la librería de Excel. Revisa tu conexión e inténtalo de nuevo.');
    return new Lib.Workbook();
  }
  'use strict';

  const MESES_ABREV = { 1: 'ENE', 2: 'FEB', 3: 'MAR', 4: 'ABR', 5: 'MAY', 6: 'JUN', 7: 'JUL', 8: 'AGO', 9: 'SEP', 10: 'OCT', 11: 'NOV', 12: 'DIC' };
  // Lotes en el mismo orden que la pantalla: por fecha de recepción (ver biovac_engine.js).
  async function porRecepcion(db, renglones, unidadId) {
    const motor = typeof self !== 'undefined' ? self.BiovacEngine : null;
    return motor ? motor.ordenarPorRecepcion(renglones, await motor.cargarFechasRecepcion(db, { unidadId })) : renglones;
  }

  const MESES_NOMBRE = { 1: 'ENERO', 2: 'FEBRERO', 3: 'MARZO', 4: 'ABRIL', 5: 'MAYO', 6: 'JUNIO', 7: 'JULIO', 8: 'AGOSTO', 9: 'SEPTIEMBRE', 10: 'OCTUBRE', 11: 'NOVIEMBRE', 12: 'DICIEMBRE' };

  // Filas/columnas fijas del encabezado institucional (idénticas en Anverso
  // y Reverso -- 12 filas), verificadas contra el archivo real.
  const HEADER_FILAS = 12;
  const CELDAS_DINAMICAS_HEADER = [
    { filaRel: 5, col: 'O', campo: 'mesNombre' },
    { filaRel: 7, col: 'C', campo: 'dia' },
    { filaRel: 7, col: 'F', campo: 'mesNombre' },
    { filaRel: 7, col: 'I', campo: 'anio' },
    { filaRel: 7, col: 'O', campo: 'municipio' },
    { filaRel: 8, col: 'D', campo: 'responsable' }
  ];

  // Filas de la plantilla usadas como fuente de estilos (bloque BCG, siempre
  // el primero de Anverso en toda hoja mensual de la plantilla real).
  const FILA_ESTILO_NORMAL = 13;
  const FILA_ESTILO_ARF = 16;
  const FILA_ESTILO_TOTAL = 18;

  // El primer bloque (BCG) no mide lo mismo en todas las plantillas: la del
  // SINBA (hoja MOV-DE-BIOLÓGICO de la unidad) trae 3 renglones normales, 2 de
  // A.R.F. y el Total en la fila 18; la plantilla del municipio (biovac_plantilla.xlsx)
  // trae 5 normales, 4 de A.R.F. y el Total en la fila 22. Con las filas de la
  // primera clavadas, el municipio copiaba el estilo "A.R.F." de un renglón normal
  // (sin rosa) y el del Total de un renglón A.R.F. (rosa): A.R.F. y Canje no se
  // distinguían y los totales salían pintados de A.R.F. Aquí se LEEN de la propia
  // plantilla: A.R.F. = primera fila cuyo rótulo empieza con "A.R.F.", Total = la
  // primera "Total" después de ella.
  function textoCelda(cell) {
    const v = cell && cell.value;
    if (v == null) return '';
    if (typeof v === 'object') {
      if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join('');
      if (v.result != null) return String(v.result);
      return '';
    }
    return String(v);
  }

  // Impresión: carta, horizontal, UN salto de página entre Anverso y Reverso y sin centrado
  // vertical. La plantilla centraba cada hoja verticalmente y, como el anverso y el reverso
  // no miden lo mismo, el encabezado del reverso se imprimía en otra posición que el del
  // anverso: a doble cara no coincidían. La escala es fija (calculada con la cara más alta)
  // porque el "ajustar a 1 página" de Excel ignora los saltos manuales. La doble cara se
  // elige en la impresora (horizontal: voltear por el borde corto).
  function configurarImpresionDosCaras(ws) {
    let filaReverso = 0;
    let ultimaFila = 0;
    ws.eachRow({ includeEmpty: false }, (row, n) => {
      if (!row.hasValues) return;
      if (!filaReverso && textoCelda(row.getCell(1)).trim() === 'Reverso') filaReverso = n;
      ultimaFila = n;
    });
    if (filaReverso < 2 || ultimaFila < filaReverso) return;
    const colFin = 17; // A..Q
    const m = ws.pageSetup.margins || { left: 0.2, right: 0.2, top: 0.2, bottom: 0.2 };
    const dispAncho = 792 - (m.left + m.right) * 72;   // carta horizontal, en puntos
    const dispAlto = 612 - (m.top + m.bottom) * 72;
    let ancho = 0;
    for (let c = 1; c <= colFin; c++) ancho += (ws.getColumn(c).width || 8.43) * 7 * 0.75;
    const alto = (a, b) => { let h = 0; for (let r = a; r <= b; r++) h += ws.getRow(r).height || ws.properties.defaultRowHeight || 15; return h; };
    const mayorCara = Math.max(alto(1, filaReverso - 1), alto(filaReverso, ultimaFila));
    const escala = Math.max(10, Math.floor(Math.min(dispAncho / ancho, dispAlto / mayorCara) * 100 * 0.97)); // 3 % de holgura
    ws.rowBreaks.length = 0;
    ws.getRow(filaReverso - 1).addPageBreak();
    Object.assign(ws.pageSetup, {
      paperSize: 1, orientation: 'landscape', fitToPage: false, scale: escala,
      horizontalCentered: true, verticalCentered: false,
      printArea: 'A1:Q' + ultimaFila
    });
  }

  // Con `desde` = fila donde empieza OTRO bloque de la plantilla (p. ej. Hepatitis B) devuelve sus
  // filas de estilo, o null si no se pudo leer. Sin `desde`, las del primer bloque (BCG).
  function detectarFilasEstilo(ws, desde) {
    const ini = desde || FILA_ESTILO_NORMAL;
    let arfIni = 0;
    let total = 0;
    const tope = Math.min(ws.rowCount, 90);
    for (let r = ini; r <= tope; r++) {
      const t = textoCelda(ws.getRow(r).getCell(1)).trim();
      if (!arfIni && /^A\.R\.F\./i.test(t)) arfIni = r;
      else if (arfIni && /^Total$/i.test(t)) { total = r; break; }
    }
    if (!arfIni || !total || total - arfIni < 2 || arfIni - ini < 3) {
      if (desde) return null;
      return { normal: FILA_ESTILO_NORMAL, normalMedio: FILA_ESTILO_NORMAL + 1, normalUltimo: FILA_ESTILO_NORMAL + 2, arf: FILA_ESTILO_ARF, arfMedio: null, arfUltimo: FILA_ESTILO_ARF + 1, total: FILA_ESTILO_TOTAL, renglonesArf: 2 };
    }
    return { normal: ini, normalMedio: ini + 1, normalUltimo: arfIni - 1, arf: arfIni, arfMedio: total - arfIni >= 3 ? arfIni + 1 : null, arfUltimo: total - 1, total, renglonesArf: total - arfIni };
  }

  // Fila donde empieza el bloque de Hepatitis B en la plantilla (su estilo de dosis partida
  // -- columnas niño | adulto | equivalente con sus bordes -- es distinto al de un biológico normal).
  function filaBloqueHepB(ws) {
    const tope = Math.min(ws.rowCount, 90);
    for (let r = FILA_ESTILO_NORMAL + 3; r <= tope; r++) {
      if (/hepatitis\s*"?B"?/i.test(textoCelda(ws.getRow(r).getCell(1)))) return r;
    }
    return 0;
  }

  // Renglón A.R.F. "de en medio": el de arriba lleva el borde grueso superior de la sección; los de
  // en medio solo líneas finas. Si la plantilla no trae uno (2 renglones A.R.F.), se deriva del primero
  // cambiándole el borde superior por el del último (fino).
  function derivarArfMedio(arf, ultimo) {
    return arf.map(({ col, style }) => {
      const st = JSON.parse(JSON.stringify(style));
      const ult = ultimo.find((u) => u.col === col);
      const topUlt = ult && ult.style && ult.style.border && ult.style.border.top;
      st.border = Object.assign({}, st.border || {});
      if (topUlt) st.border.top = JSON.parse(JSON.stringify(topUlt)); else delete st.border.top;
      return { col, style: st };
    });
  }

  function capturarJuegoEstilos(ws, pos) {
    const n = capturarBloqueFilas(ws, pos.normal, 1);
    const nm = capturarBloqueFilas(ws, pos.normalMedio, 1);
    const nu = capturarBloqueFilas(ws, pos.normalUltimo, 1);
    const a = capturarBloqueFilas(ws, pos.arf, 1);
    const au = capturarBloqueFilas(ws, pos.arfUltimo, 1);
    const am = pos.arfMedio ? capturarBloqueFilas(ws, pos.arfMedio, 1) : null;
    return {
      normal: n.filas[0], normalMedio: nm.filas[0], normalUltimo: nu.filas[0],
      arf: a.filas[0], arfUltimo: au.filas[0], arfMedio: am ? am.filas[0] : derivarArfMedio(a.filas[0], au.filas[0]),
      alturaNormal: n.alturas[0], alturaNormalMedio: nm.alturas[0], alturaNormalUltimo: nu.alturas[0],
      alturaArf: a.alturas[0], alturaArfUltimo: au.alturas[0], alturaArfMedio: am ? am.alturas[0] : a.alturas[0]
    };
  }

  function colLetra(n) { return String.fromCharCode(64 + n); }

  function clonarEstiloCelda(cell) {
    return JSON.parse(JSON.stringify(cell.style || {}));
  }

  function capturarBloqueFilas(ws, filaInicio, numFilas) {
    const filas = [];
    const alturas = [];
    for (let r = 0; r < numFilas; r++) {
      const fila = ws.getRow(filaInicio + r);
      const celdas = [];
      for (let c = 1; c <= 17; c++) {
        const cell = fila.getCell(c);
        celdas.push({ col: c, value: cell.value, style: clonarEstiloCelda(cell) });
      }
      filas.push(celdas);
      alturas.push(fila.height);
    }
    const merges = ws.model.merges
      .map((rango) => {
        const m = rango.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
        if (!m) return null;
        return { c1: m[1], r1: Number(m[2]), c2: m[3], r2: Number(m[4]) };
      })
      .filter((m) => m && m.r1 >= filaInicio && m.r2 < filaInicio + numFilas);
    return { filas, merges, filaInicio, alturas };
  }

  // El alto de fila es una propiedad de la fila FÍSICA (por número de
  // renglón de la hoja), no del contenido -- si no se reasigna
  // explícitamente al reconstruir el bloque en una posición distinta a la
  // de la plantilla, la fila conserva el alto que tenía originalmente ahí
  // (pensado para otro tipo de contenido), y un texto de 2 líneas como
  // "A.R.F.\nEn dictamen o canje" queda comprimido si aterriza en una fila
  // que en la plantilla era de una sola línea.
  function escribirBloqueCapturado(ws, filaDestino, capturado, overrides) {
    // Fusionar PRIMERO y pintar después: ExcelJS iguala el borde de las celdas no-ancla al de
    // la ancla si el estilo se aplica antes de fusionar, y el encabezado del Reverso perdía
    // sus bordes (Observaciones sin recuadro, líneas gruesas faltantes).
    capturado.merges.forEach((m) => {
      const offset = filaDestino - capturado.filaInicio;
      try {
        ws.mergeCells(`${m.c1}${m.r1 + offset}:${m.c2}${m.r2 + offset}`);
      } catch (e) { /* rango ya fusionado, ignorar */ }
    });
    capturado.filas.forEach((celdas, i) => {
      const filaDestinoAbs = filaDestino + i;
      const row = ws.getRow(filaDestinoAbs);
      celdas.forEach(({ col, value, style }) => {
        const cell = row.getCell(col);
        cell.value = value;
        cell.style = JSON.parse(JSON.stringify(style));
      });
      if (capturado.alturas[i] != null) row.height = capturado.alturas[i];
      row.commit && row.commit();
    });
    if (overrides) {
      overrides.forEach(({ filaRel, col, valor }) => {
        ws.getCell(`${col}${filaDestino + filaRel - 1}`).value = valor;
      });
    }
  }

  function aplicarOverridesHeader(ws, filaBase, datos) {
    CELDAS_DINAMICAS_HEADER.forEach(({ filaRel, col, campo }) => {
      ws.getCell(`${col}${filaBase + filaRel - 1}`).value = datos[campo];
    });
  }

  // ---------------------------------------------------------------------
  // Fórmulas -- idénticas a las del Excel real (ver biovac_engine.sql).
  // ---------------------------------------------------------------------

  function formulaExistenciaFinal(fila, presentacion, dosis, reglaEspecial) {
    if (reglaEspecial === 'SPLIT_DOSE') {
      return `IFERROR(IF((((B${fila}+E${fila})*${dosis})-(J${fila}+M${fila}))/${dosis}=0," ",(((B${fila}+E${fila})*${dosis})-(J${fila}+M${fila}))/${dosis})," ")`;
    }
    if (presentacion === 'UNIDOSIS') {
      return `IF(((B${fila}+E${fila})-(H${fila}+K${fila}))=0," ",((B${fila}+E${fila})-(H${fila}+K${fila})))`;
    }
    return `IF((((B${fila}+E${fila})*${dosis})-(H${fila}+K${fila}))/${dosis}=0," ",(((B${fila}+E${fila})*${dosis})-(H${fila}+K${fila}))/${dosis})`;
  }

  function formulaTotal(col1, col2, filaIni, filaFin, filaTotal) {
    return `IF(SUM(${col1}${filaIni}:${col2}${filaFin})=0," ",SUM(${col1}${filaIni}:${col2}${filaFin}))`;
  }

  // ---------------------------------------------------------------------
  // Escribir un bloque de biológico completo (nombre + normales + A.R.F. + Total)
  // ---------------------------------------------------------------------

  function renglonVacio() {
    return { numeroLote: '', caducidad: null, existenciaAnterior: '', recibido: '', aplicadasA: '', aplicadasB: '', desechadasA: '', desechadasB: '', observaciones: null, dosisPorFrasco: null, categoria: null };
  }

  // La celda de caducidad usa formato "mmm-yy" (capturado del estilo de la
  // plantilla) -- eso solo se aplica a un valor de tipo fecha real. Si se
  // escribe el ISO tal cual (string), Excel lo muestra como texto plano
  // ("2027-03-01") en vez de "mar-27", y un archivo así re-importado
  // tampoco se reconocería como fecha (BiovacImporter.leerFecha exige
  // instanceof Date, igual que trae el Excel real llenado a mano).
  function fechaExcel(iso) { return iso ? new Date(iso + 'T00:00:00Z') : null; }

  function escribirDatosRenglon(ws, fila, r, split) {
    const row = ws.getRow(fila);
    const caducidad = fechaExcel(r.caducidad);
    // Los ceros no se exportan: celda vacía (las fórmulas tratan vacío como 0).
    const sinCero = (v) => (v === '' || v === 0 || v === null || v === undefined || Number.isNaN(v) ? null : v);
    // El lote y su caducidad solo se anotan donde ese lote TIENE cantidad: un lote nuevo (sin
    // existencia anterior) no aparece en "Existencia anterior", y uno que no recibió nada este mes
    // no aparece en "Recibidos". La existencia al corte (O/P) se decide con una fórmula, ver abajo.
    const conAnterior = Number(r.existenciaAnterior) > 0;
    const conRecibido = Number(r.recibido) > 0;
    row.getCell(2).value = sinCero(r.existenciaAnterior);
    row.getCell(3).value = conAnterior ? (r.numeroLote || null) : null;
    row.getCell(4).value = conAnterior ? caducidad : null;
    row.getCell(5).value = sinCero(r.recibido);
    row.getCell(6).value = conRecibido ? (r.numeroLote || null) : null;
    row.getCell(7).value = conRecibido ? caducidad : null;
    row.getCell(8).value = sinCero(r.aplicadasA);
    if (split) row.getCell(9).value = sinCero(r.aplicadasB);
    row.getCell(11).value = sinCero(r.desechadasA);
    if (split) row.getCell(12).value = sinCero(r.desechadasB);
    row.getCell(15).value = null;
    row.getCell(16).value = null;
  }

  // Colores capturados de la plantilla real para el bloque A.R.F. (texto
  // rojo DE0000 sobre relleno rosa FFCDCD, ver fila 16 de la plantilla) --
  // y su versión para Canje: mismo morado que ya usa el resto de BioVac en
  // pantalla (--canje/--canje-bg en biovac.html), autorizado explícitamente
  // a aplicarse aquí en vez del rojo, sin tocar bordes/estructura.
  const ARF_FONT_ARGB = 'FFDE0000';
  const ARF_FILL_ARGB = 'FFFFCDCD';
  const CANJE_FONT_ARGB = 'FF7C3AED';
  const CANJE_FILL_ARGB = 'FFF5F3FF';

  // Escribe un bloque completo, que puede combinar VARIOS biológicos bajo
  // un solo renglón "Total" compartido (caso real: COVID-19 MODERNA y
  // COVID-19 PFIZER comparten un único Total y una sola sección A.R.F.,
  // aunque cada uno tenga su propia presentación/dosis por renglón).
  function escribirBloqueCompuesto(ws, filaInicio, biosConRenglones, estilos) {
    let fila = filaInicio;
    const inicioBloque = fila;
    const arfCombinado = [];
    const filasBloque = []; // {fila, split} de todo renglón del bloque (para el Total)

    for (const { bio, normales, arf } of biosConRenglones) {
      const split = bio.regla_especial === 'SPLIT_DOSE';
      // La plantilla reserva al menos 3 renglones por biológico (2 si el bloque
      // junta varios, como COVID): así cabe su nombre, que va combinado en la
      // columna A. Sin esto, con un solo lote el nombre se cortaba.
      const listaNormal = normales.slice();
      const minNormal = biosConRenglones.length > 1 ? 2 : 3;
      while (listaNormal.length < minNormal) listaNormal.push(renglonVacio());
      const inicioNormalBio = fila;
      const esUltimoBio = bio === biosConRenglones[biosConRenglones.length - 1].bio;
      for (let i = 0; i < listaNormal.length; i++) {
        const primeroBloque = fila === inicioBloque;
        const ultimoNormal = esUltimoBio && i === listaNormal.length - 1;
        const S = (split && estilos.split) || estilos;
        const [estiloN, alturaN] = primeroBloque ? [S.normal, S.alturaNormal]
          : ultimoNormal ? [S.normalUltimo, S.alturaNormalUltimo]
            : [S.normalMedio, S.alturaNormalMedio];
        aplicarEstiloFila(ws, fila, estiloN, split, alturaN);
        filasBloque.push({ fila, split });
        if (i === 0) ws.getCell(`A${fila}`).value = { richText: [{ text: bio.nombre_excel }] };
        escribirDatosRenglon(ws, fila, listaNormal[i], split);
        const dosis = listaNormal[i].dosisPorFrasco || bio.dosis_por_frasco || 1;
        escribirFormulasFila(ws, fila, bio, dosis, split, listaNormal[i]);
        fila++;
      }
      ws.mergeCells(`A${inicioNormalBio}:A${fila - 1}`);
      arf.forEach((r) => arfCombinado.push({ bio, renglon: r }));
    }

    const inicioArf = fila;
    // La plantilla reserva 2 renglones a la sección A.R.F. (su rótulo ocupa 3 líneas).
    // A.R.F. primero y Canje después (cada grupo conserva su orden), no mezclados.
    const listaArf = arfCombinado.slice().sort((a, b) => (a.renglon.categoria === 'CANJE') - (b.renglon.categoria === 'CANJE'));
    while (listaArf.length < (estilos.minArf || 2)) listaArf.push({ bio: biosConRenglones[0].bio, renglon: renglonVacio() });
    for (let i = 0; i < listaArf.length; i++) {
      const { bio, renglon } = listaArf[i];
      const split = bio.regla_especial === 'SPLIT_DOSE';
      // A.R.F. y Canje comparten esta misma sección visual en el formulario
      // oficial, pero son categorías distintas en el motor -- se
      // distinguen por color: rojo (como la plantilla) para A.R.F., morado
      // para Canje (mismo criterio que ya usa el resto de BioVac).
      const esCanje = renglon.categoria === 'CANJE';
      const ultimoArf = i === listaArf.length - 1;
      const SA = (split && estilos.split) || estilos;
      const [estiloA, alturaA] = ultimoArf ? [SA.arfUltimo, SA.alturaArfUltimo]
        : i === 0 ? [SA.arf, SA.alturaArf] : [SA.arfMedio, SA.alturaArfMedio];
      aplicarEstiloFila(ws, fila, estiloA, split, alturaA, esCanje);
      filasBloque.push({ fila, split });
      if (i === 0) {
        ws.getCell(`A${fila}`).value = {
          richText: [
            { text: 'A.R.F.', font: { bold: true, color: { argb: 'FFFF0000' } } },
            { text: '\nEn dictamen o canje', font: { bold: true, color: { theme: 1 } } }
          ]
        };
      }
      escribirDatosRenglon(ws, fila, renglon, split);
      const dosis = renglon.dosisPorFrasco || bio.dosis_por_frasco || 1;
      escribirFormulasFila(ws, fila, bio, dosis, split, renglon);
      fila++;
    }
    const finArf = fila - 1;
    ws.mergeCells(`A${inicioArf}:A${finArf}`);
    ws.mergeCells(`Q${inicioBloque}:Q${finArf}`);

    // Observaciones del bloque: las capturadas (sin repetir) y, en A.R.F./Canje del municipio, de qué unidades es cada lote.
    const todasLasFilas = biosConRenglones.flatMap((b) => [...b.normales, ...b.arf]);
    const observaciones = [...new Set(todasLasFilas.map((r) => r.observaciones).filter((o) => o))].join('\n');
    if (observaciones) {
      const celdaObs = ws.getCell(`Q${inicioBloque}`);
      celdaObs.value = observaciones;
      if (observaciones.indexOf('\n') >= 0) celdaObs.alignment = Object.assign({}, celdaObs.alignment, { wrapText: true });
      // La columna es angosta y el bloque tiene alto fijo: la letra se achica hasta que la nota quepa completa (mínimo 5 pt).
      let altoBloque = 0;
      for (let rr = inicioBloque; rr <= finArf; rr++) altoBloque += ws.getRow(rr).height || 15;
      const anchoCol = ws.getColumn('Q').width || 14.7;
      const lineasNecesarias = (pt) => observaciones.split('\n').reduce((t, p) => t + Math.max(1, Math.ceil(p.length / Math.max(1, Math.floor(anchoCol * 11 / pt * 0.95)))), 0);
      let pt = 11;
      while (pt > 5 && lineasNecesarias(pt) * pt * 1.2 > altoBloque) pt -= 0.5;
      if (pt < 11) celdaObs.font = Object.assign({}, celdaObs.font, { size: pt });
    }

    // Fusionar ANTES de aplicar el estilo capturado (no después): ExcelJS
    // homogeniza el borde de las celdas no-ancla de un rango recién
    // fusionado al de la celda ancla -- si se fusiona después de pintar,
    // se pierde el borde "medium" del lado externo de C:D, F:G, H:J, K:M y
    // O:P (mismo motivo documentado en aplicarEstiloFila).
    const filaTotal = fila;
    ws.mergeCells(`C${filaTotal}:D${filaTotal}`);
    ws.mergeCells(`F${filaTotal}:G${filaTotal}`);
    ws.mergeCells(`H${filaTotal}:J${filaTotal}`);
    ws.mergeCells(`K${filaTotal}:M${filaTotal}`);
    ws.mergeCells(`O${filaTotal}:P${filaTotal}`);
    aplicarEstiloFilaTotal(ws, filaTotal, estilos.total, estilos.alturaTotal);
    ws.getCell(`A${filaTotal}`).value = 'Total';
    ws.getCell(`B${filaTotal}`).value = { formula: formulaTotal('B', 'B', inicioBloque, finArf, filaTotal) };
    ws.getCell(`E${filaTotal}`).value = { formula: formulaTotal('E', 'E', inicioBloque, finArf, filaTotal) };
    // Aplicadas / Desechadas: en un renglón SPLIT_DOSE (p. ej. Hepatitis B) las
    // columnas son niño | adulto | equivalente en dosis de adulto (J = H/2 + I).
    // Solo el equivalente (J / M) entra al total: sumar H:J contaba el niño dos
    // veces (3 + 0 + 1.5 = 4.5 en vez de 1.5). Es lo que hace la plantilla oficial.
    const argsH = argsTotalDosis(filasBloque, 'H', 'J');
    const argsK = argsTotalDosis(filasBloque, 'K', 'M');
    ws.getCell(`H${filaTotal}`).value = { formula: `IF(SUM(${argsH})=0," ",SUM(${argsH}))` };
    ws.getCell(`K${filaTotal}`).value = { formula: `IF(SUM(${argsK})=0," ",SUM(${argsK}))` };
    ws.getCell(`N${filaTotal}`).value = { formula: formulaTotal('N', 'N', inicioBloque, finArf, filaTotal) };

    // Misma comprobación de la plantilla (verde = cuadra, ámbar = no cuadra),
    // pero en las filas reales de este bloque: las reglas originales apuntaban a
    // las filas de la plantilla en blanco y, al moverse los bloques, pintaban
    // celdas que no correspondían (p. ej. un recuadro verde en el encabezado).
    ws._bioTotalesCF = ws._bioTotalesCF || [];
    ws._bioTotalesCF.push({ filaTotal, argsH });

    return filaTotal + 1;
  }

  // Argumentos de SUM para el total de Aplicadas (H..J) o Desechadas (K..M):
  // renglón partido -> solo la columna del equivalente; los demás -> el rango
  // combinado. Agrupa renglones contiguos del mismo tipo.
  function argsTotalDosis(filas, colIni, colEq) {
    const partes = [];
    let i = 0;
    while (i < filas.length) {
      let j = i;
      while (j + 1 < filas.length && filas[j + 1].split === filas[i].split && filas[j + 1].fila === filas[j].fila + 1) j++;
      partes.push(filas[i].split
        ? `${colEq}${filas[i].fila}:${colEq}${filas[j].fila}`
        : `${colIni}${filas[i].fila}:${colEq}${filas[j].fila}`);
      i = j + 1;
    }
    return partes.join(',');
  }

  function escribirFormulasFila(ws, fila, bio, dosis, split, r) {
    if (split) {
      ws.getCell(`J${fila}`).value = { formula: `(((H${fila}/2)+(I${fila})))` };
      ws.getCell(`M${fila}`).value = { formula: `(((K${fila}/2)+(L${fila})))` };
    }
    ws.getCell(`N${fila}`).value = { formula: formulaExistenciaFinal(fila, bio.presentacion, dosis, bio.regla_especial) };
    // Lote y caducidad al corte: solo mientras el lote siga teniendo existencia final (un lote que
    // se terminó ya no aparece). Es fórmula, así que si se corrige una cantidad en Excel se ajusta sola.
    const lote = r && r.numeroLote ? String(r.numeroLote) : '';
    if (lote) {
      // N vale " " (texto) cuando ya no queda nada: ROUND de un texto da #VALOR!, por eso IF anidado y no AND
      const cond = (v) => `IF(ISNUMBER(N${fila}),IF(ROUND(N${fila},4)>0,${v}," ")," ")`;
      const fecha = r.caducidad ? String(r.caducidad).slice(0, 10).split('-').map(Number) : null;
      ws.getCell(`O${fila}`).value = { formula: cond('"' + lote.replace(/"/g, '""') + '"') };
      ws.getCell(`P${fila}`).value = fecha && fecha.length === 3 && !fecha.some(Number.isNaN)
        ? { formula: cond(`DATE(${fecha[0]},${fecha[1]},${fecha[2]})`) }
        : null;
    } else {
      ws.getCell(`O${fila}`).value = null;
      ws.getCell(`P${fila}`).value = null;
    }
  }

  // El alto de fila se fija explícitamente al alto de la plantilla para
  // ese ROL (normal/A.R.F./total) -- no al que la fila física ya traía
  // por su posición en la plantilla -- para que un bloque con un solo
  // renglón A.R.F. (celda combinada de una sola fila) no quede con el
  // alto pensado para una fila normal de una sola línea, comprimiendo el
  // texto de 2 líneas "A.R.F.\nEn dictamen o canje".
  //
  // Fusionar H:J y K:M ANTES de pintar el estilo (no después): al fusionar,
  // ExcelJS homogeniza el borde de las celdas no-ancla (I, J, L, M) al de
  // la celda ancla (H, K) -- si se fusiona después de aplicar el estilo
  // capturado de la plantilla, se pierde el borde "medium" que debía ir en
  // el lado derecho del rango (J, M), quedando "thin" como el de en medio.
  // Verificado: fusionar primero y pintar después sí conserva el borde
  // distinto de cada celda del rango.
  function aplicarEstiloFila(ws, fila, plantillaFila, split, altura, recolorCanje) {
    const row = ws.getRow(fila);
    if (!split) {
      ws.mergeCells(`H${fila}:J${fila}`);
      ws.mergeCells(`K${fila}:M${fila}`);
    }
    plantillaFila.forEach(({ col, style }) => {
      let styleStr = JSON.stringify(style);
      if (recolorCanje) {
        styleStr = styleStr.split(ARF_FONT_ARGB).join(CANJE_FONT_ARGB).split(ARF_FILL_ARGB).join(CANJE_FILL_ARGB);
      }
      row.getCell(col).style = JSON.parse(styleStr);
    });
    if (altura != null) row.height = altura;
  }

  function aplicarEstiloFilaTotal(ws, fila, plantillaFila, altura) {
    const row = ws.getRow(fila);
    plantillaFila.forEach(({ col, style }) => { row.getCell(col).style = JSON.parse(JSON.stringify(style)); });
    if (altura != null) row.height = altura;
  }

  // ---------------------------------------------------------------------
  // Orquestación principal
  // ---------------------------------------------------------------------

  // Construye el contenido de la hoja mensual (encabezado + bloques +
  // limpieza final) a partir de datos YA RESUELTOS a la forma común de
  // renglón (ver mapRenglon). Compartida por la exportación municipal
  // (un solo movimiento) y la jurisdiccional (concentrado de los 4
  // municipios vía RPC) -- ambas alimentan exactamente la misma forma de
  // datos, solo cambia de dónde se leen.
  async function construirWorkbookDesdeDatos({ ws, bloques, biologicos, renglonesDb, anio, mes, datosHeader }) {
    // Los logos están anclados a filas fijas de la plantilla (2 para
    // Anverso, 2 para Reverso). El encabezado de Anverso nunca se mueve,
    // pero el bloque de Reverso se reconstruye en una fila distinta según
    // cuántos renglones tenga Anverso ese mes -- sin esto, los logos del
    // Reverso quedarían "flotando" en su posición original de plantilla.
    // tl.col/row (y br.col/row) son las posiciones FRACCIONARIAS reales
    // (columna+fracción, fila+fracción) -- no solo nativeCol/nativeRow
    // (enteros). Guardarlas completas es lo que permite reubicar el logo
    // en su fila nueva sin perder su desfase exacto dentro de la celda; si
    // se reconstruye solo con col/row enteros (sin la fracción), addImage
    // ancla el logo pegado a la esquina de la celda y queda "desfazado"
    // frente al original.
    const imagenesReverso = ws.getImages()
      .filter((img) => img.range.tl.nativeRow >= HEADER_FILAS)
      .map((img) => ({
        imageId: img.imageId,
        filaAnclaOriginal: img.range.tl.nativeRow, // 0-index, entero, solo para calcular el delta
        tlCol: img.range.tl.col, tlRow: img.range.tl.row,
        brCol: img.range.br.col, brRow: img.range.br.row
      }));
    ws._media = ws._media.filter((m) => !(m.type === 'image' && m.range.tl.nativeRow >= HEADER_FILAS));

    // Los saltos de página de la plantilla apuntan a las filas de su bloque en blanco;
    // el motor pone el suyo donde de verdad empieza el Reverso de este mes.
    if (Array.isArray(ws.rowBreaks)) ws.rowBreaks.length = 0;

    const headerCapturado = capturarBloqueFilas(ws, 1, HEADER_FILAS);
    const pos = detectarFilasEstilo(ws);
    const capturaTotal = capturarBloqueFilas(ws, pos.total, 1);
    // La plantilla dibuja los bordes gruesos según la POSICIÓN del renglón en el bloque: el primero
    // lleva el grueso de arriba, el último de cada sección el de abajo y los de en medio solo líneas
    // finas (tanto en Normal como en A.R.F.). Se captura un juego de estilos por posición.
    const estilos = Object.assign(capturarJuegoEstilos(ws, pos), {
      // la plantilla del municipio reserva 4 renglones A.R.F. y su rótulo ("A.R.F. / En dictamen o canje")
      // ocupa 3 líneas: con 2 renglones se cortaba. La del SINBA (unidad) reserva 2 y su letra es menor.
      minArf: Math.max(2, Math.min(3, pos.renglonesArf)),
      total: capturaTotal.filas[0], alturaTotal: capturaTotal.alturas[0]
    });
    // Biológicos de dosis partida (Hepatitis B, COVID Moderna): las columnas niño | adulto | equivalente
    // llevan sus propios bordes en la plantilla (en el bloque de Hepatitis B); copiarles el estilo de
    // BCG (cuyas celdas H:J van fusionadas) dejaba esas divisiones rotas.
    const filaHepB = filaBloqueHepB(ws);
    const posSplit = filaHepB ? detectarFilasEstilo(ws, filaHepB) : null;
    estilos.split = posSplit ? capturarJuegoEstilos(ws, posSplit) : null;

    const fechaRef = new Date(Date.UTC(anio, mes - 1, 1));
    const bioVigente = (b) => {
      const desde = new Date(b.vigente_desde + 'T00:00:00Z');
      const hasta = b.vigente_hasta ? new Date(b.vigente_hasta + 'T00:00:00Z') : null;
      return fechaRef >= desde && (!hasta || fechaRef <= hasta);
    };

    // limpiar todo debajo del encabezado -- primero desfusionar explícitamente
    // (spliceRows no siempre libera el registro interno de celdas combinadas)
    ws.model.merges.slice().forEach((rango) => {
      const m = rango.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
      if (m && Number(m[2]) > HEADER_FILAS) {
        try { ws.unMergeCells(rango); } catch (e) { /* ignorar */ }
      }
    });
    // ws.spliceRows no limpia de forma confiable rangos grandes (deja
    // valores fantasma de filas ya "eliminadas" -- verificado). Se limpia
    // celda por celda en su lugar.
    for (let r = HEADER_FILAS + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= 17; c++) row.getCell(c).value = null;
    }
    aplicarOverridesHeader(ws, 1, datosHeader);

    let fila = HEADER_FILAS + 1;
    let paginaActual = 'ANVERSO';

    for (const bloque of bloques) {
      const biosDelBloque = biologicos.filter((b) => b.bloque_id === bloque.id && bioVigente(b)).sort((a, b) => a.orden_en_bloque - b.orden_en_bloque);
      if (biosDelBloque.length === 0) continue;

      if (bloque.pagina !== paginaActual) {
        ws.getRow(fila - 1).addPageBreak();
        escribirBloqueCapturado(ws, fila, headerCapturado, null);
        ws.getCell(`A${fila}`).value = 'Reverso';
        aplicarOverridesHeader(ws, fila, datosHeader);
        imagenesReverso.forEach((img) => {
          const nuevaFilaTl = fila - 1; // 0-index, misma fila que "Reverso"
          const delta = nuevaFilaTl - img.filaAnclaOriginal;
          ws.addImage(img.imageId, {
            tl: { col: img.tlCol, row: img.tlRow + delta },
            br: { col: img.brCol, row: img.brRow + delta }
          });
        });
        fila += HEADER_FILAS;
        paginaActual = 'REVERSO';
      }

      // Los biológicos vigentes se imprimen siempre, incluso sin
      // movimiento este mes (escribirBloqueCompuesto ya deja un renglón
      // vacío en ese caso) -- igual que el formulario oficial en blanco,
      // para no dar la impresión de que falta información.
      const biosConRenglones = biosDelBloque.map((bio) => {
        const renglonesBio = renglonesDb.filter((r) => r.biovac_lotes.biologico_id === bio.id);
        return {
          bio,
          // El formulario real imprime ARF y Canje juntos bajo una sola
          // sección "A.R.F. En dictamen o canje" (aunque internamente son
          // categorías distintas -- ver biovac_ui.js).
          normales: renglonesBio.filter((r) => r.categoria === 'NORMAL').map((r) => mapRenglon(r)),
          arf: renglonesBio.filter((r) => r.categoria !== 'NORMAL').map((r) => mapRenglon(r))
        };
      });

      fila = escribirBloqueCompuesto(ws, fila, biosConRenglones, estilos);
    }

    // ws.spliceRows() no limpia de forma confiable rangos grandes (mismo
    // problema ya documentado al limpiar debajo del encabezado): deja
    // bordes/relleno (ej. el rosa de A.R.F.) de las filas "extra" que trae
    // la plantilla más allá de lo que este mes realmente necesitó. Se
    // limpia celda por celda -- valor Y estilo -- en su lugar.
    const filaFinalPlantilla = ws.rowCount;
    ws.model.merges.slice().forEach((rango) => {
      const m = rango.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
      if (m && Number(m[2]) >= fila) {
        try { ws.unMergeCells(rango); } catch (e) { /* ignorar */ }
      }
    });
    for (let r = fila; r <= filaFinalPlantilla; r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= 17; c++) {
        const cell = row.getCell(c);
        cell.value = null;
        cell.style = {};
      }
    }

    configurarImpresionDosCaras(ws);

    reconstruirFormatoCondicionalTotales(ws);
  }

  // Reglas de color del renglón Total de Aplicadas (verde = el total cuadra con
  // los renglones, ámbar = no cuadra, beige = vacío). La plantilla las trae
  // fijas a SUS filas; como los bloques se reconstruyen, se rehacen sobre las
  // filas reales y se descartan las originales (que pintaban celdas ajenas).
  function reconstruirFormatoCondicionalTotales(ws) {
    const totales = ws._bioTotalesCF || [];
    delete ws._bioTotalesCF;
    const previa = (ws.conditionalFormattings || []).find((cf) => cf.rules && cf.rules.length >= 3 && /^H\d+:J\d+/.test(cf.ref));
    const estilos = previa ? previa.rules.slice(0, 3).map((r) => r.style) : [
      { font: { color: { argb: 'FF29411B' } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFA9D08E' } } },
      { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFE5D8BD' } } },
      { font: { color: { argb: 'FF7F3F00' } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFFC000' } } }
    ];
    ws.conditionalFormattings = totales.map(({ filaTotal, argsH }, i) => ({
      ref: `H${filaTotal}:J${filaTotal}`,
      rules: [
        { type: 'expression', formulae: [`SUM(${argsH})=H${filaTotal}`], style: estilos[0], priority: i * 3 + 1 },
        { type: 'expression', formulae: [`H${filaTotal}=" "`], style: estilos[1], priority: i * 3 + 2 },
        { type: 'expression', formulae: [`SUM(${argsH})<>H${filaTotal}`], style: estilos[2], priority: i * 3 + 3 }
      ]
    }));
  }

  function mapRenglon(r) {
    return {
      numeroLote: r.biovac_lotes.numero_lote, caducidad: r.biovac_lotes.caducidad,
      dosisPorFrasco: r.biovac_lotes.dosis_por_frasco_override,
      existenciaAnterior: Number(r.existencia_anterior_frascos), recibido: Number(r.recibido_frascos),
      aplicadasA: Number(r.aplicadas_a), aplicadasB: Number(r.aplicadas_b),
      desechadasA: Number(r.desechadas_a), desechadasB: Number(r.desechadas_b),
      observaciones: r.observaciones, categoria: r.categoria
    };
  }

  // ---------------------------------------------------------------------
  // Orquestación -- municipal (un movimiento) y jurisdiccional (concentrado
  // en vivo de los 4 municipios vía RPC). Ambas cargan la misma plantilla,
  // obtienen sus datos por su propio camino, y delegan la construcción de
  // la hoja a construirWorkbookDesdeDatos.
  // ---------------------------------------------------------------------

  // «A.R.F. 5 de Unidad A · 3 de Unidad B»: de qué unidades es lo que el municipio tiene en dictamen o canje, y cuánto.
  // entradas: [{ unidad, fin }] (fin = existencia final en frascos de esa unidad en ese estatus).
  function notaUnidadesArfCanje(categoria, entradas) {
    const num = (v) => String(Math.round((Number(v) || 0) * 100) / 100);
    const partes = (entradas || []).filter((e) => Number(e.fin) > 0.0001)
      .sort((a, b) => String(a.clues || a.unidad).localeCompare(String(b.clues || b.unidad)))
      .map((e) => `${num(e.fin)} de ${e.unidad}`);
    if (!partes.length) return '';
    return `${categoria === 'CANJE' ? 'Canje' : 'A.R.F.'}: ${partes.join(' · ')}`;
  }

  // Desde octubre-2026 el Movimiento del municipio (no hospitales) se arma con sus unidades: se anota en cada renglón A.R.F./Canje
  // quiénes lo tienen. Si algo falla o no aplica, el Excel sale igual, sin la nota.
  async function agregarNotasUnidades({ db, unidad, movimiento, renglonesDb, biologicos }) {
    const detalle = [];
    try {
      if (!unidad || !unidad.clues || !unidad.clues.startsWith('JS1-') || unidad.municipio === 'NHG' || unidad.municipio === 'HENM') return detalle;
      if (`${movimiento.anio}-${String(movimiento.mes).padStart(2, '0')}-01` < '2026-10-01') return detalle;
      if (!renglonesDb.some((r) => r.categoria === 'ARF' || r.categoria === 'CANJE')) return detalle;
      const { data: us } = await db.from('biovac_unidades').select('id, nombre, clues, municipio, activo').eq('municipio', unidad.municipio);
      const porId = new Map((us || []).filter((u) => u.clues && !u.clues.startsWith('JS1-') && u.activo !== false).map((u) => [u.id, u]));
      if (!porId.size) return detalle;
      const { data: movs } = await db.from('biovac_movimientos').select('id, unidad_id').in('unidad_id', [...porId.keys()]).eq('anio', movimiento.anio).eq('mes', movimiento.mes);
      const unidadDeMov = new Map((movs || []).map((m) => [m.id, porId.get(m.unidad_id)]));
      const ids = [...unidadDeMov.keys()];
      const porLote = new Map();
      for (let i = 0; i < ids.length; i += 40) {
        const { data: rens } = await db.from('biovac_renglones')
          .select('categoria, movimiento_id, existencia_final_frascos, biovac_lotes ( numero_lote, biologico_id )')
          .in('movimiento_id', ids.slice(i, i + 40)).in('categoria', ['ARF', 'CANJE']);
        (rens || []).forEach((r) => {
          const u = unidadDeMov.get(r.movimiento_id);
          if (!u || !r.biovac_lotes) return;
          const k = `${r.biovac_lotes.biologico_id}|${r.biovac_lotes.numero_lote}|${r.categoria}`;
          if (!porLote.has(k)) porLote.set(k, []);
          porLote.get(k).push({ clues: u.clues, unidad: u.nombre, fin: r.existencia_final_frascos });
        });
      }
      renglonesDb.forEach((r) => {
        if (r.categoria !== 'ARF' && r.categoria !== 'CANJE') return;
        const nota = notaUnidadesArfCanje(r.categoria, porLote.get(`${r.biovac_lotes.biologico_id}|${r.biovac_lotes.numero_lote}|${r.categoria}`));
        if (!nota) return;
        r.observaciones = [r.observaciones, `${r.biovac_lotes.numero_lote} — ${nota}`].filter(Boolean).join(' · ');
        const bio = (biologicos || []).find((b) => b.id === r.biovac_lotes.biologico_id);
        (porLote.get(`${r.biovac_lotes.biologico_id}|${r.biovac_lotes.numero_lote}|${r.categoria}`) || [])
          .filter((e) => Number(e.fin) > 0.0001).sort((a, b) => String(a.clues || a.unidad).localeCompare(String(b.clues || b.unidad)))
          .forEach((e) => detalle.push([bio ? String(bio.nombre_excel || '').replace(/\s+/g, ' ').trim() : '', r.biovac_lotes.numero_lote, r.categoria === 'CANJE' ? 'Canje' : 'A.R.F.', e.unidad, Math.round(Number(e.fin) * 100) / 100]));
      });
    } catch (e) { console.warn('[BioVac] Nota de unidades A.R.F./Canje no disponible:', e); }
    return detalle;
  }

  // Hoja aparte con el detalle completo (la columna Observaciones es angosta y un lote en muchas unidades no cabe).
  function agregarHojaDetalleUnidades(wb, detalle) {
    if (!detalle || !detalle.length) return;
    const h = wb.addWorksheet('ARF-Canje por unidad');
    h.addRow(['Biológico', 'Lote', 'Estatus', 'Unidad', 'Frascos']).font = { bold: true };
    detalle.forEach((f) => h.addRow(f));
    [38, 16, 10, 36, 10].forEach((w, i) => { h.getColumn(i + 1).width = w; });
  }

  async function construirWorkbook({ db, unidad, movimiento, plantillaBuffer }) {
    const wb = await libroNuevo();
    await wb.xlsx.load(plantillaBuffer);
    const hojaOrigen = MESES_ABREV[movimiento.mes];
    const ws = wb.getWorksheet(hojaOrigen);
    if (!ws) throw new Error('La plantilla no tiene la hoja ' + hojaOrigen);

    const [{ data: bloques }, { data: biologicos }] = await Promise.all([
      db.from('biovac_bloques_catalogo').select('*').order('pagina').order('orden'),
      db.from('biovac_catalogo_biologicos').select('*').order('orden_en_bloque')
    ]);
    const { data: renglonesDb } = await db.from('biovac_renglones')
      .select(`categoria, existencia_anterior_frascos, recibido_frascos, aplicadas_a, aplicadas_b, desechadas_a, desechadas_b, observaciones,
        biovac_lotes ( numero_lote, caducidad, dosis_por_frasco_override, biologico_id )`)
      .eq('movimiento_id', movimiento.id);

    // El nombre de quien elabora se captura UNA sola vez (en el SINBA-SIS): ese es el que membreta las hojas.
    let responsableSis = '';
    try {
      const { data: cap } = await db.from('sis06p_capturas').select('capturado_por')
        .eq('clues', unidad.clues).eq('anio', movimiento.anio).eq('mes', movimiento.mes).maybeSingle();
      responsableSis = (cap && cap.capturado_por) || '';
    } catch (e) { /* sin captura: se usa el del movimiento */ }
    const datosHeader = {
      mesNombre: MESES_NOMBRE[movimiento.mes], dia: movimiento.fecha_corte ? Number(movimiento.fecha_corte.slice(8, 10)) : '',
      anio: movimiento.anio,
      // «Unidad de salud»: la unidad con su CLUES; los destinos municipales (JS1-…) van con el municipio
      municipio: String(unidad.clues || '').startsWith('JS1-') || !unidad.nombre ? unidad.municipio : unidad.nombre, responsable: responsableSis || movimiento.responsable_elaboracion || ''
    };

    const detalleUnidades = await agregarNotasUnidades({ db, unidad, movimiento, renglonesDb: renglonesDb || [], biologicos });
    await construirWorkbookDesdeDatos({ ws, bloques, biologicos, renglonesDb: await porRecepcion(db, renglonesDb, movimiento.unidad_id), anio: movimiento.anio, mes: movimiento.mes, datosHeader });

    wb.eachSheet((hoja) => { if (hoja.name !== hojaOrigen) wb.removeWorksheet(hoja.id); });
    ws.name = `${MESES_ABREV[movimiento.mes]} ${unidad.nombre}`.slice(0, 31);
    agregarHojaDetalleUnidades(wb, detalleUnidades);

    return wb;
  }

  // Concentrado jurisdiccional: los renglones vienen ya sumados por lote+
  // categoria (RPC biovac_concentrado_jurisdiccion), en forma plana --
  // se envuelven en la misma forma { biovac_lotes: {...} } que espera
  // mapRenglon, para reusar exactamente la misma lógica de escritura.
  async function construirWorkbookJurisdiccional({ db, jurisdiccion, anio, mes, responsable, plantillaBuffer }) {
    const wb = await libroNuevo();
    await wb.xlsx.load(plantillaBuffer);
    const hojaOrigen = MESES_ABREV[mes];
    const ws = wb.getWorksheet(hojaOrigen);
    if (!ws) throw new Error('La plantilla no tiene la hoja ' + hojaOrigen);

    const [{ data: bloques }, { data: biologicos }] = await Promise.all([
      db.from('biovac_bloques_catalogo').select('*').order('pagina').order('orden'),
      db.from('biovac_catalogo_biologicos').select('*').order('orden_en_bloque')
    ]);
    const { data: concentrado } = await window.rpcPorBloques(db, 'biovac_concentrado_jurisdiccion', {
      p_jurisdiccion_id: jurisdiccion.id, p_anio: anio, p_mes: mes
    });
    const renglonesDb = (concentrado || []).map((f) => ({
      categoria: f.categoria,
      existencia_anterior_frascos: f.existencia_anterior_frascos,
      recibido_frascos: f.recibido_frascos,
      aplicadas_a: f.aplicadas_a, aplicadas_b: f.aplicadas_b,
      desechadas_a: f.desechadas_a, desechadas_b: f.desechadas_b,
      observaciones: null,
      biovac_lotes: {
        numero_lote: f.numero_lote, caducidad: f.caducidad,
        dosis_por_frasco_override: null, biologico_id: f.biologico_id
      }
    }));

    const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
    const datosHeader = {
      mesNombre: MESES_NOMBRE[mes], dia: ultimoDia,
      anio, municipio: jurisdiccion.nombre || 'JURISDICCIÓN SANITARIA', responsable: responsable || ''
    };

    await construirWorkbookDesdeDatos({ ws, bloques, biologicos, renglonesDb: await porRecepcion(db, renglonesDb), anio, mes, datosHeader });

    wb.eachSheet((hoja) => { if (hoja.name !== hojaOrigen) wb.removeWorksheet(hoja.id); });
    ws.name = `${MESES_ABREV[mes]} Jurisdiccional`.slice(0, 31);

    return wb;
  }

  async function exportarExcel({ db, unidad, movimiento, plantillaBuffer }) {
    const wb = await construirWorkbook({ db, unidad, movimiento, plantillaBuffer });
    return wb.xlsx.writeBuffer();
  }

  async function exportarExcelJurisdiccional({ db, jurisdiccion, anio, mes, responsable, plantillaBuffer }) {
    const wb = await construirWorkbookJurisdiccional({ db, jurisdiccion, anio, mes, responsable, plantillaBuffer });
    return wb.xlsx.writeBuffer();
  }

  return { notaUnidadesArfCanje, exportarExcel, construirWorkbook, exportarExcelJurisdiccional, construirWorkbookJurisdiccional, construirWorkbookDesdeDatos };
});

// PostgREST corta cada respuesta en 1000 filas: las funciones que devuelven TABLE se piden por bloques
// (.range) y se juntan. Tolera clientes simulados sin .range (una sola respuesta).
if (typeof window !== 'undefined') window.rpcPorBloques = window.rpcPorBloques || async function rpcPorBloques(db, nombre, args) {
  const todo = [];
  for (let desde = 0; ; desde += 1000) {
    const q = db.rpc(nombre, args);
    const paginable = q && typeof q.range === 'function';
    const r = await (paginable ? q.range(desde, desde + 999) : q);
    if (r.error) return { data: null, error: r.error };
    if (!Array.isArray(r.data)) return r;
    todo.push(...r.data);
    if (!paginable || r.data.length < 1000) break;
  }
  return { data: todo, error: null };
};
