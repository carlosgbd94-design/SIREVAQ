/* MUESTRA: rediseño en píldora de la versión móvil (mobile.html), el mismo lenguaje del escritorio.
   Encendido para todos: ?dock=0 lo apaga en este equipo (queda guardado) y ?dock=1 lo vuelve a encender.
   No rehace nada: restiliza los mismos elementos (mismos ids), así mobile_main.js los sigue
   actualizando igual. */
(function () {
  'use strict';
  const LLAVE = 'sirevaq_dock';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '1') localStorage.removeItem(LLAVE);
    if (q === '0') localStorage.setItem(LLAVE, '0');
    if (localStorage.getItem(LLAVE) === '0') return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const $ = (id) => document.getElementById(id);

  const CSS = `
  /* ── Cabecera: una sola barra de vidrio que se queda arriba ── */
  html.mm #mainApp > header { position:sticky; top:calc(8px + env(safe-area-inset-top, 0px)); z-index:900; width:auto; max-width:424px; align-self:stretch; margin:8px 12px 0; padding:5px 6px 5px 8px; gap:6px; border-radius:999px; background:var(--vd-bg, rgba(255,255,255,.38)); -webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); border:1px solid var(--vd-bd, rgba(255,255,255,.7)); box-shadow:var(--vd-sombra, 0 8px 28px rgba(15,23,42,.08)); }
  @media (min-width:448px) { html.mm #mainApp > header { align-self:center; width:424px; } }
  html.mm #mainApp > header .liquid-glass { background:transparent !important; border-color:transparent !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important; }
  html.mm #mainApp > header > div:first-child { padding:2px 6px; gap:9px; max-width:none; min-width:0; }
  html.mm #mainApp > header > div:first-child img { height:30px; }
  html.mm #mainApp > header > div:last-child { gap:2px; }
  html.mm #mainApp > header button { transition:background-color .15s ease !important; }
  html.mm #mainApp > header button:active { transform:none !important; background:rgba(15,23,42,.08) !important; }
  html.mm #mainApp > header button[aria-expanded="true"] { background:rgba(15,23,42,.08) !important; }

  /* ── Clima, cumplimiento e indicadores: una fila de píldoras ── */
  html.mm #mainApp > section[aria-label^="Resumen"] { display:flex; align-items:stretch; gap:8px; width:100%; padding:10px 12px 0; }
  html.mm #mainApp .kpi-chip, html.mm #mainApp .mis-indicadores { min-height:48px; height:48px; padding:0 12px 0 8px; gap:7px; border-radius:999px; }
  html.mm #mainApp .kpi-chip { flex:1 1 0; justify-content:center; }
  html.mm #mainApp > section:has(.mis-indicadores:not([hidden])) .kpi-chip { flex:0 1 auto; }
  /* Mientras carga («Cargando…») la fila no puede desbordar: eso descentraba la barra de abajo */
  html.mm #mainApp > section[aria-label^="Resumen"] > * { min-width:0; overflow:hidden; }
  html.mm #hdrClima { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:64px; }
  /* Con tres píldoras, el aro y el porcentaje bastan; el rótulo queda para el lector de pantalla */
  html.mm #mainApp > section:has(.mis-indicadores:not([hidden])) #chipCumplimiento .flex-col > .uppercase { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  html.mm #mainApp .kpi-chip .flex-col { line-height:1.15; }
  html.mm #mainApp .kpi-chip .flex-col > .uppercase { font-size:8px; letter-spacing:.08em; }
  html.mm #hdrClima, html.mm #lblCumplimientoVal { font-size:14px; font-variant-numeric:tabular-nums; }
  html.mm #lblClimaIcon { width:38px; height:38px; margin:0 -2px !important; }
  html.mm .kpi-chip:has(#lblClimaIcon) .flex-col > .uppercase, html.mm #lblCumplimientoRango { display:none !important; }
  html.mm #lblCumplimientoIcon { position:relative; width:34px; height:34px; min-width:34px !important; flex:none; border-radius:50%; background:conic-gradient(#059669 calc(var(--mm-pct, 0) * 1%), rgba(15,23,42,.09) 0); }
  html.mm #lblCumplimientoIcon::before { content:''; position:absolute; inset:3px; border-radius:50%; background:#fff; }
  html.mm #lblCumplimientoIcon > * { position:relative; }
  html.mm #lblCumplimientoIcon > .material-symbols-rounded { font-size:17px !important; }
  html.mm #lblCumplimientoIcon svg { width:24px; height:24px; }
  html.mm #mainApp .mis-indicadores { flex:1 1 0; min-width:0; grid-column:auto; padding:0 10px 0 12px; justify-content:center; }
  html.mm #mainApp .mis-indicadores > .material-symbols-rounded:last-child, html.mm .mis-indicadores-txt small { display:none; }
  html.mm .mis-indicadores-txt { flex:0 1 auto; }
  html.mm .mis-indicadores-txt b { font-size:11.5px; line-height:1.15; }
  html.mm .kpi-chip[data-cielo="sol"]      { background:linear-gradient(110deg,#fef3c7,#e0f2fe) !important; }
  html.mm .kpi-chip[data-cielo="parcial"]  { background:linear-gradient(110deg,#e0f2fe,#f1f5f9) !important; }
  html.mm .kpi-chip[data-cielo="nublado"], html.mm .kpi-chip[data-cielo="niebla"] { background:linear-gradient(110deg,#e2e8f0,#f1f5f9) !important; }
  html.mm .kpi-chip[data-cielo="llovizna"], html.mm .kpi-chip[data-cielo="lluvia"], html.mm .kpi-chip[data-cielo="tormenta"], html.mm .kpi-chip[data-cielo="noche"] { background:linear-gradient(110deg,#1e3a5f,#334155) !important; }
  html.mm .kpi-chip:is([data-cielo="llovizna"],[data-cielo="lluvia"],[data-cielo="tormenta"],[data-cielo="noche"]) #hdrClima { color:#fff !important; }

  /* ── Contenido: más cerca del inicio y todo redondeado ── */
  html.mm #captureContentArea { padding:18px 14px 8rem; }
  html.mm .panel-section > .biologic-card.liquid-glass:first-child { display:none; }
  html.mm #captureContentArea input:is([type="text"], [type="search"], [type="date"]), html.mm #captureContentArea select { border-radius:999px !important; padding-left:20px; padding-right:20px; }
  html.mm #captureContentArea textarea { border-radius:24px !important; }
  html.mm #captureContentArea :is(.biologic-card, .cascade-card, .mp-note) { border-radius:28px !important; }
  html.mm #captureContentArea input[type="number"] { border-radius:999px !important; }
  html.mm #btnAddSRCard { border-radius:999px !important; }
  html.mm #captureContentArea .cascade-field select { padding-left:12px; padding-right:18px; font-size:13px; }
  html.mm #captureContentArea :is(.dynamic-sr-card button, .cascade-field button, .cascade-field [class*="shelf"]) { border-radius:999px !important; }

  /* ── Barra inferior: píldora como la de escritorio (solo la sección activa lleva nombre) ── */
  html.mm .dock-container { display:flex; align-items:stretch; gap:2px; padding:5px; }
  html.mm #mobileCaptureDock .dock-item { flex:1 1 0; min-width:44px; min-height:48px; flex-direction:row; gap:7px; padding:0; }
  html.mm #mobileCaptureDock .dock-item.active { flex:0 0 auto; padding:0 18px 0 15px; }
  html.mm #mobileCaptureDock .dock-item:not(.active) .dock-label { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  html.mm #mobileCaptureDock .dock-item .dock-label { font-size:12.5px; font-weight:800; font-family:var(--sq-fuente-titulo,Poppins,sans-serif); white-space:nowrap; overflow-wrap:normal; letter-spacing:0; }
  html.mm #mobileCaptureDock .dock-item .material-symbols-rounded { font-size:23px !important; }
  html.mm #mobileCaptureDock .dock-indicator { top:5px; bottom:5px; border-radius:999px; box-shadow:none; }
  html.mm .dock-container { background:var(--vd-bg, rgba(255,255,255,.38)); -webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); border:1px solid var(--vd-bd, rgba(255,255,255,.7)); box-shadow:var(--vd-sombra-baja, 0 0 0 1px rgba(15,23,42,.035), 0 3px 10px rgba(15,23,42,.10), 0 12px 36px rgba(15,23,42,.18), 0 22px 90px 12px rgba(15,23,42,.23)); }

  /* ── Menús: salen de su botón y quedan debajo de la barra ── */
  html.mm :is(#profileDropdown, #topNotifDropdown, #archivosDropdown) { top:var(--mm-bajo, 70px); align-items:flex-start; justify-content:flex-end; padding:8px 12px 16px; background:rgba(15,23,42,.18); -webkit-backdrop-filter:none; backdrop-filter:none; animation:none; }
  html.mm :is(#profileDropdown, #topNotifDropdown, #archivosDropdown) .dropdown-card { border-radius:30px; max-height:100% !important; animation:mm-brota .34s cubic-bezier(.22,1.1,.36,1) both; }
  @keyframes mm-brota { from { opacity:0; transform:translateY(-10px); clip-path:circle(24px at var(--mm-ox, 90%) 0); } to { opacity:1; transform:none; clip-path:circle(150% at var(--mm-ox, 90%) 0); } }

  html.mm #profileDropdown .profile-tab-btn { border:0; border-radius:999px; min-height:40px; padding:8px 18px; }
  html.mm #profileDropdown .profile-tab-btn.active { background:rgba(15,23,42,.08); }
  html.mm #profileDropdown .profile-tab-btn:focus:not(:focus-visible) { outline:none; }
  html.mm #profileDropdown .profile-tab-btn:focus-visible { outline:2px solid #0284c7; outline-offset:1px; }
  html.mm.dark #profileDropdown .profile-tab-btn.active { background:rgba(255,255,255,.12); }

  html.mm #notifList span.uppercase { border-radius:999px !important; }
  html.mm #btnClearNotifs { border-radius:999px; min-height:36px; padding:0 14px; }

  /* Temporada invernal y fecha de pedido */
  html.mm #panelINFC .ic-vac { border-radius:999px; }
  html.mm #panelINFC .ic-vac-btn { border-radius:999px; padding-left:18px; }
  html.mm #panelINFC :is(.ic-pasos, .ic-resumen, .ic-grupo) { border-radius:28px; }
  html.mm #panelINFC :is(.ic-paso, .ic-sinmeta, .ic-historial, .ic-switch) { border-radius:24px; }
  html.mm #panelINFC .ic-hist-item { border-radius:999px; }
  html.mm #fechaPedidoBIOBox, html.mm #fechaPedidoBIOBox > * { border-radius:28px !important; }

  /* ── Supervisión ── */
  /* Sin cumplimiento (supervisión), el clima no ocupa todo el ancho */
  html.mm body.sup-mode #mainApp > section[aria-label^="Resumen"] .kpi-chip { flex:0 0 auto; padding:0 16px 0 12px; }
  html.mm body.sup-mode #captureContentArea > .panel-section { margin-top:0; }
  html.mm :is(.sv-scope, .sv-ro, .sv-avance, .sv-mas, .sv-kpi, .sv-mes, .sv-aviso, .sv-lista--sep, .sv-confirma, .sv-unidad, .sv-error) { border-radius:28px; }
  html.mm :is(.sv-buscar, .sv-wa, .sv-seg, .sv-seg-b, .sv-mini-i) { border-radius:999px; }
  html.mm .sv-lista--sep { overflow:hidden; }
  html.mm .sv-lista--sep .sv-unidad { border-radius:0; }
  html.mm body.sup-mode #captureContentArea :is(select, input:not([type="checkbox"]):not([type="radio"])) { border-radius:999px !important; }
  html.mm body.sup-mode #captureContentArea textarea { border-radius:24px !important; }
  html.mm body.sup-mode #captureContentArea :is(#infValRoot, #supCalRoot) button { border-radius:999px; }


  /* Perfil: botones y renglones en píldora */
  html.mm #profileDropdown :is(#profileTab_cuenta, #profileTab_mas) :is(button:not(#btnThemeToggleProfile), .rounded-xl, #calCapBanner) { border-radius:999px !important; }
  html.mm #profileDropdown #profileTab_cuenta :is(#btnProfileContactMobile, #btnProfileChangePasswordMobile, .rounded-xl) { padding-left:16px; padding-right:14px; }
  html.mm #btnThemeToggleProfile { border-radius:999px; }

  /* Perfil › Más: icono y texto alineados a la izquierda */
  html.mm #profileTab_mas button { justify-content:flex-start !important; text-align:left; gap:12px; padding:0 18px; min-height:48px; }
  html.mm #profileTab_mas button > .material-symbols-rounded { width:22px; flex:none; font-size:20px !important; text-align:center; }
  html.mm #profileTab_mas button span { text-align:left !important; }
  html.mm #profileDropdown #btnLogout { display:flex; align-items:center; justify-content:flex-start; gap:12px; padding:0 18px; height:48px; }
  html.mm #btnLogout::before { content:''; width:20px; height:20px; flex:none; margin:0 1px; background:currentColor; -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M15 8l4 4-4 4M19 12H9%27/%3E%3C/svg%3E") center / contain no-repeat; mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M15 8l4 4-4 4M19 12H9%27/%3E%3C/svg%3E") center / contain no-repeat; }

  /* Seis secciones en la barra (con Red de frío): un poco más juntas */
  html.mm .dock-container:has(#dockItemFRIO:not([hidden])) { gap:0; padding:5px 4px; }
  html.mm .dock-container:has(#dockItemFRIO:not([hidden])) .dock-item { min-width:36px !important; }
  html.mm .dock-container:has(#dockItemFRIO:not([hidden])) .dock-item.active { padding:0 11px !important; gap:5px !important; }
  html.mm .dock-container:has(#dockItemFRIO:not([hidden])) .dock-item.active .dock-label { font-size:12px !important; }
  html.mm #panelFRIO { margin-top:0; }

  /* ── Biológicos: la tarjeta se titula con la vacuna y va en dos columnas ── */
  html.mm .mm-resumen { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 12px; }
  html.mm .mm-resumen:empty { display:none; }
  html.mm .mm-resumen span { padding:7px 13px; border-radius:999px; background:rgba(15,23,42,.06); color:#334155; font-size:12px; font-weight:800; }
  html.mm .mm-resumen span.alerta { background:#fee2e2; color:#991b1b; }
  html.mm .mm-resumen span.ok { background:#d1fae5; color:#065f46; }
  html.mm .dynamic-sr-card.mm-titulada .card-header > span.uppercase { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  html.mm .mm-titulo { display:flex; flex-direction:column; min-width:0; line-height:1.2; }
  html.mm .mm-titulo b { font-size:16px; font-weight:800; color:#0f172a; font-family:var(--sq-fuente-titulo,Poppins,sans-serif); }
  html.mm .mm-titulo small { font-size:12px; font-weight:700; color:#475569; }
  html.mm .dynamic-sr-card .cascade-inputs { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 10px; }
  html.mm .dynamic-sr-card .cascade-field { display:flex; flex-direction:column; align-items:stretch; gap:4px; margin:0; min-width:0; }
  html.mm .dynamic-sr-card .cascade-field > label { width:auto; font-size:12px; }
  html.mm .dynamic-sr-card .cascade-field :is(select, input[type="date"]) { width:100%; min-width:0; height:44px; }
  html.mm .dynamic-sr-card .sr-cad-badge { display:flex; align-items:center; justify-content:center; width:100%; height:44px; }
  html.mm .dynamic-sr-card .cascade-field:is(:has(.sr-tipo-select), :has(.sr-bio-select)) { grid-column:1 / -1; }
  /* Recepción y cantidad comparten renglón; el tipo (texto largo) va al final */
  html.mm .dynamic-sr-card .cascade-field:has(.sr-tipo-select) { order:1; }
  html.mm #captureContentArea .dynamic-sr-card input[type="date"] { padding:0 8px 0 12px; font-size:13px; }
  html.mm .dynamic-sr-card .touch-stepper-wrap { gap:3px; }
  html.mm .dynamic-sr-card .touch-stepper-wrap input { min-width:0; padding:0; height:44px; }
  html.mm .dynamic-sr-card .stepper-btn { flex:none; width:44px; min-width:44px; height:44px; padding:0; }
  html.mm .dynamic-sr-card .card-header { justify-content:flex-start; gap:8px; }
  html.mm .dynamic-sr-card.mm-titulada .cascade-field:has(.sr-bio-select:disabled) { display:none; }

  /* ── Pedido: existencia y pedido lado a lado ── */
  html.mm #bioCardsContainer .cascade-inputs { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 12px; }
  html.mm #bioCardsContainer .cascade-inputs > :not(.cascade-field) { grid-column:1 / -1; }
  html.mm #bioCardsContainer .cascade-field { display:flex; flex-direction:column; align-items:stretch; gap:6px; margin:0; min-width:0; }
  html.mm #bioCardsContainer .cascade-field > label { width:auto; text-align:center; font-size:12px; }
  html.mm #bioCardsContainer .touch-stepper-wrap { gap:4px; }
  html.mm #bioCardsContainer .touch-stepper-wrap input { min-width:0; padding:0; }
  html.mm #bioCardsContainer .stepper-btn { flex:none; width:44px; min-width:44px; padding:0; }

  /* ── Temporada invernal: controles redondos ── */
  html.mm #panelINFC button:not(.ic-vac-btn):not(.ayuda-btn) { border-radius:999px; }

  html.mm.dark .mm-resumen span { background:rgba(255,255,255,.09); color:#e2e8f0; }
  html.mm.dark .mm-resumen span.alerta { background:rgba(248,113,113,.18); color:#fecaca; }
  html.mm.dark .mm-resumen span.ok { background:rgba(52,211,153,.18); color:#a7f3d0; }
  html.mm.dark .mm-titulo b { color:#f1f5f9; }
  html.mm.dark .mm-titulo small { color:#b4bcc8; }

  /* En pantallas muy angostas la barra fija de «Guardar» tapaba un renglón de campos del editor */
  @media (max-width:340px) { html.mm .sv-barra-accion:has(#svMxGuardar) { position:static; } }

  /* ── Oscuro ── */
  html.mm.dark #mainApp > header { background:var(--vd-bg, rgba(14,14,16,.58)); border-color:var(--vd-bd, rgba(255,255,255,.1)); }
  html.mm.dark #mainApp > header button:is(:active, [aria-expanded="true"]) { background:rgba(255,255,255,.12) !important; }
  html.mm.dark #lblCumplimientoIcon { background:conic-gradient(#34d399 calc(var(--mm-pct, 0) * 1%), rgba(255,255,255,.14) 0); }
  html.mm.dark #lblCumplimientoIcon::before { background:#0f1115; }
  html.mm.dark .kpi-chip[data-cielo] { background:var(--oui-glass) !important; }
  html.mm.dark .kpi-chip[data-cielo] #hdrClima { color:#f1f5f9 !important; }
  html.mm.dark .dock-container { background:var(--vd-bg, rgba(14,14,16,.58)); border-color:var(--vd-bd, rgba(255,255,255,.1)); }

  @media (max-width:340px) { html.mm .mis-indicadores-txt { display:none; } html.mm #mainApp .mis-indicadores { flex:0 0 48px; } }
  @media (prefers-reduced-motion:reduce) { html.mm .dropdown-card { animation:none !important; } }
  `;

  const MENUS = [['btnNotifToggle', 'topNotifDropdown'], ['btnFilesToggle', 'archivosDropdown'], ['btnProfileToggle', 'profileDropdown']];

  function iniciar() {
    const cabecera = document.querySelector('#mainApp > header');
    if (!cabecera) return;
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
    document.documentElement.classList.add('mm');

    // El menú abre pegado al borde de la barra y crece desde el botón tocado.
    MENUS.forEach(([idBtn, idMenu]) => {
      const btn = $(idBtn);
      const menu = $(idMenu);
      if (!btn || !menu) return;
      btn.addEventListener('click', () => {
        menu.style.setProperty('--mm-bajo', Math.round(cabecera.getBoundingClientRect().bottom) + 'px');
        const r = btn.getBoundingClientRect();
        requestAnimationFrame(() => {
          const caja = menu.querySelector('.dropdown-card')?.getBoundingClientRect();
          if (caja) menu.style.setProperty('--mm-ox', Math.round(r.left + r.width / 2 - caja.left) + 'px');
        });
      }, true);
      const marcar = () => btn.setAttribute('aria-expanded', String(!menu.classList.contains('hidden')));
      new MutationObserver(marcar).observe(menu, { attributes: true, attributeFilter: ['class'] });
      marcar();
    });

    // Pestaña de Red de frío: la habilita mobile_main.js según el perfil
    const frio = $('dockItemFRIO');
    if (frio) {
      const ver = () => { frio.hidden = frio.dataset.disponible !== 'si'; window.dispatchEvent(new Event('resize')); };
      new MutationObserver(ver).observe(frio, { attributes: true, attributeFilter: ['data-disponible'] });
      ver();
    }

    // Resúmenes de Biológicos y Pedido: solo leen lo que ya está en pantalla
    const resumenDe = (cont) => {
      const r = document.createElement('div');
      r.className = 'mm-resumen';
      r.setAttribute('role', 'status');
      cont.before(r);
      return r;
    };
    const pon = (r, partes) => {
      const html = partes.map(([t, c]) => `<span class="${c || ''}">${t}</span>`).join('');
      if (r.dataset.html !== html) { r.dataset.html = html; r.innerHTML = html; }
    };
    const seguir = (cont, pintar) => {
      let t = 0;
      const luego = () => { clearTimeout(t); t = setTimeout(pintar, 120); };
      new MutationObserver(luego).observe(cont, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class'] });
      cont.addEventListener('input', luego);
      cont.addEventListener('change', luego);
      document.querySelector('.dock-container')?.addEventListener('click', luego);
      luego();
    };
    const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

    const sr = $('srCardsContainer');
    if (sr) {
      const res = resumenDe(sr);
      seguir(sr, () => {
        const vacunas = new Set();
        let registros = 0, porCaducar = 0;
        sr.querySelectorAll(':scope > .dynamic-sr-card').forEach((card) => {
          const sel = card.querySelector('.sr-bio-select');
          const nombre = sel && sel.value ? sel.options[sel.selectedIndex].text : '';
          const cant = card.querySelector('.sr-qty-input')?.value;
          const cab = card.querySelector('.card-header');
          let titulo = cab.querySelector('.mm-titulo');
          if (!titulo) { titulo = document.createElement('div'); titulo.className = 'mm-titulo'; titulo.innerHTML = '<b></b><small></small>'; cab.prepend(titulo); }
          const b = nombre || 'Nuevo registro';
          const sm = cant === '' || cant == null ? 'Sin cantidad' : plural(+cant, 'frasco', 'frascos');
          if (titulo.firstChild.textContent !== b) titulo.firstChild.textContent = b;
          if (titulo.lastChild.textContent !== sm) titulo.lastChild.textContent = sm;
          card.classList.add('mm-titulada');
          registros++;
          if (nombre) vacunas.add(nombre);
          if (card.querySelector('.sr-cad-badge.shelf-life-danger')) porCaducar++;
        });
        const partes = [];
        if (registros) partes.push([plural(registros, 'registro', 'registros')], [plural(vacunas.size, 'vacuna', 'vacunas')]);
        if (porCaducar) partes.push([porCaducar + ' por caducar', 'alerta']);
        pon(res, partes);
      });
    }

    const ped = $('bioCardsContainer');
    if (ped) {
      const res = resumenDe(ped);
      seguir(ped, () => {
        const marcas = [...ped.querySelectorAll('.stock-val-badge')];
        const hechas = marcas.filter((m) => !/sin captura/i.test(m.textContent)).length;
        pon(res, marcas.length ? [[`${hechas} de ${marcas.length} con captura`, hechas === marcas.length ? 'ok' : '']] : []);
      });
    }

    // El cielo de la píldora de clima y el aro de cumplimiento siguen a lo que pinta mobile_main.js.
    const icono = $('lblClimaIcon');
    const valor = $('lblCumplimientoVal');
    const CIELOS = { 'clear-day': 'sol', 'clear-night': 'noche', 'partly-cloudy-day': 'parcial', 'partly-cloudy-night': 'noche', overcast: 'nublado', fog: 'niebla', drizzle: 'llovizna', rain: 'lluvia', snow: 'parcial', thunderstorms: 'tormenta' };
    const cielo = () => {
      const chip = icono?.closest('.kpi-chip');
      if (chip) chip.dataset.cielo = CIELOS[icono.getAttribute('src').split('/').pop().replace('.svg', '')] || 'parcial';
    };
    const aro = () => $('chipCumplimiento')?.style.setProperty('--mm-pct', Math.max(0, Math.min(100, parseFloat(valor.textContent) || 0)));
    if (icono) { new MutationObserver(cielo).observe(icono, { attributes: true, attributeFilter: ['src'] }); cielo(); }
    if (valor) { new MutationObserver(aro).observe(valor, { childList: true, characterData: true, subtree: true }); aro(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
