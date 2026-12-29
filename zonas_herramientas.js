/**
 * zonas_herramientas.js — herramientas extra del mapa de Zonas (zonas.html).
 *
 * Se carga después de zonas_mapa.js y comparte su ámbito (map, st, U, cols, items, compute, elegir…).
 * zonas_mapa.js solo llama a ZonasHerr.alPintar() al final de paint(); aquí vive todo lo demás:
 *   · barra del mapa: Buscar lugar o coordenadas · Capas (calles/satélite, anillos, zona más cercana, AGEB por viviendas)
 *     · Medir distancia · Mi ubicación · Pantalla completa
 *   · ficha de la colonia elegida (superficie, distancia a la unidad, manzanas, viviendas, niños)
 *   · «Revisión de tu trabajo»: encimadas, lejanas, vacías, enormes o diminutas
 *   · importar un contorno desde GeoJSON o KML (para quien ya lo tiene dibujado en otro programa)
 * Todo lo que modifica datos respeta RO (perfil de consulta): ahí solo se ve y se mide.
 */
(function () {
  'use strict';

  const ICO = (n) => `<span class="material-symbols-rounded" aria-hidden="true">${n}</span>`;
  const M_LAT = 110540;
  const mLng = (lat) => 111320 * Math.cos(lat * Math.PI / 180);
  const fmtDist = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`);
  const fmtArea = (m2) => (m2 < 10000 ? `${Math.round(m2).toLocaleString('es-MX')} m²` : `${(m2 / 10000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} ha`);

  // ---------- geometría en metros (los contornos son [lat, lng])
  function distM(a, b) {
    const R = 6371008.8, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function areaM2(ring) {
    if (!ring || ring.length < 3) return 0;
    const kx = mLng(ring[0][0]); let s = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][1] * kx) * (ring[i][0] * M_LAT) - (ring[i][1] * kx) * (ring[j][0] * M_LAT);
    return Math.abs(s / 2);
  }
  const centro = (ring) => [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  function enAnillo(lat, lng, r) {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i], b = r[j];
      if (((a[1] > lng) !== (b[1] > lng)) && (lat < (b[0] - a[0]) * (lng - a[1]) / (b[1] - a[1]) + a[0])) c = !c;
    }
    return c;
  }
  const enAlguno = (lat, lng, rs) => rs.some((r) => enAnillo(lat, lng, r));
  // Douglas-Peucker en metros, para no guardar contornos importados con miles de puntos
  function simplificar(ring, tolM) {
    if (ring.length < 5) return ring;
    const kx = mLng(ring[0][0]);
    const P = ring.map((p) => [p[1] * kx, p[0] * M_LAT]);
    const keep = new Array(P.length).fill(false); keep[0] = keep[P.length - 1] = true;
    const pila = [[0, P.length - 1]];
    while (pila.length) {
      const [a, b] = pila.pop(); let dm = 0, im = -1;
      const [ax, ay] = P[a], [bx, by] = P[b], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      for (let i = a + 1; i < b; i++) {
        const t = Math.max(0, Math.min(1, ((P[i][0] - ax) * dx + (P[i][1] - ay) * dy) / L));
        const d = Math.hypot(P[i][0] - (ax + t * dx), P[i][1] - (ay + t * dy));
        if (d > dm) { dm = d; im = i; }
      }
      if (dm > tolM && im > 0) { keep[im] = true; pila.push([a, im], [im, b]); }
    }
    return ring.filter((_, i) => keep[i]);
  }
  // Recorta un polígono convexo con el semiplano «más cerca de u que de o» (celda de Voronoi)
  function recortar(poly, u, o) {
    const nx = o[0] - u[0], ny = o[1] - u[1], c = (o[0] * o[0] + o[1] * o[1] - u[0] * u[0] - u[1] * u[1]) / 2;
    const dentro = (p) => p[0] * nx + p[1] * ny <= c;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = dentro(a), db = dentro(b);
      if (da) out.push(a);
      if (da !== db) { const fa = a[0] * nx + a[1] * ny - c, fb = b[0] * nx + b[1] * ny - c, t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
    return out;
  }

  // ---------- estado de las herramientas
  const H = { listo: false, capas: null, popCapas: false, busca: false, medir: false, medidas: [], sat: false, anillos: false, vor: false, agebViv: false, escuelas: false, esc: null, escCarga: null, vec: false,
    lyEsc: null, lyVec: null,
    lyAnillos: null, lyVor: null, lyMedir: null, lyBusca: null, lyYo: null, sat_ly: null, claveRev: '' };
  const $q = (s, r) => (r || document).querySelector(s);

  // ---------- construcción de la barra y los paneles
  function montar() {
    const wrap = $q('.mapwrap'); if (!wrap || H.listo) return; H.listo = true;
    wrap.insertAdjacentHTML('beforeend', `
      <div class="herr" id="herr" role="toolbar" aria-label="Herramientas del mapa" aria-orientation="vertical">
        <button type="button" class="hb" data-h="buscar" aria-label="Buscar un lugar o coordenadas" aria-expanded="false" title="Buscar un lugar">${ICO('search')}</button>
        <button type="button" class="hb" data-h="capas" aria-label="Más capas: zona más cercana y AGEB por viviendas" aria-expanded="false" title="Más capas">${ICO('layers')}</button>
        <button type="button" class="hb" data-h="medir" aria-label="Medir distancia" aria-pressed="false" title="Medir distancia">${ICO('straighten')}</button>
        <button type="button" class="hb" data-h="yo" aria-label="Ir a mi ubicación" title="Mi ubicación">${ICO('my_location')}</button>
        <button type="button" class="hb" data-h="pantalla" aria-label="Mapa en pantalla completa" aria-pressed="false" title="Pantalla completa">${ICO('fullscreen')}</button>
      </div>
      <form class="busca" id="busca" hidden role="search" aria-label="Buscar en el mapa">
        <div class="fila-b">
          <input type="search" id="buscaQ" placeholder="Calle, colonia o coordenadas (20.59, -100.39)" aria-label="Lugar o coordenadas" autocomplete="off" maxlength="120">
          <button type="submit" class="btn mini" id="buscaGo">Buscar</button>
          <button type="button" class="hb chico" data-h="buscarX" aria-label="Cerrar la búsqueda">${ICO('close')}</button>
        </div>
        <div class="res" id="buscaRes" role="listbox" aria-label="Resultados" hidden></div>
        <p class="nota-b" id="buscaNota">Busca en OpenStreetMap. Si no encuentras la colonia, busca una calle de ella.</p>
      </form>
      <div class="pop-capas" id="popCapas" hidden role="group" aria-label="Más capas del mapa">
        <p class="et">Más capas</p>
        <label><input type="checkbox" id="hVor"><span>Zona más cercana a tu unidad <small>Solo referencia: no es el límite oficial</small></span></label>
        <label><input type="checkbox" id="hAgeb"><span>Colorear AGEB por viviendas <small>Zonas del censo de INEGI</small></span></label>
        <div class="escala" id="escalaAgeb" hidden><span>pocas</span><i></i><i></i><i></i><i></i><i></i><span>muchas viviendas</span></div>
      </div>
      <div class="leyenda-esc" id="leyEsc" hidden role="status" aria-live="polite"></div>
      <div class="medida" id="medida" hidden role="status" aria-live="polite">
        <b id="medidaTxt">Toca el mapa para empezar a medir</b>
        <button type="button" class="hb chico" data-h="medirUndo" aria-label="Quitar el último punto">${ICO('undo')}</button>
        <button type="button" class="hb chico" data-h="medirX" aria-label="Terminar de medir">${ICO('close')}</button>
      </div>`);
    L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map);
    H.lyMedir = L.featureGroup().addTo(map); H.lyBusca = L.layerGroup().addTo(map); H.lyYo = L.layerGroup().addTo(map);
    H.lyAnillos = L.layerGroup(); H.lyVor = L.layerGroup(); H.lyEsc = L.layerGroup(); H.lyVec = L.layerGroup();
    // Las escuelas van en su propio plano, encima de las colonias, y en SVG: un canvas encima taparía los clics de las colonias,
    // en cambio el SVG solo recibe el clic donde hay un punto y deja pasar el resto
    map.createPane('paneEsc').style.zIndex = 450; H.rendEsc = L.svg({ pane: 'paneEsc', padding: .3 });
    H.satLy = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics' });
    map.on('click', alClickMapa);
    map.on('popupopen', (ev) => { ligarAjuste(ev.popup.getElement()); if (st.pend || st.edit || H.medir) { map.closePopup(); return; } $q('.mapwrap').classList.add('hay-popup'); });
    map.on('popupclose', () => $q('.mapwrap').classList.remove('hay-popup'));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($q('.mapcard').classList.contains('pant')) pantalla(false);
      else if (H.medir) medir(false);
      else if (H.busca) buscar(false);
      else if (H.popCapas) capas(false);
    });
    document.addEventListener('click', (e) => { if (H.popCapas && !e.target.closest('#popCapas,[data-h="capas"]')) capas(false); });
    $q('#herr').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) accion(b.dataset.h); });
    $q('#busca').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) accion(b.dataset.h); });
    $q('#medida').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) accion(b.dataset.h); });
    $q('#busca').addEventListener('submit', (e) => { e.preventDefault(); lanzarBusqueda(); });
    $q('.mapwrap').insertAdjacentElement('afterend', $q('#leyEsc'));   // la leyenda de escuelas va debajo del mapa, no encima
    $q('#hVor').addEventListener('change', (e) => { H.vor = e.target.checked; pintarVor(); });
    $q('#capasRapidas').addEventListener('click', (e) => { const b = e.target.closest('[data-cr]'); if (b) rapida(b.dataset.cr); });
    $q('#hAgeb').addEventListener('change', (e) => { H.agebViv = e.target.checked; colorearAgeb(); });
    // Pintar sobre el mapa con el modo de medición activo no debe elegir colonias
    document.addEventListener('click', alClickFicha);
    document.addEventListener('change', alCambioArchivo);
    envolverAccion();
    anillosYVor();
  }

  function accion(h) {
    if (h === 'buscar') buscar(!H.busca);
    else if (h === 'buscarX') buscar(false);
    else if (h === 'capas') capas(!H.popCapas);
    else if (h === 'medir') medir(!H.medir);
    else if (h === 'medirX') medir(false);
    else if (h === 'medirUndo') { H.medidas.pop(); pintarMedida(); }
    else if (h === 'yo') miUbicacion();
    else if (h === 'pantalla') pantalla(!$q('.mapcard').classList.contains('pant'));
  }
  const marcar = (h, on, attr) => { const b = $q(`[data-h="${h}"]`); if (b) b.setAttribute(attr || 'aria-pressed', String(!!on)); if (b) b.classList.toggle('on', !!on); };

  // ---------- capas
  function capas(on) {
    H.popCapas = on; $q('#popCapas').hidden = !on; marcar('capas', on, 'aria-expanded');
    if (on) { buscar(false); }
  }
  function fondo(sat) {
    H.sat = sat;
    if (sat) { if (!map.hasLayer(H.satLy)) H.satLy.addTo(map); } else if (map.hasLayer(H.satLy)) map.removeLayer(H.satLy);
    $q('.mapwrap').classList.toggle('sat', sat); chips();
    window.__zSat = sat; if (typeof paint === 'function') paint(true);   // redibuja los contornos con colores que se vean sobre la imagen
  }
  const unidadActual = () => { const u = U(); return u ? [u.lat, u.lon] : null; };
  function pintarAnillos() {
    H.lyAnillos.clearLayers();
    const c = unidadActual(); if (!H.anillos || !c) { if (map.hasLayer(H.lyAnillos)) map.removeLayer(H.lyAnillos); return; }
    [500, 1000, 2000, 5000].forEach((r) => {
      L.circle(c, { radius: r, color: DARK ? '#7dd3fc' : '#0369a1', weight: 1.5, dashArray: '2 6', fill: false, interactive: false }).addTo(H.lyAnillos);
      L.marker([c[0] + r / M_LAT, c[1]], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'anillo-et', html: `<span>${fmtDist(r)}</span>`, iconSize: [0, 0] }) }).addTo(H.lyAnillos);
    });
    if (!map.hasLayer(H.lyAnillos)) H.lyAnillos.addTo(map);
  }
  // Celda de «lo más cercano a esta unidad»: la caja de ~33 km recortada con la mediatriz de cada unidad próxima
  function celdaDe(u) {
    const k = Math.cos(u.lat * Math.PI / 180), P = (lat, lng) => [lng * k, lat], B = 0.3;   // plano en grados con la longitud escalada
    const U0 = P(u.lat, u.lon);
    let poly = [[U0[0] - B * k, U0[1] - B], [U0[0] + B * k, U0[1] - B], [U0[0] + B * k, U0[1] + B], [U0[0] - B * k, U0[1] + B]];
    D.unidades.filter((o) => !o.mov && o.clues !== u.clues && Math.abs(o.lat - u.lat) < 2 * B && Math.abs(o.lon - u.lon) < 2 * B)
      .sort((x, y) => distM([u.lat, u.lon], [x.lat, x.lon]) - distM([u.lat, u.lon], [y.lat, y.lon]))
      .forEach((o) => { if (poly.length > 2) poly = recortar(poly, U0, P(o.lat, o.lon)); });
    return poly.length < 3 ? null : poly.map((p) => [p[1], p[0] / k]);
  }
  function pintarVor() {
    H.lyVor.clearLayers();
    const u = U(); if (!H.vor || !u) { if (map.hasLayer(H.lyVor)) map.removeLayer(H.lyVor); return; }
    const ring = celdaDe(u); if (!ring) return;
    L.polygon(ring, { color: DARK ? '#cbd5e1' : '#475569', weight: 2, dashArray: '10 6', fillColor: '#64748b', fillOpacity: .07, interactive: true })
      .bindTooltip('Referencia: puntos que quedan más cerca de esta unidad que de otra. No es el límite oficial.', { sticky: true }).addTo(H.lyVor);
    if (!map.hasLayer(H.lyVor)) H.lyVor.addTo(map);
    H.lyVor.eachLayer((l) => l.bringToBack && l.bringToBack());
  }
  // Centros de salud vecinos (hasta 12 a ≤ 7 km) con su nombre y el límite aproximado entre unidades
  function pintarVecinos() {
    H.lyVec.clearLayers();
    const u = U(); if (!H.vec || !u) { if (map.hasLayer(H.lyVec)) map.removeLayer(H.lyVec); return; }
    const cerca = D.unidades.filter((o) => !o.mov && o.clues !== u.clues).map((o) => ({ o, m: distM([u.lat, u.lon], [o.lat, o.lon]) }))
      .filter((a) => a.m <= 7000).sort((a, b) => a.m - b.m).slice(0, 12);
    [u, ...cerca.map((a) => a.o)].forEach((o) => {
      const ring = celdaDe(o); if (!ring) return;
      L.polygon(ring, { color: o === u ? (DARK ? '#7dd3fc' : '#0369a1') : (DARK ? '#5eead4' : '#0f766e'), weight: o === u ? 2.5 : 1.5, dashArray: o === u ? null : '6 5', fill: false, interactive: false }).addTo(H.lyVec);
    });
    cerca.forEach(({ o, m }) => {
      L.marker([o.lat, o.lon], { icon: icoCentro('vec'), bubblingMouseEvents: true, keyboard: false })
        .bindTooltip(`<b>${esc(o.unidad)}</b>`, { permanent: true, direction: 'right', offset: [14, 0], className: 'et-vec' })
        .bindPopup(`<b>${esc(o.unidad)}</b><br>${esc(o.mun || '')} · ${esc(o.clues)}<br>A ${fmtDist(m)} de tu unidad<br><small>Los límites entre unidades son una referencia, no el límite oficial.</small>`).addTo(H.lyVec);
    });
    if (!map.hasLayer(H.lyVec)) H.lyVec.addTo(map);
    if (cerca.length) { const b = L.latLngBounds([[u.lat, u.lon]]); cerca.slice(0, 6).forEach((a) => b.extend([a.o.lat, a.o.lon])); map.fitBounds(b.pad(.25), Object.assign({ maxZoom: 15 }, window.ZPAD ? window.ZPAD() : {})); }
  }
  // Botones sobre el mapa: escuelas, centros vecinos, distancias y satélite (ya no se repiten en el menú de capas)
  function chips() {
    const est = { esc: H.escuelas, vec: H.vec, ani: H.anillos, sat: H.sat };
    const cv = document.querySelector('.clave-vec'); if (cv) cv.hidden = !H.vec;
    document.querySelectorAll('#capasRapidas [data-cr]').forEach((b) => b.setAttribute('aria-pressed', String(!!est[b.dataset.cr])));
  }
  function rapida(k) {
    if (k === 'sat') { fondo(!H.sat); return; }
    if (k === 'esc') { H.escuelas = !H.escuelas; pintarEscuelas(); }
    else if (k === 'vec') { H.vec = !H.vec; pintarVecinos(); }
    else if (k === 'ani') { H.anillos = !H.anillos; pintarAnillos(); }
    chips();
  }
  // ---------- escuelas y guarderías (DENUE, archivo assets/zonas/escuelas.json generado por scripts/denue_escuelas.js)
  const COLOR_ESC = ['#f59e0b', '#16a34a', '#2563eb', '#7c3aed', '#db2777', '#0891b2', '#ef4444'];
  async function cargarEscuelas() {
    if (H.esc) return H.esc;
    if (!H.escCarga) H.escCarga = fetch('assets/zonas/escuelas.json').then((r) => { if (!r.ok) throw new Error('escuelas'); return r.json(); }).then((j) => (H.esc = j));
    try { return await H.escCarga; } catch (e) { H.escCarga = null; throw e; }
  }
  function escuelasCerca(u, r) {
    if (!H.esc || !u) return [];
    return H.esc.d.map((x) => ({ x, m: distM([u.lat, u.lon], [x[0], x[1]]) })).filter((o) => o.m <= r).sort((a, b) => a.m - b.m);
  }
  // ---------- corrección de niñas y niños por la unidad (tabla escuelas_ajustes; el servidor valida que la escuela caiga en su área)
  const NGRADOS = (x) => (x[2] === 0 ? 3 : x[2] === 1 ? 6 : x[2] === 2 ? 3 : 1);
  const normN = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().slice(0, 60);
  const escKey = (x) => x[0].toFixed(5) + ',' + x[1].toFixed(5) + '|' + x[2] + '|' + normN(x[4]);
  function enPoligono(lat, lng, rings) {
    return rings.some((r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [yi, xi] = r[i], [yj, xj] = r[j]; if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) d = !d; } return d; });
  }
  function puedeCorregir(x) {
    if (typeof RO === 'undefined' || RO || !ME || !st.clues || !db) return false;
    if (ME.rol === 'ADMIN' || ME.rol === 'JURISDICCIONAL') return true;
    const cols = store[st.clues] || [];
    return !cols.length || cols.some((c) => enPoligono(x[0], x[1], ringsOf(c)));   // sin colonias delimitadas: las que ve; con colonias: solo las de adentro (igual que el servidor)
  }
  function aplicarAjustes() {
    if (!H.esc) return;
    H.escPorKey = new Map();
    H.esc.d.forEach((x) => {
      if (!x._sep) x._sep = [x[10], x[11], x[12], x[13], x[14]];
      else { x[10] = x._sep[0]; x[11] = x._sep[1]; x[12] = x._sep[2]; x[13] = x._sep[3]; x[14] = x._sep[4]; }
      x._aj = null;
      const k = escKey(x); H.escPorKey.set(k, x);
      const a = H.ajustes && H.ajustes.get(k);
      if (!a || a.ciclo !== H.esc.alumnos_ciclo || !Array.isArray(a.grados) || a.grados.length !== NGRADOS(x)) return;
      const hh = a.grados.reduce((t, g) => t + g[0], 0), mm = a.grados.reduce((t, g) => t + g[1], 0);
      x[10] = hh + mm; x[11] = 'unidad'; x[12] = hh; x[13] = mm; x[14] = x[2] <= 2 && a.grados.length > 1 ? a.grados : undefined; x._aj = a;
    });
  }
  async function cargarAjustes(clues) {
    if (!clues || typeof db === 'undefined' || !db) { H.ajustes = new Map(); aplicarAjustes(); return; }
    if (H.ajClues === clues && H.ajustes) { return; }
    let filas = [];
    try {
      const r = await db.from('escuelas_ajustes').select('clave,ciclo,grados,updated_by,updated_at').eq('clues', clues).limit(5000);
      if (r.error) throw r.error; filas = r.data || [];
    } catch (e) { console.warn('zonas: correcciones de escuelas', e); }
    H.ajClues = clues; H.ajustes = new Map(filas.map((f) => [f.clave, f])); aplicarAjustes();
  }
  const fechaCorta = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', ''); };
  function bloqueAjuste(x) {
    const sep = x._sep, a = x._aj;
    let t = '';
    if (a) {
      const s = sep && sep[0] != null ? ' El dato de la SEP era ' + nf(sep[0]) + (sep[2] != null ? ' (' + nf(sep[3]) + ' niñas, ' + nf(sep[2]) + ' niños)' : '') + '.' : '';
      t += '<p class="pe-aj"><b>Corregido por la unidad</b> · ' + esc(a.updated_by || '') + (a.updated_at ? ' · ' + esc(fechaCorta(a.updated_at)) : '') + '.' + esc(s) + '</p>';
    }
    if (puedeCorregir(x)) t += '<div class="pe-edit-box"><button type="button" class="btn sec mini" data-esc-edit>' + (a ? 'Volver a corregir niñas y niños' : 'Corregir niñas y niños') + '</button></div>';
    return t;
  }
  function formAjuste(x) {
    const n = NGRADOS(x), g = x[14] && x[14].length === n ? x[14] : (n === 1 && x[12] != null ? [[x[12], x[13]]] : null);
    const val = (k, s) => (g && g[k] ? g[k][s] : '');
    let f = '<form class="pe-form" novalidate><p class="pe-fh">Escribe niñas y niños de cada ' + (n === 1 ? 'escuela' : 'grado') + '; el total se calcula solo.</p><div class="pe-grados"><div class="pg-r pg-h"><span></span><span>Niñas</span><span>Niños</span></div>';
    for (let k = 0; k < n; k++) f += '<div class="pg-r"><span>' + (n === 1 ? 'Total' : (k + 1) + '.º') + '</span><input inputmode="numeric" maxlength="4" autocomplete="off" data-k="' + k + '" data-s="1" aria-label="Niñas' + (n === 1 ? '' : ' ' + (k + 1) + '.º') + '" value="' + val(k, 1) + '"><input inputmode="numeric" maxlength="4" autocomplete="off" data-k="' + k + '" data-s="0" aria-label="Niños' + (n === 1 ? '' : ' ' + (k + 1) + '.º') + '" value="' + val(k, 0) + '"></div>';
    f += '<div class="pg-r pg-t"><span>Total</span><span data-tm>0</span><span data-th>0</span></div></div><p class="pe-err" role="alert" hidden></p><div class="pe-bt"><button type="submit" class="btn mini">Guardar</button><button type="button" class="btn sec mini" data-esc-cancel>Cancelar</button>' + (x._aj ? '<button type="button" class="btn ghost mini" data-esc-reset>Volver al dato de la SEP</button>' : '') + '</div></form>';
    return f;
  }
  function sumarForm(form) {
    let hh = 0, mm = 0; form.querySelectorAll('input').forEach((i) => { const v = parseInt(i.value, 10) || 0; if (i.dataset.s === '0') hh += v; else mm += v; });
    form.querySelector('[data-tm]').textContent = nf(mm); form.querySelector('[data-th]').textContent = nf(hh);
  }
  async function reabrirEscuela(key) {
    await pintarEscuelas();
    H.lyEsc.eachLayer((l) => { if (l._claves && l._claves.includes(key)) { l.openPopup(); const el = document.querySelector('.leaflet-popup .pe[data-clave="' + CSS.escape(key) + '"]'); const d = el && el.closest('details'); if (d) d.open = true; } });
  }
  async function guardarAjuste(form) {
    const x = H.escPorKey.get(form.closest('.pe').dataset.clave), err = form.querySelector('.pe-err'), n = NGRADOS(x);
    const grados = Array.from({ length: n }, () => [0, 0]);
    for (const i of form.querySelectorAll('input')) {
      const t = i.value.trim(); if (t !== '' && !/^\d{1,4}$/.test(t)) { err.hidden = false; err.textContent = 'Solo números enteros (0 a 5000).'; i.focus(); return; }
      grados[+i.dataset.k][+i.dataset.s] = t === '' ? 0 : +t;
    }
    if (grados.every((g) => g[0] + g[1] === 0) && !(await window.SqDialogo.confirmar({ titulo: 'Valores en cero', mensaje: 'Todos los valores están en cero. ¿Guardar así?', aceptar: 'Guardar así', tono: 'aviso' }))) return;
    const key = escKey(x), fila = { clave: key, clues: st.clues, ciclo: H.esc.alumnos_ciclo, nombre: String(x[4] || '').slice(0, 160), tipo: x[2], lat: x[0], lng: x[1], grados, sep: x._sep && x._sep[0] != null ? { t: x._sep[0], h: x._sep[2], m: x._sep[3], g: x._sep[4] || null } : null, updated_by: (ME && ME.usuario) || null };
    form.querySelector('[type=submit]').disabled = true; estado('Guardando…');
    const r = await db.from('escuelas_ajustes').upsert(fila);
    if (r.error) { form.querySelector('[type=submit]').disabled = false; estado(''); err.hidden = false; err.textContent = 'No se pudo guardar: ' + (/row-level|permission|policy/i.test(r.error.message || '') ? 'esta escuela no está dentro de las colonias de tu unidad.' : 'revisa tu conexión.'); return; }
    H.ajustes.set(key, Object.assign({ updated_at: new Date().toISOString() }, fila)); aplicarAjustes(); estado('Corrección guardada'); await reabrirEscuela(key);
  }
  async function quitarAjuste(form) {
    const x = H.escPorKey.get(form.closest('.pe').dataset.clave), key = escKey(x);
    if (!(await window.SqDialogo.confirmar({ titulo: 'Volver al dato de la SEP', mensaje: 'Tu corrección de esta escuela se quitará (queda en la bitácora).', aceptar: 'Quitar corrección', tono: 'peligro' }))) return;
    estado('Guardando…'); const r = await db.from('escuelas_ajustes').delete().eq('clave', key);
    if (r.error) { estado(''); const e = form.querySelector('.pe-err'); e.hidden = false; e.textContent = 'No se pudo quitar. Revisa tu conexión.'; return; }
    H.ajustes.delete(key); aplicarAjustes(); estado('Se volvió al dato de la SEP'); await reabrirEscuela(key);
  }
  // update() de Leaflet vuelve a escribir el contenido original (borraría el formulario o lo desplegado): solo se reacomoda tamaño y posición
  function reacomodarPopup() { const p = map._popup; if (!p) return; p._updateLayout(); p._updatePosition(); p._adjustPan(); }
  function clicAjuste(e) {
    const t = e.target.closest && e.target.closest('[data-esc-edit],[data-esc-cancel],[data-esc-reset]'); if (!t) return;
    const pe = t.closest('.pe'); if (!pe || !H.escPorKey) return; const x = H.escPorKey.get(pe.dataset.clave); if (!x) return;
    e.stopPropagation(); e.preventDefault();
    if (t.matches('[data-esc-edit]')) {
      const box = pe.querySelector('.pe-edit-box'); const gr = pe.querySelector(':scope > .pe-grados'); if (gr) gr.hidden = true;
      box.innerHTML = formAjuste(x); sumarForm(box.querySelector('form')); const f = box.querySelector('input'); if (f) f.focus();
    } else if (t.matches('[data-esc-cancel]')) { reabrirEscuela(pe.dataset.clave); }
    else quitarAjuste(t.closest('form'));
    if (map._popup) reacomodarPopup();
  }
  function entradaAjuste(e) { const i = e.target; if (!i.matches || !i.matches('.pe-form input')) return; i.value = i.value.replace(/\D/g, '').slice(0, 4); sumarForm(i.closest('form')); }
  function envioAjuste(e) { const f = e.target; if (f.matches && f.matches('.pe-form')) { e.preventDefault(); guardarAjuste(f); } }
  // Leaflet no deja subir los clics de una ventana hasta el documento: se ligan a cada ventana al abrirse
  function ligarAjuste(el) { if (!el || el.__aj) return; el.__aj = 1; el.addEventListener('click', clicAjuste, true); /* captura: Leaflet corta la subida de los clics y cerraría la ventana */ el.addEventListener('input', entradaAjuste); el.addEventListener('submit', envioAjuste); }

  function fichaEscuela(x, m) {
    const fila = (t, v) => (v ? `<div class="pe-f"><span>${t}</span><b>${esc(v)}</b></div>` : '');
    const alta = /^\d{4}-\d{2}$/.test(x[9] || '') ? x[9].slice(5) + '/' + x[9].slice(0, 4) : '';
    return `<div class="pe" data-clave="${esc(escKey(x))}"><span class="pe-tipo" style="--c:${COLOR_ESC[x[2]]}">${H.esc.tipos[x[2]]} · ${x[3] ? 'pública' : 'privada'}</span>
      <h4>${esc(x[4] || H.esc.tipos[x[2]])}</h4>
      ${fila('Dirección', [x[6], x[5]].filter(Boolean).join(', '))}${fila('Distancia a tu unidad', fmtDist(m))}${fila('Alumnos (ciclo ' + H.esc.alumnos_ciclo + ')', x[10] != null ? nf(x[10]) : '')+(x[12] != null ? `<div class="pe-grados" role="table" aria-label="Alumnos por sexo y grado"><div class="pg-r pg-h" role="row"><span></span><span>Niñas</span><span>Niños</span></div>${(x[14] || []).map((g, k) => `<div class="pg-r" role="row"><span>${k + 1}.º</span><span>${nf(g[1])}</span><span>${nf(g[0])}</span></div>`).join('')}<div class="pg-r pg-t" role="row"><span>Total</span><span>${nf(x[13])}</span><span>${nf(x[12])}</span></div></div>` : '')}${fila('Teléfono', x[8])}${fila('En el DENUE desde', alta)}
      ${bloqueAjuste(x)}
      <p class="pe-nota">${x[10] != null ? ({ unidad: 'Alumnos corregidos por la unidad.', clave: 'Alumnos de la SEP (Formato 911), unidos por la clave de la escuela.', nombre: 'Alumnos de la SEP (Formato 911), unidos por nombre y ubicación.', cercania: 'Alumnos de la SEP (Formato 911), unidos solo por cercanía: verifícalo.' })[x[11]] : (x[2] === 6 ? 'Las guarderías no están en el Formato 911 de la SEP, por eso no hay número de alumnos.' : 'No se pudo unir con seguridad a la matrícula de la SEP.')}</p></div>`;
  }
  async function pintarEscuelas() {
    H.lyEsc.clearLayers();
    const ley = $q('#leyEsc'), u = U();
    if (!H.escuelas || !u) { if (map.hasLayer(H.lyEsc)) map.removeLayer(H.lyEsc); ley.hidden = true; return; }
    ley.hidden = false; if (!H.esc) ley.textContent = 'Cargando escuelas…';
    try { await cargarEscuelas(); } catch (e) { ley.textContent = 'No se pudieron cargar las escuelas. Revisa tu conexión.'; return; }
    await cargarAjustes(u.clues);
    if (!H.escuelas || U() !== u) return;
    H.escOff = H.escOff || new Set();
    const todas = escuelasCerca(u, 5000), cuenta = H.esc.tipos.map(() => 0);
    const alT = H.esc.tipos.map(() => 0), niñosT = H.esc.tipos.map(() => 0), niñasT = H.esc.tipos.map(() => 0);
    todas.forEach(({ x }) => { cuenta[x[2]]++; alT[x[2]] += x[10] || 0; if (x[12] != null) { niñosT[x[2]] += x[12]; niñasT[x[2]] += x[13]; } });
    const lista = todas.filter(({ x }) => !H.escOff.has(x[2]));
    // un solo punto por domicilio: si varias escuelas comparten el lugar (turnos, preescolar + primaria…), el punto lleva el número y la ventana las lista
    const grupos = new Map();
    lista.forEach((o) => { const k = o.x[0].toFixed(5) + ',' + o.x[1].toFixed(5); (grupos.get(k) || grupos.set(k, []).get(k)).push(o); });
    const popOpt = { maxWidth: 300, maxHeight: Math.max(180, map.getSize().y - (window.ZPAD ? window.ZPAD().paddingTopLeft[1] + window.ZPAD().paddingBottomRight[1] : 70) - 60), autoPanPaddingTopLeft: window.ZPAD ? window.ZPAD().paddingTopLeft : [64, 16], autoPanPaddingBottomRight: window.ZPAD ? window.ZPAD().paddingBottomRight : [76, 16] };
    const textoTip = (x) => `<b>${esc(x[4] || H.esc.tipos[x[2]])}</b><br>${H.esc.tipos[x[2]]} · ${x[3] ? 'pública' : 'privada'}${x[10] != null ? `<br><b>${nf(x[10])}</b> alumnos${x[12] != null ? ` · ${nf(x[13])} niñas · ${nf(x[12])} niños` : ''}` : ''}`;
    grupos.forEach((g) => {
      if (g.length === 1) {
        const { x, m } = g[0];
        L.circleMarker([x[0], x[1]], { radius: 6, color: '#fff', weight: 1.5, fillColor: COLOR_ESC[x[2]], fillOpacity: .95, renderer: H.rendEsc, pane: 'paneEsc' })
          .bindTooltip(textoTip(x), { direction: 'top' }).bindPopup(fichaEscuela(x, m), popOpt).addTo(H.lyEsc)._claves = [escKey(x)];
        return;
      }
      g.sort((p, q) => p.x[2] - q.x[2] || String(p.x[4]).localeCompare(String(q.x[4])));
      const x0 = g[0].x, unaClase = g.every((o) => o.x[2] === x0[2]);
      const alG = g.reduce((n, o) => n + (o.x[10] || 0), 0);
      const lis = g.map((o, k) => `<details class="pe-item"${k === 0 && 0 ? ' open' : ''}><summary><i style="background:${COLOR_ESC[o.x[2]]}"></i><span><b>${esc(o.x[4] || H.esc.tipos[o.x[2]])}</b><small>${H.esc.tipos[o.x[2]]} · ${o.x[3] ? 'pública' : 'privada'}${o.x[10] != null ? ' · ' + nf(o.x[10]) + ' alumnos' : ''}</small></span></summary>${fichaEscuela(o.x, o.m)}</details>`).join('');
      const html = `<div class="pe-grupo"><span class="pe-tipo" style="--c:${unaClase ? COLOR_ESC[x0[2]] : '#334155'}">${g.length} escuelas en este domicilio</span><p class="pe-gdir">${esc([x0[6], x0[5]].filter(Boolean).join(', '))}</p>${alG ? `<p class="pe-gal"><b>${nf(alG)}</b> alumnos en total</p>` : ''}<div class="pe-lista">${lis}</div></div>`;
      L.marker([x0[0], x0[1]], { pane: 'paneEsc', icon: L.divIcon({ className: 'esc-grupo' + (unaClase ? ' misma' : ''), html: `<span style="--c:${unaClase ? COLOR_ESC[x0[2]] : ''}">${g.length}</span>`, iconSize: [24, 24], iconAnchor: [12, 12] }), keyboard: false })
        .bindTooltip(`<b>${g.length} escuelas</b><br>${g.map((o) => esc(o.x[4] || H.esc.tipos[o.x[2]])).slice(0, 4).join('<br>')}${g.length > 4 ? '<br>…' : ''}`, { direction: 'top' })
        .bindPopup(html, popOpt).addTo(H.lyEsc)._claves = g.map((o) => escKey(o.x));
    });

    if (!map.hasLayer(H.lyEsc)) H.lyEsc.addTo(map);
    const alum = lista.reduce((n, { x }) => n + (x[10] || 0), 0), conDato = lista.filter(({ x }) => x[10] != null).length;
    ley.innerHTML = `<b>${lista.length} a 5 km</b>${conDato ? ` · ${nf(alum)} alumnos en ${conDato} con dato` : ''} · ` + H.esc.tipos.map((t, i) => (cuenta[i] ? `<button type="button" class="le-t${H.escOff.has(i) ? ' off' : ''}" data-t="${i}" aria-pressed="${!H.escOff.has(i)}" title="${H.escOff.has(i) ? 'Mostrar' : 'Ocultar'} ${t.toLowerCase()}"><i style="background:${COLOR_ESC[i]}"></i>${t} ${cuenta[i]}${alT[i] ? ` <em>${nf(alT[i])} alumnos${niñasT[i] + niñosT[i] ? ` · ${nf(niñasT[i])} niñas · ${nf(niñosT[i])} niños` : ''}</em>` : ''}</button>` : '')).join('') + (H.escOff.size ? '<button type="button" class="le-todas" data-t="todas">Mostrar todas</button>' : '') + '<small>DENUE-INEGI, ' + esc(H.esc.generado) + '</small>';
  }
  
  // al desplegar una escuela de la lista, la ventana se reacomoda para no quedar bajo la barra
  document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('pe-item') && map._popup) reacomodarPopup(); }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#leyEsc [data-t]'); if (!b) return;
    H.escOff = H.escOff || new Set();
    if (b.dataset.t === 'todas') H.escOff.clear(); else { const i = +b.dataset.t; if (H.escOff.has(i)) H.escOff.delete(i); else H.escOff.add(i); }
    map.closePopup(); pintarEscuelas();
  });
  function anillosYVor() { pintarAnillos(); pintarVor(); if (H.escuelas) pintarEscuelas(); if (H.vec) pintarVecinos(); }
  function colorearAgeb() {
    $q('#escalaAgeb').hidden = !H.agebViv;
    if (H.agebViv && !$q('#vAgeb').checked) { $q('#vAgeb').checked = true; $q('#vAgeb').dispatchEvent(new Event('change')); }
    const v = D.agebs.features.map((f) => f.properties.v).sort((a, b) => a - b), q = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
    const cortes = [q(.2), q(.4), q(.6), q(.8)], rampa = ['#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0284c7'];
    agebLayer.eachLayer((l) => {
      if (!H.agebViv) { l.setStyle({ fill: false, color: DARK ? '#94a3b8' : '#64748b', weight: 1, dashArray: '3 3' }); return; }
      const n = l.feature.properties.v, i = cortes.filter((c) => n > c).length;
      l.setStyle({ fill: true, fillColor: rampa[i], fillOpacity: .5, color: DARK ? '#cbd5e1' : '#475569', weight: 1, dashArray: null });
    });
    if (agebLayer.bringToBack) agebLayer.bringToBack();   // los contornos de las colonias deben quedar encima (y recibir los clics)
    $q('#escalaAgeb').querySelectorAll('i').forEach((el, i) => { el.style.background = rampa[i]; });
  }

  // ---------- buscar lugar o coordenadas
  function buscar(on) {
    H.busca = on; $q('#busca').hidden = !on; marcar('buscar', on, 'aria-expanded');
    if (on) { capas(false); $q('#buscaQ').focus(); } else { $q('#buscaRes').hidden = true; }
  }
  let ultimaBusqueda = 0, buscando = false;
  const COORD = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{2,3}(?:\.\d+)?)\s*$/;
  function irA(lat, lng, nombre, caja) {
    H.lyBusca.clearLayers();
    const m = L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#e11d48', fillOpacity: 1 }).addTo(H.lyBusca);
    if (nombre) m.bindTooltip(nombre, { permanent: false }).openTooltip();
    if (caja) map.fitBounds([[caja[0], caja[2]], [caja[1], caja[3]]], { maxZoom: 17 }); else map.setView([lat, lng], Math.max(map.getZoom(), 17));
  }
  async function lanzarBusqueda() {
    const q = $q('#buscaQ').value.trim(), res = $q('#buscaRes'); if (!q) return;
    const m = q.match(COORD);
    if (m) { let a = +m[1], b = +m[2]; if (Math.abs(a) > 90 || a < 0) { const t = a; a = b; b = t; }   // acepta «lng, lat» por si lo pegan al revés
      if (a < 19 || a > 22.5 || b > -99 || b < -101.5) { res.hidden = false; res.innerHTML = '<p class="vac">Esas coordenadas quedan fuera de Querétaro.</p>'; return; }
      irA(a, b, `${a.toFixed(5)}, ${b.toFixed(5)}`); res.hidden = true; return; }
    if (buscando) return;
    const espera = 1100 - (Date.now() - ultimaBusqueda);   // la política de OpenStreetMap pide como máximo 1 búsqueda por segundo
    buscando = true; $q('#buscaGo').disabled = true; res.hidden = false; res.innerHTML = '<p class="vac">Buscando…</p>';
    try {
      if (espera > 0) await new Promise((r) => setTimeout(r, espera));
      ultimaBusqueda = Date.now();
      const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=mx&accept-language=es&viewbox=-100.95,21.05,-99.75,20.15&q=' + encodeURIComponent(q + ' Querétaro');
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('http ' + r.status);
      const datos = await r.json();
      if (!datos.length) { res.innerHTML = '<p class="vac">No se encontró. Prueba con el nombre de una calle o con coordenadas.</p>'; return; }
      res.innerHTML = datos.map((d, i) => `<button type="button" role="option" data-i="${i}"><b>${esc(d.name || d.display_name.split(',')[0])}</b><small>${esc(d.display_name.split(',').slice(1, 4).join(','))}</small></button>`).join('');
      res.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const d = datos[+b.dataset.i];
        irA(+d.lat, +d.lon, d.name || d.display_name.split(',')[0], d.boundingbox && d.boundingbox.map(Number)); res.hidden = true; };
    } catch (e) { res.innerHTML = '<p class="vac">No se pudo buscar (¿sin internet?). Puedes escribir coordenadas.</p>'; }
    finally { buscando = false; $q('#buscaGo').disabled = false; }
  }

  // ---------- medir
  function medir(on) {
    H.medir = on; if (!on) H.medidas = [];
    if (on) { buscar(false); capas(false); if (typeof cancelarTrazo === 'function' && st.pend) cancelarTrazo(); }
    map.getContainer().classList.toggle('midiendo', on); map.getContainer().style.cursor = on ? 'crosshair' : '';
    marcar('medir', on); $q('#medida').hidden = !on; pintarMedida();
  }
  function alClickMapa(e) { if (!H.medir || st.pend || st.edit) return; H.medidas.push([e.latlng.lat, e.latlng.lng]); pintarMedida(); }
  function pintarMedida() {
    H.lyMedir.clearLayers(); const p = H.medidas;
    if (p.length > 1) L.polyline(p, { color: '#e11d48', weight: 3, dashArray: '8 6', interactive: false }).addTo(H.lyMedir);
    p.forEach((q) => L.circleMarker(q, { radius: 5, color: '#fff', weight: 2, fillColor: '#e11d48', fillOpacity: 1, interactive: false }).addTo(H.lyMedir));
    let tot = 0; for (let i = 1; i < p.length; i++) tot += distM(p[i - 1], p[i]);
    const t = $q('#medidaTxt'); if (!t) return;
    t.textContent = !p.length ? 'Toca el mapa para empezar a medir' : p.length === 1 ? 'Toca el siguiente punto' : `Distancia: ${fmtDist(tot)}`;
  }

  // ---------- mi ubicación
  function miUbicacion() {
    if (!navigator.geolocation) { estado('Este navegador no puede dar tu ubicación.', true); return; }
    estado('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition((p) => {
      estado(''); H.lyYo.clearLayers(); const c = [p.coords.latitude, p.coords.longitude];
      L.circle(c, { radius: Math.min(p.coords.accuracy, 500), color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: .12, interactive: false }).addTo(H.lyYo);
      L.circleMarker(c, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).bindTooltip('Estás aquí').addTo(H.lyYo);
      map.setView(c, Math.max(map.getZoom(), 16));
    }, () => estado('No se pudo obtener tu ubicación. Revisa el permiso del navegador.', true), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  // ---------- pantalla completa
  function pantalla(on) {
    const card = $q('.mapcard'); card.classList.toggle('pant', on); document.body.classList.toggle('sin-scroll', on);
    marcar('pantalla', on); const b = $q('[data-h="pantalla"] .material-symbols-rounded'); if (b) b.textContent = on ? 'fullscreen_exit' : 'fullscreen';
    $q('[data-h="pantalla"]').setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Mapa en pantalla completa');
    setTimeout(() => map.invalidateSize(), 60);
  }

  // ---------- ficha de la colonia elegida
  function ringsDe(it) {
    if (!it) return null;
    if (it.m) return ringsOf(it.m);
    if (it.k === 'bor') return it.c.d ? it.c.d.r : (it.c.o ? [it.c.o.slice(0, -1)] : null);
    return null;
  }
  function datosContorno(rs) {
    const ar = rs.reduce((a, r) => a + areaM2(r), 0), big = rs.slice().sort((a, b) => areaM2(b) - areaM2(a))[0], c = centro(big);
    const s = compute([{ id: 'x', rings: rs }]).x || { viv: 0, p02: 0, sp02: 0, n: 0 };
    const u = U();
    const escs = H.esc ? H.esc.d.filter((x) => enAlguno(x[0], x[1], rs)) : null;
    return { escs, ar, dist: u ? distM([u.lat, u.lon], c) : 0, c, viv: Math.round(s.viv), manz: s.n, p02: Math.round(s.p02), sp02: Math.round(s.sp02) };
  }
  function resumenEsc(l) {
    const c = {}; l.forEach((x) => { c[x[2]] = (c[x[2]] || 0) + 1; });
    return Object.keys(c).map((i) => `${c[i]} ${H.esc.tipos[i].toLowerCase()}`).join(', ');
  }
  function fichaHtml(it) {
    if (!H.esc && !H.escCarga) cargarEscuelas().then(() => pintarFicha()).catch(() => {});
    const rs = ringsDe(it); if (!rs) return '';
    const d = datosContorno(rs), borr = !it.m || it.k === 'rev';
    const f = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    return `<div class="ficha"><h4>Datos del contorno${borr ? ' (borrador)' : ''}</h4><dl>${f('Superficie', fmtArea(d.ar))}${f('Distancia a tu unidad', fmtDist(d.dist))}${f('Manzanas habitadas', nf(d.manz))}${f('Viviendas (censo)', nf(d.viv))}${f('Niños de 0 a 2 años (censo)', nf(d.p02))}${f('…sin seguridad social', nf(d.sp02))}${d.escs ? f('Escuelas y guarderías dentro', d.escs.length ? nf(d.escs.length) + ' <small>(' + resumenEsc(d.escs) + ')</small>' : 'ninguna registrada') : ''}</dl></div>`;
  }
  function pintarFicha() {
    const box = $q('#accion'); if (!box) return; const old = box.querySelector('.ficha,.herr-col'); if (old) box.querySelectorAll('.ficha,.herr-col').forEach((n) => n.remove());
    if (st.pend || st.edit) return;
    const I = window.__I; const it = I && itemSel(I); if (!it) return;
    let h = fichaHtml(it);
    if (!RO) h += `<div class="herr-col"><button type="button" class="btn sec mini" data-herr="importar">${ICO('upload_file')} Importar contorno (GeoJSON o KML)</button>
      <input type="file" id="archContorno" accept=".geojson,.json,.kml,application/geo+json,application/json,application/vnd.google-earth.kml+xml" hidden>
      <p class="nota">Si ya tienes el contorno de «${esc(it.nombre)}» hecho en otro programa (QGIS, Google Earth, Google My Maps), súbelo aquí y se usa en lugar de dibujarlo.</p></div>`;
    box.insertAdjacentHTML('beforeend', h);
  }
  function envolverAccion() {
    const base = window.pintarAccion; if (typeof base !== 'function' || base.__herr) return;
    const nueva = function () { const r = base.apply(this, arguments); try { pintarFicha(); } catch (e) { console.warn('zonas: ficha', e); } return r; };
    nueva.__herr = true; window.pintarAccion = nueva;
  }

  // ---------- importar contorno
  function anillosGeojson(g) {
    const fuera = []; const ext = (poly) => { if (poly && poly[0] && poly[0].length >= 4) fuera.push(poly[0].map((p) => [+p[1], +p[0]])); };
    const geom = (x) => { if (!x) return;
      if (x.type === 'Polygon') ext(x.coordinates); else if (x.type === 'MultiPolygon') x.coordinates.forEach(ext);
      else if (x.type === 'GeometryCollection') (x.geometries || []).forEach(geom); else if (x.type === 'Feature') geom(x.geometry); else if (x.type === 'FeatureCollection') (x.features || []).forEach(geom); };
    geom(g); return fuera;
  }
  function anillosKml(txt) {
    const doc = new DOMParser().parseFromString(txt, 'text/xml'); if (doc.getElementsByTagName('parsererror').length) return [];
    const out = [];
    Array.from(doc.getElementsByTagName('Polygon')).forEach((pg) => {
      const ob = pg.getElementsByTagName('outerBoundaryIs')[0], co = (ob || pg).getElementsByTagName('coordinates')[0]; if (!co) return;
      const r = co.textContent.trim().split(/\s+/).map((t) => t.split(',').map(Number)).filter((p) => p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).map((p) => [p[1], p[0]]);
      if (r.length >= 4) out.push(r);
    });
    return out;
  }
  const dentroDeQro = (r) => r.every((p) => p[0] > 19.5 && p[0] < 22.5 && p[1] > -101.5 && p[1] < -99);
  async function importarArchivo(file) {
    const it = itemSel(items()); if (!it || RO) return;
    if (file.size > 3e6) { estado('El archivo es muy grande (máximo 3 MB).', true); return; }
    let rs;
    try { const txt = await file.text(); rs = (/\.kml$/i.test(file.name) || txt.trimStart().startsWith('<')) ? anillosKml(txt) : anillosGeojson(JSON.parse(txt)); }
    catch (e) { estado('No se pudo leer el archivo. Debe ser GeoJSON o KML.', true); return; }
    if (!rs.length) { estado('El archivo no trae ningún polígono.', true); return; }
    rs = rs.map((r) => (r.length > 3 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) ? r.slice(0, -1) : r);
    if (!rs.every(dentroDeQro)) { estado('El contorno queda fuera de Querétaro. Revisa que las coordenadas estén en longitud/latitud (WGS84).', true); return; }
    rs = rs.map((r) => simplificar(r, 1.5).map((p) => [+p[0].toFixed(6), +p[1].toFixed(6)])).filter((r) => r.length >= 3);
    if (!rs.length || rs.reduce((a, r) => a + r.length, 0) > 2500) { estado('El contorno es demasiado detallado o no es válido.', true); return; }
    const extra = rs.length > 8 ? rs.length : 0; if (extra) rs = rs.slice(0, 8);
    const ok = await preguntar({ titulo: `¿Usar este contorno para «${it.nombre}»?`, texto: `${rs.length === 1 ? 'Es 1 polígono' : `Son ${rs.length} partes`} de ${fmtArea(rs.reduce((a, r) => a + areaM2(r), 0))}.${it.m ? ' Reemplaza el contorno que ya tiene.' : ''} Después puedes revisarlo en el mapa.`, ok: 'Usar contorno' });
    if (!ok) return;
    const nombre = it.m ? (it.m.ero || it.m.nombre) : (it.c ? it.c.n : it.nombre), ero = it.m ? (it.m.ero || it.m.nombre) : nombre;
    if (it.m) quitarM(it.m);
    const c = Object.assign({ id: uid(), nombre, ero, ok: true }, rs.length === 1 ? { ring: rs[0] } : { rings: rs });
    cols().push(c); saveStore();
    const x = items().todos.find((y) => y.m && y.m.id === c.id); st.sel = x ? x.key : claveDe(c); paint(true); enfocar();
    estado(extra ? `Contorno importado (se usaron 8 de ${extra} partes).` : 'Contorno importado.');
  }
  function alClickFicha(e) { const b = e.target.closest('[data-herr="importar"]'); if (b) { const f = $q('#archContorno'); if (f) f.click(); } }
  function alCambioArchivo(e) { if (e.target.id !== 'archContorno') return; const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) importarArchivo(f); }

  // ---------- revisión de tu trabajo
  const muestras = new Map();   // id → puntos de muestra dentro del contorno (para medir encimes)
  function puntosDe(c) {
    const k = c.id + ':' + ringsOf(c).map((r) => r.length).join(','); if (muestras.has(k)) return muestras.get(k);
    const pts = [];
    ringsOf(c).forEach((r) => { let a = 1e9, b = 1e9, cc = -1e9, d = -1e9; r.forEach((p) => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); cc = Math.max(cc, p[0]); d = Math.max(d, p[1]); });
      for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const lat = a + (cc - a) * (i + .5) / 12, lng = b + (d - b) * (j + .5) / 12; if (enAnillo(lat, lng, r)) pts.push([lat, lng]); } });
    muestras.set(k, pts); return pts;
  }
  function revisar(I) {
    const prob = [], u = U(), ok = I.todos.filter((x) => x.m && x.k === 'ok');
    const info = ok.map((x) => { const rs = ringsOf(x.m), d = datosContorno(rs); return { x, rs, d }; });
    info.forEach(({ x, d }) => {
      if (d.dist > 12000) prob.push({ k: x.key, t: `«${x.nombre}» queda a ${fmtDist(d.dist)} de tu unidad. ¿Está bien ubicada?` });
      else if (!d.manz) prob.push({ k: x.key, t: `«${x.nombre}» no incluye ninguna manzana habitada del censo. Revisa que esté en el lugar correcto.` });
      if (d.ar > 6e6) prob.push({ k: x.key, t: `«${x.nombre}» mide ${fmtArea(d.ar)}: es muy grande para una colonia. ¿Es una sola?` });
      else if (d.ar < 2000) prob.push({ k: x.key, t: `«${x.nombre}» mide solo ${fmtArea(d.ar)}. ¿Faltaron esquinas?` });
    });
    for (let i = 0; i < info.length; i++) for (let j = i + 1; j < info.length; j++) {
      const A = info[i], B = info[j];
      const ba = (r) => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
      const a = ba(A.rs.flat()), b = ba(B.rs.flat()); if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) continue;
      const pa = puntosDe(A.x.m), pb = puntosDe(B.x.m), menor = pa.length <= pb.length ? [pa, B.rs, A, B] : [pb, A.rs, B, A];
      if (!menor[0].length) continue;
      const dentro = menor[0].filter((p) => enAlguno(p[0], p[1], menor[1])).length / menor[0].length;
      if (dentro >= .3) prob.push({ k: menor[2].x.key, t: `«${menor[2].x.nombre}» se encima ${Math.round(dentro * 100)} % con «${menor[3].x.nombre}».` });
    }
    return { prob, revisadas: ok.length };
  }
  function pintarRevision(I) {
    let card = $q('#revCard');
    if (!card) { card = document.createElement('section'); card.id = 'revCard'; card.className = 'card rev'; card.setAttribute('aria-label', 'Revisión de tu trabajo'); const l = $q('#listaCard'); l.parentNode.insertBefore(card, l); }
    const clave = st.clues + '|' + I.todos.filter((x) => x.m).map((x) => x.m.id + (x.m.ok ? '1' : '0') + ringsOf(x.m).reduce((a, r) => a + r.length, 0) + (x.m.ring ? x.m.ring[0] : x.m.rings[0][0]).join(',')).join(';');
    if (clave === H.claveRev) return; H.claveRev = clave;
    const { prob, revisadas } = revisar(I);
    if (!revisadas) { card.hidden = true; return; }
    card.hidden = false;
    card.innerHTML = prob.length
      ? `<div class="rev-cab">${ICO('warning')}<div><h3>Revisa ${prob.length === 1 ? 'esto' : `estas ${prob.length} cosas`}</h3><p>Son avisos, no errores: tú decides si el contorno está bien.</p></div></div><ul>${prob.map((p) => `<li><span>${esc(p.t)}</span><button type="button" class="btn sec mini" data-sel="${esc(p.k)}">Ver</button></li>`).join('')}</ul>`
      : `<div class="rev-cab bien">${ICO('check_circle')}<div><h3>Sin observaciones</h3><p>Revisé ${revisadas} ${revisadas === 1 ? 'contorno' : 'contornos'}: ninguno se encima, queda lejos ni está vacío.</p></div></div>`;
  }

  // ---------- gancho que llama paint()
  function alPintar(I) {
    if (typeof map === 'undefined' || !map) return;
    if (!H.listo) montar();
    envolverAccion();
    if (st.pend && H.medir) medir(false);
    if (H.unidad !== st.clues) { H.unidad = st.clues; anillosYVor(); }
    try { pintarRevision(I || window.__I); } catch (e) { console.warn('zonas: revisión', e); }
    pintarFicha();
  }
  window.ZonasHerr = { alPintar, _distM: distM, _areaM2: areaM2, _simplificar: simplificar, _recortar: recortar };
})();
