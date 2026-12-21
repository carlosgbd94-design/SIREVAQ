/**
 * sis_anio_nuevo.js — Asistente de año nuevo del Mapeador SIS.
 * Lee el catálogo federal CE-H, lo compara contra el año anterior y arma un BORRADOR del mapeo;
 * nada afecta los cálculos hasta pulsar «Publicar» (que escribe en sis_variables_mapeo).
 * La parte de arriba es pura (también la prueban en Node); Influenza no viene en el CE-H y se conserva igual.
 */
(function () {
  const RE_CLAVE = /^([A-Z]{3}\d{2,3}|BIO\d{2,3}|VS\d{3})$/;
  const celda = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const sinAcentos = (s) => celda(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // ── Lectura del CE-H ────────────────────────────────────────────────────────
  // `rejilla` = filas × columnas, con las celdas combinadas ya repetidas.
  // Cada columna encabezada «Clave» va seguida de la que dice qué cuenta: «Total de dosis» o un subgrupo
  // («A Afromexicanos», «A Indígenas», «A Migrantes»), que es desglose del total y nunca se suma.
  function leerCatalogo(rejilla) {
    const h = rejilla.findIndex((f) => (f || []).filter((c) => sinAcentos(c) === 'clave').length >= 2);
    if (h < 0) return [];
    const columnas = [];
    (rejilla[h] || []).forEach((c, i) => {
      if (sinAcentos(c) !== 'clave') return;
      const r = sinAcentos(rejilla[h][i + 1]);
      const grupo = /total/.test(r) ? 'total' : /afro/.test(r) ? 'afro' : /indigena/.test(r) ? 'indigena' : /migrant/.test(r) ? 'migrante' : 'otro';
      columnas.push({ i, grupo });
    });
    // Cada bloque empieza en una columna de total; sus descripciones van desde el fin del bloque anterior.
    const bloques = [];
    let fin = 0;
    columnas.forEach((col) => {
      if (col.grupo === 'total' || !bloques.length) bloques.push({ desde: fin, hasta: col.i, cols: [] });
      bloques[bloques.length - 1].cols.push(col);
      fin = col.i + 2;
    });
    const salida = new Map();
    for (let f = h + 1; f < rejilla.length; f++) {
      const fila = rejilla[f] || [];
      bloques.forEach((b) => {
        const textos = [];
        for (let c = b.desde; c < b.hasta; c++) {
          const t = celda(fila[c]);
          if (t && !RE_CLAVE.test(t) && !/^\d+$/.test(t) && !/^aplicacion de biologicos$/.test(sinAcentos(t)) && !textos.includes(t)) textos.push(t);
        }
        const bio = textos.find((t) => /^\d{3}\b/.test(t)) || textos[0] || '';
        const detalle = textos.filter((t) => t !== bio).join(' · ');
        b.cols.forEach(({ i, grupo }) => {
          const clave = celda(fila[i]);
          if (RE_CLAVE.test(clave) && !salida.has(clave)) salida.set(clave, { clave, grupo, bio, detalle });
        });
      });
    }
    return [...salida.values()];
  }

  // Misma vacuna, edad y grupo aunque cambie la clave de un año a otro
  const firma = (e) => `${sinAcentos(e.bio).replace(/^\d{3}\s*/, '')}|${sinAcentos(e.detalle)}|${e.grupo}`;

  // ── Modelo: { dosis:{DOSIS:[claves]}, madres:{FAMILIA:[claves que solo están en el general]}, noReflejan:[DOSIS], excluidas:[] } ──
  const copia = (o) => JSON.parse(JSON.stringify(o));

  function modeloDeFilas(filas, familias) {
    const dosis = {};
    const generales = {};
    // La tabla trae filas repetidas que solo cambian en mayúsculas (Hexa_1 y HEXA_1) y el cálculo suma ambas: aquí son una
    const canonico = new Map(Object.values(familias).flatMap((f) => f.doses || []).map((d) => [d.toUpperCase(), d]));
    (filas || []).forEach((r) => {
      const nombre = String(r.biologico || '');
      if (nombre.toUpperCase().startsWith('MOTHER_')) { generales[nombre.slice(7).toUpperCase()] = r.variables || []; return; }
      const id = canonico.get(nombre.toUpperCase()) || nombre;
      dosis[id] = [...new Set([...(dosis[id] || []), ...(r.variables || [])])];
    });
    const madres = {};
    const noReflejan = []; // dosis que el general no incluye a propósito (p. ej. Td de adultos): se respeta
    Object.entries(generales).forEach(([fam, claves]) => {
      const doses = familias[fam]?.doses || [];
      doses.forEach((d) => { if (dosis[d]?.length && !dosis[d].some((k) => claves.includes(k))) noReflejan.push(d); });
      const deSusDosis = new Set(doses.flatMap((d) => dosis[d] || []));
      madres[fam] = claves.filter((k) => !deSusDosis.has(k));
    });
    return { dosis, madres, noReflejan, excluidas: [] };
  }

  // El general de cada biológico se deriva de sus dosis: quitar una clave de la dosis la quita también del general.
  function filasDeModelo(modelo, anio, familias) {
    const filas = Object.entries(modelo.dosis).map(([biologico, variables]) => ({ biologico, anio, variables }));
    Object.keys(familias).forEach((fam) => {
      if (!(fam in modelo.madres)) return;
      const deDosis = (familias[fam].doses || []).filter((d) => !(modelo.noReflejan || []).includes(d)).flatMap((d) => modelo.dosis[d] || []);
      filas.push({ biologico: `MOTHER_${fam}`, anio, variables: [...new Set([...deDosis, ...(modelo.madres[fam] || [])])] });
    });
    return filas;
  }

  const destinosDe = (m, k) => [
    ...Object.keys(m.dosis).filter((d) => m.dosis[d].includes(k)),
    ...Object.keys(m.madres).filter((f) => m.madres[f].includes(k)).map((f) => `MOTHER_${f}`),
    ...(m.excluidas.includes(k) ? ['EXCLUIR'] : []),
  ];

  const asignadas = (m) => new Set([...Object.values(m.dosis).flat(), ...Object.values(m.madres).flat(), ...m.excluidas]);

  function quitarClave(m, k, destino) {
    const sin = (a) => a.filter((x) => x !== k);
    if (destino) {
      if (destino === 'EXCLUIR') m.excluidas = sin(m.excluidas);
      else if (destino.startsWith('MOTHER_')) m.madres[destino.slice(7)] = sin(m.madres[destino.slice(7)] || []);
      else m.dosis[destino] = sin(m.dosis[destino] || []);
      return;
    }
    Object.keys(m.dosis).forEach((d) => { m.dosis[d] = sin(m.dosis[d]); });
    Object.keys(m.madres).forEach((f) => { m.madres[f] = sin(m.madres[f]); });
    m.excluidas = sin(m.excluidas);
  }

  function asignarClave(m, k, destino) {
    if (destino === 'EXCLUIR') { quitarClave(m, k); m.excluidas.push(k); return; }
    m.excluidas = m.excluidas.filter((x) => x !== k);
    const mapa = destino.startsWith('MOTHER_') ? m.madres : m.dosis;
    const id = destino.startsWith('MOTHER_') ? destino.slice(7) : destino;
    mapa[id] = mapa[id] || [];
    if (!mapa[id].includes(k)) mapa[id].push(k);
  }

  // La Neumocócica 20v (C2 / C3) cuenta en Neumo 2 y Neumo Ref del numerador federal (confirmado 2026-12-20); C1/C2/C3 se conservan para el detalle.
  const PARES_20V = [['Neumo_C2', 'Neumo_2'], ['Neumo_C3', 'Neumo_Ref']];
  function alinear20v(m) {
    PARES_20V.forEach(([c, destino]) => {
      const claves = m.dosis[c] || [];
      if (!claves.length) return;
      const id = Object.keys(m.dosis).find((d) => d.toUpperCase() === destino.toUpperCase()) || destino;
      m.dosis[id] = [...new Set([...(m.dosis[id] || []), ...claves])];
    });
    return m;
  }

  // Borrador del año nuevo: se copia el anterior, salen las claves que ya no vienen y se proponen las renombradas.
  function armarBorrador(base, catalogoBase, catalogoNuevo) {
    const modelo = copia(base);
    const antes = new Map(catalogoBase.map((e) => [e.clave, e]));
    const ahora = new Map(catalogoNuevo.map((e) => [e.clave, e]));
    const porFirma = new Map(catalogoBase.filter((e) => !ahora.has(e.clave)).map((e) => [firma(e), e.clave]));
    const propuestas = {};
    catalogoNuevo.forEach((e) => {
      if (e.grupo !== 'total' || antes.has(e.clave) || asignadas(base).has(e.clave)) return;
      const vieja = porFirma.get(firma(e));
      if (!vieja) return;
      const destinos = destinosDe(base, vieja);
      if (!destinos.length) return;
      destinos.forEach((d) => asignarClave(modelo, e.clave, d));
      propuestas[e.clave] = vieja;
    });
    [...asignadas(base)].forEach((k) => { if (antes.has(k) && !ahora.has(k)) quitarClave(modelo, k); });
    alinear20v(modelo);
    return { modelo, propuestas };
  }

  function comparar(base, catalogoBase, catalogoNuevo, modelo) {
    const antes = new Map(catalogoBase.map((e) => [e.clave, e]));
    const ahora = new Map(catalogoNuevo.map((e) => [e.clave, e]));
    const usadas = asignadas(modelo);
    const deAntes = [...asignadas(base)];
    return {
      sinAsignar: catalogoNuevo.filter((e) => e.grupo === 'total' && !usadas.has(e.clave)),
      nuevas: catalogoNuevo.filter((e) => !antes.has(e.clave)),
      desaparecidas: deAntes.filter((k) => antes.has(k) && !ahora.has(k)).map((k) => ({ ...antes.get(k), destinos: destinosDe(base, k) })),
      cambiadas: catalogoNuevo.filter((e) => antes.has(e.clave) && firma(antes.get(e.clave)) !== firma(e)),
      conservadas: deAntes.filter((k) => !antes.has(k) && !ahora.has(k)),
      vacias: Object.keys(base.dosis).filter((d) => base.dosis[d].length && !(modelo.dosis[d] || []).length),
      excluidas: modelo.excluidas.map((k) => ahora.get(k) || antes.get(k) || { clave: k, bio: '', detalle: '' }),
    };
  }

  const API = { alinear20v, leerCatalogo, modeloDeFilas, filasDeModelo, armarBorrador, comparar, asignarClave, quitarClave, destinosDe };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  window.SisAnioNuevo = API;

  // ── Pantalla ────────────────────────────────────────────────────────────────
  const NOMBRES = {
    BCG: 'BCG', HepB_0_7: 'Hepatitis B recién nacido', Hexa_1: 'Hexavalente 1a', Hexa_2: 'Hexavalente 2a', Hexa_3: 'Hexavalente 3a',
    Hexa_Ref: 'Hexavalente refuerzo', ROTA_1: 'Rotavirus 1a', Rota_2: 'Rotavirus 2a', Neumo_1: 'Neumo 13 · 1a', Neumo_2: 'Neumo 13 · 2a', Neumo_Ref: 'Neumo 13 refuerzo',
    Neumo_C1: 'Neumo 20 · 1a', Neumo_C2: 'Neumo 20 · 2a', Neumo_C3: 'Neumo 20 · 3a', SRP_1: 'SRP 1a', SRP_2: 'SRP 2a', DPT_4: 'DPT 4 años',
    VARICELA: 'Varicela', HEPATITIS_A: 'Hepatitis A', ADOL_HB: 'Hepatitis B adolescentes', ADOL_SR: 'SR', ADOL_VPH: 'VPH', ADOL_TD: 'Td adolescentes',
    ADOL_TDPA: 'Tdpa adolescentes', AM_NEUMO13: 'Neumo 13 adultos', AM_NEUMO20: 'Neumo 20 adultos', AM_TD: 'Td adultos', EMB_TDPA: 'Tdpa embarazadas',
    EMB_VSR: 'VSR embarazadas', INFLUENZA: 'Influenza', COVID: 'COVID-19',
  };
  const TABLA = 'sis_mapeo_borrador';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aviso = (m, ok) => window.showToast && window.showToast(m, ok, ok ? 'good' : 'bad');
  const familias = () => window.SIS_BIO_FAMILY_MAP || {};
  const nombreDestino = (d) => d === 'EXCLUIR' ? 'No contar'
    : d.startsWith('MOTHER_') ? `Solo total de ${familias()[d.slice(7)]?.label || d.slice(7)}` : (NOMBRES[d] || d);

  let E = null; // { anio, anios, datos:{archivo,anioBase,catalogo,base,catalogoBase,modelo,propuestas}, publicado }
  const raiz = () => document.getElementById('sisAnioNuevo');

  async function filasDelAnio(anio) {
    const { data, error } = await window.supabase.from('sis_variables_mapeo').select('biologico,anio,variables').eq('anio', anio);
    if (error) throw error;
    return data || [];
  }

  // Catálogo del año base: el que se publicó desde aquí o, para 2026, el archivo que viene con la página
  async function catalogoDe(anio) {
    const { data } = await window.supabase.from(TABLA).select('datos').eq('anio', anio);
    const guardado = data?.[0]?.datos?.catalogo;
    if (guardado?.length) return { catalogo: guardado, excluidas: data[0].datos.modelo?.excluidas || [] };
    const r = await fetch(`catalogos/ceh_${anio}.json`);
    if (!r.ok) return { catalogo: [], excluidas: [] };
    const j = await r.json();
    return { catalogo: j.claves || [], excluidas: j.excluidas || [] };
  }

  async function cargarBorrador(anio) {
    const { data, error } = await window.supabase.from(TABLA).select('datos,publicado_en,actualizado_en').eq('anio', anio);
    if (error) throw error;
    E.datos = data?.[0]?.datos?.modelo ? data[0].datos : null;
    E.publicado = data?.[0]?.publicado_en || null;
  }

  async function guardarBorrador(extra) {
    const { error } = await window.supabase.from(TABLA)
      .upsert([{ anio: E.anio, datos: E.datos, actualizado_en: new Date().toISOString(), ...extra }], { onConflict: 'anio' });
    if (error) throw error;
  }

  window.sisAnioNuevoAbrir = async function () {
    const caja = raiz();
    if (!caja) return;
    if (!caja.hidden) { caja.hidden = true; return; }
    try {
      const { data, error } = await window.supabase.from('sis_variables_mapeo').select('anio');
      if (error) throw error;
      const anios = [...new Set((data || []).map((r) => r.anio))].sort();
      E = { anios, anio: (anios[anios.length - 1] || new Date().getFullYear()) + 1, datos: null };
      await cargarBorrador(E.anio);
      caja.hidden = false;
      pintar();
    } catch (e) {
      console.error('[sis_anio_nuevo]', e);
      aviso('No se pudo abrir el asistente: ' + e.message, false);
    }
  };

  async function rejillaDeArchivo(archivo) {
    if (!window.XLSX && typeof ensureLibsLoaded === 'function') await ensureLibsLoaded('xlsx');
    const wb = window.XLSX.read(await archivo.arrayBuffer(), { type: 'array' });
    return wb.SheetNames.map((n) => {
      const hoja = wb.Sheets[n];
      if (!hoja['!ref']) return [];
      const rango = window.XLSX.utils.decode_range(hoja['!ref']);
      rango.s = { r: 0, c: 0 };
      const rejilla = window.XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '', range: rango, blankrows: true });
      (hoja['!merges'] || []).forEach(({ s, e }) => {
        for (let r = s.r; r <= e.r; r++) for (let c = s.c; c <= e.c; c++) if (rejilla[r] && rejilla[s.r]) rejilla[r][c] = rejilla[s.r][s.c];
      });
      return rejilla;
    });
  }

  window.sisAnioNuevoArchivo = async function (archivos) {
    const archivo = archivos && archivos[0];
    if (!archivo || !E) return;
    try {
      const catalogo = (await rejillaDeArchivo(archivo)).flatMap(leerCatalogo);
      if (!catalogo.length) return aviso('No encontré columnas «Clave» en ese archivo. ¿Es el formato CE-H?', false);
      if (E.datos && !(await window.showConfirmDialog('Reemplazar borrador', `Ya hay un borrador de ${E.anio}. ¿Armarlo de nuevo con este archivo?`))) return;
      const anteriores = E.anios.filter((a) => a < E.anio);
      const anioBase = E.anios.includes(E.anio) ? E.anio : anteriores[anteriores.length - 1];
      if (!anioBase) return aviso('No hay un año anterior publicado del cual partir.', false);
      const base = modeloDeFilas(await filasDelAnio(anioBase), familias());
      const previo = await catalogoDe(anioBase);
      const usadas = asignadas(base);
      base.excluidas = previo.excluidas.filter((k) => !usadas.has(k));
      const { modelo, propuestas } = armarBorrador(base, previo.catalogo, catalogo);
      E.datos = { archivo: archivo.name, anioBase, catalogo, catalogoBase: previo.catalogo, base, modelo, propuestas };
      await guardarBorrador();
      pintar();
      aviso(`Borrador de ${E.anio} armado con ${catalogo.length} claves. Todavía no afecta ningún cálculo.`, true);
    } catch (e) {
      console.error('[sis_anio_nuevo]', e);
      aviso('No se pudo leer el catálogo: ' + e.message, false);
    }
  };

  function opciones(actuales) {
    const dosis = Object.keys(E.datos.modelo.dosis).filter((d) => !actuales.includes(d));
    const solo = Object.keys(familias()).map((f) => `MOTHER_${f}`).filter((d) => !actuales.includes(d));
    const op = (d) => `<option value="${d}">${esc(nombreDestino(d))}</option>`;
    return `<option value="">Agregar a…</option>${actuales.includes('EXCLUIR') ? '' : op('EXCLUIR')}`
      + `<optgroup label="Dosis">${dosis.map(op).join('')}</optgroup><optgroup label="Solo en el total del biológico">${solo.map(op).join('')}</optgroup>`;
  }

  const filaClave = (e, extra) => {
    const destinos = destinosDe(E.datos.modelo, e.clave);
    return `<li class="an-fila" data-clave="${e.clave}">
      <div class="an-que"><b>${esc(e.clave)}</b><span>${esc(e.bio)}${e.detalle ? ' · ' + esc(e.detalle) : ''}</span>${extra ? `<em>${extra}</em>` : ''}</div>
      <div class="an-destinos">
        ${destinos.map((d) => `<span class="an-chip">${esc(nombreDestino(d))}<button type="button" data-quitar="${d}" aria-label="Quitar ${e.clave} de ${esc(nombreDestino(d))}">×</button></span>`).join('')}
        <select class="adm-in an-sel" aria-label="Destino de ${e.clave}">${opciones(destinos)}</select>
      </div></li>`;
  };

  const seccion = (titulo, nota, lista, abierta) => lista.length
    ? `<details class="an-sec" data-sec="${esc(titulo)}"${abierta ? ' open' : ''}><summary>${esc(titulo)} <i>${lista.length}</i></summary><p class="adm-nota">${nota}</p><ul>${lista.join('')}</ul></details>`
    : '';

  function pintar() {
    const caja = raiz();
    if (!caja || !E) return;
    const abiertas = new Map([...caja.querySelectorAll('details[data-sec]')].map((d) => [d.dataset.sec, d.open]));
    const d = E.datos;
    let cuerpo = '<p class="adm-nota">Sube el catálogo federal CE-H del año nuevo. Se arma un borrador a partir del año anterior; Influenza no viene en ese formato y se conserva igual.</p>';
    if (d) {
      const c = comparar(d.base, d.catalogoBase, d.catalogo, d.modelo);
      const propuestas = d.catalogo.filter((e) => d.propuestas?.[e.clave]);
      const desgloses = d.catalogo.filter((e) => e.grupo !== 'total').length;
      const cifras = [[c.nuevas.filter((e) => e.grupo === 'total').length, 'claves nuevas'], [c.desaparecidas.length, 'ya no vienen'],
        [c.sinAsignar.length, 'sin asignar'], [c.vacias.length, 'indicadores sin claves']];
      cuerpo = `<p class="adm-nota">${esc(d.archivo)} · comparado contra ${d.anioBase}${E.publicado ? ' · ya publicado, hay que volver a publicar si cambias algo' : ' · sin publicar'}</p>
        <div class="an-cifras">${cifras.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
        ${c.vacias.length ? `<p class="an-alerta" role="alert">Se quedarían en cero: ${c.vacias.map((x) => esc(nombreDestino(x))).join(', ')}.</p>` : ''}
        ${seccion('Sin asignar', 'Nadie las cuenta todavía. Asígnalas o márcalas «No contar».', c.sinAsignar.map((e) => filaClave(e)), true)}
        ${seccion('Propuestas por descripción', 'Misma vacuna y edad que una clave del año anterior. Revísalas.', propuestas.map((e) => filaClave(e, `antes ${d.propuestas[e.clave]}`)), true)}
        ${seccion('Cambiaron de descripción', 'La clave sigue, pero ahora dice otra cosa.', c.cambiadas.filter((e) => e.grupo === 'total').map((e) => filaClave(e)), true)}
        ${seccion('Ya no vienen', 'Salieron del borrador.', c.desaparecidas.map((e) => `<li class="an-fila"><div class="an-que"><b>${e.clave}</b><span>${esc(e.bio)} · ${esc(e.detalle)}</span></div><div class="an-destinos">${e.destinos.map((x) => `<span class="an-chip">${esc(nombreDestino(x))}</span>`).join('')}</div></li>`))}
        ${seccion('No contar', 'Excluidas a propósito.', c.excluidas.map((e) => filaClave(e)))}
        <p class="adm-nota">${desgloses} claves de Afromexicanos, Indígenas y Migrantes son desglose del total: se ven en el catálogo y no se suman.
        ${c.conservadas.length ? `${c.conservadas.length} claves que no están en este formato se conservan igual.` : ''}</p>`;
    }
    caja.innerHTML = `
      <div class="adm-barra">
        <label class="an-anio">Año nuevo <input type="number" class="adm-in" id="anAnio" min="2026" max="2040" value="${E.anio}"></label>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" class="adm-btn sec" id="anSubir"><span class="material-symbols-rounded" aria-hidden="true">upload_file</span> Subir catálogo CE-H</button>
          <input type="file" id="anArchivo" accept=".xlsx,.xls" hidden>
          ${d ? '<button type="button" class="adm-btn pri" id="anPublicar"><span class="material-symbols-rounded" aria-hidden="true">task_alt</span> Publicar</button>' : ''}
        </div>
      </div>${cuerpo}`;
    caja.querySelectorAll('details[data-sec]').forEach((x) => { if (abiertas.has(x.dataset.sec)) x.open = abiertas.get(x.dataset.sec); });
  }

  async function publicar() {
    const filas = filasDeModelo(E.datos.modelo, E.anio, familias());
    const pendientes = comparar(E.datos.base, E.datos.catalogoBase, E.datos.catalogo, E.datos.modelo).sinAsignar.length;
    const ok = await window.showConfirmDialog(`Publicar mapeo ${E.anio}`,
      `Los indicadores de ${E.anio} se calcularán con este mapeo.${pendientes ? ` Quedan ${pendientes} claves sin asignar, que no contarán.` : ''}`);
    if (!ok) return;
    const { error } = await window.supabase.from('sis_variables_mapeo').upsert(filas, { onConflict: 'biologico,anio' });
    if (error) throw error;
    // Una fila repetida que quedara atrás seguiría sumando las claves que se acaban de quitar
    const nuevas = new Set(filas.map((f) => f.biologico));
    const mayus = new Set(filas.map((f) => f.biologico.toUpperCase()));
    const sobran = (await filasDelAnio(E.anio)).map((f) => f.biologico).filter((b) => !nuevas.has(b) && mayus.has(b.toUpperCase()));
    if (sobran.length) {
      const borrado = await window.supabase.from('sis_variables_mapeo').delete().eq('anio', E.anio).in('biologico', sobran);
      if (borrado.error) throw borrado.error;
    }
    E.publicado = new Date().toISOString();
    await guardarBorrador({ publicado_en: E.publicado });
    if (!E.anios.includes(E.anio)) E.anios = [...E.anios, E.anio].sort();
    pintar();
    if (typeof window.switchSisMappingYear === 'function') await window.switchSisMappingYear(E.anio);
    aviso(`Mapeo ${E.anio} publicado.`, true);
  }

  const intentar = async (fn) => {
    try { await fn(); } catch (e) { console.error('[sis_anio_nuevo]', e); aviso('No se pudo guardar: ' + e.message, false); }
  };

  document.addEventListener('click', (ev) => {
    const caja = raiz();
    if (!caja || !caja.contains(ev.target)) return;
    const boton = ev.target.closest('button');
    if (!boton) return;
    if (boton.id === 'anSubir') return document.getElementById('anArchivo').click();
    if (boton.id === 'anPublicar') return intentar(publicar);
    if (boton.dataset.quitar) {
      quitarClave(E.datos.modelo, boton.closest('[data-clave]').dataset.clave, boton.dataset.quitar);
      pintar();
      intentar(() => guardarBorrador());
    }
  });
  document.addEventListener('change', (ev) => {
    const caja = raiz();
    if (!caja || !caja.contains(ev.target)) return;
    const t = ev.target;
    if (t.id === 'anArchivo') return window.sisAnioNuevoArchivo(t.files);
    if (t.id === 'anAnio') {
      const anio = parseInt(t.value, 10);
      if (anio >= 2026 && anio <= 2040) intentar(async () => { E.anio = anio; await cargarBorrador(anio); pintar(); });
      return;
    }
    if (t.classList.contains('an-sel') && t.value) {
      asignarClave(E.datos.modelo, t.closest('[data-clave]').dataset.clave, t.value);
      pintar();
      intentar(() => guardarBorrador());
    }
  });
})();
