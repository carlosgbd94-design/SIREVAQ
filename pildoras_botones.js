/* Un solo sistema de controles para todo SIREVAQ (ver el encabezado de pildoras_botones.css).
   Este script CLASIFICA cada control de la página —también los que se crean después con JS y los de los shadow root— y le
   pone la clase del sistema, sin tocar su lógica ni quitarle las clases que su código usa para encontrarlo:
     «×» (icono close)                → .pdx
     solo icono (imprimir, editar…)   → .pdi   (+ .pdi--pel si borra, .pdi--s en renglones de tabla)
     ficha / filtro / vista           → .pdc
     cualquier otro <button> con texto → .pdb  (+ tono .pdb--pri/.pdb--sec/.pdb--pel/.pdb--ok y tamaño .pdb--s)
   Lo que no declare otra cosa es un .pdb gris: así un botón nuevo nace ya con el diseño correcto y ninguna pantalla se
   queda «al aire». Para dejar fuera un control con diseño propio (pestañas, renglones, calendario…): data-pd="fuera".
   En un shadow root: SireVaqBotones.observar(raiz) (adopta la hoja del sistema y clasifica lo que entre); si el módulo dibuja
   sus propios controles, pone data-pd-propio en el host. */
(function () {
  'use strict';
  if (window.SireVaqBotones) return;

  /* ── Controles con diseño propio: nunca se tocan ── */
  const FUERA = [
    '[data-pd="fuera"]', '[role="tab"]', '[role="switch"]', '[role="option"]', '[role="menuitem"]', '[aria-haspopup="listbox"]',
    '#hmIsla', '#hmClima', '#hmCum', '.hm-pill', '.header-action-btn', '#btnProfileToggle', '.isla-abre', '.isla-boton', '.isla-accion', '.isla-cerrar',
    '#btnFeedbackFAB', '.feedback-fab', '.pf-row', '.pf-link', '.pf-head', '#toast', '#toastClose', '#navDock', '.nd-seccion', '.nd-opcion', '.hoja-tab',
    '.nav-tab', '.paso-tab', '.profile-card-tab', '.evd-tab', '.rda-scheme-btn', '.pdt-tab',
    '.cn-row-cab', '.cn-muni-row', '.cn-mes', '.cn-chip', '.ci-tile', '.notifBody', '.notifGroupHead', '.notifVerMas', '.notifDigestOpenBtn',
    '.js1-combo-trigger', '.ip-control', '.ip-picker', '.pwdToggle', '.stepper-btn', '.lga-tile', '.sq-volver', '.rda-export-opt', '.dock-btn',
    '[class*="searchable-select"]', '[class*="clear-btn"]', '[class*="search-clear"]', '[class*="SearchClear"]', '[class*="ClearBtn"]', '[class*="-clear"]', '#influenzaClearSearch',
    '[class*="leaflet-"]', '.fc-event', '.fc-day', '.cal-dia'
  ].join(',');

  /* ── Fichas / filtros / selectores de vista ── */
  const FICHA = '.ci-chip, .rt-chip, .un-chip, .usr-chip-f, .lm-chip, .notif-tpl-chip, .evid-filter-chip, .cn-seg-btn, .rt-orden, #btnViewEsquema, #btnViewBiologico, .hist-chip, .chip, .vac-btn, .hv-inf, .hv-cov, .marca-btn, .cvc-seg-btn, .vx-btn';

  /* ── Tonos ya decididos (heredados de la versión anterior) ── */
  const PRI = '#btnSubmitCreateUser, #btnForgotSend, #btnMagicLinkSend, #btnSaveMyPassword, #btnDoUpload, #btnSaveEvidApertura, #btnSaveBCGApertura, #btnDoExport, #btnSaveBioEditModal, #btnAperturaFrascoAccept, #btnAperturaBatchAccept, #btnPrefillConfirmAccept, #btnSinMovimientoSRConfirm, #btnSinMovimientoConsConfirm, #btnGenericConfirmAccept, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, .js1-modal-btn-solid, .js1-doc-slot-btn, .gc-btn.gc-si, .js1-modal-btn[id$="Accept"], .js1-modal-btn[id$="Confirm"], #btnExportRdaToggle, #btnSubmitFeedback, #btnPrefillNoticeAccept, #modalSisBatchAssign .h-9.px-5';
  const SEC = '.modal .ghostBtn, .overlay .ghostBtn, [id$="Modal"] .ghostBtn, [id$="Overlay"] .ghostBtn, #btnConfirmarEntregaPinol, #btnCancelFeedback, #modalSisBatchAssign .h-9.px-4, #modalSisDragDropMapper .h-9.px-2\\.5, #spmBtnDescartarSugerencias, .js1-modal-btn:not(.js1-modal-btn-solid):not([id$="Accept"]):not([id$="Confirm"]), .gc-btn.gc-no';
  const SEC_S = '#btnExportSelectAll, #btnExportClearAll, [id^="btnSrl"]';
  const OK = '#btnConfirmarEImprimirPinol, #btnConfirmarBatchPinol';
  const PAG = !/(^|\/)(index\.html)?$/.test(location.pathname);
  const PRI_P = '.btn-primario, .dock-guardar, .qs-btn';
  const SEC_P = '.btn-secundario';

  /* ── Pistas para decidir el tono de un botón que no está en las listas ── */
  const RX_PEL = /(^|[^a-z])(del\b|delete|eliminar|elimina|borrar|remove|danger|peligro|quitar|rechaz|reject|desactivar|bloquear)/i;
  const RX_SEC = /(cancel|cerrar|close|ghost|secund|volver|back\b|omitir|descartar|despu[eé]s|limpiar|clear|actualizar|refresh|copiar|ayuda|help|regresar|salir|atr[aá]s)/i;
  const RX_PRI = /(primary|primario|submit|confirm|accept|aceptar|guardar|save|enviar|send|crear|registrar|aplicar|exportar|export|descargar|download|subir|upload|nuevo|nueva|agregar|a[nñ]adir|generar|imprimir|print|calcular|continuar|siguiente|iniciar|entrar)/i;
  const GLIFO_BORRA = new Set(['delete', 'delete_forever', 'block', 'person_remove', 'remove_circle', 'cancel', 'delete_sweep']);
  const hechos = new WeakSet();

  const tw = (c) => /^(bg|text|border|hover|focus|active|group|from|to|via|ring|shadow|dark|sm|md|lg)[-:]/.test(c);
  function pistas(b) {   // texto que describe al botón SIN las clases utilitarias de Tailwind (bg-primary de un ghost no es «primario»)
    return [b.id, [...b.classList].filter((c) => !tw(c)).join(' '), b.getAttribute('aria-label') || '', b.title || '', b.textContent || ''].join(' ');
  }
  // Texto que el usuario realmente ve: sin insignias/contadores ocultos que traen algunos botones de icono
  function textoVisible(b) {
    let t = '';
    const rec = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) t += c.nodeValue;
        else if (c.nodeType === 1 && !c.matches('[hidden], [style*="display:none"], [style*="display: none"], [id*="Badge"], [class*="badge"], [class*="Badge"], .sr-only, script, style')) rec(c);
      }
    };
    rec(b);
    return t.replace(/\s+/g, ' ').trim();
  }
  function tonoPorFondo(b) {
    let m;
    try { m = getComputedStyle(b).backgroundColor.match(/[\d.]+/g); } catch (e) { return 'sec'; }
    if (!m || m.length < 3) return 'sec';
    const [r, g, bl] = m.slice(0, 3).map(Number), a = m[3] === undefined ? 1 : Number(m[3]);
    if (a < 0.6) return 'sec';
    if (Math.max(r, g, bl) - Math.min(r, g, bl) < 45) return 'sec';           // blanco, gris, casi negro
    if (r > 170 && g < 120 && bl < 120) return 'pel';
    return 'pri';
  }

  // Un solo icono por acción: imprimir, exportar, abrir, copiar, actualizar y editar se ven igual en todos los paneles.
  // Para cambiar el icono de una acción en TODA la app, se cambia aquí el valor (el nombre en Material Symbols).
  const ICONO_CANON = {
    print: 'print', local_printshop: 'print', print_connect: 'print',
    download: 'download', file_download: 'download', save_alt: 'download', ios_share: 'download', download_for_offline: 'download',
    open_in_new: 'open_in_new', launch: 'open_in_new', open_in_browser: 'open_in_new',
    content_copy: 'content_copy', file_copy: 'content_copy',
    refresh: 'refresh', autorenew: 'refresh', cached: 'refresh', update: 'refresh',
    edit: 'edit', edit_square: 'edit', mode_edit: 'edit', edit_note: 'edit'
  };
  function clasificar(b) {
    if (hechos.has(b)) return;
    hechos.add(b);
    if (b.classList.contains('pdb') || b.classList.contains('pdi') || b.classList.contains('pdx') || b.classList.contains('pdc')) return;
    if (b.matches(FUERA) || b.closest(FUERA)) return;
    // Piezas con bloques adentro (tarjetas, renglones, acordeones) no son botones de acción
    if (b.querySelector('div, p, table, ul, ol, h1, h2, h3, h4, h5, h6, input, select, textarea')) return;
    if ([...b.children].filter((c) => !c.matches('.material-symbols-rounded, svg, img, i') && (c.textContent || '').trim()).length >= 2) return;   // renglón con varias columnas (unidad + CLUES…)
    const txt = textoVisible(b);
    if (b.matches(FICHA) || (txt && b.hasAttribute('aria-pressed'))) { b.classList.add('pdc'); return; }   // un botón que se enciende y apaga con texto = ficha de filtro
    const ic = b.querySelector('.material-symbols-rounded');
    const soloIcono = b.classList.contains('material-symbols-rounded') || (txt === '' && !!(b.querySelector('svg, img') || ic)) || (!!ic && txt === ic.textContent.trim() && b.querySelectorAll('.material-symbols-rounded').length === 1) || (!!b.querySelector('svg') && txt.length <= 1) || /^[^\p{L}\p{N}\s]{1,2}$/u.test(txt);
    if (soloIcono) {
      const nombre = ic ? ic.textContent.trim() : b.classList.contains('material-symbols-rounded') ? txt : '';
      if (nombre === 'close' || nombre === 'cancel' || nombre === 'clear' || /^\s*[✕×]\s*$/.test(txt)) { b.classList.add('pdx'); if (oscuro(b)) b.classList.add('pdx--oscuro'); return; }
      b.classList.add('pdi');
      if (ic && ICONO_CANON[nombre] && ICONO_CANON[nombre] !== nombre) ic.textContent = ICONO_CANON[nombre];   // un solo icono por acción
      if (GLIFO_BORRA.has(nombre) || RX_PEL.test([b.id, [...b.classList].join(' '), b.title].join(' '))) b.classList.add('pdi--pel');
      if (b.closest('td, th, tr')) b.classList.add('pdi--s');
      return;
    }
    if (!txt && !b.value) return;   // sin texto ni icono reconocible (contador, punto…): se deja
    if (/^\s*[✕×]\s*$/.test(txt)) { b.classList.add('pdx'); if (oscuro(b)) b.classList.add('pdx--oscuro'); return; }
    // Botón con texto → píldora
    const p = pistas(b);
    const porTexto = RX_PEL.test(txt) ? 'pel' : RX_SEC.test(txt) ? 'sec' : RX_PRI.test(txt) ? 'pri' : '';   // lo que dice el botón manda sobre sus clases
    let tono = porTexto || (RX_PEL.test(p) ? 'pel' : RX_SEC.test(p) ? 'sec' : RX_PRI.test(p) ? 'pri' : tonoPorFondo(b));
    b.classList.add('pdb', 'pdb--' + tono);
    if (b.closest('td, th, tr') || /(^|[\s-])(sm|mini|chico|xs|small)\b/i.test(b.className) || (b.offsetHeight > 0 && b.offsetHeight < 38)) b.classList.add('pdb--s');
  }

  // Sobre un fondo oscuro (cajón de Pinol, encabezados oscuros) el «×» se invierte para seguir viéndose
  function oscuro(el) {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
      if (!m || m.length < 3 || (m[3] !== undefined && Number(m[3]) < 0.5)) continue;
      const [r, g, b] = m.slice(0, 3).map((v) => { v = Number(v) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18;
    }
    return false;
  }




  /* ── Estilos en línea con !important: ningún CSS puede ganarles, así que, en un control del sistema, los de DISEÑO se quitan
        (los de posición/tamaño de la maqueta —width, margin, display, flex…— se respetan) ── */
  const DISENO = ['border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'border-width', 'border-style', 'border-radius', 'background', 'background-color', 'background-image', 'color', 'padding', 'padding-left', 'padding-right', 'padding-top', 'padding-bottom', 'font-size', 'font-weight', 'font-family', 'height', 'min-height', 'box-shadow', 'text-shadow', 'filter', 'letter-spacing', 'text-transform', 'outline'];
  const DEL_SISTEMA = '.pdb[style*="important"], .pdi[style*="important"], .pdx[style*="important"], .pdc[style*="important"], .pdf[style*="important"], .pdt-tab[style*="important"], .pdt-pista[style*="important"]';
  function limpiarEnLinea(raiz) {
    const lista = [...(raiz.matches && raiz.matches(DEL_SISTEMA) ? [raiz] : []), ...raiz.querySelectorAll(DEL_SISTEMA)];
    for (const e of lista) {
      const st = e.style;
      if (!st) continue;
      for (const p of DISENO) if (st.getPropertyPriority(p) === 'important') st.removeProperty(p);
    }
  }

  /* ── Campos: buscador, selector, fecha, número y texto con la misma forma ── */
  const CAMPO = 'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="url"], input[type="number"], input[type="date"], input[type="month"], input[type="time"], input[type="datetime-local"], input[type="password"], select, textarea';
  const CAMPO_FUERA = '[data-pd="fuera"], [class*="searchable-select"], .leaflet-container *, .stepper-input, .spm-input-num-clean[readonly]';
  function campos(raiz) {
    const lista = [...(raiz.matches && raiz.matches(CAMPO) ? [raiz] : []), ...raiz.querySelectorAll(CAMPO)];
    for (const e of lista) {
      if (hechos.has(e)) continue;
      hechos.add(e);
      if (e.classList.contains('pdf') || e.matches(CAMPO_FUERA) || e.closest('[data-pd="fuera"]')) continue;
      let cs;
      try { cs = getComputedStyle(e); } catch (x) { continue; }
      // Sin borde ni fondo propios = vive dentro de una caja que ya dibuja el campo (buscador con lupa, selector compuesto)
      const m = (cs.backgroundColor.match(/[\d.]+/g) || []);
      const sinFondo = m.length >= 4 ? Number(m[3]) < 0.05 : m.length === 3 && m.join() === '0,0,0';
      if (sinFondo && !parseFloat(cs.borderTopWidth)) continue;
      const izquierda = parseFloat(cs.paddingLeft);   // antes de .pdf: `cs` es vivo y la clase fija 18px
      e.classList.add('pdf');
      if (e.tagName === 'TEXTAREA') continue;
      if ((e.offsetHeight > 0 && e.offsetHeight <= 38) || e.closest('.compacto, td, th')) e.classList.add('pdf--s');   // barras compactas y renglones de tabla
      if (izquierda >= 30) e.classList.add('pdf--ico');
    }
  }

  /* ── Pestañas: la barra y la pestaña elegida se ven igual en todo SIREVAQ ── */
  const PESTANA = '.nav-tab, [role="tab"], .paso-tab, .profile-card-tab, .evd-tab, #liveViewTabSwitcher > button, #dockFrascosTabs > button';
  const ELEGIDA = /(^|\s)(active|activo|is-active|is-on|on|selected)(\s|$)/;
  function pestanas(raiz) {
    const lista = [...(raiz.matches && raiz.matches(PESTANA) ? [raiz] : []), ...raiz.querySelectorAll(PESTANA)];
    for (const t of lista) {
      if (t.classList.contains('hoja-tab') || t.closest('#navDock, #hmIsla, .nav-hidden-bar, .dock-hojas, .dock-sis')) continue;   // las hojas de la botonera tienen su propio diseño
      if (!t.classList.contains('pdt-tab')) { t.classList.add('pdt-tab'); if (t.parentElement) t.parentElement.classList.add('pdt-pista'); }
      marcarElegida(t);
    }
  }
  function marcarElegida(t) {
    const on = t.getAttribute('aria-selected') === 'true' || ELEGIDA.test(t.className.replace(/pdt-\S+/g, ''));
    t.classList.toggle('pdt-on', on);
  }
  // Los scripts de cada panel cambian clases/aria al cambiar de pestaña: se refleja sin tocar su lógica
  const mirarClases = new MutationObserver((muts) => { for (const m of muts) if (m.target.classList && m.target.classList.contains('pdt-tab')) marcarElegida(m.target); });
  function vigilarPestanas(raiz) { mirarClases.observe(raiz, { attributes: true, subtree: true, attributeFilter: ['class', 'aria-selected'] }); }

  /* ── Tarjetas: todo bloque blanco (o gris neutro) redondeado lleva el mismo borde, sombra y radio (.pdk, medidas --pd-card-*).
        Las de color (avisos, estados), lo flotante (menús, cuadros, botonera), lo que se puede tocar y data-pd="fuera" no se tocan. ── */
  const BLOQUE = 'div, section, article, aside, ul, li, details, fieldset';
  const BLOQUE_FUERA = '[data-pd="fuera"], header, header *, td *, #navDock, #navDock *, .dock-sis, .dock-sis *, .dock-container, #ndAcciones, [data-pd-menu], [data-pd-menu] *, [role="menu"], [role="listbox"], [role="button"], [class*="dropdown"], [class*="dropdown"] *, [id*="Dropdown"] *, .hm-pop, .hm-pop *, .topNotifCard, .toast, .sq-dlg, .sq-velo, .modal, .modern-input-group, [class*="leaflet-"], .pdt-pista';
  const vistas = new WeakMap();   // bloque → su class sin .pdk: si el código la cambia (elegida, alerta…), se vuelve a mirar
  const claseBase = (e) => (e.getAttribute('class') || '').replace(/(^|\s)pdk(--[gs])?(?=\s|$)/g, ' ').trim().replace(/\s+/g, ' ');
  const colores = (s) => { const m = (s.match(/[\d.]+/g) || []).map(Number); return { min: Math.min(m[0], m[1], m[2]), max: Math.max(m[0], m[1], m[2]), a: m.length > 3 ? m[3] : 1 }; };
  function esTarjeta(e) {
    if (e.matches(BLOQUE_FUERA)) return null;
    const c = getComputedStyle(e);
    const r = parseFloat(c.borderTopLeftRadius) || 0;
    if (r < 12 || r >= 100 || c.borderTopRightRadius !== c.borderTopLeftRadius || c.borderBottomLeftRadius !== c.borderTopLeftRadius) return null;
    if (c.position === 'fixed' || c.position === 'absolute' || c.cursor === 'pointer') return null;
    if ((c.backdropFilter || 'none') !== 'none') return null;
    const sombra = c.boxShadow.match(/rgba?\(([^)]+)\)\s+-?[\d.]+px\s+-?[\d.]+px\s+([\d.]+)px/);
    if (sombra && Number(sombra[2]) >= 16 && colores(sombra[1]).a >= 0.14) return null;   // flota: es un menú o una ventana
    const fondo = colores(c.backgroundColor), sinFondo = fondo.a < 0.05;
    const neutro = sinFondo || (fondo.max - fondo.min <= 12 && (fondo.min >= 240 || fondo.max <= 40));
    if (!neutro) return null;
    const bw = parseFloat(c.borderTopWidth) || 0;
    const borde = colores(c.borderTopColor);
    if (bw && borde.a > 0.05) {
      if (c.borderTopStyle !== 'solid' || c.borderLeftWidth !== c.borderTopWidth || c.borderBottomWidth !== c.borderTopWidth) return null;   // punteado o con franja de color
      if (!(borde.a <= 0.45 || (borde.max - borde.min <= 32 && (borde.min >= 140 || borde.max <= 90)))) return null;                        // borde de color: es un estado
    } else {   // sin borde: solo un bloque blanco con contenido dentro
      if (sinFondo || fondo.a < 0.9 || !(fondo.min >= 248 || fondo.max <= 40) || r < 16 || parseFloat(c.paddingTop) < 8 || !e.firstElementChild) return null;
    }
    return { r };
  }
  function tarjeta(e) {
    const base = claseBase(e);
    if (vistas.get(e) === base) return;
    vistas.set(e, base);
    e.classList.remove('pdk', 'pdk--g', 'pdk--s');
    const t = esTarjeta(e);
    if (!t) return;
    e.classList.add('pdk');
    if (t.r >= 18) e.classList.add(t.r >= 20 && !(e.parentElement && e.parentElement.closest('.pdk')) ? 'pdk--g' : 'pdk--s');
  }
  function tarjetas(raiz) {
    if (raiz.matches && raiz.matches(BLOQUE)) tarjeta(raiz);
    raiz.querySelectorAll(BLOQUE).forEach(tarjeta);
  }

  function adoptar(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    const lista = (sel) => [...(raiz.matches && raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)];
    // 1) Tonos ya decididos
    if (PAG) { lista(PRI_P).forEach((b) => b.classList.add('pdb', 'pdb--pri')); lista(SEC_P).forEach((b) => b.classList.add('pdb', 'pdb--sec')); }
    lista('.adm-btn.pri').forEach((b) => b.classList.add('pdb', 'pdb--pri', 'pdb--s'));
    lista('.adm-btn.sec, .cat-atajo, #btnRefreshCaptureSummary').forEach((b) => b.classList.add('pdb', 'pdb--sec', 'pdb--s'));
    lista('.adm-btn.dng').forEach((b) => b.classList.add('pdb', 'pdb--pel', 'pdb--s'));
    lista(PRI).forEach((b) => b.classList.add('pdb', 'pdb--pri'));
    lista(SEC).forEach((b) => b.classList.add('pdb', 'pdb--sec'));
    lista(SEC_S).forEach((b) => b.classList.add('pdb', 'pdb--sec', 'pdb--s'));
    lista(OK).forEach((b) => b.classList.add('pdb', 'pdb--ok'));
    // 2) Pestañas y todo lo demás
    pestanas(raiz);
    campos(raiz);
    ventanas(raiz);
    lista('button, [role="button"], input[type="button"], input[type="submit"]').forEach(clasificar);
    limpiarEnLinea(raiz);
    tarjetas(raiz);
  }

  /* ── Hoja del sistema para un shadow root: se enlaza el mismo archivo (copiar cssText perdía los background con var()) ── */
  let hojaComun = null;
  function hoja() {
    if (hojaComun) return hojaComun;
    try {
      const h = [...document.styleSheets].find((s) => s.href && /pildoras_botones\.css/.test(s.href));
      if (!h) return null;
      const css = [...h.cssRules].map((r) => r.cssText).join('\n');
      hojaComun = new CSSStyleSheet();
      hojaComun.replaceSync(css);
    } catch (e) { hojaComun = null; }
    return hojaComun;
  }
  // Las reglas de tarjeta van además adosadas al shadow root: el <link> se pierde cuando el módulo reescribe su innerHTML
  let hojaCard = null;
  function hojaTarjetas() {
    if (hojaCard) return hojaCard;
    for (const h of document.styleSheets) {
      let reglas;
      try { reglas = [...h.cssRules].map((r) => r.cssText).filter((x) => x.includes('.pdk')); } catch (e) { continue; }   // hoja de otro dominio
      if (!reglas.length) continue;
      hojaCard = new CSSStyleSheet();
      hojaCard.replaceSync(reglas.join('\n'));
      return hojaCard;
    }
    return null;
  }
  // Si el módulo reescribe su shadow root (innerHTML, replaceChildren) el <link> se va con lo demás: se vuelve a poner.
  // Un módulo con CSS propio para sus controles lo declara con data-pd-propio en el host y se queda con su diseño.
  function ponerHoja(raiz) {
    if ((raiz.host && raiz.host.hasAttribute('data-pd-propio')) || raiz.querySelector('link[data-pd-css]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.pdCss = '1';
    const o = document.querySelector('link[href*="pildoras_botones.css"]'); l.href = o ? o.href : 'pildoras_botones.css';
    raiz.prepend(l);
  }
  function observar(raiz) {
    if (!raiz || raiz.__pdObs) return;
    raiz.__pdObs = true;
    const h = hoja();
    if (false && h && 'adoptedStyleSheets' in raiz) { if (!raiz.adoptedStyleSheets.includes(h)) raiz.adoptedStyleSheets = [...raiz.adoptedStyleSheets, h]; }
    else ponerHoja(raiz);
    const tc = hojaTarjetas();
    if (tc && raiz.adoptedStyleSheets) raiz.adoptedStyleSheets = [...raiz.adoptedStyleSheets, tc];
    adoptar(raiz);
    vigilarPestanas(raiz);
    new MutationObserver((muts) => { ponerHoja(raiz); for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) adoptar(n); }); recuperar(muts); }).observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  // Si la página reescribe el atributo class de un control (className = …), pierde su clase del sistema: se vuelve a clasificar.
  const TIENE_PD = /(^|\s)(pdb|pdi|pdx|pdc|pdf|pdt-tab|pdt-pista)(\s|$)/;
  function recuperar(muts) {
    for (const m of muts) {
      if (m.type !== 'attributes') continue;
      const t = m.target;
      if (t.nodeType === 1 && vistas.has(t)) tarjeta(t);
      if (t.nodeType !== 1 || !hechos.has(t) || !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName) && t.getAttribute('role') !== 'button') continue;
      if (TIENE_PD.test(t.getAttribute('class') || '')) continue;
      if (t.matches(FUERA) || t.closest(FUERA)) continue;
      hechos.delete(t);
      adoptar(t);
    }
  }
  /* ── Ventanas (modales): mismo velo y misma entrada animada en toda la app (solo transform + opacity: barato sin GPU) ── */
  const sinMovimiento = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ENTRADA = [{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }];
  function visible(o) { const c = getComputedStyle(o); return c.display !== 'none' && c.visibility !== 'hidden' && o.getClientRects().length > 0; }
  function ventanas(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    const lista = [...(raiz.matches && raiz.matches('.modal, [role="dialog"]') ? [raiz] : []), ...raiz.querySelectorAll('.modal, [role="dialog"]')];
    for (const v of lista) {
      if (v.__pdVent) continue;
      let ov = null;
      for (let n = v.parentElement, i = 0; n && i < 4; n = n.parentElement, i++) if (getComputedStyle(n).position === 'fixed') { ov = n; break; }
      if (!ov || ov === document.body || ov.classList.contains('dock-sis')) continue;   // un panel que cuelga de la botonera (p. ej. Exportar) no vuelve velo a la botonera
      v.__pdVent = true;
      v.classList.add('pd-ventana'); ov.classList.add('pd-ov');
      let antes = visible(ov);
      const revisar = () => {
        const ahora = visible(ov);
        if (ahora && !antes && !sinMovimiento() && getComputedStyle(v).animationName === 'none') {
          try { v.animate(ENTRADA, { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1.12)' }); } catch (e) { /* sin animación */ }
        }
        antes = ahora;
      };
      new MutationObserver(() => requestAnimationFrame(revisar)).observe(ov, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
    }
  }
  function iniciar() {
    adoptar(document.body);
    vigilarPestanas(document.body);
    new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) adoptar(n); });
      recuperar(muts);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  // Todo shadow root abierto que se cree (calendario, red de frío, zonas, diagnóstico…) entra solo al sistema
  const adjuntar = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const raiz = adjuntar.call(this, init);
    try { if (init && init.mode === 'open') observar(raiz); } catch (e) { /* el sistema nunca debe romper un panel */ }
    return raiz;
  };
  window.SireVaqBotones = { adoptar, observar, clasificar };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
