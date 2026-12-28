/* Zonas: diseño «mapa primero». El mapa ocupa toda la pantalla y el panel flota encima.
 *  · Escritorio: panel a la izquierda que se pliega con un botón (el mapa queda libre).
 *  · Teléfono: el panel es una hoja inferior con tres alturas (asomada, media, completa) que se arrastra.
 * Solo toca la presentación: no cambia datos ni reglas de zonas_mapa.js / zonas_herramientas.js. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const mq = window.matchMedia('(max-width: 980px)');
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  let listo = false;

  function refrescarMapa(ms) {
    // el mapa cambia de tamaño útil al plegar el panel o girar el teléfono: se reajusta tras la animación
    setTimeout(() => { try { if (typeof map !== 'undefined' && map) map.invalidateSize({ animate: false }); } catch (e) { /* aún no hay mapa */ } }, ms);
  }

  /* ---------- botón para plegar el panel (escritorio) ---------- */
  function botonPanel() {
    if ($('.panel-tog')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-tog'; b.dataset.pd = 'fuera'; b.setAttribute('aria-controls', 'zonasPanel'); b.setAttribute('aria-expanded', 'true');
    b.title = 'Ocultar el panel para ver todo el mapa';
    b.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">left_panel_close</span><span class="tx">Ocultar panel</span>';
    b.addEventListener('click', () => ponerPanel(document.body.classList.contains('sin-panel')));
    $('.mapcard').appendChild(b);
  }
  function ponerPanel(visible) {
    document.body.classList.toggle('sin-panel', !visible);
    const b = $('.panel-tog'); if (!b) return;
    b.setAttribute('aria-expanded', String(visible));
    b.title = visible ? 'Ocultar el panel para ver todo el mapa' : 'Mostrar el panel';
    b.querySelector('.material-symbols-rounded').textContent = visible ? 'left_panel_close' : 'left_panel_open';
    b.querySelector('.tx').textContent = visible ? 'Ocultar panel' : 'Mostrar panel';
    try { localStorage.setItem('zonas-panel', visible ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    refrescarMapa(reducir.matches ? 0 : 380);
  }

  /* ---------- hoja inferior (teléfono) ---------- */
  const ALTO_ASOMA = 150;           // lo que se ve de la hoja «asomada»
  let hoja = 'asoma', arrastre = null;
  function altos() {
    const h = window.innerHeight, lado = $('.side'), total = Math.min(lado.offsetHeight || h * .88, h * .88);
    return { asoma: total - ALTO_ASOMA, media: total - Math.round(h * .5), completa: 0, oculta: total + 24, total };
  }
  function ponerHoja(nombre, animar = true) {
    hoja = nombre;
    const lado = $('.side'); if (!lado) return;
    lado.classList.toggle('arrastrando', !animar);
    lado.style.setProperty('--hoja-y', altos()[nombre] + 'px');
    lado.dataset.hoja = nombre;
    lado.style.overflowY = (nombre === 'completa' || nombre === 'media') ? 'auto' : 'hidden';
    const asa = $('.asa', lado); if (asa) asa.setAttribute('aria-expanded', String(nombre !== 'asoma'));
  }
  function asaHoja() {
    const lado = $('.side'); if (!lado || $('.asa', lado)) return;
    const a = document.createElement('button');
    a.type = 'button'; a.className = 'asa'; a.setAttribute('aria-label', 'Subir o bajar el panel de colonias');
    a.innerHTML = '<i></i>';
    lado.insertBefore(a, lado.firstChild);
    a.addEventListener('click', () => ponerHoja(hoja === 'asoma' ? 'media' : hoja === 'media' ? 'completa' : 'asoma'));
    a.addEventListener('pointerdown', (e) => {
      if (!mq.matches) return;
      arrastre = { y0: e.clientY, base: altos()[hoja], t0: performance.now(), mov: false };
      a.setPointerCapture(e.pointerId);
    });
    a.addEventListener('pointermove', (e) => {
      if (!arrastre) return;
      const dy = e.clientY - arrastre.y0; if (Math.abs(dy) > 4) arrastre.mov = true;
      if (!arrastre.mov) return;
      const A = altos(), y = Math.max(0, Math.min(A.asoma + 30, arrastre.base + dy));
      lado.classList.add('arrastrando'); lado.style.setProperty('--hoja-y', y + 'px'); arrastre.y = y; arrastre.dy = dy;
    });
    const soltar = (e) => {
      if (!arrastre) return;
      const a2 = arrastre; arrastre = null;
      try { a.releasePointerCapture(e.pointerId); } catch (x) { /* ya liberado */ }
      if (!a2.mov) return;
      e.preventDefault();
      const A = altos(), v = (e.clientY - a2.y0) / Math.max(1, performance.now() - a2.t0);   // px/ms: un gesto rápido salta de altura
      let y = a2.y; if (Math.abs(v) > .5) y += v * 220;
      const op = ['completa', 'media', 'asoma'].map((n) => [n, Math.abs(A[n] - y)]).sort((p, q) => p[1] - q[1])[0][0];
      ponerHoja(op);
      a.dataset.sinClic = '1'; setTimeout(() => { delete a.dataset.sinClic; }, 0);
    };
    a.addEventListener('pointerup', soltar); a.addEventListener('pointercancel', soltar);
    a.addEventListener('click', (e) => { if (a.dataset.sinClic) { e.stopImmediatePropagation(); } }, true);
  }

  /* ---------- la leyenda vive en el mapa (escritorio) o dentro de la hoja (teléfono) ---------- */
  function ubicarLeyenda() {
    const clave = $('.clave'), lado = $('.side'), card = $('.mapcard'); if (!clave || !lado || !card) return;
    if (mq.matches) { const ref = $('#accion'); if (clave.parentElement !== lado) lado.insertBefore(clave, ref); }
    else if (clave.parentElement !== card) card.appendChild(clave);
  }

  function aplicarModo() {
    ubicarLeyenda();
    const lado = $('.side');
    if (mq.matches) {
      document.body.classList.remove('sin-panel');
      ponerHoja(document.body.classList.contains('editando') ? 'oculta' : (hoja === 'oculta' ? 'asoma' : hoja), false);
      requestAnimationFrame(() => lado && lado.classList.remove('arrastrando'));
    } else if (lado) {
      lado.style.removeProperty('--hoja-y'); lado.style.overflowY = ''; delete lado.dataset.hoja;
      let v = true; try { v = localStorage.getItem('zonas-panel') !== '0'; } catch (e) { /* sin almacenamiento */ }
      document.body.classList.toggle('sin-panel', !v);
    }
    refrescarMapa(0);
  }

  /* ---------- «editando» = hay una colonia elegida y la barra de acciones está sobre el mapa ---------- */
  function vigilarEdicion() {
    const card = $('.mapcard'); if (!card) return;
    const sync = () => {
      const ed = card.classList.contains('editando');
      document.body.classList.toggle('editando', ed);
      if (mq.matches) ponerHoja(ed ? 'oculta' : (hoja === 'oculta' ? 'asoma' : hoja));
    };
    new MutationObserver(sync).observe(card, { attributes: true, attributeFilter: ['class'] }); sync();
  }

  /* ---------- delimitar con más control: contador de puntos y atajos de teclado ---------- */
  function atarDibujo() {
    if (typeof map === 'undefined' || !map || !window.L || !L.Draw) return false;
    const contar = () => {
      const t = typeof trazo !== 'undefined' ? trazo : null, n = t && t._markers ? t._markers.length : 0, p = $('#modo small');
      if (!p || !t) return;
      p.textContent = n === 0 ? 'Clic en cada esquina de la colonia. Enter termina, Esc cancela.' : n + (n === 1 ? ' punto' : ' puntos') + (n < 3 ? ' · faltan ' + (3 - n) + ' para poder terminar' : ' · Enter para terminar') + ' · Retroceso quita el último';
    };
    map.on('draw:drawstart draw:drawvertex draw:deletedvertex', () => setTimeout(contar, 0));
    document.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select,dialog')) return;
      const modo = $('#modo'); if (!modo || modo.hidden) return;
      const clic = (act) => { const b = modo.querySelector('[data-act="' + act + '"]'); if (b) { e.preventDefault(); b.click(); setTimeout(contar, 0); } };
      const dibujando = !!modo.querySelector('[data-act="terminar"]'), ajustando = !!modo.querySelector('[data-act="guardarAjuste"]');
      if (dibujando) { if (e.key === 'Enter') clic('terminar'); else if (e.key === 'Backspace' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) clic('deshacer'); }
      else if (ajustando) { if (e.key === 'Enter') clic('guardarAjuste'); else if (e.key === 'Escape') clic('descartarAjuste'); }
    });
    return true;
  }

  /* ---------- barra de capas: al tocar una, su nombre se abre un momento y vuelve a quedar solo el icono (así nunca desborda) ---------- */
  function barraCapas() {
    const barra = $('.barra-capas'); if (!barra) return;
    let t = null, ult = null;
    barra.addEventListener('click', (e) => {
      const it = e.target.closest('.cr, label'); if (!it || !barra.contains(it)) return;
      if (ult && ult !== it) ult.classList.remove('recien');
      ult = it; it.classList.add('recien'); clearTimeout(t);
      t = setTimeout(() => it.classList.remove('recien'), 2200);
    });
  }

  /* ---------- la leyenda de escuelas sube sobre la barra de acciones (nunca se encima) ---------- */
  function alturaModo() {
    const m = $('#modo'); if (!m || !window.ResizeObserver) return;
    const poner = () => document.documentElement.style.setProperty('--modo-h', (m.hidden ? 0 : m.offsetHeight) + 'px');
    new ResizeObserver(poner).observe(m); new MutationObserver(poner).observe(m, { attributes: true, attributeFilter: ['hidden'] }); poner();
  }

  function iniciar() {
    if (listo || !$('.mapcard') || !$('.side')) return; listo = true;
    $('.side').id = 'zonasPanel';
    botonPanel(); barraCapas(); alturaModo(); asaHoja(); aplicarModo(); vigilarEdicion();
    if (!atarDibujo()) { const t = setInterval(() => { if (atarDibujo()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 10000); }
    mq.addEventListener('change', aplicarModo);
    window.addEventListener('resize', () => { if (mq.matches) ponerHoja(hoja, false); refrescarMapa(60); });
    requestAnimationFrame(() => document.body.classList.add('entra'));
  }
  // la página muestra su contenido cuando termina de cargar: se espera a que la app aparezca
  const esperar = () => { if (!$('#app') || $('#app').hidden) return false; iniciar(); return true; };
  if (!esperar()) { const t = setInterval(() => { if (esperar()) clearInterval(t); }, 120); setTimeout(() => clearInterval(t), 20000); }
})();
