/* MUESTRA: SINBA-SIS más compacto en escritorio. Misma bandera que la botonera de SIREVAQ
   (?dock=1, queda guardada). Es solo estilo: no cambia campos, reglas ni datos. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const estilo = document.createElement('style');
  estilo.textContent = `
    @media (min-width:320px) {
      /* Encabezado: mismo contenido en menos alto */
      .tarjeta.panel-encabezado { padding:12px 22px !important; }
      .panel-encabezado .ruta-mes { margin-top:8px !important; }
      .panel-encabezado .barra.separador { margin-top:10px !important; padding-top:10px !important; }

      /* SIS-06-P: cada biológico ocupa un renglón más bajo */
      .sis-card-header { padding:8px 14px !important; gap:5px !important; }
      .sis-progress-track { height:2px !important; opacity:.65; }
      .tarjeta div:has(> .sis-card) { gap:6px !important; }

      /* Caducidades próximas: en fichas, no en lista vertical */
      .aviso-caducidad ul { display:flex; flex-wrap:wrap; gap:6px; list-style:none; margin:6px 0 0 !important; padding:0 !important; }
      .aviso-caducidad li { margin:0 !important; padding:3px 10px; border-radius:999px; background:rgba(180,83,9,.09); }
    }

    /* ── Avisos y explicaciones: una sola familia ─────────────────────────────
       Tarjeta blanca y plana; el color de gravedad va solo en el icono y en las cifras que hay que corregir.
       Varios llevan estilo en línea, por eso los !important. */
    #sisAlertaDiferencias, #sisAlertaDiferencias.preliminar, #sisAlertaDiferencias.solo-falta,
    #sisListoEnviar.abierto, #sisListoEnviar.espera,
    #sis06pConciliacion, #sis06pBannerVentana, .banner-mov, .aviso-caducidad {
      background:#fff !important; border:1px solid #e2e8f0 !important; border-radius:20px !important;
      box-shadow:0 6px 20px rgba(15,23,42,.06) !important; color:#334155 !important;
    }
    #sisAlertaDiferencias { --tono:#b91c1c; --tono-suave:#fee2e2; }
    #sisAlertaDiferencias.solo-falta { --tono:#92400e; --tono-suave:#fef3c7; }
    #sisAlertaDiferencias.preliminar, #sis06pConciliacion[role="status"] { --tono:#0369a1; --tono-suave:#e0f2fe; }
    #sis06pConciliacion { --tono:#475569; --tono-suave:#f1f5f9; }
    #sis06pConciliacion[role="alert"] { --tono:#b91c1c; --tono-suave:#fee2e2; }
    #sis06pConciliacion[role="status"] { --tono:#0369a1; --tono-suave:#e0f2fe; }
    #sis06pConciliacion[style*="--success-bg"] { --tono:#166534; --tono-suave:#dcfce7; }
    #sis06pBannerVentana { --tono:#92400e; --tono-suave:#fef3c7; padding:10px 14px !important; }
    #sisListoEnviar.abierto { --tono:#92400e; --tono-suave:#fef3c7; }
    #sisListoEnviar.espera { --tono:#166534; --tono-suave:#dcfce7; }
    .banner-mov { --tono:#475569; --tono-suave:#f1f5f9; }
    .banner-mov.info { --tono:#0369a1; --tono-suave:#e0f2fe; }
    .banner-mov.correccion, .aviso-caducidad.proximo { --tono:#92400e; --tono-suave:#fef3c7; }
    .aviso-caducidad.vencido { --tono:#b91c1c; --tono-suave:#fee2e2; }

    /* Icono en su círculo */
    .sis-dif-cab > .material-symbols-rounded, #sisListoEnviar > .material-symbols-rounded, .banner-mov > .material-symbols-rounded,
    .aviso-caducidad > .material-symbols-rounded, #sis06pBannerVentana > .material-symbols-rounded,
    #sis06pConciliacion > div:first-child > div:first-child > .material-symbols-rounded:first-child {
      display:inline-flex !important; align-items:center; justify-content:center; flex:none; width:38px; height:38px; overflow:hidden;
      border-radius:999px; background:var(--tono-suave) !important; color:var(--tono) !important; font-size:22px !important;
    }
    #sis06pBannerVentana > .material-symbols-rounded { width:28px; height:28px; margin-right:8px; font-size:17px !important; }
    #sis06pConciliacion > div:first-child > div:first-child > .material-symbols-rounded:first-child { float:left; margin:0 12px 4px 0; }

    .sis-dif-cab b, #sisListoEnviar > div > b, .banner-mov .texto > b:first-child, .aviso-caducidad > div > b { color:#0f172a !important; font-family:var(--sq-fuente-titulo,Poppins,sans-serif); }
    .sis-dif-cab p, #sisListoEnviar p, .banner-mov .texto, .aviso-caducidad small { color:#475569 !important; font-weight:500; }
    .aviso-caducidad > div > b { font-size:13.5px; }
    .aviso-caducidad small { font-size:12px !important; }
    #sis06pBannerVentana strong { color:#0f172a; }

    /* Qué está mal: un renglón por biológico, con la cifra que no cuadra a la derecha */
    .sis-dif-cab + .sis-dif-lista { display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:10px; }
    .sis-dif-lista .sis-dif-chip { --t:#92400e; --ts:#fef3c7; --tb:#fde68a; --tf:#fffbeb; display:grid; grid-template-columns:36px minmax(0,1fr); align-items:start; gap:6px 12px; padding:14px 18px; border:1px solid var(--tb) !important; border-radius:24px; background:var(--tf) !important; color:#334155 !important; font-size:13px; font-weight:500; line-height:1.4; }
    .sis-dif-lista .sis-dif-chip.is-sobra { --t:#991b1b; --ts:#fee2e2; --tb:#fecaca; --tf:#fef2f2; }
    #sisAlertaDiferencias.preliminar .sis-dif-lista .sis-dif-chip { --t:#0369a1; --ts:#e0f2fe; --tb:#bae6fd; --tf:#f0f9ff; }
    .sis-dif-chip .sis-dif-ico { grid-row:1 / span 2; display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:999px; background:var(--ts); color:var(--t); font-size:20px; overflow:hidden; }
    .sis-dif-chip .sis-dif-txt { grid-column:2; min-width:0; display:flex; flex-direction:column; gap:2px; }
    .sis-dif-chip .sis-dif-nom { color:#0f172a; font-weight:800; font-size:14px; }
    .sis-dif-chip .sis-dif-det { color:#475569; font-size:13px; }
    .sis-dif-lista .sis-dif-chip em.sis-dif-dif { grid-column:2; justify-self:start; margin:0; padding:4px 12px; border-radius:999px; background:var(--ts); color:var(--t) !important; font-size:12px; font-weight:800; font-style:normal; font-variant-numeric:tabular-nums; line-height:1.3; }

    /* Tabla de la conciliación */
    #sis06pConciliacion table { max-width:920px; font-size:13px !important; font-variant-numeric:tabular-nums; }
    #sis06pConciliacion thead th { color:#64748b; opacity:1; font-weight:700; letter-spacing:.04em; }
    #sis06pConciliacion thead th:not(:first-child) { width:15%; }
    #sis06pConciliacion tbody td { padding:11px 8px !important; vertical-align:middle; color:#334155; }
    #sis06pConciliacion tbody td:first-child { color:#0f172a; font-size:13.5px; font-weight:800; }
    #sis06pConciliacion tbody td:first-child > div { margin-top:2px !important; color:var(--tono); font-size:12px !important; font-weight:600 !important; opacity:1 !important; }
    #sis06pConciliacion tbody td:nth-child(2), #sis06pConciliacion tbody td:nth-child(3) { font-size:17px; color:#0f172a; }
    #sis06pConciliacion tbody td:nth-child(4) { color:var(--tono); font-size:15px; }
    #sis06pConciliacion tbody .tut-enlace { margin-top:6px; min-height:32px; padding:4px 14px; border-radius:999px; background:#fff; border:1px solid #cbd5e1; color:#0f172a; font:600 12.5px/1 var(--sq-fuente-titulo,Poppins,sans-serif); letter-spacing:0; text-decoration:none; -webkit-font-smoothing:antialiased; }

    /* Influenza: «Detalle por semana» es un botón, no una tarjeta: no se estira a la altura de las cifras */
    .detalle-kpis > #infVerSemanas { align-self:center; justify-self:stretch; min-height:46px; }

    /* Comodín: ayuda, no alarma */
    #sisbComodin { background:#f8fafc !important; border:1px solid #e2e8f0 !important; border-radius:16px !important; }
    #sisbComodin > summary { color:#0f172a !important; font-weight:800 !important; min-height:44px; }

    /* «Qué falta para enviar»: lo pendiente primero (lo ordena el módulo), lo listo en gris */
    #modalOverlay .fila-lista { opacity:.62; }
    #modalOverlay .fila-lista b { font-weight:600 !important; }
    #modalOverlay .fila-falta { padding:12px !important; margin-bottom:8px; border:0 !important; border-radius:14px; background:#fffbeb; }

    /* Movimiento: entradas suaves y respuesta al presionar (solo transform y opacity) */
    @keyframes bm-entra { from { opacity:0; transform:translateY(10px); } }
    .tarjeta { animation:bm-entra .3s cubic-bezier(.2,.8,.2,1) backwards; }
    .sis-card-header, .volver { transition:transform .18s cubic-bezier(.34,1.56,.64,1), filter .18s ease; }
    .sis-card-header:active, .volver:active { transform:scale(.99); }
    @media (hover:hover) { .sis-card-header:hover { filter:brightness(.98); } }
    @media (prefers-reduced-motion:reduce) { .tarjeta { animation:none; } .sis-card-header, .volver { transition:none; } }
  `;
  document.head.appendChild(estilo);
})();
