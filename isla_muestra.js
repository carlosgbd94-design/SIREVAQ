/* MUESTRA: «isla» de avisos junto a las píldoras de clima y cumplimiento, y la bandeja de
   notificaciones en forma de píldora. La isla solo aparece con algo que atender (desabasto, avisos de
   error/advertencia, solicitud de Pinol sin leer o una capacitación en los próximos 7 días). No marca
   nada como leído: «Ocultar por hoy» solo la esconde en este equipo. Misma bandera (?dock=1), escritorio. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const OCULTAS = 'sirevaq_isla_oculta';
  const HUECO = 10;           // separación entre píldoras (la de .hm-centro)
  const ALTO = 52;            // alto de las píldoras de la cabecera: en círculo miden ALTO × ALTO
  const ESCONDIDA = -(ALTO + HUECO);   // la isla, guardada detrás del cumplimiento
  const VECINAS = (ALTO + HUECO) * 2;  // lo que ocupan las dos vecinas en círculo
  const CERRADA = 244, ABIERTA = 430;
  const escritorio = window.matchMedia('(min-width:320px)');
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);
  const lim = (v) => Math.max(0, Math.min(1, v));

  const CSS = `
  @media (min-width:320px) {
    #mainHeader .hm-centro > .hm-pill { flex:none; }
    #mainHeader #hmCum { z-index:2; }
    #hmIsla { position:relative; z-index:1; flex:none; box-sizing:border-box; height:52px; width:52px; border-radius:999px; overflow:hidden; white-space:nowrap; background:rgba(255,255,255,.62); border:1px solid rgba(15,23,42,.1); color:#0f172a; font-family:'Inter',sans-serif; }
    #hmIsla[hidden] { display:none; }
    #hmIsla button { margin:0; min-height:0; min-width:0; box-shadow:none !important; transform:none !important; font-family:inherit; cursor:pointer; }
    #hmIsla .isla-abre { position:absolute; inset:0; width:100%; height:100%; padding:0; border:0 !important; border-radius:999px !important; background:transparent !important; }
    #hmIsla .isla-abre:focus-visible, #hmIsla .isla-boton:focus-visible { outline:2px solid #0284c7; outline-offset:-3px; }
    #hmIsla .isla-ico { position:absolute; left:8px; top:8px; width:34px; height:34px; border-radius:50%; display:grid; place-items:center; pointer-events:none; }
    #hmIsla .isla-ico .material-symbols-rounded { font-size:19px; font-weight:400; }
    #hmIsla[data-tono="mal"] .isla-ico { background:#fee2e2; color:#b91c1c; }
    #hmIsla[data-tono="ojo"] .isla-ico { background:#fef3c7; color:#92400e; }
    #hmIsla[data-tono="info"] .isla-ico { background:#e0f2fe; color:#075985; }
    #hmIsla .isla-texto { position:absolute; left:50px; top:10px; overflow:hidden; pointer-events:none; line-height:1.25; }
    #hmIsla .isla-texto > * { display:block; overflow:hidden; text-overflow:ellipsis; }
    #hmIsla .isla-texto b { font-size:12.5px; font-weight:700; }
    #hmIsla .isla-texto small { font-size:10.5px; font-weight:600; opacity:.7; }
    #hmIsla .isla-extra { position:absolute; right:8px; top:8px; display:flex; gap:6px; }
    #hmIsla .isla-boton { height:34px; padding:0 14px; display:inline-flex; align-items:center; justify-content:center; border:0 !important; border-radius:999px !important; background:rgba(15,23,42,.08) !important; color:#0f172a !important; font-size:12px; font-weight:700; line-height:1; width:auto; }
    #hmIsla .isla-boton .material-symbols-rounded { font-size:18px; font-weight:400; }
    #hmIsla .isla-cerrar { width:34px; padding:0; }
    @media (hover:hover) { #hmIsla .isla-boton:hover { background:rgba(15,23,42,.14) !important; } }
    html.dark #hmIsla { background:rgba(255,255,255,.08); border-color:rgba(255,255,255,.14); color:#f1f5f9; }
    html.dark #hmIsla .isla-boton { background:rgba(255,255,255,.12) !important; color:#f1f5f9 !important; }

    /* ── Bandeja de notificaciones en píldora ── */
    #topNotifDropdown.topNotifDropdown { width:min(440px, calc(100vw - 24px)) !important; border-radius:34px !important; }
    #topNotifDropdown .topNotifCard { border-radius:34px !important; }
    #topNotifDropdown .topNotifCardHead { padding:16px 16px 10px !important; }
    #topNotifDropdown .topNotifHeaderTop { display:flex; align-items:center; justify-content:flex-start; gap:10px; }
    #topNotifDropdown .topNotifHeaderTop > div:first-child { flex:none !important; }
    #topNotifDropdown .topNotifTitle { overflow:visible; text-overflow:clip; white-space:nowrap; }
    #topNotifDropdown .topNotifSub, #topNotifDropdown .notifStat:not(:first-child), #topNotifDropdown .notifStat > .material-symbols-rounded { display:none !important; }
    #topNotifDropdown .notifStat { border-radius:999px !important; padding:3px 12px !important; border:0 !important; background:#e0f2fe !important; }
    #topNotifDropdown #topNotifUnreadKpi { color:#075985 !important; font-size:12px !important; font-weight:700 !important; }
    #topNotifDropdown #topNotifUnreadKpi::after { content:' sin leer'; }
    #topNotifDropdown .notifSearchBox, #topNotifDropdown .notifSearchInput { border-radius:999px !important; }
    #topNotifDropdown #btnTopNotifClearSearch[style*="display:none"], #topNotifDropdown #btnTopNotifClearSearch[style*="display: none"] { display:none !important; }
    #topNotifDropdown .notifDesabastoTag { display:none !important; }   /* el título ya lo dice y así no se parte en cuatro renglones */
    #topNotifDropdown .topNotifHeadActions button { border-radius:999px !important; }
    #topNotifDropdown #btnTopNotifOnlyUnread { width:auto !important; min-width:0 !important; padding:0 14px !important; background:rgba(15,23,42,.06) !important; }
    #topNotifDropdown #btnTopNotifOnlyUnread > * { display:none !important; }
    #topNotifDropdown #btnTopNotifOnlyUnread::after { content:'Sin leer'; font:700 12px 'Inter',sans-serif; color:#334155; white-space:nowrap; }
    #topNotifDropdown #btnTopNotifOnlyUnread[aria-pressed="true"] { background:#bae6fd !important; }
    #topNotifDropdown .notifGroup { border:0 !important; background:transparent !important; box-shadow:none !important; border-radius:0 !important; }
    #topNotifDropdown .notifGroupHead { border-radius:999px !important; border:0 !important; background:transparent !important; box-shadow:none !important; }
    #topNotifDropdown .notifGroupBody { gap:8px; background:transparent !important; border:0 !important; }
    #topNotifDropdown .notifCard { border-radius:28px !important; border:0 !important; background:rgba(15,23,42,.045) !important; box-shadow:none !important; padding:12px 16px !important; margin:0 !important; }
    #topNotifDropdown .notifCard::before { display:none !important; }
    #topNotifDropdown .notifCard.unread { background:rgba(2,132,199,.09) !important; }
    #topNotifDropdown .notifCard.desabastoActive { background:rgba(220,38,38,.09) !important; }
    #topNotifDropdown .notifCompactActions button, #topNotifDropdown .notifDigestOpenBtn, #topNotifDropdown .notifVerMas { border-radius:999px !important; }
    html.dark #topNotifDropdown .notifCard { background:rgba(255,255,255,.06) !important; }
    html.dark #topNotifDropdown .notifCard.unread { background:rgba(56,189,248,.13) !important; }
    html.dark #topNotifDropdown .notifCard.desabastoActive { background:rgba(248,113,113,.15) !important; }
    html.dark #topNotifDropdown .notifStat { background:rgba(56,189,248,.18) !important; }
    html.dark #topNotifDropdown #topNotifUnreadKpi { color:#e0f2fe !important; }
    html.dark #topNotifDropdown #btnTopNotifOnlyUnread { background:rgba(255,255,255,.08) !important; }
    html.dark #topNotifDropdown #btnTopNotifOnlyUnread::after { color:#e2e8f0; }
    html.dark #topNotifDropdown #btnTopNotifOnlyUnread[aria-pressed="true"] { background:rgba(56,189,248,.3) !important; }
  }
  @media (max-width:699.98px) { #hmIsla { display:none !important; } }
  `;

  /* ── Qué se anuncia ── */
  const limpio = (t) => String(t || '').replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+/g, ' ').trim();
  const meta = (m) => { try { return JSON.parse(m || '{}') || {}; } catch (e) { return {}; } };
  const hace = (ts) => (typeof window.formatNotifRelative === 'function' ? window.formatNotifRelative(ts) : '');

  function pendientes() {
    let items = [];
    try { items = (typeof LIVE_STATE !== 'undefined' && LIVE_STATE.notifications) || []; } catch (e) { /* aún sin sesión */ }
    const lista = [];
    items.forEach((n) => {
      if (!n || String(n.status || '').toUpperCase() === 'READ') return;
      const tipo = String(n.type || '').toUpperCase();
      const m = meta(n.meta_json);
      let peso = 0, tono = 'ojo', icono = 'warning', boton = 'Ver aviso';
      if (tipo === 'ALERTA_DESABASTO') { if (m.status !== 'activa') return; peso = 1; tono = 'mal'; boton = n.is_digest ? 'Ver unidades' : boton; }
      else if (tipo === 'ERROR') { peso = 2; tono = 'mal'; icono = 'error'; }
      else if (tipo === 'WARN') peso = 3;
      else if (m.event === 'PINOL_SOLICITADO') { peso = 4; icono = 'local_shipping'; }
      else return;
      lista.push({
        peso, tono, icono, boton,
        clave: `${n.id}|${n.title}`,
        titulo: limpio(n.title) || 'Aviso',
        detalle: hace(n.created_ts) || 'Sin leer',
        abrir: () => {
          if (n.is_digest && typeof window.openDesabastoCenter === 'function') window.openDesabastoCenter();
          else window.openNotifDetailModal?.(n.id);
        },
      });
    });
    const porAutorizar = window.ProgramacionesBandeja ? window.ProgramacionesBandeja.pendientes() : [];
    if (porAutorizar.length) lista.push({
      peso: 2.5, tono: 'ojo', icono: 'event_upcoming', boton: 'Autorizar',
      clave: `prog|${porAutorizar.map((p) => p.id).join(',')}`,
      titulo: porAutorizar.length === 1 ? '1 envío por autorizar' : `${porAutorizar.length} envíos por autorizar`,
      detalle: 'SINBA-SIS programado',
      abrir: () => window.ProgramacionesBandeja.abrir(),
    });
    (window.SIREVAQ_CAPACITACIONES || []).forEach((c) => lista.push({
      peso: 5, tono: 'info', icono: 'event', boton: 'Ver calendario',
      clave: `cap|${c.id}|${c.fecha}`,
      titulo: `Capacitación ${String(c.cuando || '').toLowerCase()}`,
      detalle: [c.tema, c.horario].filter(Boolean).join(' · '),
      abrir: () => window.openCalendarioCapacitaciones?.(),
    }));
    const hoy = new Date().toDateString();
    let guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(OCULTAS) || '{}'); } catch (e) { /* sin almacenamiento */ }
    const ocultas = guardado.dia === hoy ? guardado.claves || [] : [];
    return lista.filter((a) => !ocultas.includes(a.clave)).sort((a, b) => a.peso - b.peso);
  }

  function ocultarPorHoy(claves) {
    const hoy = new Date().toDateString();
    let g = {};
    try { g = JSON.parse(localStorage.getItem(OCULTAS) || '{}'); } catch (e) { /* sin almacenamiento */ }
    const previas = g.dia === hoy ? g.claves || [] : [];
    try { localStorage.setItem(OCULTAS, JSON.stringify({ dia: hoy, claves: [...new Set([...previas, ...claves])] })); } catch (e) { /* sin almacenamiento */ }
  }

  function iniciar() {
    const centro = document.querySelector('#mainHeader .hm-centro');
    const clima = $('hmClima');
    const cum = $('hmCum');
    if (!centro || !clima || !cum) return;
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));

    const isla = Object.assign(document.createElement('div'), { id: 'hmIsla', hidden: true });
    isla.innerHTML = '<button type="button" class="isla-abre" aria-expanded="false"></button>'
      + '<span class="isla-ico" aria-hidden="true"><span class="material-symbols-rounded"></span></span>'
      + '<span class="isla-texto" aria-hidden="true"><b></b><small></small></span>'
      + '<span class="isla-extra"><button type="button" class="isla-boton isla-accion"></button>'
      + '<button type="button" class="isla-boton isla-cerrar" aria-label="Ocultar por hoy" title="Ocultar por hoy"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></span>';
    centro.appendChild(isla);
    const buscador = $('topNotifSearchInput');
    if (buscador) { buscador.placeholder = 'Buscar'; buscador.setAttribute('aria-label', 'Buscar notificación'); }
    const abre = isla.querySelector('.isla-abre');
    const ico = isla.querySelector('.isla-ico');
    const texto = isla.querySelector('.isla-texto');
    const extra = isla.querySelector('.isla-extra');
    const accion = isla.querySelector('.isla-accion');

    /* ── Resortes: [valor, rigidez, freno]. Se pueden interrumpir a medio camino sin saltos. ── */
    const R = { a: [ALTO, 300, 28], b: [ALTO, 300, 28], c: [ALTO, 250, 25], ml: [ESCONDIDA, 230, 24], tx: [0, 200, 28], ex: [0, 260, 30], ka: [1, 420, 17], kb: [1, 420, 17], ki: [0, 380, 18] };
    Object.keys(R).forEach((k) => { const [x, s, d] = R[k]; R[k] = { x, t: x, v: 0, s, d }; });

    let aviso = null, avisos = [], abierta = false, corre = false, antes = 0, relojes = [];
    let naturales = { a: 0, b: 0 };
    const quieto = () => sinMovimiento.matches || document.hidden;

    function vecina(el, w, natural) {
      if (el.hidden) return;
      el.style.width = Math.max(0, w) + 'px';
      el.style.justifyContent = 'flex-start';   // al encoger se queda el icono, no el centro del contenido
      const poco = lim(w / ALTO);
      el.style.padding = w < ALTO ? `0 ${14 * poco}px 0 ${8 * poco}px` : '';
      el.style.marginRight = w < ALTO ? `${-HUECO * (1 - poco)}px` : '';
      el.style.opacity = w < 30 ? lim(w / 30) : '';
      el.style.visibility = w < 6 ? 'hidden' : '';
      const dato = el.querySelector('.hm-dato');
      if (dato) dato.style.opacity = lim((w - 82) / Math.max(1, natural - 82));
    }

    function pinta() {
      const c = Math.max(0, R.c.x);
      vecina(clima, R.a.x, naturales.a);
      vecina(cum, R.b.x, naturales.b);
      isla.style.width = c + 'px';
      isla.style.marginLeft = R.ml.x + 'px';
      isla.style.opacity = lim((R.ml.x - ESCONDIDA) / 30);
      clima.style.transform = `scale(${R.ka.x},${2 - R.ka.x})`;
      cum.style.transform = `scale(${R.kb.x},${2 - R.kb.x})`;
      ico.style.transform = `scale(${Math.max(0, R.ki.x)})`;
      const tx = lim(R.tx.x), ex = lim(R.ex.x);
      texto.style.opacity = tx;
      texto.style.transform = `translateX(${(1 - tx) * 10}px)`;
      texto.style.width = Math.max(0, c - 50 - 12 - ex * (extra.offsetWidth + 2)) + 'px';
      extra.style.opacity = ex;
      extra.style.transform = `translateX(${(1 - ex) * 16}px) scale(${.85 + .15 * ex})`;
      extra.style.visibility = ex < .05 ? 'hidden' : 'visible';
    }

    // Sin isla, las píldoras vuelven a su estilo propio (así su ancho sigue a su contenido).
    function soltar() {
      isla.hidden = true;
      [clima, cum].forEach((el) => {
        ['width', 'justifyContent', 'padding', 'marginRight', 'opacity', 'visibility', 'transform'].forEach((p) => { el.style[p] = ''; });
        const dato = el.querySelector('.hm-dato');
        if (dato) dato.style.opacity = '';
      });
    }

    function cuadro(t) {
      const dt = Math.min(.032, Math.max(0, (t - antes) / 1000));
      antes = t;
      let vivo = false;
      Object.values(R).forEach((s) => {
        for (let i = 0; i < 4; i++) { s.v += (-s.s * (s.x - s.t) - s.d * s.v) * dt / 4; s.x += s.v * dt / 4; }
        if (Math.abs(s.x - s.t) < .002 && Math.abs(s.v) < .02) { s.x = s.t; s.v = 0; } else vivo = true;
      });
      pinta();
      if (vivo) requestAnimationFrame(cuadro);
      else { corre = false; if (!aviso && !relojes.length) soltar(); }
    }

    function ir(metas) {
      Object.entries(metas).forEach(([k, v]) => { R[k].t = v; if (quieto()) { R[k].x = v; R[k].v = 0; } });
      if (quieto()) { pinta(); return; }
      if (!corre) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); }
    }

    const parar = () => { relojes.forEach(clearTimeout); relojes = []; };
    function luego(ms, fn) {
      if (quieto()) { fn(); return; }
      const id = setTimeout(() => { relojes = relojes.filter((r) => r !== id); fn(); }, ms);
      relojes.push(id);
    }
    function empuje(f) {
      if (quieto()) return;
      R.kb.v += f;
      luego(60, () => { R.ka.v += f * .6; ir({}); });
    }

    // Espacio libre al centro de la barra, entre la marca y los iconos.
    function espacio() {
      const fila = centro.parentElement.getBoundingClientRect();
      const marca = (centro.parentElement.querySelector('.logoCluster') || centro.parentElement.firstElementChild).getBoundingClientRect();
      const grupo = $('userControlsGroup').getBoundingClientRect();
      if (getComputedStyle(centro).position !== 'absolute') return grupo.left - marca.right - 24;
      const medio = fila.left + fila.width / 2;
      return 2 * Math.min(medio - marca.right, grupo.left - medio) - 24;
    }

    function natural(el) {
      if (el.hidden) return 0;
      const antesAncho = el.style.width, antesRelleno = el.style.padding;
      el.style.width = ''; el.style.padding = '';
      const w = el.offsetWidth;
      el.style.width = antesAncho; el.style.padding = antesRelleno;
      return w;
    }

    function medidas() {
      naturales = { a: natural(clima), b: natural(cum) };
      const libre = espacio();
      const juntas = naturales.a + naturales.b + CERRADA + HUECO * 2 <= libre;
      const a = juntas ? naturales.a : ALTO, b = juntas ? naturales.b : ALTO;
      const c = juntas ? CERRADA : Math.max(ALTO, Math.min(CERRADA, libre - VECINAS));
      // Al abrir, las vecinas quedan en círculo; si ni así cabe, se esconden mientras está abierta.
      const caben = libre - VECINAS >= 340;
      return { a, b, c, abierta: { a: caben ? ALTO : 0, b: caben ? ALTO : 0, c: Math.max(c, Math.min(ABIERTA, caben ? libre - VECINAS : libre)) } };
    }

    // Antes de moverlas, los resortes parten del ancho que las píldoras tienen en pantalla.
    function tomarAnchos() {
      [['a', clima], ['b', cum]].forEach(([k, el]) => { R[k].x = R[k].t = el.hidden ? 0 : el.offsetWidth; R[k].v = 0; });
    }

    function contenido() {
      isla.dataset.tono = aviso.tono;
      ico.firstChild.textContent = aviso.icono;
      const mas = avisos.length - 1;
      texto.querySelector('b').textContent = aviso.titulo;
      texto.querySelector('small').textContent = [mas > 0 ? `+${mas} más` : '', aviso.detalle].filter(Boolean).join(' · ');
      abre.setAttribute('aria-label', `${aviso.titulo}. ${aviso.detalle}${mas > 0 ? `. Hay ${mas} más` : ''}`);
      isla.title = aviso.titulo;
    }

    function abrir(si) {
      if (!aviso || abierta === si) return;
      parar();
      abierta = si;
      abre.setAttribute('aria-expanded', String(si));
      const m = medidas();
      if (m.abierta.c < 360) { accion.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">arrow_forward</span>'; accion.setAttribute('aria-label', aviso.boton); }
      else { accion.textContent = aviso.boton; accion.removeAttribute('aria-label'); }
      if (si) {
        ir({ a: m.abierta.a, b: m.abierta.b });
        luego(45, () => ir({ c: m.abierta.c, ml: 0, tx: 1, ki: 1 }));
        luego(170, () => ir({ ex: 1 }));
      } else {
        ir({ ex: 0 });
        luego(60, () => ir({ c: m.c, ml: 0, tx: m.c < 110 ? 0 : 1, ki: 1 }));
        luego(120, () => ir({ a: m.a, b: m.b }));
      }
    }

    // Nace como un círculo detrás del cumplimiento, lo empuja y se estira.
    function entrar() {
      if (isla.hidden) {
        tomarAnchos();
        isla.hidden = false;
        Object.assign(R.c, { x: ALTO, t: ALTO, v: 0 });
        Object.assign(R.ml, { x: ESCONDIDA, t: ESCONDIDA, v: 0 });
        Object.assign(R.ki, { x: 0, t: 0, v: 0 });
        pinta();
      }
      const m = medidas();
      contenido();
      ir({ ml: 0, a: m.a, b: m.b, ex: 0 });
      empuje(1.1);
      luego(70, () => ir({ ki: 1 }));
      luego(260, () => { ir({ c: m.c }); empuje(-.7); });
      luego(340, () => ir({ tx: m.c < 110 ? 0 : 1 }));
    }

    function salir() {
      const m = { a: natural(clima), b: natural(cum) };
      ir({ ex: 0, tx: 0 });
      luego(90, () => ir({ c: ALTO, a: m.a, b: m.b }));
      luego(300, () => { ir({ ml: ESCONDIDA, ki: 0 }); empuje(-.9); });
      if (quieto()) soltar();
    }

    function revisar() {
      avisos = escritorio.matches ? pendientes() : [];
      const nuevo = avisos[0] || null;
      if (!nuevo) {
        if (!aviso) return;
        parar(); aviso = null; abierta = false;
        abre.setAttribute('aria-expanded', 'false');
        if (escritorio.matches) salir(); else soltar();
        return;
      }
      if (aviso && aviso.clave === nuevo.clave) { aviso = nuevo; contenido(); return; }
      const habia = !!aviso;
      parar(); aviso = nuevo; abierta = false;
      abre.setAttribute('aria-expanded', 'false');
      if (!habia) { entrar(); return; }
      const m = medidas();
      ir({ ex: 0, tx: 0, ki: 0, a: m.a, b: m.b });
      luego(130, () => { contenido(); ir({ ki: 1, c: m.c, tx: m.c < 110 ? 0 : 1, ml: 0 }); });
    }

    abre.addEventListener('click', () => abrir(!abierta));
    window.addEventListener('sirevaq:cerrar-isla', () => abrir(false));
    accion.addEventListener('click', (e) => { e.stopPropagation(); const a = aviso; abrir(false); a?.abrir(); });
    isla.querySelector('.isla-cerrar').addEventListener('click', (e) => {
      e.stopPropagation();
      ocultarPorHoy(avisos.map((a) => a.clave));
      revisar();
    });
    document.addEventListener('click', (e) => { if (abierta && !isla.contains(e.target)) abrir(false); });
    document.addEventListener('keydown', (e) => { if (abierta && e.key === 'Escape') { abrir(false); abre.focus(); } });

    let pendiente = 0;
    const programar = (ms = 250) => { clearTimeout(pendiente); pendiente = setTimeout(revisar, ms); };
    ['topNotifBadge', 'topNotifListWrap'].forEach((id) => {
      const n = $(id);
      if (n) new MutationObserver(() => programar()).observe(n, { childList: true, subtree: true, characterData: true });
    });
    window.addEventListener('sirevaq:capacitaciones', () => programar());
    window.addEventListener('sirevaq:programaciones', () => programar());
    if (window.ProgramacionesBandeja?.pendientes().length) programar();

    // Cambios de ancho o del contenido de las vecinas: se vuelve a medir.
    function reacomodar() {
      if (!aviso || isla.hidden) return;
      parar();
      const m = medidas();
      if (abierta) ir({ a: m.abierta.a, b: m.abierta.b, c: m.abierta.c, ml: 0, tx: 1, ex: 1, ki: 1 });
      else ir({ a: m.a, b: m.b, c: m.c, ml: 0, tx: m.c < 110 ? 0 : 1, ex: 0, ki: 1 });
    }
    let medir = 0;
    const remedir = () => { clearTimeout(medir); medir = setTimeout(reacomodar, 120); };
    window.addEventListener('resize', remedir);
    window.addEventListener('sirevaq:clima', remedir);
    new MutationObserver(remedir).observe(cum, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    escritorio.addEventListener('change', () => { parar(); aviso = null; abierta = false; soltar(); programar(); });
    programar(900);
  }

  // header_muestra.js arma las píldoras al cargar el DOM; este va después.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
