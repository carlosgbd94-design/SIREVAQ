/* Un solo «×» para todo SIREVAQ.
   Marca con la clase .pdx a cualquier botón cuyo icono sea «close» (ventanas, tarjetas, paneles), también los que
   se crean después con JS. El aspecto vive en pildoras_botones.css; aquí solo se etiqueta, sin tocar su lógica.
   Quedan fuera: los que ya son parte de otra pieza (isla, perfil, toast) y los «limpiar búsqueda» de los campos. */
(function () {
  'use strict';
  const FUERA = '#hmIsla, #profileDropdown, #toast, .isla-boton, [class*="search-clear"], [class*="clear-btn"], [class*="SearchClear"], #influenzaClearSearch';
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
  // Botones de acción de las ventanas: aceptar/guardar = celeste, cancelar/cerrar = gris (sin tocar su lógica)
  const PRI = '#btnSubmitCreateUser, #btnForgotSend, #btnMagicLinkSend, #btnSaveMyPassword, #btnDoUpload, #btnSaveEvidApertura, #btnSaveBCGApertura, #btnDoExport, #btnSaveBioEditModal, #btnAperturaFrascoAccept, #btnAperturaBatchAccept, #btnPrefillConfirmAccept, #btnSinMovimientoSRConfirm, #btnSinMovimientoConsConfirm, #btnGenericConfirmAccept, #spmBtnCalcPreviewConfirm, #spmBtnAplicarSugerencias, #jerBtnCalcPreviewConfirm, .js1-modal-btn-solid, .js1-doc-slot-btn, .gc-btn.gc-si, .js1-modal-btn[id$="Accept"], .js1-modal-btn[id$="Confirm"], #btnExportRdaToggle, #btnSubmitFeedback, #btnPrefillNoticeAccept, #modalSisBatchAssign .h-9.px-5';
  const SEC = '.modal .ghostBtn, .overlay .ghostBtn, [id$="Modal"] .ghostBtn, [id$="Overlay"] .ghostBtn, #btnConfirmarEntregaPinol, #btnCancelFeedback, #modalSisBatchAssign .h-9.px-4, #modalSisDragDropMapper .h-9.px-2\\.5, #spmBtnDescartarSugerencias, .js1-modal-btn:not(.js1-modal-btn-solid):not([id$="Accept"]):not([id$="Confirm"]), .gc-btn.gc-no';
  const SEC_S = '#btnExportSelectAll, #btnExportClearAll, [id^="btnSrl"]';
  const OK = '#btnConfirmarEImprimirPinol, #btnConfirmarBatchPinol';
  // Páginas aparte (BIOVAC, Requisiciones): sus botones propios entran al mismo sistema
  const PAG = !/(^|\/)(index\.html)?$/.test(location.pathname);
  const PRI_P = '.btn-primario, .dock-guardar, .qs-btn';
  const SEC_P = '.btn-secundario';
  function adoptar(raiz) {
    if (!raiz || raiz.nodeType !== 1 || !raiz.querySelectorAll) return;
    const lista = (sel) => [...(raiz.matches && raiz.matches(sel) ? [raiz] : []), ...raiz.querySelectorAll(sel)];
    if (PAG) { lista(PRI_P).forEach((b) => b.classList.add('pdb', 'pdb--pri')); lista(SEC_P).forEach((b) => b.classList.add('pdb', 'pdb--sec')); }
    lista('.adm-btn.pri').forEach((b) => b.classList.add('pdb', 'pdb--pri', 'pdb--s'));
    lista('.adm-btn.sec, .cat-atajo, #btnRefreshCaptureSummary').forEach((b) => b.classList.add('pdb', 'pdb--sec', 'pdb--s'));
    lista('.adm-btn.dng').forEach((b) => b.classList.add('pdb', 'pdb--pel', 'pdb--s'));
    // Acciones del encabezado de captura de la unidad (Guardar / Editar / Cancelar / Eliminar): la página las muestra u oculta según el estado
    lista('#hubSaveBtn').forEach((b) => b.classList.add('pdb', 'pdb--pri', 'pdb--s'));
    lista('#hubEditBtn, #hubCancelBtn').forEach((b) => b.classList.add('pdb', 'pdb--sec', 'pdb--s'));
    lista('#hubDeleteBtn').forEach((b) => b.classList.add('pdb', 'pdb--pel', 'pdb--s'));
    lista(PRI).forEach((b) => b.classList.add('pdb', 'pdb--pri'));
    lista(SEC).forEach((b) => b.classList.add('pdb', 'pdb--sec'));
    lista(SEC_S).forEach((b) => b.classList.add('pdb', 'pdb--sec', 'pdb--s'));
    lista(OK).forEach((b) => b.classList.add('pdb', 'pdb--ok'));
  }
  function marcar(raiz) {
    adoptar(raiz);
    // «×» escrito como texto (✕ / ×) en vez de icono
    const glifos = raiz && raiz.nodeType === 1 && raiz.querySelectorAll ? [...(raiz.matches && raiz.matches('button') ? [raiz] : []), ...raiz.querySelectorAll('button')] : [];
    for (const b of glifos) if (/^\s*[✕×]\s*$/.test(b.textContent) && !b.classList.contains('pdx') && !b.matches(FUERA) && !b.closest(FUERA)) { b.classList.add('pdx'); if (oscuro(b)) b.classList.add('pdx--oscuro'); }
    if (!raiz || raiz.nodeType !== 1) return;
    const iconos = raiz.matches && raiz.matches('.material-symbols-rounded')
      ? [raiz] : raiz.querySelectorAll ? raiz.querySelectorAll('button > .material-symbols-rounded, [role="button"] > .material-symbols-rounded') : [];
    for (const ic of iconos) {
      if (ic.textContent.trim() !== 'close') continue;
      const b = ic.parentElement;
      if (!b || b.classList.contains('pdx') || b.matches(FUERA) || b.closest(FUERA)) continue;
      if (b.textContent.replace(/\s+/g, '').toLowerCase() !== 'close') continue;   // botón con texto («Cancelar», «Cerrar»…): no es la «×»
      b.classList.add('pdx');
      if (oscuro(b)) b.classList.add('pdx--oscuro');
    }
  }
  function iniciar() {
    marcar(document.body);
    new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach(marcar);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
