/* MUESTRA: panel de Avisos en dos columnas (redactar | vista previa), cabecera sobria y ajustes
   detrás de un engrane. Solo con la misma bandera de la botonera (?dock=1). No cambia campos ni
   reglas: mueve los controles originales (mismos ids) y reacomoda con CSS. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const CSS = `
    #panelNOTIFS { overflow:visible !important; }
    #panelNOTIFS .av-cabeza { background:none !important; color:#0f172a !important; padding:18px 24px 4px !important; position:relative; }
    #panelNOTIFS .av-cabeza > div:first-child, #panelNOTIFS .av-cabeza > div:first-child + div > div > div:first-child { box-shadow:none; }
    #panelNOTIFS .av-cabeza > .absolute { display:none; }
    #panelNOTIFS .av-cabeza h2 { font-size:18px !important; color:inherit; }
    #panelNOTIFS .av-cabeza .z-10:first-of-type > div { display:none; }
    #panelNOTIFS .av-kpi { flex-direction:row-reverse !important; gap:6px; min-width:0 !important; padding:6px 12px !important; border-radius:999px !important; background:rgba(15,23,42,.05) !important; border:none !important; backdrop-filter:none !important; align-items:center; }
    #panelNOTIFS .av-kpi > span { margin:0 !important; opacity:.8 !important; font-size:10px !important; }
    #panelNOTIFS .av-kpi > div { font-size:13px !important; }
    #panelNOTIFS .av-engrane { background:none; border:none; box-shadow:none; cursor:pointer; color:#475569; padding:8px; display:inline-flex; }
    #panelNOTIFS .av-ajustes { display:none; position:absolute; right:20px; top:100%; z-index:60; padding:14px 16px; border-radius:20px; background:rgba(255,255,255,.96); border:1px solid rgba(15,23,42,.1); box-shadow:0 16px 40px rgba(15,23,42,.18); color:#0f172a; }
    #panelNOTIFS .av-ajustes.abierto { display:block; }
    #panelNOTIFS .av-ajustes > div { margin:0 !important; padding:0 !important; background:none !important; border:none !important; box-shadow:none !important; flex-direction:column; align-items:flex-start !important; }
    #panelNOTIFS .av-cuerpo { background:none !important; padding:8px 24px 18px !important; }
    #panelNOTIFS #notifComposerPane { max-width:none !important; padding:0 !important; border:none !important; box-shadow:none !important; background:none !important; border-radius:0 !important; }
    #panelNOTIFS #notifComposerPane > .av-titulo2 { display:none !important; }
    #panelNOTIFS .av-plantillas { margin-bottom:14px !important; display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
    #panelNOTIFS .av-plantillas > label { margin:0 !important; }
    #panelNOTIFS .av-plantillas .notif-tpl-chip { min-height:34px !important; padding:6px 14px !important; border-radius:999px !important; box-shadow:none !important; }
    #panelNOTIFS .av-izq, #panelNOTIFS .av-der { min-width:0; }
    #panelNOTIFS .av-der { gap:14px !important; }
    #panelNOTIFS .av-izq { gap:10px !important; }
    #panelNOTIFS #notifMunicipioBox, #panelNOTIFS #notifUnidadBox, #panelNOTIFS #notifUserBox { padding:0 !important; margin:0 !important; width:100%; }
    #panelNOTIFS .av-izq > div:nth-child(2):not(:has(> [id$="Box"]:not([style*="display: none"]):not([style*="display:none"]))) { display:none !important; }
    #panelNOTIFS .av-izq label { margin-bottom:5px !important; }
    #panelNOTIFS .av-izq > div:nth-child(2) { padding:0 !important; margin:0 !important; }
    #panelNOTIFS #notifTitle { height:42px !important; font-size:13.5px !important; }
    #panelNOTIFS #notifMessage { font-size:13.5px !important; min-height:76px; height:76px; padding:10px 16px !important; }
    #panelNOTIFS #btnSendNotification { height:46px !important; font-size:13px !important; box-shadow:none !important; }
    #panelNOTIFS .av-der .preview-container { min-height:0 !important; padding:18px !important; }
    #panelNOTIFS .av-nota { margin-top:14px !important; padding-top:10px !important; font-size:10.5px !important; }
    @media (min-width:1000px) {
      #panelNOTIFS .av-columnas { display:grid !important; grid-template-columns:minmax(0,7fr) minmax(0,5fr) !important; gap:28px !important; align-items:start; }
      #panelNOTIFS .av-der { position:sticky; top:110px; border-left:1px solid rgba(15,23,42,.08); padding-left:28px; }
    }
    html.dark #panelNOTIFS .av-cabeza { color:#f1f5f9 !important; }
    html.dark #panelNOTIFS .av-kpi { background:rgba(255,255,255,.08) !important; }
    html.dark #panelNOTIFS .av-engrane { color:#cbd5e1; }
    html.dark #panelNOTIFS .av-ajustes { background:rgba(14,14,16,.98); border-color:rgba(255,255,255,.14); color:#f1f5f9; }
    html.dark #panelNOTIFS .av-ajustes span { color:#f1f5f9 !important; }
    html.dark #panelNOTIFS .av-der { border-left-color:rgba(255,255,255,.1); }
    html.dark #panelNOTIFS #notifPreviewCard { background:#111317 !important; border-color:rgba(255,255,255,.14) !important; }
    html.dark #panelNOTIFS #notifPreviewCard #lblPreviewScope, html.dark #panelNOTIFS #notifPreviewCard #lblPreviewScope ~ span { color:#94a3b8 !important; -webkit-text-fill-color:#94a3b8 !important; }
    html.dark #panelNOTIFS #notifPreviewCard #lblPreviewTitle, html.dark #panelNOTIFS #notifPreviewCard #lblPreviewBody, html.dark #panelNOTIFS #notifPreviewCard .notif-icon-preview { color:#f1f5f9 !important; -webkit-text-fill-color:#f1f5f9 !important; }
  `;

  function iniciar() {
    const panel = document.getElementById('panelNOTIFS');
    const redactor = document.getElementById('notifComposerPane');
    const sonido = document.getElementById('chkNotifSound');
    const enviar = document.getElementById('btnSendNotification');
    const previa = document.getElementById('notifPreviewCard');
    if (!panel || !redactor || !sonido || !enviar || !previa) return;

    const estilo = document.createElement('style');
    estilo.textContent = CSS;
    document.head.appendChild(estilo);

    const cabeza = panel.firstElementChild;
    cabeza.classList.add('av-cabeza');
    redactor.parentElement.classList.add('av-cuerpo');
    redactor.firstElementChild.classList.add('av-titulo2');
    redactor.lastElementChild.classList.add('av-nota');

    const izq = enviar.parentElement;
    const columnas = izq.parentElement;
    columnas.classList.add('av-columnas');
    izq.classList.add('av-izq');
    const der = columnas.lastElementChild;
    der.classList.add('av-der');
    der.appendChild(enviar); // se revisa la vista previa y se envía en el mismo lugar
    document.getElementById('notifQuickTemplates').parentElement.classList.add('av-plantillas');

    ['notifUnreadKpi', 'notifTotalKpi'].forEach((id) => document.getElementById(id)?.parentElement.classList.add('av-kpi'));
    const usuario = document.getElementById('notifRoleKpi')?.parentElement;
    if (usuario) usuario.style.display = 'none';

    // La franja de sonido y push pasa a un menú del engrane.
    const franja = sonido.closest('#notifComposerPane > div');
    const engrane = document.createElement('button');
    engrane.type = 'button';
    engrane.className = 'av-engrane';
    engrane.setAttribute('aria-label', 'Ajustes de notificaciones');
    engrane.setAttribute('aria-expanded', 'false');
    engrane.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">settings</span>';
    const ajustes = document.createElement('div');
    ajustes.className = 'av-ajustes';
    ajustes.appendChild(franja);
    cabeza.lastElementChild.appendChild(engrane);
    cabeza.appendChild(ajustes);

    const abrir = (si) => {
      ajustes.classList.toggle('abierto', si);
      engrane.setAttribute('aria-expanded', String(si));
    };
    engrane.addEventListener('click', () => abrir(!ajustes.classList.contains('abierto')));
    document.addEventListener('click', (e) => {
      if (!ajustes.contains(e.target) && !engrane.contains(e.target)) abrir(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
