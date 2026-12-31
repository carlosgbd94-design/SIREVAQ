/* Tarjeta de aviso única: el mismo marco para las cuatro ventanas que abre la isla de la cabecera
   (comunicado, desabasto, capacitaciones y envíos por autorizar) y la animación «la píldora se transforma».
   Cada ventana conserva su contenido y su forma de cerrarse; aquí solo se viste, se coloca bajo la cabecera
   y se anima un cascarón entre la píldora y la tarjeta. */
(function () {
  'use strict';
  const DUR = 640, DUR_CIERRE = 400, HUECO = 10;
  const CURVA = 'cubic-bezier(.45,.05,.15,1)';   // sale suave de la píldora y frena sin rebote
  const SOMBRA = '0 18px 50px rgba(15,23,42,.18)';
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const oscuro = () => document.documentElement.classList.contains('dark');

  /* ── El marco (para las ventanas del documento y para las de shadow root) ── */
  const icono = (nombre) => `content:'${nombre}'; flex:none; width:44px; height:44px; border-radius:50%; display:grid; place-items:center; font:400 22px/1 'Material Symbols Rounded'; font-feature-settings:'liga'; -webkit-font-feature-settings:'liga'; white-space:nowrap; overflow:hidden; background:#e0f2fe; color:#075985;`;

  const CSS_DOC = `
  #modalNotifDetail .notif-modal-card { display:grid; grid-template-columns:44px minmax(0,1fr) 40px; column-gap:12px; align-content:start; max-width:480px; padding:18px 18px 18px 20px; border-radius:32px !important; background:#fff; border:1px solid rgba(15,23,42,.1); box-shadow:${SOMBRA}; backdrop-filter:none; -webkit-backdrop-filter:none; color:#0f172a; }
  #modalNotifDetail .notif-modal-card::before { display:none; }
  #modalNotifDetail .notif-modal-card > * { grid-column:1 / -1; }
  #modalNotifDetail .notif-top { display:contents; }
  #modalNotifDetail .notif-icon-badge { grid-column:1; grid-row:1 / span 2; align-self:center; width:44px; height:44px; border-radius:50%; border:0; box-shadow:none; background:color-mix(in srgb, var(--notif-accent) 14%, transparent); }
  #modalNotifDetail .notif-close-btn { grid-column:3; grid-row:1 / span 2; align-self:center; width:40px; height:40px; border:0; box-shadow:none; background:rgba(100,116,139,.14); color:#334155; }
  #modalNotifDetail .notif-title { grid-column:2; grid-row:1; align-self:end; margin:0; font:800 17px/1.3 var(--sq-fuente-titulo,Poppins,sans-serif); color:inherit; }
  #modalNotifDetail .notif-meta { grid-column:2; grid-row:2; align-self:start; margin:2px 0 0; font-size:12px; font-weight:600; color:#64748b; }
  #modalNotifDetail .notif-message { border-radius:28px; padding:14px 18px; box-shadow:none; background:rgba(15,23,42,.045); font-size:13.5px; font-weight:500; color:inherit; }
  #modalNotifDetail .notif-modal-footer { flex-wrap:wrap; margin-top:14px; }
  #modalNotifDetail .notif-modal-footer button { height:44px; border-radius:999px !important; box-shadow:none; }

  #pbFondo .pb-caja { border-radius:32px; box-shadow:${SOMBRA}; border:1px solid rgba(15,23,42,.1); }
  #pbFondo .pb-cab { align-items:center; padding:18px 18px 10px 20px; }
  #pbFondo .pb-cab::before { ${icono('event_upcoming')} background:#fef3c7; color:#92400e; }
  #pbFondo p { margin-top:2px; font-size:12px; }
  #pbFondo .pb-lista { padding:4px 14px 12px; }
  #pbFondo .pb-pie { padding:4px 18px 18px; }

  html.dark #modalNotifDetail .notif-modal-card { background:#111418; border-color:rgba(255,255,255,.12); color:#f1f5f9; }
  html.dark #modalNotifDetail .notif-close-btn { background:rgba(255,255,255,.1); color:#e2e8f0; }
  html.dark #modalNotifDetail .notif-meta, html.dark #modalNotifDetail .notif-sender, html.dark #modalNotifDetail .notif-type-badge { color:#94a3b8; }
  html.dark #modalNotifDetail .notif-message { background:rgba(255,255,255,.06); color:#f1f5f9; }
  html.dark #pbFondo .pb-caja { border-color:rgba(255,255,255,.12); }
  html.dark #pbFondo .pb-cab::before { background:rgba(251,191,36,.18); color:#fde68a; }
  `;

  const MARCO = `
    .ov .card, .ov .card.sm { border-radius:32px; border:1px solid rgba(15,23,42,.1); box-shadow:${SOMBRA}; }
    :host(.dark) { --bg:#111418; --field:rgba(255,255,255,.07); --line:rgba(255,255,255,.12); }
    :host(.dark) .ov .card { border-color:rgba(255,255,255,.12); }
    .ov h2 { font:800 17px/1.3 var(--sq-fuente-titulo,Poppins,sans-serif); letter-spacing:0; }
    .ov .sub { margin-top:2px; font-size:12px; font-weight:600; }
  `;
  const PROPIOS = {
    desabastoCenterHost: `
      .top { padding:18px 18px 12px 20px; }
      .head { align-items:center; }
      .ico { width:44px; height:44px; margin:0; border-radius:50%; display:grid; place-items:center; background:var(--chip); }
      .x { width:40px; height:40px; background:rgba(100,116,139,.14); }
      .find, .seg, .seg button { border-radius:999px; }
      .list { padding:0 14px 8px; }
      .mh { border-bottom:0; padding:8px 6px; }
      .row, .row:last-child { border:0; border-radius:28px; padding:12px 18px; margin-bottom:8px; background:rgba(100,116,139,.09); }
      .miss span { border-radius:999px; }
      .foot { border-top:0; padding:8px 18px 18px; }
      .btn { min-height:44px; border-radius:999px; }`,
    calendarioCapHost: `
      .ov .card .head { justify-content:flex-start; }
      .ov .card .head::before { ${icono('event')} }
      .ov .card .head > :first-child:not(.tools) { flex:1 1 200px; min-width:0; }
      .ov .btn { min-height:44px; border-radius:999px; }
      .ov .ev-row, .ov .side, .ov .next { border-radius:28px; }
      :host(.dark) .ov .card .head::before { background:rgba(56,189,248,.18); color:#e0f2fe; }`,
  };

  function vestir(raiz) {
    const host = raiz && raiz.host;
    if (!host || raiz.querySelector('style[data-ta]')) return;
    const estilo = document.createElement('style');
    estilo.dataset.ta = '';
    estilo.textContent = MARCO + (PROPIOS[host.id] || '');
    raiz.appendChild(estilo);
  }

  /* ── Cuál ventana quedó abierta ── */
  const sombra = (id) => document.getElementById(id)?.shadowRoot;
  const VENTANAS = [
    () => {
      const velo = document.getElementById('modalNotifDetail');
      return velo && !velo.classList.contains('hidden') ? { velo, caja: velo.querySelector('.notif-modal-card'), cerrar: () => window.closeNotifDetailModal?.() } : null;
    },
    () => ({ velo: sombra('desabastoCenterHost')?.querySelector('.ov'), caja: sombra('desabastoCenterHost')?.querySelector('.ov .card'), raiz: sombra('desabastoCenterHost') }),
    () => ({ velo: sombra('calendarioCapHost')?.querySelector('.ov'), caja: sombra('calendarioCapHost')?.querySelector('.ov .card'), raiz: sombra('calendarioCapHost'), alto: 680 }),
    () => { const velo = document.getElementById('recapVelo'); return velo ? { velo, caja: velo.querySelector('.recap-caja'), cerrar: velo.cerrar, alto: 430, centrada: true } : null; },
    () => ({ velo: document.getElementById('pbFondo'), caja: document.querySelector('#pbFondo .pb-caja') }),
  ];
  const buscar = () => VENTANAS.map((v) => v()).find((v) => v && v.caja) || null;

  /* ── Animación ── */
  const marco = (r, radio) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radio + 'px' });
  const fijo = (clase, estilos) => {
    const el = document.createElement('div');
    el.className = clase;
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { position: 'fixed', boxSizing: 'border-box', pointerEvents: 'none' }, estilos);
    document.body.appendChild(el);
    return el;
  };
  // Se retira aunque la pestaña esté oculta y la animación no avance.
  function alTerminar(anim, ms, fn) {
    let hecho = false;
    const una = () => { if (!hecho) { hecho = true; fn(); } };
    anim.onfinish = una;
    setTimeout(una, ms + 150);
  }

  // Copia de lo que dice la píldora, para que su texto se funda con la tarjeta en vez de desaparecer de golpe.
  function rotulo(pill, r) {
    const el = fijo('ta-rotulo', { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: '2147483601', overflow: 'hidden', color: oscuro() ? '#f1f5f9' : '#0f172a', fontFamily: "'Inter',sans-serif" });
    ['.isla-ico', '.isla-texto'].forEach((sel) => {
      const o = pill.querySelector(sel);
      if (!o) return;
      const c = o.cloneNode(true), de = o.getBoundingClientRect(), e = getComputedStyle(o);
      c.removeAttribute('class');
      Object.assign(c.style, { position: 'absolute', left: (de.left - r.left) + 'px', top: (de.top - r.top) + 'px', width: de.width + 'px', height: de.height + 'px', lineHeight: '1.25', whiteSpace: 'nowrap' });
      if (sel === '.isla-ico') Object.assign(c.style, { display: 'grid', placeItems: 'center', borderRadius: '50%', background: e.backgroundColor, color: e.color });
      else [...c.children].forEach((t, i) => Object.assign(t.style, { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: i ? '10.5px' : '12.5px', fontWeight: i ? '600' : '700', opacity: i ? '.7' : '1' }));
      el.appendChild(c);
    });
    return el;
  }

  // Recorte y desplazamiento con los que la tarjeta coincide exactamente con la píldora.
  function comoPildora(caja, p) {
    const w = Math.min(p.width, caja.width), h = Math.min(p.height, caja.height);
    const x = Math.max(0, Math.min(caja.width - w, p.left - caja.left));
    return { clipPath: `inset(0px ${caja.width - x - w}px ${caja.height - h}px ${x}px round ${h / 2}px)`, translate: `${p.left - caja.left - x}px ${p.top - caja.top}px` };
  }

  let abierta = false;

  function abrir(pill, abrirVentana) {
    if (abierta) return;
    const origen = pill.getBoundingClientRect();
    abierta = true;          // pildoras_muestra.js no anima las ventanas que salen de aquí
    abrirVentana();
    const v = buscar();
    if (!v) { abierta = false; return; }
    const { caja, velo } = v;
    const previo = caja.getAttribute('style');
    const veloPrevio = velo.getAttribute('style');
    vestir(v.raiz);
    const poner = (el, props) => Object.entries(props).forEach(([k, val]) => el.style.setProperty(k, val, 'important'));
    // El oscurecido es una capa aparte para que entre y salga fundido, no de golpe con la ventana.
    const sombreado = fijo('ta-velo', { inset: '0', background: 'rgba(15,23,42,.28)', zIndex: String((parseInt(getComputedStyle(velo).zIndex, 10) || 10000) - 1) });
    poner(velo, { background: 'transparent', animation: 'none', 'backdrop-filter': 'none' });

    const cabecera = document.getElementById('mainHeader');
    const arriba = Math.round(Math.max(cabecera ? cabecera.getBoundingClientRect().bottom : 0, origen.bottom)) + HUECO;
    // La centrada respeta también la píldora de abajo, si está a la vista.
    const abajo = v.centrada ? [...document.querySelectorAll('#ndBarra, #navDock')].map((el) => el.getBoundingClientRect()).filter((b) => b.height && b.top > window.innerHeight / 2) : [];
    const piso = Math.min(window.innerHeight, ...abajo.map((b) => b.top));
    const disponible = piso - arriba - 12;
    poner(caja, { animation: 'none', transition: 'none', transform: 'none', margin: '0' });
    const ancho = caja.offsetWidth;
    const izq = Math.round(Math.max(12, Math.min(window.innerWidth - ancho - 12, origen.left + origen.width / 2 - ancho / 2)));
    poner(caja, { position: 'fixed', left: izq + 'px', top: arriba + 'px', width: ancho + 'px', 'max-height': disponible + 'px' });
    if (v.alto) poner(caja, { height: Math.min(v.alto, disponible) + 'px' });
    else if (caja.offsetHeight > disponible) poner(caja, { height: disponible + 'px' });

    // El resumen del año va al centro de la pantalla, no bajo la píldora.
    if (v.centrada) poner(caja, { left: Math.round((document.documentElement.clientWidth - ancho) / 2) + 'px', top: Math.round(arriba - HUECO + Math.max(0, piso - arriba + HUECO - caja.offsetHeight) / 2) + 'px' });

    let ultima = caja.getBoundingClientRect();

    if (!sinMovimiento.matches) {
      sombreado.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: 'ease-out' });
      // La misma tarjeta se despliega: su contenido ya está ahí y se va descubriendo, sin relevos.
      caja.animate([
        comoPildora(ultima, origen),
        { clipPath: 'inset(-70px -70px -70px -70px round 100px)', translate: '0px 0px' },
      ], { duration: DUR, easing: CURVA });
      [...caja.children].forEach((el, i) => el.animate(
        [{ opacity: 0, translate: '0px -12px' }, { opacity: 1, translate: '0px 0px' }],
        { duration: 340, delay: 90 + Math.min(i, 6) * 35, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
      const letrero = rotulo(pill, origen);
      alTerminar(letrero.animate([{ opacity: 1, translate: '0px 0px' }, { opacity: 0, translate: '0px 8px' }], { duration: 170, easing: 'ease-out', fill: 'forwards' }), 170, () => letrero.remove());
    }
    pill.style.visibility = 'hidden';
    pill.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'true');

    const fuera = (e) => { if (e.target === velo) v.cerrar?.(); };
    velo.addEventListener('mousedown', fuera);

    function volver() {
      velo.removeEventListener('mousedown', fuera);
      // La ventana de comunicado es fija en la página: se le devuelve su estilo de siempre.
      [[caja, previo], [velo, veloPrevio]].forEach(([el, s]) => (s === null ? el.removeAttribute('style') : el.setAttribute('style', s)));
      const mostrar = () => {
        pill.style.visibility = '';
        pill.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
        abierta = false;
        if (document.activeElement === document.body) pill.querySelector('button')?.focus({ preventScroll: true });
      };
      const destino = pill.getBoundingClientRect();
      if (sinMovimiento.matches || document.hidden || !destino.width) { sombreado.remove(); mostrar(); return; }
      alTerminar(sombreado.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR_CIERRE, easing: 'ease-in-out', fill: 'forwards' }), DUR_CIERRE, () => sombreado.remove());
      const forma = fijo('ta-cascaron', Object.assign({
        zIndex: '2147483600', boxShadow: SOMBRA, background: oscuro() ? '#111418' : '#fff',
        border: `1px solid ${oscuro() ? 'rgba(255,255,255,.12)' : 'rgba(15,23,42,.1)'}`,
      }, marco(ultima, 32)));
      pill.style.visibility = '';
      const texto = rotulo(pill, destino);
      pill.style.visibility = 'hidden';
      texto.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: DUR_CIERRE, fill: 'forwards' });
      alTerminar(forma.animate([marco(ultima, 32), marco(destino, destino.height / 2)], { duration: DUR_CIERRE, easing: CURVA, fill: 'forwards' }), DUR_CIERRE,
        () => { mostrar(); forma.remove(); texto.remove(); });
    }

    // Cada ventana se cierra a su manera (quitando su nodo u ocultándolo): aquí solo se observa.
    const vigila = setInterval(() => {
      if (caja.isConnected && caja.getClientRects().length) { ultima = caja.getBoundingClientRect(); return; }
      clearInterval(vigila);
      volver();
    }, 60);
  }

  document.head.appendChild(Object.assign(document.createElement('style'), { id: 'taEstilo', textContent: CSS_DOC }));
  window.TarjetaAviso = { abrir, vestir, activa: () => abierta };
})();
