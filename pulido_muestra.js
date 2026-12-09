/* MUESTRA: pulido visual general en escritorio (cabecera, inicio y estilo común de los paneles).
   Solo con la misma bandera de la botonera (?dock=1). Es solo estilo: no cambia datos ni reglas.
   El móvil tiene su propio diseño y no se toca (todo va dentro de min-width:1024px). */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const PANELES = ':is(#panelHISTORY,#panelCONCENTRADO,#panelINFLUENZAADMIN,#panelADMIN,#panelLOTES,#panelNOTIFS,#panelCaptureSummary,#panelCALENDARIO,#panelREDFRIO,#panelZONAS,#panelPINOLADMIN)';
  const CON_TITULO = ':is(#panelHISTORY,#panelCONCENTRADO,#panelINFLUENZAADMIN)';

  const CSS = `
  @media (min-width:1024px) {
    body::before { opacity:.3 !important; }
    #mainAppBackground svg { opacity:.35; }

    /* ── Cabecera: una sola barra de vidrio, iconos sin caja ── */
    #mainHeader { top:12px !important; }
    #mainHeader > div { height:62px; border-radius:999px; background:rgba(255,255,255,.38); -webkit-backdrop-filter:blur(6px) saturate(170%); backdrop-filter:blur(6px) saturate(170%); border:1px solid rgba(255,255,255,.7); box-shadow:0 8px 28px rgba(15,23,42,.08); justify-content:space-between; padding:0 10px !important; }
    #mainHeader .GlassContainer, #mainHeader .GlassContainer > .GlassContent, #mainHeader .header-action-btn { background:transparent !important; border-color:transparent !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important; }
    #mainHeader .GlassContainer::before, #mainHeader .GlassContainer::after, #mainHeader .GlassContent::before, #mainHeader .GlassContent::after { display:none !important; }
    #mainHeader #logoCluster, #mainHeader #logoCluster > .GlassContent { height:56px !important; padding-top:0 !important; padding-bottom:0 !important; }
    #mainHeader #logoCluster > .GlassContent { padding-left:14px !important; padding-right:14px !important; }
    #mainHeader #userControlsGroup { gap:12px !important; }
    #mainHeader #headerActions { gap:2px !important; }
    #mainHeader .header-action-btn { width:44px !important; height:44px !important; min-width:0 !important; transition:transform .18s ease; }
    @media (hover:hover) { #mainHeader .header-action-btn:hover { transform:translateY(-2px); } }
    #mainHeader #profileDropdownContainer > .GlassContainer { border-left:1px solid rgba(15,23,42,.1) !important; border-radius:0 !important; padding-left:6px; }

    /* ── Inicio: más bajo, para que el trabajo empiece antes ── */
    #welcomeBlock { padding:12px !important; border-radius:26px !important; box-shadow:0 6px 24px rgba(15,23,42,.05) !important; }
    #welcomeBlock > div { gap:12px !important; }
    #welcomeBlock #welcome { font-size:26px !important; }
    #welcomeBlock .weather-hero-block { box-shadow:none !important; }

    /* ── Paneles: mismo contorno, mismo título, mismos botones ── */
    ${PANELES} { border-radius:26px !important; box-shadow:0 6px 24px rgba(15,23,42,.05) !important; }
    ${CON_TITULO} { padding:22px 24px !important; }
    ${CON_TITULO} > div > h3, ${CON_TITULO} > div > div > h3, #panelLOTES h2, #panelLOTES h3, #panelNOTIFS .av-cabeza h2 { font-family:'Poppins',sans-serif !important; font-size:19px !important; font-weight:800 !important; letter-spacing:-.01em !important; text-transform:none !important; }
    ${CON_TITULO} > div.border-b { border-bottom:none !important; padding-bottom:0 !important; }
    ${PANELES} :is(.premium-refresh-btn,#btnRefreshCaptureSummary) { height:40px !important; min-height:0 !important; border-radius:999px !important; box-shadow:none !important; background:transparent !important; border:1px solid rgba(15,23,42,.14) !important; }

    /* Parámetros y Jeringas: el rótulo "Administración" repetía el de la tarjeta */
    #panelADMIN .pm-rotulo, #panelADMIN .pm-fila-vacia { display:none !important; }
    #panelADMIN .pm-icono { background:transparent !important; border-color:transparent !important; box-shadow:none !important; }

    /* ── Historial de la unidad: filtro por vacuna en fichas nítidas, el número en su propia insignia ── */
    #influenzaHistorialVacuna.inf-hist-vacuna { gap:8px; padding:0; background:transparent; border-radius:0; }
    #influenzaHistorialVacuna button { min-height:40px; gap:8px; padding:0 8px 0 16px !important; border:1px solid #cbd5e1 !important; border-radius:999px; background:#fff !important; color:#334155 !important; box-shadow:none !important; font:700 12.5px 'Poppins',sans-serif; }
    #influenzaHistorialVacuna button .material-symbols-rounded { font-size:18px; }
    #influenzaHistorialVacuna .hv-n { display:inline-flex; align-items:center; justify-content:center; min-width:24px; height:24px; padding:0 6px; border-radius:999px; background:#f1f5f9; color:#334155; opacity:1; font-size:11.5px; font-variant-numeric:tabular-nums; }
    #influenzaHistorialVacuna button[aria-pressed="true"] { border-color:#0284c7 !important; background:#e0f2fe !important; color:#075985 !important; }
    #influenzaHistorialVacuna .hv-inf[aria-pressed="true"] { border-color:#be123c !important; background:#ffe4e6 !important; color:#9f1239 !important; }
    #influenzaHistorialVacuna .hv-cov[aria-pressed="true"] { border-color:#0e7490 !important; background:#cffafe !important; color:#155e75 !important; }
    #influenzaHistorialVacuna button[aria-pressed="true"] .hv-n { background:#fff; color:inherit; }
    html.dark #influenzaHistorialVacuna button[aria-pressed="false"] { background:transparent !important; border-color:rgba(255,255,255,.22) !important; color:#e2e8f0 !important; }
    html.dark #influenzaHistorialVacuna button[aria-pressed="false"] .hv-n { background:rgba(255,255,255,.1); color:#e2e8f0; }

    /* ── Temporada invernal (supervisión): la misma subbotonera ligera que ve la unidad ── */
    #panelINFLUENZAADMIN .tinv-nav { margin-top:0 !important; margin-bottom:12px !important; }
    #influenzaAdminTabsContainer { display:inline-flex !important; width:auto !important; max-width:100%; margin:0 !important; padding:4px !important; gap:2px !important; min-height:0 !important; border:0 !important; border-radius:999px !important; background:#f1f5f9 !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important; }
    #influenzaAdminTabIndicator { display:none !important; }
    #influenzaAdminTabsContainer .nav-tab { min-height:40px !important; height:40px !important; padding:0 16px !important; gap:7px !important; border:0 !important; border-radius:999px !important; background:transparent !important; box-shadow:none !important; color:#475569 !important; font-size:12.5px !important; white-space:nowrap; }
    #influenzaAdminTabsContainer .nav-tab .material-symbols-rounded { font-size:19px !important; color:#64748b !important; }
    #influenzaAdminTabsContainer .nav-tab.active { background:#ede9fe !important; color:#4c1d95 !important; }
    #influenzaAdminTabsContainer .nav-tab.active .material-symbols-rounded { color:#6d28d9 !important; }
    #influenzaAdminTabsContainer .nav-tab:focus:not(:focus-visible) { outline:none !important; }
    #influenzaAdminTabsContainer .nav-tab:focus-visible { outline:2px solid #7c3aed !important; outline-offset:1px !important; }
    html.dark #influenzaAdminTabsContainer { background:rgba(255,255,255,.07) !important; }
    html.dark #influenzaAdminTabsContainer .nav-tab, html.dark #influenzaAdminTabsContainer .nav-tab .material-symbols-rounded { color:#cbd5e1 !important; }
    html.dark #influenzaAdminTabsContainer .nav-tab.active { background:rgba(167,139,250,.25) !important; color:#fff !important; }

    /* ── Supervisión: acciones y filtro activo en celeste suave, sin bloques oscuros ── */
    #btnExportRdaToggle, #btnSendNotification { background:#e0f2fe !important; color:#075985 !important; border:1px solid #bae6fd !important; box-shadow:none !important; }
    #btnExportRdaToggle *, #btnSendNotification * { color:#075985 !important; -webkit-text-fill-color:#075985 !important; }
    #panelCaptureSummary #captureInsights button.ci-chip[aria-pressed="true"] { background:#e0f2fe !important; color:#075985 !important; border-color:#0284c7 !important; }
    #panelCaptureSummary #captureInsights button.ci-chip[aria-pressed="true"] small { color:#075985; }
    html.dark #btnExportRdaToggle, html.dark #btnSendNotification, html.dark #panelCaptureSummary #captureInsights button.ci-chip[aria-pressed="true"] { background:rgba(56,189,248,.22) !important; color:#e0f2fe !important; border-color:rgba(56,189,248,.5) !important; }
    html.dark #btnExportRdaToggle *, html.dark #btnSendNotification *, html.dark #panelCaptureSummary #captureInsights button.ci-chip[aria-pressed="true"] small { color:#e0f2fe !important; -webkit-text-fill-color:#e0f2fe !important; }

    /* Jeringas y Parámetros: el nombre del municipio salía cortado */
    #panelADMIN select { min-width:300px; }

    /* ── Captura: menos aire entre secciones ── */
    #captureContentArea > [id^="form"] { margin-top:0 !important; gap:14px !important; }
    #captureContentArea > [id^="form"] > .cp-hero { padding-top:14px !important; padding-bottom:14px !important; }

    /* ── Influenza: las tres vistas viven dentro del encabezado de la campaña ── */
    .cp-hero.pm-con-vistas { flex-wrap:wrap; align-items:center; }
    .cp-hero.pm-con-vistas > .cp-hero-body { flex:1 1 380px; }
    .cp-hero > .pm-vistas { width:auto !important; margin:0 0 0 auto !important; flex:none; }
    .cp-hero #influenzaUnitTabsContainer { margin:0 !important; padding:4px !important; gap:2px !important; min-height:0 !important; border:0 !important; border-radius:999px !important; background:rgba(255,255,255,.7) !important; box-shadow:none !important; -webkit-backdrop-filter:none !important; backdrop-filter:none !important; }
    .cp-hero #influenzaUnitTabIndicator { display:none !important; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab { min-height:40px !important; height:40px !important; padding:0 16px !important; gap:7px !important; border:0 !important; border-radius:999px !important; background:transparent !important; box-shadow:none !important; color:#475569 !important; font-size:12.5px !important; white-space:nowrap; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab .material-symbols-rounded { font-size:19px !important; color:#64748b !important; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab.active { background:#ede9fe !important; color:#4c1d95 !important; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab.active .material-symbols-rounded { color:#6d28d9 !important; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab:focus:not(:focus-visible) { outline:none !important; }
    .cp-hero #influenzaUnitTabsContainer .nav-tab:focus-visible { outline:2px solid #7c3aed !important; outline-offset:1px !important; }
    html.dark .cp-hero #influenzaUnitTabsContainer { background:rgba(255,255,255,.07) !important; }
    html.dark .cp-hero #influenzaUnitTabsContainer .nav-tab, html.dark .cp-hero #influenzaUnitTabsContainer .nav-tab .material-symbols-rounded { color:#cbd5e1 !important; }
    html.dark .cp-hero #influenzaUnitTabsContainer .nav-tab.active, html.dark .cp-hero #influenzaUnitTabsContainer .nav-tab.active .material-symbols-rounded { background:rgba(167,139,250,.25) !important; color:#fff !important; }
    html.dark .cp-hero #influenzaUnitTabsContainer .nav-tab.active .material-symbols-rounded { background:transparent !important; }
  }
  @media (min-width:1024px) and (max-width:1279px) {
    #welcomeBlock #welcome { font-size:20px !important; }
    #welcomeBlock .weather-hero-block { padding-left:14px !important; padding-right:10px !important; }
  }
  html.dark body::before { opacity:.5 !important; }
  html.dark #panelCONCENTRADO .cn-hero-delta > * { -webkit-text-fill-color:currentColor !important; }
  /* Modo oscuro: lo que la auditoría de contraste encontró ilegible */
  html.dark :is(#panelHISTORY,#panelINFLUENZAADMIN,#panelNOTIFS) .text-slate-400, html.dark #notifCharCount, html.dark #panelNOTIFS .av-nota, html.dark #panelCaptureSummary td.muted { color:#94a3b8 !important; -webkit-text-fill-color:#94a3b8 !important; }
  html.dark #panelINFLUENZAADMIN .tv-cab__txt { color:#e2e8f0 !important; }
  html.dark #panelINFLUENZAADMIN table th { background:#111317 !important; color:#cbd5e1 !important; }
  html.dark #panelINFLUENZAADMIN table tfoot, html.dark #panelINFLUENZAADMIN table tfoot :is(tr,td) { background:#1e1b4b !important; color:#f1f5f9 !important; }
  html.dark #panelINFLUENZAADMIN tr[style*="#f5f3ff"] { background:#1e1b4b !important; color:#f1f5f9 !important; }
  html.dark #panelINFLUENZAADMIN tr[style*="#f5f3ff"] td { color:#f1f5f9 !important; }
  html.dark #panelINFLUENZAADMIN .text-violet-950 { color:#ddd6fe !important; }
  html.dark #panelINFLUENZAADMIN [class*="from-violet-50"] { background:#0f0f14 !important; border-color:rgba(167,139,250,.25) !important; }
  html.dark #panelINFLUENZAADMIN [class*="from-violet-50"] [class*="bg-white"] { background:rgba(255,255,255,.05) !important; border-color:rgba(255,255,255,.08) !important; }
  html.dark #panelINFLUENZAADMIN [class*="from-violet-50"] :is(div,span,b,p):not([class*="bg-emerald"],[class*="bg-amber"],[class*="bg-rose"],[class*="bg-emerald"] *,[class*="bg-amber"] *,[class*="bg-rose"] *) { color:#e2e8f0 !important; -webkit-text-fill-color:#e2e8f0 !important; }
  html.dark .premium-refresh-btn, html.dark .premium-refresh-btn * { color:#e2e8f0 !important; -webkit-text-fill-color:#e2e8f0 !important; }
  /* Concentrado: textos oscuros que en modo oscuro no se leían */
  html.dark #panelCONCENTRADO :is(.cn-big,.cn-hero-sub,.cn-hero-delta,dd,h4:not(.cn-ritmo h4),.cn-muni-nom,.cn-muni-tot,.cn-uni-nom strong,.cn-uni-tot) { color:#f1f5f9 !important; -webkit-text-fill-color:#f1f5f9 !important; }
  @media (min-width:1024px) {
    html.dark #mainHeader > div { background:rgba(14,14,16,.58); border-color:rgba(255,255,255,.1); }
    html.dark #mainHeader #profileDropdownContainer > .GlassContainer { border-left-color:rgba(255,255,255,.14) !important; }
    html.dark ${PANELES} :is(.premium-refresh-btn,#btnRefreshCaptureSummary) { border-color:rgba(255,255,255,.18) !important; }
  }
  `;

  // Animaciones: se apagan las que nadie ve y se añaden las que faltaban (solo transform y opacity).
  const ANIM = `
    /* Corrían sin verse: velos cerrados, botoneras ocultas y 40 puntos del fondo */
    #overlay:not(.show) *, #progressOverlay:not(.show) *, #uploadFilesOverlay:not(.show) *, #panelAdminOpsTabs *, #panelUnidadOpsTabs *, #desktopCaptureTabs * { animation:none !important; }
    #mainAppBackground .tech-node-light { animation:none !important; }

    @keyframes pm-entra { from { opacity:0; transform:translateY(12px); } }
    @keyframes pm-aparece { from { opacity:0; } }
    @keyframes pm-desliza { from { opacity:0; transform:translateX(36px); } }
    @keyframes pm-surge { from { opacity:0; transform:translateY(-8px) scale(.97); } }
    ${PANELES} { animation:pm-entra .32s cubic-bezier(.2,.8,.2,1) backwards !important; }
    ${PANELES} :is(button,.nav-tab):not(:disabled) { transition:transform .18s cubic-bezier(.34,1.56,.64,1), background-color .18s ease, color .18s ease; }
    ${PANELES} :is(button,.nav-tab):not(:disabled):active { transform:scale(.96); }
    ${PANELES} tbody tr { transition:background-color .15s ease; }
    #panelADMIN .admin-sub-panel:not(.hide) { animation:pm-aparece .25s ease backwards; }
    html.lm-abierto #loteVelo { animation:pm-aparece .2s ease; }
    html.lm-abierto #loteCajon { animation:pm-desliza .3s cubic-bezier(.2,.9,.25,1); }
    #panelNOTIFS .av-ajustes.abierto { animation:pm-surge .22s cubic-bezier(.34,1.4,.64,1); }
    @media (prefers-reduced-motion:reduce) {
      ${PANELES}, #panelADMIN .admin-sub-panel, #loteVelo, #loteCajon, .av-ajustes { animation:none !important; }
      ${PANELES} :is(button,.nav-tab) { transition:none !important; }
    }
  `;

  // El selector de municipio de Zonas (dentro de su propio árbol) mostraba el texto pegado arriba.
  const CSS_ZONAS = '.filtros select{line-height:42px;display:inline-block}';

  function iniciar() {
    const estilo = document.createElement('style');
    estilo.textContent = CSS + ANIM;
    document.head.appendChild(estilo);

    const admin = document.getElementById('panelADMIN');
    if (admin) {
      // Marcas para el CSS: rótulo repetido, botones "Actualizar" y botones de solo icono.
      const marcar = () => {
        const titulo = [...admin.querySelectorAll('h2,h3')].find((h) => h.textContent.trim().toUpperCase() === 'ADMINISTRACIÓN');
        const rotulo = titulo?.parentElement.parentElement;
        if (rotulo) {
          rotulo.classList.add('pm-rotulo');
          // Si la fila ya no tiene nada más visible (pestañas de seguridad), se quita completa.
          const vacia = [...rotulo.parentElement.children].every((n) => n === rotulo || !n.offsetHeight);
          rotulo.parentElement.classList.toggle('pm-fila-vacia', vacia);
        }
        admin.querySelectorAll('button').forEach((b) => {
          if (b.offsetWidth && b.offsetWidth < 52 && b.querySelector('.material-symbols-rounded, svg') && !b.textContent.includes('?')) {
            const color = getComputedStyle(b.querySelector('.material-symbols-rounded, svg')).color;
            if (color !== 'rgb(255, 255, 255)') b.classList.add('pm-icono'); // el de guardar (icono blanco) conserva su fondo
          }
        });
      };
      new MutationObserver(() => { if (admin.offsetHeight) requestAnimationFrame(marcar); })
        .observe(admin, { attributes: true, attributeFilter: ['style', 'class'] });
    }

    // Red de frío tiene su propia barra pegada abajo ("Enviar"): se sube para no quedar bajo la botonera.
    ['panelREDFRIOUNIDAD', 'panelREDFRIO'].forEach((id) => {
      const panel = document.getElementById(id);
      if (!panel) return;
      const aplicar = () => {
        const raiz = (panel.shadowRoot ? panel : [...panel.querySelectorAll('*')].find((n) => n.shadowRoot))?.shadowRoot;
        if (raiz && !raiz.getElementById('pm-redfrio')) {
          const s = document.createElement('style');
          s.id = 'pm-redfrio';
          s.textContent = '@media (min-width:1024px) and (max-width:1279.98px){.dock{bottom:92px!important}}';
          raiz.appendChild(s);
        }
      };
      new MutationObserver(aplicar).observe(panel, { attributes: true, childList: true });
      aplicar();
    });

    // Se mueve (no se copia) la botonera de vistas de Influenza: mismos botones, misma lógica.
    const vistas = document.getElementById('influenzaUnitTabsContainer')?.parentElement;
    const hero = document.querySelector('#formINFLUENZA > .cp-hero');
    if (vistas && hero && window.matchMedia('(min-width:1024px)').matches) {
      vistas.classList.add('pm-vistas');
      hero.classList.add('pm-con-vistas');
      hero.appendChild(vistas);
    }

    const zonas = document.getElementById('panelZONAS');
    if (zonas) {
      new MutationObserver(() => {
        const raiz = (zonas.shadowRoot ? zonas : [...zonas.querySelectorAll('*')].find((n) => n.shadowRoot))?.shadowRoot;
        if (raiz && !raiz.getElementById('pm-zonas')) {
          const s = document.createElement('style');
          s.id = 'pm-zonas';
          s.textContent = CSS_ZONAS;
          raiz.appendChild(s);
        }
      }).observe(zonas, { attributes: true, childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
