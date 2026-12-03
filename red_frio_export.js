/**
 * red_frio_export.js — Exportación del Diagnóstico de la red de frío al formato oficial CeNSIA.
 *
 * Se arma sobre la plantilla real recortada (Formatos/red_frio_plantilla.xlsx: hojas 4 a 8 + Variables + Códigos,
 * sin cámaras frías ni ultracongeladores). Mismos encabezados, mismas listas desplegables y misma numeración que
 * el libro "Entidad_Dx Red de Frío", así que se puede pegar o anexar tal cual al libro estatal.
 *
 *   armarModelo()  puro (se prueba en Node): ordena unidades y equipos y arma las filas de cada hoja.
 *   generar()      escribe el modelo sobre la plantilla con ExcelJS y devuelve un ArrayBuffer .xlsx.
 *
 * Alcances (los decide quien llama según el rol): una unidad · un municipio · toda la jurisdicción.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./red_frio_campos.js'));
  else root.RedFrioExport = factory(root.RedFrioCampos);
})(typeof self !== 'undefined' ? self : this, function (C) {

  const ORDEN_MUNICIPIOS = ['CORREGIDORA', 'HUIMILPAN', 'MARQUES', 'QUERETARO'];
  const PLANTILLA_URL = './Formatos/red_frio_plantilla.xlsx';
  const FILA_INICIAL = 3;

  const ordenMunicipio = (m) => { const i = ORDEN_MUNICIPIOS.indexOf(String(m || '').toUpperCase()); return i < 0 ? 99 : i; };
  const cmpTxt = (a, b) => String(a || '').localeCompare(String(b || ''), 'es');

  // Orden estable de unidades: por municipio (orden de la jurisdicción) y CLUES; el almacén jurisdiccional al final.
  function ordenarUnidades(unidades) {
    return [...unidades].sort((a, b) =>
      (a.almacen ? 1 : 0) - (b.almacen ? 1 : 0)
      || ordenMunicipio(a.municipio) - ordenMunicipio(b.municipio)
      || cmpTxt(a.municipio, b.municipio)
      || cmpTxt(a.clues, b.clues)
      || cmpTxt(a.nombre, b.nombre));
  }

  /**
   * unidades: [{ clues, nombre, municipio, almacen? }]   (las que entran al archivo, en cualquier orden)
   * equipos:  [{ clues, tipo, datos, created_at? }]
   * Devuelve { hojas: { TIPO: [{ clues, valores: [...] }] }, totales: { TIPO: n }, unidades: n }
   */
  function armarModelo(unidades, equipos) {
    const ordenadas = ordenarUnidades(unidades || []);
    const pos = new Map(ordenadas.map((u, i) => [u.clues, i]));
    const porClues = new Map(ordenadas.map((u) => [u.clues, u]));
    const hojas = {};
    const totales = {};
    for (const t of C.ORDEN_TIPOS) { hojas[t] = []; totales[t] = 0; }
    const validos = (equipos || []).filter((e) => pos.has(e.clues) && hojas[e.tipo]);
    validos.sort((a, b) => pos.get(a.clues) - pos.get(b.clues)
      || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    for (const e of validos) {
      const u = porClues.get(e.clues);
      // Como en el libro oficial: lo de las unidades móviles no se confunde con los equipos de vacunas de la Jurisdicción
      const movil = e.clues === 'QTSSA012154' && e.datos && e.datos.compartido === 'UMME';
      hojas[e.tipo].push({ clues: e.clues, valores: C.filaExport(e.tipo, e.datos, {
        clues: u.clues, nombre: movil ? 'UNIDADES MEDICAS MOVILES J1' : u.nombre, municipio: u.municipio, institucion: u.institucion, jurisdiccion: u.jurisdiccion,
      }) });
      totales[e.tipo] += 1;
    }
    return { hojas, totales, unidades: ordenadas.length };
  }

  const claveHoja = (tipo) => C.TIPOS[tipo].hoja.split(/[ .]/)[0]; // "4", "5", "6"…
  function buscarHoja(wb, tipo) {
    const num = claveHoja(tipo);
    return wb.worksheets.find((w) => String(w.name).trim().startsWith(num + '.') || String(w.name).trim().startsWith(num + ' '));
  }

  async function generar(modelo, { ExcelJS, plantilla }) {
    if (!ExcelJS) throw new Error('No cargó la librería de Excel.');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(plantilla);
    for (const tipo of C.ORDEN_TIPOS) {
      const ws = buscarHoja(wb, tipo);
      if (!ws) throw new Error(`La plantilla no trae la hoja de ${C.TIPOS[tipo].label}.`);
      const filas = modelo.hojas[tipo] || [];
      const base = ws.getRow(FILA_INICIAL);
      filas.forEach((f, i) => {
        const rn = FILA_INICIAL + i;
        const row = ws.getRow(rn);
        // más renglones que los que traía la plantilla: se hereda el formato del primero
        if (rn > ws.rowCount || !row.getCell(2).style || !Object.keys(row.getCell(2).style).length) {
          base.eachCell({ includeEmpty: true }, (cell, c) => { row.getCell(c).style = Object.assign({}, cell.style); });
          if (base.height) row.height = base.height;
        }
        row.getCell(1).value = i + 1;
        f.valores.forEach((v, k) => {
          const cell = row.getCell(2 + k);
          if (v == null || v === '') { cell.value = null; return; }
          cell.value = v;
          if (v instanceof Date) cell.numFmt = 'dd/mm/yyyy';
        });
        row.commit && row.commit();
      });
    }
    return wb.xlsx.writeBuffer();
  }

  async function cargarPlantilla(fetchFn, url) {
    const resp = await (fetchFn || fetch)(url || PLANTILLA_URL);
    if (!resp.ok) throw new Error('No se pudo cargar la plantilla (Formatos/red_frio_plantilla.xlsx).');
    return resp.arrayBuffer();
  }

  const limpiarNombre = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
  function nombreArchivo(alcance, etiqueta, fecha) {
    const d = (fecha || new Date().toISOString()).slice(0, 10);
    return `Diagnostico_Red_de_Frio_${alcance}${etiqueta ? '_' + limpiarNombre(etiqueta) : ''}_${d}.xlsx`;
  }

  return { armarModelo, ordenarUnidades, generar, cargarPlantilla, nombreArchivo, limpiarNombre, PLANTILLA_URL };
});
