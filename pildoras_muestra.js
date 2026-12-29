/* MUESTRA: un mismo lenguaje de píldora para menús y ventanas de escritorio.
   Regla única: lo que se abre nace del botón que se tocó y regresa a él al cerrarse. Además, solo hay un
   menú abierto a la vez y las pestañas comparten una marca que se desliza. No cambia qué hace cada
   botón ni qué hay en cada pantalla: solo observa lo que la app abre y cierra. Misma bandera (?dock=1). */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const escritorio = window.matchMedia('(min-width:320px)');
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);
  const RESORTE = 'linear(0,.009,.037 2.2%,.15 4.8%,.5 10.4%,.74 14.8%,.9 19%,1.005 24%,1.045 29%,1.052 33%,1.033 40%,1.005 50%,.997 60%,1)';
  const ABRE = 560, CIERRA = 240;

  const CSS = `
  @media (min-width:320px) {
    /* Una sola respuesta al presionar */
    html.pd-on button:not(:disabled):active { scale:.97; }

    /* ── Tarjeta de perfil: sale de su botón y queda debajo del header, sin taparlo ── */
    html.pd-on #profileDropdown { animation:none !important; transition:none !important; transform:none !important; }
    html.pd-on #profileDropdown:not(.hidden) { border-radius:32px !important; box-shadow:0 16px 40px -18px rgba(15,23,42,.35) !important; }
    html.pd-on #profileDropdown .pf-head { padding:12px 12px 10px 14px; }
    html.pd-on #profileDropdown .pf-avatar { background:#bae6fd; color:#075985; box-shadow:none; }
    html.pd-on #profileDropdown .pf-ident { flex:1; }
    html.pd-on #profileDropdown .pd-cerrar { flex:none; width:38px; height:38px; min-width:0; min-height:0; margin:0; padding:0; border:0 !important; border-radius:999px !important; display:grid; place-items:center; cursor:pointer; background:rgba(100,116,139,.12) !important; color:#334155 !important; box-shadow:none !important; }
    html.pd-on #profileDropdown .pf-tabs { position:relative; gap:0; padding:4px; border-radius:999px; }
    html.pd-on #profileDropdown .pf-tabs .profile-card-tab { position:relative; z-index:1; border-radius:999px !important; background:transparent !important; box-shadow:none !important; color:#475569 !important; }
    html.pd-on #profileDropdown .pf-tabs .profile-card-tab[aria-selected="true"] { color:#075985 !important; }
    html.pd-on #profileDropdown .pf-group { background:transparent; border-radius:0; overflow:visible; display:flex; flex-direction:column; gap:6px; }
    html.pd-on #profileDropdown .pf-group::after { display:none; }
    html.pd-on #profileDropdown .pf-group .pf-row { background-image:none; background-color:var(--pf-fill); border-radius:999px; min-height:54px; padding:8px 14px 8px 9px; }
    html.pd-on #profileDropdown .pf-group .pf-row--btn:hover { background-color:var(--pf-hover); }
    html.pd-on #profileDropdown .pf-group .pf-row--split { padding:0 6px 0 0; }
    html.pd-on #profileDropdown .pf-link { border-radius:999px; padding-left:9px; }
    html.pd-on #profileDropdown .pf-iconbtn { align-self:center; width:42px; height:42px; min-height:42px; border:0; border-radius:999px !important; }
    html.pd-on #profileDropdown .pf-ico { width:36px; height:36px; border-radius:50%; }
    html.pd-on #profileDropdown #profileActionsRow { border-top:0; padding-top:6px; }
    html.pd-on #profileDropdown .pf-action { border-radius:999px !important; box-shadow:none !important; }
    html.pd-on #profileDropdown #calCapBanner { border-radius:22px !important; }

    /* ── Menú de secciones de la botonera ── */
    html.pd-on #navDock .nd-menu { border-radius:30px; padding:8px; gap:4px; box-shadow:0 16px 40px -18px rgba(15,23,42,.35); }
    html.pd-on #navDock .nd-opcion { border-radius:999px; min-height:44px; }
    html.pd-on #navDock .nd-seccion .material-symbols-rounded:last-child { transition:rotate .35s ${RESORTE}; }
    html.pd-on #navDock .nd-seccion[aria-expanded="true"] .material-symbols-rounded:last-child { rotate:180deg; }

    /* ── Ventanas ── */
    html.pd-on :is(.overlay,.modalOverlay) > .modal, html.pd-on :is(#pinolEntregaModal,#pinolBatchModal,#createUserModal) > .modal,
    html.pd-on .notif-modal-card, html.pd-on .spm-preview-card, html.pd-on .evd-card {
      border-radius:32px !important; animation:none !important; transition:none !important; transform:none !important; }
    html.pd-on .modal :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), select) { border-radius:999px !important; }
    html.pd-on .modal textarea { border-radius:22px !important; }
    html.pd-on :is(.modal,.notif-modal-card,.spm-preview-card) button { border-radius:999px !important; }

    html.pd-on .modal.exp-modal :is(select, input:not([type="checkbox"]):not([type="radio"])) { border-radius:999px !important; padding-left:18px !important; padding-right:18px !important; }
    html.pd-on .modal.exp-modal .exp-switch { border-radius:999px !important; padding-left:18px; padding-right:18px; }

    /* ── Ventanas sin bloques fuertes: encabezados claros y acciones en celeste suave ── */
    html.pd-on .modalHead { background:#f0f9ff !important; background-image:none !important; color:#0f172a !important; }
    html.pd-on .modalHead :is(h1, h2, h3, h4, p, small, .modalTitle, .modalSub, .modalSubtitle) { color:#0f172a !important; -webkit-text-fill-color:currentColor !important; }
    html.pd-on .modalHead .modalEyebrow, html.pd-on .modalHead .modalEyebrow * { color:#075985 !important; -webkit-text-fill-color:currentColor !important; }
    html.pd-on .modalHead .js1-modal-close-x, html.pd-on .modalHead .js1-modal-close-x * { color:#334155 !important; }
    html.pd-on .modalHead .js1-modal-close-x { background:rgba(100,116,139,.14) !important; border-color:transparent !important; }
    html.pd-on body :is(.modal .btn-premium-action, #btnSaveMyPassword, #btnForgotSend, #btnMagicLinkSend, #btnDoExport, #btnSaveBCGApertura, #btnSubmitCreateUser, #btnSaveBioEditModal, .notif-btn-primary, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, #btnLogin):not(#_pd1):not(#_pd2) { background:#e0f2fe !important; background-image:none !important; color:#075985 !important; border:1px solid #bae6fd !important; box-shadow:none !important; }
    html.pd-on body :is(.modal .btn-premium-action, #btnSaveMyPassword, #btnForgotSend, #btnMagicLinkSend, #btnDoExport, #btnSaveBCGApertura, #btnSubmitCreateUser, #btnSaveBioEditModal, .notif-btn-primary, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, #btnLogin):not(#_pd1):not(#_pd2) * { color:#075985 !important; -webkit-text-fill-color:currentColor !important; }
    html.pd-on body :is(#pinolEntregaModal, #pinolBatchModal) :is(input:not([type="checkbox"]), select):not(#_pd1):not(#_pd2) { border-radius:999px !important; padding-left:18px !important; padding-right:18px !important; }
    html.pd-on body #btnConfirmarEImprimirPinol { background:#dcfce7 !important; background-image:none !important; color:#14532d !important; border:1px solid #bbf7d0 !important; box-shadow:none !important; border-radius:999px !important; }
    html.pd-on body #btnConfirmarEImprimirPinol * { color:#14532d !important; }
    html.dark.pd-on body :is(#btnConfirmarEImprimirPinol, #btnConfirmarBatchPinol) { background:rgba(52,211,153,.2) !important; color:#d1fae5 !important; border-color:transparent !important; }
    html.dark.pd-on body :is(#btnConfirmarEImprimirPinol, #btnConfirmarBatchPinol) * { color:#d1fae5 !important; }
    html.pd-on body #btnConfirmarBatchPinol { background:#dcfce7 !important; color:#14532d !important; border:1px solid #bbf7d0 !important; box-shadow:none !important; border-radius:999px !important; }
    html.pd-on body #btnConfirmarBatchPinol * { color:#14532d !important; }
    html.pd-on body :is(#btnLogin, #btnMagicLink, #btnDoExport, #btnSubmitCreateUser, #btnSaveBCGApertura, #btnSaveBioEditModal):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
    html.dark.pd-on .modalHead { background:rgba(56,189,248,.1) !important; }
    html.dark.pd-on .modalHead :is(h1, h2, h3, h4, p, small, .modalTitle, .modalSub, .modalSubtitle, .modalEyebrow, .modalEyebrow *) { color:#e2e8f0 !important; }
    html.dark.pd-on body :is(.modal .btn-premium-action, #btnSaveMyPassword, #btnForgotSend, #btnMagicLinkSend, #btnDoExport, #btnSaveBCGApertura, #btnSubmitCreateUser, #btnSaveBioEditModal, .notif-btn-primary, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, #btnLogin):not(#_pd1):not(#_pd2) { background:rgba(56,189,248,.22) !important; color:#e0f2fe !important; border-color:transparent !important; }
    html.dark.pd-on body :is(.modal .btn-premium-action, #btnSaveMyPassword, #btnForgotSend, #btnMagicLinkSend, #btnDoExport, #btnSaveBCGApertura, #btnSubmitCreateUser, #btnSaveBioEditModal, .notif-btn-primary, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, #btnLogin):not(#_pd1):not(#_pd2) * { color:#e0f2fe !important; }

    /* ── Explorador de evidencias ── */
    html.pd-on .evd-card .evd-tabs { position:relative; border-radius:999px; }
    html.pd-on .evd-card .evd-tab { position:relative; z-index:1; border-radius:999px !important; background:transparent !important; box-shadow:none !important; }
    html.pd-on .evd-card :is(.evd-select, input[type="search"], input[type="text"], input[type="date"], .evd-header-icon) { border-radius:999px !important; }
    html.pd-on .evd-card .evd-header-actions button { border-radius:999px !important; }
    html.pd-on .evd-card .evd-grupo-picker { grid-template-columns:repeat(auto-fill, minmax(330px, 1fr)) !important; }
    html.pd-on .evd-card .evd-grupo-card { border-radius:999px !important; padding-left:12px !important; }
    html.pd-on .evd-card .evd-grupo-card-icon { border-radius:50% !important; }

    /* ── Dentro de cada sección: controles en píldora (columnas y listas no cambian) ── */
    html.pd-on :is(.ip-control, .ip-btn, .cvc-seg, .cvc-seg-btn, .src-pill-input, .vx-btn, .miniBtn, .ghostBtn, .rs-herr__btn,
      .exportQuickBtn, .meta-exp-btn, .meta-camp-select, .searchable-select-input, .ci-input, .cn-chip, .cn-seg, .cn-seg-btn,
      .cn-mas, .vac-seg, .vac-btn, .marca-seg, .marca-btn, .frs-btn, select.frs-field, input.frs-field, .sgb-filter,
      .spm-pill-select-custom, .spm-btn-icon-custom, .spm-input-num-clean, .spm-unit-card-item, .rt-busca, .rt-chip, .rt-orden,
      .sr-bio-select, .sr-lote-select, .sr-tipo-select, .sr-recepcion-input, .sr-cantidad-input, .cp-add-btn, .cp-date,
      .modern-input-group, .btn-premium-action, .status-pill) { border-radius:999px !important; }

    /* Todo selector y campo de una línea, en píldora */
    html.pd-on body :is(#_pd, select:not([multiple]):not([size]), input[type="text"], input[type="search"], input[type="date"], input[type="month"], input[type="number"], input[type="email"], input[type="tel"], input[type="password"]):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
    html.pd-on body textarea { border-radius:22px !important; }
    html.pd-on body :is(#btnExportRdaToggle, #rdaViewToggleContainer, #rdaViewToggleContainer button, #btnSendNotification, .vac-btn, .ci-input, .ip-control):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
    html.pd-on #rdaViewToggleContainer { position:relative; }
    html.pd-on #rdaViewToggleContainer button { position:relative; z-index:1; background:transparent !important; box-shadow:none !important; }

    /* Bloques: esquinas amplias, en la misma familia que las píldoras */
    html.pd-on :is(.cp-hero, .cp-card, .kpiCard, .rda-kpi-card, .cn-ritmo, .spm-header-bar, .spm-sidebar-box, .spm-main-editor-box,
      .pinolBannerAlert) { border-radius:28px !important; }
    html.pd-on :is(.cp-note, .cp-listwrap, .ci-tile, .rl-card, .tableWrap, .cn-hall, .rs-nota, .vl-resumen, .vl-leyenda, .frs-box,
      .frs-kpi, .frs-scroll, .liveFeedItem, .fieldCard, .fc-tile) { border-radius:22px !important; }
    html.pd-on :is(.ci-ico, .rda-icon-box, .kpiIcon, .cp-hero-ico, .cp-toggle-ico) { border-radius:50% !important; }

    /* Guardar: celeste suave en lugar del azul fuerte */
    html.pd-on .spm-btn-icon-custom.spm-btn-icon-primary-custom { background:#bae6fd !important; color:#075985 !important; border-color:transparent !important; box-shadow:none !important; }
    html.pd-on .spm-btn-icon-custom.spm-btn-icon-primary-custom * { color:#075985 !important; }
    html.dark.pd-on .spm-btn-icon-custom.spm-btn-icon-primary-custom { background:rgba(56,189,248,.24) !important; }
    html.dark.pd-on .spm-btn-icon-custom.spm-btn-icon-primary-custom * { color:#e0f2fe !important; }

    /* ── Marca que se desliza entre pestañas ── */
    .pd-marca { position:absolute; left:0; top:0; border-radius:999px; background:#bae6fd; pointer-events:none; z-index:0; opacity:0; }
    .pd-marca.pd-lista { opacity:1; transition:translate .5s ${RESORTE}, width .5s ${RESORTE}; }

    /* Cascarón que regresa al botón al cerrar */
    @keyframes pd-brota { from { opacity:0; scale:.92; translate:0 -8px; } }
    html.pd-on .tarjeta-unidades-arf { border-radius:28px !important; animation:pd-brota .45s ${RESORTE} both; transform-origin:top center; }
    html.pd-on :is(#modalOverlay > .modal-caja, #detalleSISOverlay > .detalle-hoja, .modal-fondo > .modal-hoja) { border-radius:32px !important; animation:none !important; transition:none !important; }
    html.pd-on :is(.modal-caja, .detalle-hoja, .modal-hoja, .panel-exportar, .panel-pendientes) :is(button, .btn):not(#_pd1):not(#_pd2) { border-radius:999px !important; }

    .pd-eco { position:fixed; margin:0; pointer-events:none; z-index:100000; box-sizing:border-box; }

    /* ── Temporada invernal: selector de vacuna tintado y franja lateral suave ── */
    html.pd-on .vx-btn { border-radius:999px; border-width:1.5px; transition:background-color .3s ease, border-color .3s ease, color .3s ease, transform .3s ${RESORTE}; }
    html.pd-on .vx-btn[aria-pressed="true"]:not(#_pd1):not(#_pd2) { background:color-mix(in srgb, var(--vx) 13%, transparent); border-color:color-mix(in srgb, var(--vx) 55%, transparent); color:color-mix(in srgb, var(--vx) 78%, #000); }
    html.pd-on .vx-btn[aria-pressed="true"] .vx-ico { background:color-mix(in srgb, var(--vx) 18%, transparent); color:var(--vx); }
    html.pd-on .vx-btn:active { transform:scale(.97); }
    html.pd-on #influenzaCaptureGroupsContainer:not([hidden]) { border-left:0; padding-left:0; box-shadow:inset 3px 0 0 -0px rgba(159,34,65,.0); }
    html.dark.pd-on .vx-btn[aria-pressed="true"]:not(#_pd1):not(#_pd2) { color:#f1f5f9; background:color-mix(in srgb, var(--vx) 26%, transparent); }
    html.dark.pd-on .vx-btn:not([aria-pressed="true"]) { background:rgba(255,255,255,.05); color:#cbd5e1; border-color:rgba(255,255,255,.14); }
    /* ── Carga de reporte SIS y subir evidencias: la misma píldora tintada ── */
    html.pd-on #modalUploadCSV > div { border-radius:32px !important; }
    html.pd-on #modalUploadCSV #csvDropZone { border-radius:28px !important; transition:background-color .25s ease, border-color .25s ease, transform .3s ${RESORTE}; }
    html.pd-on #modalUploadCSV #csvDropZone.dragover, html.pd-on #modalUploadCSV #csvDropZone:hover { transform:scale(1.01); }
    html.pd-on #modalUploadCSV button.rounded-full:not(#btnConfirmUploadCSV):not(#_pd1) { background:rgba(15,23,42,.06) !important; border:1px solid rgba(15,23,42,.12) !important; color:#334155 !important; box-shadow:none !important; }
    html.pd-on #modalUploadCSV #btnConfirmUploadCSV:not(:disabled):not(#_pd1) { background:#e0f2fe !important; color:#075985 !important; border:1px solid #bae6fd !important; box-shadow:none !important; }
    html.pd-on #modalUploadCSV #btnConfirmUploadCSV:not(:disabled) * { color:inherit !important; }
    html.pd-on #modalUploadCSV #btnConfirmUploadCSV:disabled { background:rgba(15,23,42,.05) !important; color:#94a3b8 !important; border:1px solid rgba(15,23,42,.08) !important; }
    html.dark.pd-on #modalUploadCSV button.rounded-full:not(#btnConfirmUploadCSV):not(#_pd1) { background:rgba(255,255,255,.07) !important; border-color:rgba(255,255,255,.16) !important; color:#e2e8f0 !important; }
    html.dark.pd-on #modalUploadCSV #btnConfirmUploadCSV:not(:disabled):not(#_pd1) { background:rgba(56,189,248,.22) !important; color:#e0f2fe !important; border-color:rgba(56,189,248,.5) !important; }
    html.dark.pd-on #modalUploadCSV #btnConfirmUploadCSV:disabled { background:rgba(255,255,255,.05) !important; color:#64748b !important; border-color:rgba(255,255,255,.08) !important; }
    html.dark.pd-on #modalUploadCSV > div { background:#0e0e10 !important; border-color:rgba(255,255,255,.1) !important; }
    html.dark.pd-on #modalUploadCSV #csvDropZone { background:rgba(255,255,255,.04) !important; border-color:rgba(255,255,255,.22) !important; }
    html.dark.pd-on #modalUploadCSV > div > div:last-child { background:transparent !important; }
    html.dark.pd-on #modalUploadCSV :is(select, .bg-white) { background-color:rgba(255,255,255,.07) !important; color:#f1f5f9 !important; border-color:rgba(255,255,255,.16) !important; }
    /* ── Explorador de evidencias: barra de herramientas en una sola fila, más lugar para la lista ── */
    html.pd-on .evd-overlay { background:rgba(15,23,42,.42); }
    html.pd-on .evd-card { border-radius:32px; height:min(920px,95vh); }
    html.pd-on .evd-header { padding:14px 24px; }
    html.pd-on .evd-toolbar { flex-direction:row; flex-wrap:wrap; align-items:center; gap:10px 14px; padding:10px 24px; background:transparent; }
    html.pd-on .evd-tabs { margin:0; border-radius:999px; }
    html.pd-on .evd-tab { border-radius:999px !important; height:34px; }
    html.pd-on .evd-filters { flex:1 1 520px; width:auto; }
    html.pd-on :is(.evd-search, .evd-select, .evd-date, .evd-clear-btn) { height:38px !important; }
    html.pd-on .evd-table-wrap { padding:0 24px 8px; }
    html.pd-on .evd-gt-head { background:rgba(15,23,42,.045); color:#64748b; border-bottom:0; }
    html.pd-on .evd-gt-head:first-child { border-radius:999px 0 0 999px; padding-left:20px; }
    html.pd-on .evd-gt-head:last-child { border-radius:0 999px 999px 0; padding-right:20px; }
    html.pd-on .evd-gt-group { background:transparent; }
    html.pd-on .evd-gtable { animation:pd-lista .34s ${RESORTE} both; }
    html.pd-on .evd-grupo-picker { animation:pd-lista .38s ${RESORTE} both; }
    html.pd-on .evd-grupo-card { border-radius:999px !important; transition:transform .25s ${RESORTE}, background-color .2s ease; }
    @media (hover:hover) and (pointer:fine) { html.pd-on .evd-grupo-card:hover { transform:translateY(-3px); } }
    html.pd-on .evd-footer { padding:10px 24px; }
    @keyframes pd-lista { from { opacity:0; translate:0 10px; } }
    html.dark.pd-on .evd-overlay { background:rgba(0,0,0,.6); }
    html.dark.pd-on .evd-card { background:#0e0e10; border:1px solid rgba(255,255,255,.1); }
    html.dark.pd-on .evd-gt-head { background:rgba(255,255,255,.06); color:#94a3b8; }
    html.dark.pd-on .evd-tabs { background:rgba(255,255,255,.07); }
    html.dark.pd-on .evd-tab.active { background:rgba(56,189,248,.22); color:#e0f2fe; box-shadow:none; }
    html.dark.pd-on :is(.evd-search, .evd-select, .evd-date) { background:rgba(255,255,255,.06) !important; border-color:rgba(255,255,255,.14) !important; color:#f1f5f9 !important; }
    html.dark.pd-on #profileDropdown .pf-avatar, html.dark .pd-marca { background:rgba(56,189,248,.24); color:#e0f2fe; }
    html.dark.pd-on #profileDropdown .pd-cerrar { background:rgba(255,255,255,.1) !important; color:#e2e8f0 !important; }
    html.dark.pd-on #profileDropdown .pf-tabs .profile-card-tab { color:#a8b3c2 !important; }
    html.dark.pd-on #profileDropdown .pf-tabs .profile-card-tab[aria-selected="true"] { color:#fff !important; }
  }
  @media (max-width:699.98px) { .pd-marca, .pd-cerrar, .pd-eco { display:none !important; } }
  @media (prefers-reduced-motion: reduce) { .pd-marca.pd-lista, html.pd-on #navDock .nd-seccion .material-symbols-rounded:last-child { transition:none; } }
  `;

  /* ── Páginas aparte: SINBA-SIS, Concentrado Jurisdiccional, Requisiciones y Zonas ── */
  const PAGINA = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  const SUAVE = 'background:#e0f2fe !important; background-image:none !important; color:#075985 !important; border-color:#bae6fd !important; box-shadow:none !important';
  const POR_PAGINA = {
    biovac: `
      html.pd-on body :is(.volver, .btn-primario, .btn-secundario, .btn-peligro, .btn-fantasma, .btn-mini, .btn-agregar-lote, .btn-resolver, .inf-cta-btn, .inf-chip, .estado-badge, .grupo-acciones):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
      html.pd-on :is(.tarjeta, .alerta-correcciones, #avisoUsuario, #sis06pBannerVentana, #sis06pConciliacion, .mun-avance) { border-radius:28px !important; }
      html.pd-on :is(.mun-unidad, #sisSinMovimiento, #sisbComodin, #sis06pPanelCambiosPendientes, #cehAviso, .inf-cta, .tabla-wrap, #seguimientoVentana, .mun-aviso, .ayuda-franja, .detalle-kpi, .loading-caja) { border-radius:24px !important; }
      html.pd-on :is(.campo-periodo-icono) { border-radius:50% !important; }
      html.pd-on .ceh-acc { border-radius:999px !important; }
      html.pd-on .ceh-acc[open] { border-radius:28px !important; }
      html.pd-on body :is(.btn-primario, .dock-sis .dock-btn.dock-guardar):not(#_pd1) { ${SUAVE}; }
      html.pd-on body :is(.btn-primario, .dock-sis .dock-btn.dock-guardar):not(#_pd1) * { color:#075985 !important; }
      html.pd-on .ruta-paso.actual .ruta-num { background:#bae6fd !important; border-color:#38bdf8 !important; color:#075985 !important; box-shadow:0 0 0 4px rgba(14,165,233,.14) !important; }`,
    biovac_jurisdiccion: `
      html.pd-on body :is(.volver, .btn-primario, .btn-secundario, .btn-mini, .tag-provisional, .caducidad-chip, .valor-final):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
      html.pd-on :is(.tarjeta, .que-sigue, .jur-avance, .pagina-titulo, .bloque, .campo-periodo) { border-radius:28px !important; }
      html.pd-on :is(.toca, .que-sigue li, .jur-muni, .validacion-grupo, .jur-val-detalle > div, .aviso-prev, .jur-pendientes, .tabla-wrap, .jur-constancia, .jur-entregable) { border-radius:24px !important; }
      html.pd-on :is(.jur-muni-icono, .jur-cab-icono, .bio-icon) { border-radius:50% !important; }
      html.pd-on .ruta-paso.actual .ruta-num { background:#bae6fd !important; border-color:#38bdf8 !important; color:#075985 !important; box-shadow:0 0 0 4px rgba(14,165,233,.14) !important; }`,
    requisiciones: `
      html.pd-on body :is(.volver, .btn, .entrega-tab, .fecha-recepcion, .pe-tabs, .pe-tabs button, .destino-masivo-chk):not(#_pd1):not(#_pd2) { border-radius:999px !important; }
      html.pd-on :is(.tarjeta, .panel-exportar, .panel-pendientes, .menu-traer-lista, .export-caja) { border-radius:28px !important; }
      html.pd-on :is(.barra-entregas, .tbl-scroll, .firma-bloque, .firma-celda, .firma-muni, .pe-contexto, .hint, .aviso-pm, .aviso-pendientes, .rapida, .trans-subir) { border-radius:22px !important; }
      html.pd-on .menu-traer-lista button { border-radius:999px !important; }
      html.pd-on :is(.rb-icono, .confirmar-icono) { border-radius:50% !important; }`,
    zonas: `
      html.pd-on:not(.dark) .hero2 { background:#e0f2fe !important; border-color:#bae6fd !important; color:#0f172a !important; }
      html.pd-on:not(.dark) .hero2 :is(h2, #gP b) { color:#0f172a !important; }
      html.pd-on:not(.dark) .hero2 :is(.kick, #gP, .cuenta span) { color:#334155 !important; }
      html.pd-on:not(.dark) .hero2 .bar { background:rgba(15,23,42,.1) !important; }
      html.pd-on:not(.dark) .hero2 .c-ok b { color:#047857 !important; }
      html.pd-on:not(.dark) .hero2 .c-conf b { color:#0369a1 !important; }
      html.pd-on:not(.dark) .hero2 .c-dib b { color:#92400e !important; }
      html.pd-on:not(.dark) .btn:not(.sec):not(.peligro) { ${SUAVE}; }
      html.pd-on details.mas > .menu { border-radius:30px !important; animation:none !important; }
      html.pd-on details.mas > .menu button { border-radius:999px !important; }`,
  };

  const quieto = () => sinMovimiento.matches || document.hidden;
  const acotar = (v, max) => Math.max(0, Math.min(max, v));
  const hayCaja = (r) => r && r.width > 1 && r.height > 1;

  /* ── De dónde nace y a dónde regresa ── */
  // Recorte y desplazamiento con los que el panel coincide exactamente con el botón de origen.
  function desde(panel, origen, radio) {
    const w = Math.min(origen.width, panel.width), h = Math.min(origen.height, panel.height);
    const x = acotar(origen.left - panel.left, panel.width - w), y = acotar(origen.top - panel.top, panel.height - h);
    return [
      { clipPath: `inset(${y}px ${panel.width - x - w}px ${panel.height - y - h}px ${x}px round ${h / 2}px)`, translate: `${origen.left - panel.left - x}px ${origen.top - panel.top - y}px` },
      { clipPath: `inset(0px 0px 0px 0px round ${radio})`, translate: '0px 0px' },
    ];
  }

  function animar(el, cuadros, opciones) {
    try { return el.animate(cuadros, opciones); } catch (e) { return el.animate(cuadros, { ...opciones, easing: 'cubic-bezier(.2,.9,.25,1.1)' }); }
  }

  // Un menú no tapa el botón del que sale: brota del borde que mira hacia él.
  function borde(boton, panel) {
    const alto = 12;
    if (panel.top >= boton.bottom - 1) return { left: boton.left, width: boton.width, top: boton.bottom, height: alto };
    if (panel.bottom <= boton.top + 1) return { left: boton.left, width: boton.width, top: boton.top - alto, height: alto };
    return boton;
  }

  function crecer(p) {
    const panel = p.panel();
    if (!panel) return;
    if (window.TarjetaAviso?.activa()) { p.caja = null; return; }   // sale de la isla: la anima tarjeta_aviso.js
    p.caja = panel.getBoundingClientRect();
    if (p.tipo === 'menu' && hayCaja(p.origen) && hayCaja(p.caja)) p.origen = borde(p.origen, p.caja);
    p.estilo = estiloDe(panel);
    if (quieto() || !hayCaja(p.caja)) return;
    const radio = getComputedStyle(panel).borderTopLeftRadius || '30px';
    if (hayCaja(p.origen)) {
      animar(panel, desde(p.caja, p.origen, radio), { duration: ABRE, easing: RESORTE });
      animar(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 110 });
    }
    else animar(panel, [{ opacity: 0, scale: '.94' }, { opacity: 1, scale: '1' }], { duration: ABRE, easing: RESORTE });
    // El contenido llega detrás de la forma, escalonado.
    p.piezas(panel).filter((e) => e.offsetParent !== null).slice(0, 9).forEach((e, i) => {
      animar(e, [{ opacity: 0, translate: '0px -8px' }, { opacity: 1, translate: '0px 0px' }], { duration: 380, delay: 60 + i * 34, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }

  function estiloDe(el) {
    const c = getComputedStyle(el);
    const claro = !document.documentElement.classList.contains('dark');
    const fondo = /rgba\(.*,\s*0\)$|^transparent$/.test(c.backgroundColor) ? (claro ? '#fff' : '#141416') : c.backgroundColor;
    return { background: fondo, border: `1px solid ${claro ? 'rgba(15,23,42,.1)' : 'rgba(255,255,255,.14)'}`, radio: c.borderTopLeftRadius || '30px' };
  }

  // La app oculta el panel de inmediato: lo que regresa al botón es un cascarón vacío (sin duplicar contenido).
  function encoger(p) {
    if (quieto() || !hayCaja(p.caja) || !hayCaja(p.origen)) return;
    const eco = document.createElement('div');
    eco.className = 'pd-eco';
    eco.setAttribute('aria-hidden', 'true');
    Object.assign(eco.style, {
      left: p.caja.left + 'px', top: p.caja.top + 'px', width: p.caja.width + 'px', height: p.caja.height + 'px',
      background: p.estilo.background, border: p.estilo.border, borderRadius: p.estilo.radio,
    });
    document.body.appendChild(eco);
    const [inicio, fin] = desde(p.caja, p.origen, p.estilo.radio);
    const a = animar(eco, [{ ...fin, opacity: 1 }, { ...inicio, opacity: 0 }], { duration: CIERRA, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a.onfinish = a.oncancel = () => eco.remove();
    setTimeout(() => eco.remove(), CIERRA + 200);
  }

  /* ── Registro de lo que se abre ── */
  const registro = [];
  let ultimoToque = null;

  function vigilar(el, def) {
    if (!el) return;
    const p = { el, tipo: 'menu', panel: () => el, piezas: (x) => [...x.children], boton: () => null, cerrar: null, ...def, abierto: false, caja: null, estilo: null, origen: null };
    const revisar = () => {
      const ahora = escritorio.matches && p.estaAbierto();
      if (ahora === p.abierto) return;
      p.abierto = ahora;
      if (!ahora) { encoger(p); return; }
      const boton = p.boton();
      const reciente = ultimoToque && performance.now() - ultimoToque.t < 1500 ? ultimoToque.r : null;
      p.origen = boton && hayCaja(boton.getBoundingClientRect()) ? boton.getBoundingClientRect() : reciente;
      cerrarMenus(p);
      crecer(p);
    };
    new MutationObserver(revisar).observe(el, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    p.abierto = escritorio.matches && p.estaAbierto();
    registro.push(p);
  }

  // Solo un menú a la vez; abrir una ventana también los recoge.
  function cerrarMenus(menos) {
    registro.forEach((p) => { if (p !== menos && p.tipo === 'menu' && p.abierto) p.cerrar(); });
  }

  // Antes de que cualquier clic o tecla cierre algo, se anota dónde está cada cosa.
  function anotar(e) {
    registro.forEach((p) => {
      if (!p.abierto) return;
      const panel = p.panel();
      const r = panel && panel.getBoundingClientRect();
      if (hayCaja(r) && !panel.getAnimations().length) p.caja = r;
    });
    const t = e.target && e.target.closest && e.target.closest('button, [role="button"], a, .nav-tab, .evd-folder, .pf-row');
    if (e.type === 'pointerdown' || e.key === 'Enter' || e.key === ' ') {
      const r = t && t.getBoundingClientRect();
      if (hayCaja(r) && r.width < 460) ultimoToque = { r, t: performance.now() };
    }
  }

  /* ── Marca deslizante ── */
  function marca(cont, selector, esActiva) {
    if (!cont) return;
    const m = Object.assign(document.createElement('span'), { className: 'pd-marca' });
    m.setAttribute('aria-hidden', 'true');
    cont.insertBefore(m, cont.firstChild);
    let cola = false;
    const poner = () => {
      cola = false;
      if (m.parentNode !== cont) { m.classList.remove('pd-lista'); cont.insertBefore(m, cont.firstChild); }
      const a = [...cont.querySelectorAll(selector)].find(esActiva);
      // quitar una clase que no está también cuenta como mutación y la vería este mismo observador: sin fin
      if (!a || !a.offsetWidth) { if (m.classList.contains('pd-lista')) m.classList.remove('pd-lista'); return; }
      m.style.width = a.offsetWidth + 'px';
      m.style.height = a.offsetHeight + 'px';
      m.style.translate = `${a.offsetLeft}px ${a.offsetTop}px`;
      if (!m.classList.contains('pd-lista')) requestAnimationFrame(() => m.classList.add('pd-lista'));
    };
    const programar = () => { if (!cola) { cola = true; requestAnimationFrame(poner); } };
    new MutationObserver(programar).observe(cont, { attributes: true, childList: true, subtree: true, attributeFilter: ['class', 'aria-selected'] });
    new ResizeObserver(programar).observe(cont);
  }

  function iniciar() {
    const extra = POR_PAGINA[PAGINA] ? `@media (min-width:320px) {${POR_PAGINA[PAGINA]}\n}` : '';
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS + extra }));
    document.documentElement.classList.add('pd-on');

    const perfil = $('profileDropdown');
    const botonPerfil = $('btnProfileToggle');
    const cerrarPerfil = () => { perfil.classList.add('hidden'); botonPerfil?.classList.remove('btn-active'); };
    if (perfil) {
      const cab = perfil.querySelector('.pf-head');
      if (cab) {
        const x = Object.assign(document.createElement('button'), { type: 'button', className: 'pd-cerrar' });
        x.setAttribute('aria-label', 'Cerrar perfil');
        x.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">close</span>';
        x.addEventListener('click', (e) => { e.stopPropagation(); cerrarPerfil(); botonPerfil?.focus(); });
        cab.appendChild(x);
      }
      vigilar(perfil, {
        estaAbierto: () => !perfil.classList.contains('hidden'),
        boton: () => botonPerfil,
        cerrar: cerrarPerfil,
        piezas: (x) => [...x.querySelectorAll('.pf-head, .pf-tabs, .pf-body .pf-row, #profileActionsRow')],
      });
    }

    const avisos = $('topNotifDropdown');
    vigilar(avisos, {
      estaAbierto: () => avisos.style.display === 'block',
      panel: () => avisos.querySelector('.topNotifCard') || avisos,
      boton: () => $('btnTopNotifications'),
      cerrar: () => { avisos.classList.remove('open'); avisos.style.display = 'none'; },
      piezas: (x) => [...x.querySelectorAll('.topNotifCardHead, .notifCard')],
    });

    const menu = $('navDockMenu');
    const seccion = document.querySelector('#navDock .nd-seccion');
    vigilar(menu, {
      estaAbierto: () => !menu.hidden,
      boton: () => seccion,
      cerrar: () => { menu.hidden = true; seccion?.setAttribute('aria-expanded', 'false'); },
      piezas: (x) => [...x.children].reverse(),
    });

    const explorador = $('archivosDropdown');
    vigilar(explorador, {
      tipo: 'ventana',
      estaAbierto: () => explorador.style.display === 'flex',
      panel: () => explorador.querySelector('.evd-card'),
      boton: () => $('btnViewArchivos'),
    });
    marca(explorador?.querySelector('.evd-tabs'), '.evd-tab', (b) => b.classList.contains('active'));
    // Algunas pantallas crean sus pestañas hasta que se entra en ellas.
    const tardias = new WeakSet();
    const engancharTardias = () => {
      const c = $('rdaViewToggleContainer');
      if (c && !tardias.has(c)) { tardias.add(c); marca(c, 'button', (b) => b.classList.contains('active')); }
    };
    engancharTardias();
    document.addEventListener('click', () => [300, 1800].forEach((ms) => setTimeout(engancharTardias, ms)), true);

    // Las demás ventanas comparten estructura: contenedor que se muestra y tarjeta adentro.
    const propias = ['overlay', 'progressOverlay', 'focusOverlay', 'feedbackModal'];   // cargas y las que ya animan solas
    document.querySelectorAll('.overlay, .modalOverlay, #pinolEntregaModal, #pinolBatchModal, #createUserModal, #modalNotifDetail, #spmCalcPreviewModal, #spmSugerenciasModal, #jerCalcPreviewModal').forEach((el) => {
      if (propias.includes(el.id)) return;
      vigilar(el, {
        tipo: 'ventana',
        estaAbierto: () => {
          if (el.classList.contains('hidden') || el.style.display === 'none') return false;
          if (el.classList.contains('show') || el.classList.contains('open') || el.style.display === 'flex') return true;
          if (el.matches('.overlay, .modalOverlay')) return false;
          const c = getComputedStyle(el);
          return c.display !== 'none' && c.visibility !== 'hidden' && !el.classList.contains('opacity-0');
        },
        panel: () => el.querySelector('.modal, .notif-modal-card, .spm-preview-card') || el.firstElementChild,
      });
    });

    // SINBA-SIS y Concentrado Jurisdiccional
    [['modalOverlay', '.modal-caja'], ['detalleSISOverlay', '.detalle-hoja']].forEach(([id, caja]) => {
      const el = $(id);
      if (el) vigilar(el, { tipo: 'ventana', estaAbierto: () => el.classList.contains('abierto'), panel: () => el.querySelector(caja) });
    });
    // Requisiciones: ventanas y sus tres menús
    document.querySelectorAll('.modal-fondo').forEach((el) => vigilar(el, {
      tipo: 'ventana', estaAbierto: () => el.style.display !== '' && el.style.display !== 'none', panel: () => el.querySelector('.modal-hoja'),
    }));
    [['panelExportar', 'btnAbrirExportar'], ['panelPendientes', 'dockGuardado'], ['menuTraerLista', 'btnMenuTraer']].forEach(([id, boton]) => {
      const el = $(id);
      if (el) vigilar(el, {
        estaAbierto: () => el.style.display !== 'none',
        boton: () => $(boton),
        cerrar: () => { el.style.display = 'none'; $(boton)?.setAttribute('aria-expanded', 'false'); },
      });
    });
    // Zonas: menú «Más»
    const mas = $('mas');
    if (mas) vigilar(mas, {
      estaAbierto: () => mas.open,
      panel: () => mas.querySelector('.menu'),
      boton: () => mas.querySelector('summary'),
      cerrar: () => { mas.open = false; },
    });

    // La tarjeta de la isla y los menús tampoco conviven.
    const isla = document.querySelector('#hmIsla .isla-abre');
    if (isla) new MutationObserver(() => {
      if (isla.getAttribute('aria-expanded') === 'true') registro.forEach((p) => { if (p.tipo === 'menu' && p.abierto) p.cerrar(); });
    }).observe(isla, { attributes: true, attributeFilter: ['aria-expanded'] });

    document.addEventListener('pointerdown', anotar, true);
    document.addEventListener('keydown', anotar, true);
    // Con Escape el foco vuelve al botón que abrió el menú.
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const p = registro.find((x) => x.tipo === 'menu' && x.abierto);
      if (!p) return;
      const boton = p.boton();
      p.cerrar();
      boton?.focus({ preventScroll: true });
    }, true);
  }

  // Va después de nav_dock.js e isla_muestra.js, que crean la botonera y la isla.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
