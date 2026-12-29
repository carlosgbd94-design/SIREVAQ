/* MUESTRA: panel de Lotes con la lista primero y el alta en un panel lateral.
   Solo con la misma bandera de la botonera (?dock=1). No cambia campos ni reglas: mueve el
   formulario original (mismos ids y mismos botones) y agrega los filtros que ya existen. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const $ = (id) => document.getElementById(id);

  const CSS = `
    #panelLOTES > .hint { display:none; }
    #panelLOTES .lm-barra { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:0 0 14px; }
    #panelLOTES .lm-barra .modern-input-group { margin:0 !important; width:300px; max-width:100%; }
    #panelLOTES .lm-barra input { height:42px !important; }
    #panelLOTES .lm-chips { display:flex; flex-wrap:wrap; gap:6px; }
    #panelLOTES .lm-chip { min-height:36px; padding:6px 14px; border-radius:999px; border:1px solid rgba(15,23,42,.12); background:transparent; color:#475569; font:700 12px var(--sq-fuente-titulo,Poppins,sans-serif); cursor:pointer; box-shadow:none; }
    #panelLOTES .lm-chip[aria-pressed="true"] { background:rgba(2,132,199,.14); border-color:transparent; color:#0c4a6e; }
    #panelLOTES .lm-chip b { margin-left:6px; font-weight:900; }
    #panelLOTES .lm-nuevo { margin-left:auto; display:inline-flex; align-items:center; gap:6px; min-height:42px; padding:8px 18px; border:none; border-radius:999px; background:#0f172a; color:#fff; font:800 12.5px var(--sq-fuente-titulo,Poppins,sans-serif); cursor:pointer; box-shadow:none; }
    #panelLOTES .summaryTable td { padding-top:8px !important; padding-bottom:8px !important; }
    #panelLOTES .summaryTable .status-pill { box-shadow:none; }
    #loteCajon, #loteVelo { display:none; }
    html.lm-abierto #loteVelo { display:block; position:fixed; inset:0; z-index:1100; background:rgba(15,23,42,.28); }
    html.lm-abierto #loteCajon { display:flex; flex-direction:column; position:fixed; z-index:1110; top:12px; right:12px; bottom:12px; width:min(520px, calc(100vw - 24px)); border-radius:28px; background:rgba(255,255,255,.88); -webkit-backdrop-filter:blur(18px) saturate(140%); backdrop-filter:blur(18px) saturate(140%); border:1px solid rgba(255,255,255,.7); box-shadow:0 20px 60px rgba(15,23,42,.25); }
    html.lm-abierto #navDock, html.lm-abierto .feedback-fab { display:none !important; }
    #loteCajon .lm-cabeza { display:flex; align-items:center; justify-content:space-between; padding:10px 14px 2px 20px; }
    #loteCajon .lm-cabeza h3 { margin:0; font:800 17px var(--sq-fuente-titulo,Poppins,sans-serif); color:#0f172a; }
    #loteCajon .lm-cerrar { background:none; border:none; box-shadow:none; cursor:pointer; color:#475569; padding:6px; }
    #loteCajon .lm-cuerpo { overflow:auto; padding:0 20px 20px; }
    #loteCajon .loteEntryRow { margin:0 !important; padding:0 !important; border:none !important; background:transparent !important; box-shadow:none !important; display:block !important; }
    #loteCajon .loteEntryRow > div:nth-of-type(2) { display:grid !important; grid-template-columns:1fr 1fr; gap:8px !important; }
    #loteCajon .loteEntryRow > div:nth-of-type(2) > div { min-width:0; }
    #loteCajon .modern-input-group { margin:0 !important; }
    #loteCajon input { height:40px !important; font-size:13px !important; }
    #loteCajon .loteEntryRow > div:first-of-type { margin-bottom:8px !important; }
    #loteCajon .loteEntryRow > div:nth-of-type(3) { display:none !important; }
    #loteCajon .loteEntryRow > div:nth-of-type(4) { margin-top:8px !important; }
    #loteCajon .exportQuickBtn { min-height:0 !important; padding:6px 10px !important; }
    #loteCajon #loteMuniGrid { grid-template-columns:1fr 1fr 1fr !important; gap:8px !important; }
    #loteCajon .premium-muni-card .muni-card-content { padding:8px 10px !important; min-height:0 !important; gap:6px !important; }
    #loteCajon .premium-muni-card .muni-title { font-size:10px !important; }
    #loteCajon #btnAddLoteRow { height:44px !important; margin-top:10px !important; position:sticky; bottom:0; z-index:5; }
    html.dark #panelLOTES .lm-chip { color:#cbd5e1; border-color:rgba(255,255,255,.16); }
    html.dark #panelLOTES .lm-chip[aria-pressed="true"] { color:#fff; background:rgba(56,189,248,.22); }
    html.dark #panelLOTES .lm-nuevo { background:#e2e8f0; color:#0f172a; }
    html.dark #loteCajon { background:rgba(14,14,16,.92); border-color:rgba(255,255,255,.12); }
    html.dark #loteCajon .lm-cabeza h3, html.dark #loteCajon .lm-cerrar { color:#f1f5f9; }
    html.dark #loteCajon #btnAddLoteRow, html.dark #loteCajon #btnAddLoteRow * { color:#0f172a !important; -webkit-text-fill-color:#0f172a !important; }
    html.dark #loteCajon #btnAddLoteRow { background:#e2e8f0 !important; }
    html.dark #loteCajon #btnLoteSelectAll, html.dark #loteCajon #btnLoteClearAll { background:rgba(255,255,255,.10) !important; }
    html.dark #loteCajon #btnLoteSelectAll, html.dark #loteCajon #btnLoteSelectAll *, html.dark #loteCajon #btnLoteClearAll, html.dark #loteCajon #btnLoteClearAll * { color:#f1f5f9 !important; -webkit-text-fill-color:#f1f5f9 !important; }
  `;

  // Los mismos filtros que ya maneja renderLotesAdmin (setLoteFilter).
  const FILTROS = [
    ['all', 'Todos', null],
    ['expired', 'Caducados', /^CADUCADO/],
    ['critical', 'Menos de 3 meses', /^(CRÍTICO|INMINENTE)/],
    ['alert', '3 a 6 meses', /^ALERTA/],
    ['safe', 'Vigentes', /^VIGENTE/],
  ];

  function iniciar() {
    const panel = $('panelLOTES');
    const forma = panel && panel.querySelector('.loteEntryRow');
    const buscador = $('loteSearchInput');
    const tbody = $('lotesAdminTbody');
    if (!forma || !buscador || !tbody) return;

    const estilo = document.createElement('style');
    estilo.textContent = CSS;
    document.head.appendChild(estilo);

    const envoltura = forma.parentElement;
    const velo = Object.assign(document.createElement('div'), { id: 'loteVelo' });
    const cajon = Object.assign(document.createElement('div'), { id: 'loteCajon' });
    cajon.setAttribute('role', 'dialog');
    cajon.setAttribute('aria-modal', 'true');
    cajon.setAttribute('aria-label', 'Nuevo lote');
    cajon.innerHTML = '<div class="lm-cabeza"><h3>Nuevo lote</h3><button type="button" class="lm-cerrar" aria-label="Cerrar"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></div><div class="lm-cuerpo"></div>';
    cajon.querySelector('.lm-cuerpo').appendChild(forma);
    document.body.append(velo, cajon);
    envoltura.remove();

    const barra = document.createElement('div');
    barra.className = 'lm-barra';
    const grupoBusqueda = buscador.closest('.modern-input-group');
    grupoBusqueda.parentElement.insertBefore(barra, grupoBusqueda);
    const chips = document.createElement('div');
    chips.className = 'lm-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Filtrar por caducidad');
    const nuevo = document.createElement('button');
    nuevo.type = 'button';
    nuevo.className = 'lm-nuevo';
    nuevo.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">add_circle</span>Nuevo lote';
    barra.append(grupoBusqueda, chips, nuevo);

    let activo = 'all';
    const totales = {};
    FILTROS.forEach(([clave, texto]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lm-chip';
      b.dataset.filtro = clave;
      b.setAttribute('aria-pressed', String(clave === activo));
      b.innerHTML = `${texto}<b></b>`;
      b.addEventListener('click', () => {
        activo = clave;
        chips.querySelectorAll('.lm-chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        if (typeof window.setLoteFilter === 'function') window.setLoteFilter(clave);
      });
      chips.appendChild(b);
    });

    // Los conteos solo se toman con la lista completa (sin filtro ni búsqueda).
    function contar() {
      if (activo !== 'all' || buscador.value.trim()) return;
      const estados = [...tbody.querySelectorAll('tr td:nth-child(5) .status-pill')]
        .map((p) => p.textContent.replace(p.querySelector('.material-symbols-rounded')?.textContent || '', '').trim());
      if (!estados.length) return;
      FILTROS.forEach(([clave, , patron]) => { totales[clave] = patron ? estados.filter((e) => patron.test(e)).length : estados.length; });
      chips.querySelectorAll('.lm-chip').forEach((c) => { c.querySelector('b').textContent = totales[c.dataset.filtro]; });
    }
    new MutationObserver(contar).observe(tbody, { childList: true });
    contar();

    const abrir = (si) => {
      document.documentElement.classList.toggle('lm-abierto', si);
      if (si) cajon.querySelector('.lm-cerrar').focus();
      else nuevo.focus();
    };
    nuevo.addEventListener('click', () => abrir(true));
    velo.addEventListener('click', () => abrir(false));
    cajon.querySelector('.lm-cerrar').addEventListener('click', () => abrir(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.documentElement.classList.contains('lm-abierto')) abrir(false);
    });
    // Al salir de Lotes el panel lateral no debe quedarse encima de otra pantalla.
    new MutationObserver(() => {
      if (getComputedStyle(panel).display === 'none') document.documentElement.classList.remove('lm-abierto');
    }).observe(panel, { attributes: true, attributeFilter: ['style', 'class'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
