/**
 * CSV JURISDICCIONAL (SINBA-SIS): un solo archivo con TODAS las unidades de los 4 municipios y los 2 hospitales.
 *
 * Es el mismo CSV oficial que baja cada municipal (CLUES, VARIABLE, VALOR, MES, AÑO, MUNICIPIO), pero de toda la
 * jurisdicción junta: Querétaro, Huimilpan, El Marqués, Corregidora, NHG y HENM. Las filas salen del servidor
 * (RPC sis_filas_csv, vía SIS_CSV.filasDeMunicipio): solo unidades VALIDADAS, la misma fuente de la publicación a
 * indicadores y de PARALELOS, así que los tres nunca difieren.
 *
 * Vive en el Concentrado Jurisdiccional (paso 4 «Informe»), junto a PARALELOS. Solo JURISDICCIONAL y ADMIN.
 *
 * Segunda tarjeta, «Excel para estadística»: un ZIP con los 4 municipios (sin hospitales) en el mismo formato que
 * baja cada municipal: dos libros por municipio (general e Influenza), una pestaña por unidad en orden de CLUES.
 */
(function () {
  const DESTINOS = [
    { muni: 'QUERETARO', etiqueta: 'Querétaro' },
    { muni: 'HUIMILPAN', etiqueta: 'Huimilpan' },
    { muni: 'MARQUES', etiqueta: 'El Marqués' },
    { muni: 'CORREGIDORA', etiqueta: 'Corregidora' },
    { muni: 'NHG', etiqueta: 'Nuevo Hospital General (NHG)' },
    { muni: 'HENM', etiqueta: 'Hospital del Niño y la Mujer (HENM)' }
  ];
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const nombreMes = (m) => MESES[Number(m) - 1] || String(m);
  const MUNICIPIOS = DESTINOS.slice().filter((d) => d.muni !== 'NHG' && d.muni !== 'HENM');
  const JSZIP_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';

  const est = () => (typeof estado !== 'undefined' ? estado : (window.estado || null));
  const puede = () => { const e = est(); const r = e && e.perfil && e.perfil.rol; return r === 'ADMIN' || r === 'JURISDICCIONAL'; };
  const msg = (t, tipo) => { if (typeof window.toast === 'function') window.toast(t, tipo); else console.log('[CSV jurisdiccional]', t); };
  let ocupado = false;

  const periodo = () => ({ mes: Number((document.getElementById('selMes') || {}).value), anio: Number((document.getElementById('selAnio') || {}).value) });

  // Une las filas de cada destino en el orden de DESTINOS (y dentro de cada uno el orden del servidor: CLUES, VARIABLE).
  function unirFilas(porDestino) {
    const filas = [];
    DESTINOS.forEach((d) => { (porDestino.get(d.muni) || []).forEach((f) => filas.push(f)); });
    return filas;
  }

  const nombreArchivo = (mes, anio) => `SIS_JURISDICCION_${String(mes).padStart(2, '0')}_${anio}.csv`;

  async function descargar() {
    if (ocupado) return;
    const { mes, anio } = periodo();
    const db = est() && est().db;
    if (!db) { msg('Aún no hay conexión con la base. Intenta de nuevo.', 'error'); return; }
    if (!window.SIS_CSV) { msg('No cargó el generador de CSV. Recarga la página.', 'error'); return; }
    ocupado = true;
    const btn = document.querySelector('#csvJurisdiccional [data-csvjur]');
    if (btn) btn.disabled = true;
    const estadoEl = document.getElementById('csvJurisdiccionalEstado');
    const aviso = (t) => { if (estadoEl) estadoEl.textContent = t; };
    try {
      const porDestino = new Map(), faltan = [];
      let hechos = 0;
      aviso('Leyendo el SINBA-SIS validado de municipios y hospitales…');
      await Promise.all(DESTINOS.map(async (d) => {
        try {
          porDestino.set(d.muni, await window.SIS_CSV.filasDeMunicipio(db, d.muni, mes, anio));
        } catch (e) {
          faltan.push({ etiqueta: d.etiqueta, motivo: (e && e.message) || String(e) });
        }
        hechos++;
        aviso(`Leyendo… ${hechos} de ${DESTINOS.length}`);
      }));
      const filas = unirFilas(porDestino);
      if (!filas.length) {
        const motivo = faltan.slice(0, 3).map((f) => `${f.etiqueta}: ${f.motivo}`).join(' | ');
        throw new Error('Todavía no hay SINBA-SIS validado en ese periodo. ' + motivo);
      }
      if (faltan.length && typeof window.mostrarModal === 'function') {
        const seguir = await window.mostrarModal({
          titulo: 'Faltan municipios u hospitales por validar',
          mensaje: `Sin SINBA-SIS validado: ${faltan.map((f) => f.etiqueta).join('; ')}. El CSV saldría sin sus unidades. ¿Descargar de todos modos?`,
          textoAceptar: 'Descargar de todos modos'
        });
        if (!seguir) { aviso(''); return; }
      }
      window.SIS_CSV.descargar(nombreArchivo(mes, anio), filas);
      aviso('');
      const unidades = new Set(filas.map((f) => f.CLUES)).size;
      msg(`✅ ${nombreArchivo(mes, anio)} listo: ${unidades} unidades, ${filas.length} filas.${faltan.length ? ' Sin: ' + faltan.map((f) => f.etiqueta).join(', ') + '.' : ''}`, faltan.length ? 'warn' : 'ok');
    } catch (err) {
      console.error('[CSV jurisdiccional] Error al exportar:', err);
      aviso('');
      msg(err.message || 'No se pudo generar el CSV jurisdiccional.', 'error');
    } finally {
      ocupado = false;
      refrescar();
    }
  }

  const nombreZip = (mes, anio) => `SIS_4_MUNICIPIOS_${mes}_${anio}.zip`;

  async function cargarJSZip() {
    if (window.JSZip) return window.JSZip;
    await new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = JSZIP_URL;
      s.onload = ok;
      s.onerror = () => { s.remove(); mal(new Error('No cargó la librería para comprimir. Revisa tu conexión e inténtalo de nuevo.')); };
      document.head.appendChild(s);
    });
    return window.JSZip;
  }

  async function descargarMunicipios() {
    if (ocupado) return;
    const { mes, anio } = periodo();
    const db = est() && est().db;
    if (!db) { msg('Aún no hay conexión con la base. Intenta de nuevo.', 'error'); return; }
    if (!window.SIS_CSV) { msg('No cargó el generador de CSV. Recarga la página.', 'error'); return; }
    ocupado = true;
    document.querySelectorAll('#csvJurisdiccional [data-csvjur], #excelMunicipios [data-excelmun]').forEach((b) => { b.disabled = true; });
    const estadoEl = document.getElementById('excelMunicipiosEstado');
    const aviso = (t) => { if (estadoEl) estadoEl.textContent = t; };
    try {
      const porMuni = new Map(), faltan = [];
      let hechos = 0;
      aviso('Leyendo el SINBA-SIS validado de los 4 municipios…');
      await Promise.all(MUNICIPIOS.map(async (d) => {
        try {
          const filas = await window.SIS_CSV.filasDeMunicipio(db, d.muni, mes, anio);
          if (!filas.length) throw new Error('sin concentrados validados');
          porMuni.set(d.muni, filas);
        } catch (e) {
          faltan.push({ etiqueta: d.etiqueta, motivo: (e && e.message) || String(e) });
        }
        hechos++;
        aviso(`Leyendo… ${hechos} de ${MUNICIPIOS.length}`);
      }));
      const detalle = faltan.map((f) => `${f.etiqueta}: ${f.motivo}`).join(' | ');
      if (!porMuni.size) throw new Error('Todavía no hay SINBA-SIS validado en ese periodo. ' + detalle);
      if (faltan.length && typeof window.mostrarModal === 'function') {
        const seguir = await window.mostrarModal({
          titulo: 'Faltan municipios por validar',
          mensaje: `${detalle}. El ZIP saldría sin sus libros. ¿Descargar de todos modos?`,
          textoAceptar: 'Descargar de todos modos'
        });
        if (!seguir) { aviso(''); return; }
      }
      aviso('Armando los libros de Excel…');
      const JSZip = await cargarJSZip();
      const zip = new JSZip();
      const nombres = await window.SIS_CSV.nombresDeUnidades(db, mes, anio);
      let libros = 0;
      for (const d of MUNICIPIOS) {
        if (!porMuni.has(d.muni)) continue;
        const armados = await window.SIS_CSV.armarLibros(`SIS_${d.muni}_${mes}_${anio}`, porMuni.get(d.muni), nombres);
        armados.libros.forEach((l) => { zip.file(l.nombre, l.datos); libros++; });
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nombreZip(mes, anio);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      aviso('');
      msg(`✅ ${nombreZip(mes, anio)} listo: ${libros} libros de ${porMuni.size} municipios.${faltan.length ? ' Sin: ' + faltan.map((f) => f.etiqueta).join(', ') + '.' : ''}`, faltan.length ? 'warn' : 'ok');
    } catch (err) {
      console.error('[Excel 4 municipios] Error al exportar:', err);
      aviso('');
      msg(err.message || 'No se pudo generar el Excel de los municipios.', 'error');
    } finally {
      ocupado = false;
      refrescar();
    }
  }

  function refrescarMunicipios() {
    const cont = document.getElementById('excelMunicipios');
    if (!cont) return;
    if (!puede()) { cont.style.display = 'none'; return; }
    cont.style.display = 'flex';
    const { mes, anio } = periodo();
    const btn = cont.querySelector('[data-excelmun]');
    const nota = cont.querySelector('#excelMunicipiosNota');
    const valido = anio >= 2026 && mes >= 1 && (anio > 2026 || mes >= 10);
    if (btn) {
      btn.disabled = !valido || ocupado;
      btn.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">folder_zip</span> Descargar ${valido ? nombreMes(mes).toLowerCase() : 'Excel'}`;
    }
    if (nota) nota.textContent = valido
      ? `Un ZIP con los 4 municipios (${nombreMes(mes)} ${anio}): por cada uno, un libro de biológicos y otro de Influenza, con una pestaña por unidad en orden de CLUES.`
      : 'Disponible desde octubre de 2026 (elige el mes y el año arriba): antes de eso el SIS no se captura por unidad.';
  }

  function pintarMunicipios(lista) {
    let cont = document.getElementById('excelMunicipios');
    if (!puede()) { if (cont) cont.style.display = 'none'; return; }
    if (!cont) {
      cont = document.createElement('div');
      cont.id = 'excelMunicipios';
      cont.className = 'jur-entregable';
      cont.setAttribute('role', 'region');
      cont.setAttribute('aria-labelledby', 'excelMunicipiosTitulo');
      cont.innerHTML = `
        <b id="excelMunicipiosTitulo">Excel para estadística</b>
        <small id="excelMunicipiosNota"></small>
        <div class="jur-ent-acciones">
          <button type="button" class="btn-secundario btn-mini" data-excelmun="1"></button>
        </div>
        <div id="excelMunicipiosEstado" class="jur-ent-estado" role="status" aria-live="polite"></div>`;
      lista.appendChild(cont);
      cont.addEventListener('click', (e) => { const b = e.target.closest('[data-excelmun]'); if (b && !b.disabled) descargarMunicipios(); });
    }
    refrescarMunicipios();
  }

  function refrescar() {
    refrescarMunicipios();
    const cont = document.getElementById('csvJurisdiccional');
    if (!cont) return;
    if (!puede()) { cont.style.display = 'none'; return; }
    cont.style.display = 'flex';
    const { mes, anio } = periodo();
    const btn = cont.querySelector('[data-csvjur]');
    const nota = cont.querySelector('#csvJurisdiccionalNota');
    const valido = anio >= 2026 && mes >= 1 && (anio > 2026 || mes >= 10);
    if (btn) {
      btn.disabled = !valido || ocupado;
      btn.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">download</span> Descargar ${valido ? nombreMes(mes).toLowerCase() : 'CSV'}`;
    }
    if (nota) nota.textContent = valido
      ? `Un solo archivo con TODAS las unidades de los 4 municipios y los 2 hospitales (${nombreMes(mes)} ${anio}), con las columnas del CSV oficial. Solo lo ya validado.`
      : 'Disponible desde octubre de 2026 (elige el mes y el año arriba): antes de eso el SIS no se captura por unidad.';
  }

  // Crea la tarjeta (una sola vez) en el paso 4 del Concentrado Jurisdiccional.
  function pintar() {
    const lista = document.querySelector('#panelPaso4 .jur-entregables');
    if (!lista) return;
    pintarMunicipios(lista);
    let cont = document.getElementById('csvJurisdiccional');
    if (!puede()) { if (cont) cont.style.display = 'none'; return; }
    if (!cont) {
      cont = document.createElement('div');
      cont.id = 'csvJurisdiccional';
      cont.className = 'jur-entregable';
      cont.setAttribute('role', 'region');
      cont.setAttribute('aria-labelledby', 'csvJurisdiccionalTitulo');
      cont.innerHTML = `
        <b id="csvJurisdiccionalTitulo">CSV jurisdiccional</b>
        <small id="csvJurisdiccionalNota"></small>
        <div class="jur-ent-acciones">
          <button type="button" class="btn-secundario btn-mini" data-csvjur="1"></button>
        </div>
        <div id="csvJurisdiccionalEstado" class="jur-ent-estado" role="status" aria-live="polite"></div>`;
      lista.appendChild(cont);
      cont.addEventListener('click', (e) => { const b = e.target.closest('[data-csvjur]'); if (b && !b.disabled) descargar(); });
    }
    refrescar();
  }

  window.SIS06PCsvJurisdiccional = { pintar, descargar, descargarMunicipios, unirFilas, nombreArchivo, nombreZip, DESTINOS };
})();
