/* Botonera inferior flotante (una sola barra) para escritorio.
   Encendida para todos. ?dock=0 la apaga en este navegador (se recuerda) y ?dock=1 la vuelve a encender.
   No sustituye la lógica de las pestañas: refleja las botoneras originales y, al tocar un botón,
   hace clic en el original. Estilo: dock_glass.css (el mismo del SINBA-SIS). */
(function () {
  'use strict';

  const LLAVE = 'sirevaq_dock';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '1') localStorage.removeItem(LLAVE);
    if (q === '0') localStorage.setItem(LLAVE, '0');
    if (localStorage.getItem(LLAVE) === '0') return;
  } catch (e) { return; }

  const $ = (id) => document.getElementById(id);

  const CSS = `
    html.nav-dock-on #panelUnidadOpsTabs, html.nav-dock-on #panelAdminOpsTabs .nav-container,
    html.nav-dock-on #desktopCaptureTabs { position:absolute !important; width:1px !important; height:1px !important; overflow:hidden !important; clip-path:inset(50%) !important; visibility:hidden !important; pointer-events:none !important; }
    html.nav-dock-on #panelAdminOpsTabs { margin:0 !important; padding:0 !important; min-height:0 !important; }
    html.nav-dock-on #desktopCaptureTitle { display:none !important; }
    #navDock { overflow:visible; }
    /* El mismo vidrio que la cabecera (--vd-*, dock_glass.css) */
    #navDock { background:var(--vd-bg, rgba(255,255,255,.38)); -webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); border:1px solid var(--vd-bd, rgba(255,255,255,.7)); box-shadow:var(--vd-sombra-baja, 0 0 0 1px rgba(15,23,42,.035), 0 3px 10px rgba(15,23,42,.10), 0 12px 36px rgba(15,23,42,.18), 0 22px 90px 12px rgba(15,23,42,.23)); }
    #navDock[hidden], html.sirevaq-scroll-locked #navDock { display:none; }
    #navDock .hoja-tab { text-decoration:none; min-height:42px; }
    #navDock .hoja-tab:not(.activo) .hoja-nombre { display:none; }
    #navDock .hoja-tab .material-symbols-rounded svg { stroke:currentColor; }
    #navDock .hoja-tab:focus-visible, #navDock .nd-seccion:focus-visible, #navDock .nd-opcion:focus-visible { outline:2px solid #0284c7; outline-offset:2px; }
    #navDock .nd-seccion { display:inline-flex; align-items:center; gap:7px; flex:none; min-height:42px; padding:10px 14px; border:none; border-radius:999px; cursor:pointer; background:rgba(15,23,42,.08); color:#0f172a; font:800 12.5px var(--sq-fuente-titulo,Poppins,sans-serif); white-space:nowrap; box-shadow:none; }
    #navDock .nd-seccion .material-symbols-rounded { font-size:19px; }
    #navDock .nd-raya { width:1px; height:24px; flex:none; background:rgba(15,23,42,.16); }
    #navDock .nd-menu { position:absolute; left:0; bottom:calc(100% + 10px); min-width:220px; padding:6px; border-radius:20px; background:rgba(255,255,255,.97); border:1px solid rgba(15,23,42,.08); box-shadow:0 12px 32px rgba(15,23,42,.18); display:flex; flex-direction:column; gap:2px; }
    #navDock .nd-menu[hidden] { display:none; }
    #navDock .nd-opcion { display:flex; align-items:center; gap:10px; width:100%; padding:11px 14px; border:none; border-radius:14px; background:transparent; color:#334155; cursor:pointer; font:700 13px var(--sq-fuente-titulo,Poppins,sans-serif); text-align:left; justify-content:flex-start; box-shadow:none; }
    #navDock .hoja-tinta[style*="width: 0px"] { opacity:0; }
    #navDock .nd-opcion.activo { background:rgba(2,132,199,.14); color:#0f172a; }
    #navDock .nd-opcion .material-symbols-rounded { font-size:20px; }
    @media (hover:hover) and (pointer:fine) { #navDock .nd-seccion:hover { background:rgba(15,23,42,.14); } #navDock .nd-opcion:hover { background:rgba(15,23,42,.07); } }
    html.dark #navDock { color:#e2e8f0; }
    html.dark #navDock .hoja-tab { color:#a8b3c2; }
    html.dark #navDock .hoja-tab.activo, html.dark #navDock .hoja-tab:hover { color:#fff; }
    html.dark #navDock .hoja-tinta { background:rgba(56,189,248,.22); }
    html.dark #navDock .nd-seccion { background:rgba(255,255,255,.1); color:#f1f5f9; }
    html.dark #navDock .nd-raya { background:rgba(255,255,255,.18); }
    html.dark #navDock .nd-menu { background:#141416; border-color:rgba(255,255,255,.12); }
    html.dark #navDock .nd-opcion { color:#cbd5e1; }
    html.dark #navDock .nd-opcion.activo { color:#fff; background:rgba(56,189,248,.2); }
  `;

  // Una pestaña original cuenta si ella no está oculta por su rol o por la configuración.
  function disponible(el) {
    // La clase "hidden" no basta: "hidden lg:flex" sí se ve en escritorio. Manda el estilo calculado.
    if (el.classList.contains('nav-hidden')) return false;
    return getComputedStyle(el).display !== 'none';
  }
  // El grupo cuenta si la pantalla que lo contiene está a la vista.
  function aLaVista(el) {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (!disponible(n)) return false;
    }
    return true;
  }

  function leer(cont) {
    if (!cont) return [];
    return [...cont.querySelectorAll('.nav-tab')].filter(disponible).map((el) => {
      const icono = el.querySelector(':scope > .material-symbols-rounded');
      const nombre = [...el.children].find((c) => c !== icono && c.tagName === 'SPAN' && c.textContent.trim());
      const aviso = [...el.children].find((c) => c !== icono && c !== nombre && c.textContent.trim() && disponible(c));
      return {
        el,
        id: el.id,
        icono: icono ? icono.innerHTML : 'circle',
        claseSvg: icono && icono.classList.contains('rf-ico') ? ' rf-ico' : '',
        nombre: (nombre || el).textContent.trim(),
        aviso: aviso ? aviso.textContent.trim() : '',
        activo: el.classList.contains('active'),
      };
    });
  }

  // Supervisión tiene muchas opciones: se reparten en secciones (mismo patrón que Captura en unidad).
  const GRUPOS = [
    { id: 'seg', nombre: 'Seguimiento', icono: 'dashboard', ids: ['tabOPS_CAPTURE', 'tabOPS_HISTORY', 'tabOPS_RDA', 'tabOPS_CONCENTRADO'] },
    { id: 'bio', nombre: 'Biológico', icono: 'vaccines', ids: ['tabOPS_INFLUENZA', 'tabOPS_BIOVAC', 'tabOPS_BIOVAC_JURISDICCION', 'tabLOTES', 'tabOPS_REQUISICIONES'] },
    { id: 'ins', nombre: 'Insumos', icono: 'medical_services', ids: ['tabOPS_PINOL', 'tabOPS_JERINGAS', 'tabOPS_PARAMS', 'tabOPS_UNIDADES'] },
    { id: 'ges', nombre: 'Gestión', icono: 'tune', ids: ['tabOPS_NOTIFS', 'tabOPS_CALENDARIO', 'tabOPS_REDFRIO', 'tabOPS_ZONAS', 'tabOPS_MIUNIDAD', 'tabOPS_ADMIN'] },
  ];
  let grupoActual = 'seg';

  function agrupar(items) {
    if (items.length <= 7) return { secciones: [], pestanas: items };
    const grupos = GRUPOS.map((g) => ({ ...g, items: g.ids.map((id) => items.find((i) => i.id === id)).filter(Boolean) }));
    // Una pestaña nueva que aún no esté en la lista nunca se pierde: cae en Gestión.
    grupos[grupos.length - 1].items.push(...items.filter((i) => !GRUPOS.some((g) => g.ids.includes(i.id))));
    const llenos = grupos.filter((g) => g.items.length);
    const conActivo = llenos.find((g) => g.items.some((i) => i.activo));
    if (conActivo) grupoActual = conActivo.id;
    const actual = llenos.find((g) => g.id === grupoActual) || llenos[0];
    const secciones = llenos.map((g) => ({
      id: 'seccion_' + g.id, icono: g.icono, claseSvg: '', nombre: g.nombre, aviso: '', activo: g === actual,
      el: { click: () => {
        grupoActual = g.id;
        // Entrar a la sección abre su primera pantalla; los enlaces (otra página) no se abren solos.
        const primera = g.items.find((i) => i.el.tagName === 'BUTTON');
        if (primera) primera.el.click();
        firma = '';
      } },
    }));
    return { secciones, pestanas: actual.items };
  }

  // ── Píldora de acciones anexa a la barra ───────────────────────────────────
  // Mueve (no copia) los command hubs originales: sus botones, estados y contador siguen siendo los mismos
  // elementos, así que la lógica de cada panel no cambia.
  const CSS_ACCIONES = `
    #ndBarra { position:fixed; left:50%; bottom:14px; transform:translateX(-50%); z-index:900; display:flex; flex-wrap:wrap-reverse; justify-content:center; align-items:center; gap:8px; width:max-content; max-width:calc(100vw - 20px); pointer-events:none; }
    #ndBarra > * { pointer-events:auto; }
    #ndBarra > #navDock { position:relative; left:auto; bottom:auto; transform:none; max-width:100%; }
    html.sirevaq-scroll-locked #ndBarra, html.lm-abierto #ndBarra { display:none; }
    #ndAcciones { display:flex; align-items:center; gap:6px; min-height:56px; padding:6px; border-radius:999px; position:relative; isolation:isolate; background:var(--vd-bg, rgba(255,255,255,.38)); -webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7)); border:1px solid var(--vd-bd, rgba(255,255,255,.7)); box-shadow:var(--vd-sombra-baja, 0 0 0 1px rgba(15,23,42,.035), 0 3px 10px rgba(15,23,42,.10), 0 12px 36px rgba(15,23,42,.18), 0 22px 90px 12px rgba(15,23,42,.23)); color:#0f172a; transform-origin:left center; animation:nd-anexa .45s cubic-bezier(.2,.9,.25,1.2) both; }
    #ndAcciones[hidden] { display:none; }
    /* Salida de la píldora y entrada de los botones que van apareciendo */
    #ndAcciones.nd-sale { pointer-events:none; animation:nd-despide .24s cubic-bezier(.4,0,1,1) forwards; }
    @keyframes nd-despide { to { opacity:0; transform:translateX(-22px) scale(.82); } }
    #ndAcciones :is(.save-chip-premium,.edit-btn-premium,.cancel-btn-premium,.delete-btn-premium) { animation:nd-brota .3s cubic-bezier(.34,1.56,.64,1) backwards; }
    @keyframes nd-brota { from { opacity:0; transform:scale(.5); } }
    #ndAcciones :is(.save-chip-premium,.edit-btn-premium,.cancel-btn-premium,.delete-btn-premium):is([hidden], .hidden) { display:none !important; }
    @keyframes nd-anexa { from { opacity:0; transform:translateX(-22px) scale(.82); } to { opacity:1; transform:none; } }
    .nd-hueco-hub { width:0 !important; }
    #ndAcciones #globalCommandHub, #ndAcciones .local-command-hub { position:static; right:auto; width:auto; display:flex; flex-direction:row; align-items:center; gap:4px; transition:none; }
    #ndAcciones .nd-fuera { display:none !important; }
    body:has(#panelMIUNIDAD:not(.hidden)) #contenidoPrincipal { padding-bottom:0 !important; }
    body:has(#panelMIUNIDAD:not(.hidden)) .appFooter { margin-top:16px !important; padding-top:16px !important; padding-bottom:0 !important; }
    #ndAcciones select.nd-unidad { height:42px !important; min-height:42px !important; max-width:220px; width:auto !important; margin:0 !important; padding:0 34px 0 14px !important; border:0 !important; border-radius:999px !important; background-color:rgba(15,23,42,.08) !important; color:#0f172a !important; font:800 12.5px var(--sq-fuente-titulo,Poppins,sans-serif) !important; cursor:pointer; box-shadow:none !important; }
    html.dark #ndAcciones select.nd-unidad { background-color:rgba(148,163,184,.18) !important; color:#e2e8f0 !important; }
    #ndAcciones .nd-puente { display:flex; align-items:center; gap:6px; position:relative; }
    #ndAcciones .nd-menu-puente { position:absolute; z-index:5; }
    #ndAcciones .nd-menu-puente .pdb { justify-content:flex-start; width:100%; white-space:nowrap; }

    /* Contador de dosis */
    #ndAcciones #globalCommandHub .hub-dosis, #ndAcciones #globalCommandHub .hub-dosis:has(.hub-marcas:not([hidden])) { order:1; display:flex; flex-direction:row; align-items:center; gap:5px; margin:0; padding:0 12px 0 14px; min-height:42px; width:auto; border:0; border-radius:999px; box-shadow:none; background:rgba(2,132,199,.12); }
    #ndAcciones #globalCommandHub .hub-dosis[hidden] { display:none; }
    #ndAcciones .hub-dosis b { font-size:20px; line-height:1; min-width:1.4em; text-align:right; }
    #ndAcciones .hub-dosis__txt { font-size:11px; font-weight:700; color:#475569; }
    #ndAcciones .hub-dosis b.nd-late { animation:nd-late .32s cubic-bezier(.34,1.56,.64,1); }
    @keyframes nd-late { 40% { transform:scale(1.28); } }
    #ndAcciones .hub-marcas { display:flex; grid-column:auto; padding:0 0 0 4px; margin-left:4px; border:0; border-left:1px solid rgba(15,23,42,.14); }
    #ndAcciones .hub-marcas[hidden] { display:none; }
    #ndAcciones .hub-marca { flex-direction:row; gap:4px; padding:0 5px; align-items:baseline; }
    #ndAcciones .hub-marca b { font-size:14px; min-width:0; }
    #ndAcciones .hub-marca + .hub-marca { border-left:0; }

    /* Estado: etiqueta de color sólido que dice qué pasó y qué sigue */
    #ndAcciones .status-chip-v5 { order:2; display:flex; align-items:center; gap:8px; margin:0; padding:0 14px 0 8px; min-height:42px; width:auto; max-width:230px; border:0; border-radius:999px; box-shadow:none; text-transform:none; letter-spacing:0; white-space:nowrap; text-align:left; background:rgba(71,85,105,.13); color:#334155; backdrop-filter:blur(4px); transition:background-color .3s ease, color .3s ease; }
    #ndAcciones .status-chip-v5[style*="display:none"], #ndAcciones .status-chip-v5[style*="display: none"] { display:none; }
    #ndAcciones .status-chip-v5 > :not(.nd-estado) { display:none; }
    #ndAcciones .nd-estado { display:flex; align-items:center; gap:8px; }
    #ndAcciones .nd-estado i { display:inline-flex; align-items:center; justify-content:center; flex:none; width:26px; height:26px; border-radius:999px; background:rgba(71,85,105,.18); color:#334155; font:900 15px/1 var(--sq-fuente-titulo,Poppins,sans-serif); font-style:normal; }
    #ndAcciones .nd-estado b { display:block; color:inherit; font:800 13px/1.15 var(--sq-fuente-titulo,Poppins,sans-serif); }
    #ndAcciones .nd-estado small { display:block; color:inherit; opacity:.85; font:600 10.5px/1.2 var(--sq-fuente,Inter,sans-serif); }
    #ndAcciones .nd-estado small:empty { display:none; }
    #ndAcciones .status-chip-v5[data-nd-estado="guardado"] { background:rgba(21,128,61,.14); color:#166534; }
    #ndAcciones .status-chip-v5[data-nd-estado="guardado"] i { background:rgba(21,128,61,.2); color:#166534; }
    #ndAcciones .status-chip-v5[data-nd-estado="falta"] { background:rgba(180,83,9,.14); color:#92400e; }
    #ndAcciones .status-chip-v5[data-nd-estado="falta"] i { background:rgba(180,83,9,.2); color:#92400e; }
    #ndAcciones .status-chip-v5[data-nd-estado="aviso"] { background:rgba(3,105,161,.14); color:#075985; }
    #ndAcciones .status-chip-v5[data-nd-estado="aviso"] i { background:rgba(3,105,161,.2); color:#075985; }

    html.dark #ndAcciones .status-chip-v5 { background:rgba(148,163,184,.16); color:#e2e8f0; }
    html.dark #ndAcciones .nd-estado i { background:rgba(148,163,184,.24); color:#e2e8f0; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="guardado"] { background:rgba(74,222,128,.16); color:#bbf7d0; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="guardado"] i { background:rgba(74,222,128,.24); color:#bbf7d0; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="falta"] { background:rgba(251,191,36,.16); color:#fde68a; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="falta"] i { background:rgba(251,191,36,.24); color:#fde68a; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="aviso"] { background:rgba(56,189,248,.18); color:#bae6fd; }
    html.dark #ndAcciones .status-chip-v5[data-nd-estado="aviso"] i { background:rgba(56,189,248,.26); color:#bae6fd; }

    /* Acciones: secundarias como icono limpio; la principal con su nombre */
    #ndAcciones .delete-btn-premium, #ndAcciones .cancel-btn-premium, #ndAcciones .edit-btn-premium { order:3; width:42px !important; height:42px !important; min-width:42px !important; min-height:42px !important; padding:0 !important; border:0 !important; border-radius:999px; background:transparent !important; box-shadow:none !important; color:#334155 !important; }
    #ndAcciones .delete-btn-premium { color:#b91c1c !important; }
    #ndAcciones .delete-btn-premium span.material-symbols-rounded, #ndAcciones .cancel-btn-premium span.material-symbols-rounded, #ndAcciones .edit-btn-premium span.material-symbols-rounded { font-size:22px !important; }
    #ndAcciones .save-chip-premium { order:4; width:46px !important; min-width:46px !important; height:46px !important; min-height:46px !important; padding:0 !important; border-radius:999px; box-shadow:none !important; }
    #ndAcciones .save-chip-premium span.material-symbols-rounded { font-size:23px !important; }
    #ndAcciones .save-chip-premium:not([aria-disabled="true"]):not(:disabled) { background:rgba(2,132,199,.16) !important; border:0 !important; color:#075985 !important; }
    #ndAcciones .save-chip-premium:not([aria-disabled="true"]):not(:disabled) span { color:#075985 !important; }
    html.dark #ndAcciones .save-chip-premium:not([aria-disabled="true"]):not(:disabled) { background:rgba(56,189,248,.22) !important; color:#e0f2fe !important; }
    html.dark #ndAcciones .save-chip-premium:not([aria-disabled="true"]):not(:disabled) span { color:#e0f2fe !important; }
    /* Ya guardado: Guardar sobra; queda el lápiz, limpio como los demás iconos */
    #ndAcciones .nd-guardado .save-chip-premium { display:none !important; }
    #ndAcciones .nd-guardado .edit-btn-premium { order:4; }
    #ndAcciones .save-chip-premium:hover { transform:translateY(-1px); }
    #ndAcciones .save-chip-premium:active { transform:scale(.96); }

    /* Reparto de frascos / metas: cuántos faltan o sobran */
    #ndAcciones .frs-pill { order:2; display:flex; flex-direction:row; align-items:center; gap:6px; width:auto; height:auto; min-height:38px; margin:0; padding:0 14px; border-radius:999px; border:1px solid transparent; background:rgba(15,23,42,.06); }
    #ndAcciones .frs-pill:empty { display:none; }
    #ndAcciones .frs-pill b { font-size:18px; font-weight:800; font-variant-numeric:tabular-nums; }
    #ndAcciones .frs-pill small { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
    #ndAcciones .frs-pill .material-symbols-rounded { font-size:20px; width:20px; height:20px; overflow:hidden; }
    #ndAcciones .frs-pill[data-estado="ok"] { background:rgba(22,163,74,.13); color:#166534; }
    #ndAcciones .frs-pill[data-estado="falta"] { background:rgba(217,119,6,.14); color:#854d0e; }
    #ndAcciones .frs-pill[data-estado="excede"] { background:rgba(220,38,38,.13); color:#991b1b; }

    html.dark #ndAcciones { color:#f1f5f9; }
    html.dark #ndAcciones .hub-dosis { background:rgba(56,189,248,.16) !important; }
    html.dark #ndAcciones .hub-dosis b { color:#fff; }
    html.dark #ndAcciones .hub-dosis__txt, html.dark #ndAcciones .hub-marca small { color:#cbd5e1; }
    html.dark #ndAcciones .delete-btn-premium { color:#fca5a5 !important; }
    html.dark #ndAcciones .cancel-btn-premium, html.dark #ndAcciones .edit-btn-premium { color:#e2e8f0 !important; }
    @media (hover:hover) and (pointer:fine) { #ndAcciones .delete-btn-premium:hover, #ndAcciones .cancel-btn-premium:hover, #ndAcciones .edit-btn-premium:hover { background:rgba(100,116,139,.16) !important; } }
    @media (max-width:760px) { #ndBarra { bottom:8px; } #ndAcciones .nd-estado small, #ndAcciones .hub-dosis__txt { display:none; } }
    @media (prefers-reduced-motion:reduce) { #ndAcciones, #ndAcciones .hub-dosis b.nd-late, #ndAcciones.nd-sale, #ndAcciones button { animation:none !important; } }
  `;

  let barra, acciones, relojSalida = 0, relojEstado = 0;
  const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fuentes = [];

  // ¿Ya hay algo escrito? En Influenza/COVID lo dice el contador de dosis (o «Sin movimiento»); en las demás
  // capturas, que la persona haya escrito en el formulario que tiene a la vista.
  let tecleado = null;
  function hayCaptura() {
    const contador = $('hubDosis');
    if (contador && !contador.hidden) {
      const dosis = Number((($('hubDosisSemana') || {}).textContent || '').replace(/,/g, ''));
      return dosis > 0 || !!($('chkSinMovimientoINF') || {}).checked;
    }
    return !!tecleado && tecleado.offsetParent !== null;
  }

  // Traduce el estado del hub a algo que una unidad entienda de un vistazo: qué pasó y qué sigue.
  function pintarEstado(hub) {
    const chip = $('hubStatusChip');
    if (!chip) return;
    const visible = (id) => { const b = $(id); return !!b && b.style.display !== 'none'; };
    const original = (($('hubStatusText') || {}).textContent || '').trim();
    const editar = visible('hubEditBtn');
    let estado = 'neutro', icono = '–', titulo = original, pista = '';
    if (chip.classList.contains('pinol-pending') || chip.classList.contains('pinol-delivered')) {
      estado = 'aviso'; icono = '!';
    } else if (/cerrada/i.test(original)) {
      titulo = 'Captura cerrada';
    } else if (visible('hubCancelBtn')) {
      estado = 'falta'; icono = '!'; titulo = 'Estás editando'; pista = 'Guarda tus cambios';
    } else if (chip.classList.contains('saved')) {
      estado = 'guardado'; icono = '✓'; pista = editar ? 'Toca el lápiz para editar' : '';
    } else if (chip.classList.contains('pending') && /captura/i.test(original)) {
      if (hayCaptura()) { estado = 'falta'; icono = '!'; titulo = 'Falta guardar'; pista = 'Toca el botón de guardar'; }
      else { titulo = 'Sin captura'; pista = 'Anota y luego guarda'; }
    }
    if (titulo === 'Reporte Guardado') titulo = 'Guardado';
    hub.classList.toggle('nd-guardado', estado === 'guardado' && editar);

    let caja = chip.querySelector('.nd-estado');
    if (!caja) {
      caja = document.createElement('span');
      caja.className = 'nd-estado';
      caja.innerHTML = '<i aria-hidden="true"></i><span><b></b><small></small></span>';
      chip.appendChild(caja);
      chip.setAttribute('role', 'status');
    }
    const firmaEstado = estado + titulo + pista;
    if (chip.dataset.ndFirma === firmaEstado) return;
    const antes = chip.dataset.ndEstado;
    chip.dataset.ndFirma = firmaEstado;
    const poner = () => {
      chip.dataset.ndEstado = estado;
      caja.querySelector('i').textContent = icono;
      caja.querySelector('b').textContent = titulo;
      caja.querySelector('small').textContent = pista;
    };
    clearTimeout(relojEstado);
    chip.getAnimations().forEach((a) => a.cancel());
    if (!antes || antes === estado || sinMovimiento()) { poner(); return; }
    chip.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.9)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    relojEstado = setTimeout(() => {
      poner();
      chip.getAnimations().forEach((a) => a.cancel());
      chip.animate([{ opacity: 0, transform: 'translateY(-12px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }, 150);
  }

  function pintarAcciones() {
    const estados = fuentes.map(({ nodo, ancla }) => {
      let ver = aLaVista(ancla);
      // La píldora de la corrección de reportes solo existe mientras haya una acción que ofrecer
      if (nodo.id === 'validationHub') ver = ver && [...nodo.querySelectorAll('button')].some((b) => !b.hidden);
      if (nodo.classList.contains('nd-puente')) ver = ver && nodo.children.length > 0;
      if (nodo.id === 'globalCommandHub') ver = ver && nodo.classList.contains('visible') && !nodo.classList.contains('hub-sin-captura') && nodo.style.display !== 'none';
      return { nodo, ver };
    });
    const alguna = estados.some((e) => e.ver); // aunque no haya pestañas: las acciones nunca deben desaparecer
    const aplicar = () => estados.forEach(({ nodo, ver }) => {
      nodo.classList.toggle('nd-fuera', !ver);
      if (ver && nodo.id === 'globalCommandHub') pintarEstado(nodo);
    });
    if (alguna) {
      clearTimeout(relojSalida);
      relojSalida = 0;
      acciones.classList.remove('nd-sale');
      aplicar();
      if (acciones.hidden) { acciones.hidden = false; window.dispatchEvent(new Event('sirevaq:barra')); }
      return;
    }
    if (acciones.hidden) { aplicar(); return; }
    if (relojSalida) return;
    // Se despide con su contenido todavía puesto y hasta entonces se oculta.
    acciones.classList.add('nd-sale');
    relojSalida = setTimeout(() => {
      relojSalida = 0;
      aplicar();
      acciones.hidden = true;
      acciones.classList.remove('nd-sale');
      window.dispatchEvent(new Event('sirevaq:barra'));
    }, sinMovimiento() ? 0 : 240);
  }

  function crearAcciones() {
    const estilo = document.createElement('style');
    estilo.textContent = CSS_ACCIONES;
    document.head.appendChild(estilo);
    barra = document.createElement('div');
    barra.id = 'ndBarra';
    document.body.appendChild(barra);
    barra.appendChild(dock);
    acciones = document.createElement('div');
    acciones.id = 'ndAcciones';
    acciones.setAttribute('role', 'group');
    acciones.setAttribute('aria-label', 'Acciones del panel');
    acciones.hidden = true;
    barra.appendChild(acciones);

    const mover = (nodo, ancla) => {
      fuentes.push({ nodo, ancla });
      nodo.classList.add('nd-fuera');
      acciones.appendChild(nodo);
    };
    const hub = $('globalCommandHub');
    if (hub) {
      const columna = hub.parentElement.parentElement;
      columna.classList.add('nd-hueco-hub');
      mover(hub, columna);
    }
    document.querySelectorAll('.local-command-hub').forEach((nodo) => mover(nodo, nodo.parentElement));
    // Las acciones de cabecera de cada panel (Actualizar, Exportar, Rutas…) viven en esta píldora, no dentro de la tarjeta.
    ['btnRefreshCaptureSummary', 'btnRefreshHistory', 'rdaExportContainer', 'btnRefreshConcentrado', 'btnExportConcentrado',
      'btnRefreshInfluenzaAdmin', 'dropdownExportInfluenzaContainer', 'btnRefreshPinol', 'btnPinolRutasHistorial', 'btnPinolPrintGuia',
      'btnRefreshLotesAdmin', 'btnRefreshUsers'].forEach((id) => { const n = $(id); if (n && n.parentElement) mover(n, n.parentElement); });

    // Paneles que dibujan sus acciones dentro de su propia tarjeta (shadow DOM o renglones que se repintan):
    // sus botones se esconden y aquí queda una copia en la píldora de abajo que pulsa el botón de verdad.
    const PUENTES = [
      { panel: 'panelREDFRIO', sel: '.cab button.btn' },
      { panel: 'panelZONAS', sel: '.cab button.btn' },
      { panel: 'panelZONASUNIDAD', sel: '.cab button.btn' },
      { panel: 'panelCALENDARIO', sel: '.tools > button.btn' },
      // Mi unidad (diagnostico_unidad.js en modo panel): sus acciones (imprimir, devolver, enviar, guardar) viven en un shadow root
      // y, con la pestaña Red de frío, Actualizar/Descargar Excel viven en otro shadow root anidado dentro del primero.
      { panel: 'panelMIUNIDAD', sel: '.dock-btn', filtro: (b) => { const d = b.closest('.dock'); return !b.hidden && !(d && (d.style.display === 'none' || d.classList.contains('oculto'))); },
        raices: (h) => { const d = h.querySelector('#diagnosticoUnidadHost'); return d && d.shadowRoot ? [d.shadowRoot] : []; } },
      { panel: 'panelMIUNIDAD', sel: '.cab button.btn',
        raices: (h) => { const d = h.querySelector('#diagnosticoUnidadHost'); return d && d.shadowRoot ? [...d.shadowRoot.querySelectorAll('[data-frio] > div')].map((f) => f.shadowRoot).filter(Boolean) : []; } },
      { panel: 'panelLOTES', sel: '.lm-nuevo' },
      { panel: 'panelNOTIFS', sel: '#btnSendNotification' },
      // Administración: Nueva apertura / Nuevo usuario / Correr auditoría, calculadoras y guardado de Parámetros y Jeringas, Mapeador SIS
      { panel: 'panelADMIN', sel: '.adm-head-acc button, .spm-btn-group button:not([id$="InfoBtn"]), #jerExportWrap button, button.mp-accion',
        extra: (b) => /Asignador visual|A[ñn]o nuevo|Vaciar BD/i.test(b.textContent) && !b.closest('[class*="modal"], [id$="Overlay"]') }
    ];
    const ICONO_PUENTE = [[/^dar visto/i, 'verified'], [/^firmar/i, 'signature'], [/^siguiente/i, 'arrow_forward'], [/mapa/i, 'map'], [/imprimir/i, 'print'], [/devolver/i, 'undo'], [/actualizar|refresh/i, 'refresh'], [/exportar|descargar|excel|zip/i, 'download'], [/guardar/i, 'save'], [/enviar/i, 'send'], [/sugerenc/i, 'notifications_active'], [/calcul/i, 'calculate'], [/auditor/i, 'fact_check'], [/vaciar/i, 'delete_sweep'], [/asignador/i, 'drag_indicator'], [/a[ñn]o nuevo/i, 'event_upcoming'], [/nuev[oa]|agregar|a[nñ]adir/i, 'add'], [/mapa/i, 'map']];
    const ETIQ_TITULO = [[/visto bueno/i, 'Dar visto bueno'], [/^firmar/i, 'Firmar plan'], [/guardar/i, 'Guardar'], [/enviar/i, 'Enviar'], [/imprimir/i, 'Imprimir'], [/devolver/i, 'Devolver'], [/exportar/i, 'Exportar'], [/sugerenc/i, 'Sugerencias'], [/calcul|ejecutar/i, 'Calcular']];
    const limpio = (n) => {
      const c = n.cloneNode(true); c.querySelectorAll('svg, .material-symbols-rounded, .ico').forEach((x) => x.remove());
      const t = c.textContent.replace(/^\s*\+\s*/, '').replace(/\s+/g, ' ').trim();
      if (t && !/^\d+$/.test(t)) return t;
      const ti = n.getAttribute('title') || n.getAttribute('aria-label') || '';   // botones de solo icono: se nombran por su título
      const e = ETIQ_TITULO.find(([rx]) => rx.test(ti));
      const base = e ? e[1] : (ti.split(/\s+/).slice(0, 2).join(' ') || t);
      return /^\d+$/.test(t) ? base + ' (' + t + ')' : base;
    };
    const glifo = (n) => '<span class="material-symbols-rounded" aria-hidden="true">' + n + '</span>';
    let menuPuente = null;
    const cerrarMenuPuente = () => { if (menuPuente) { menuPuente.remove(); menuPuente = null; } };
    document.addEventListener('click', (e) => { if (menuPuente && !e.target.closest('.nd-puente')) cerrarMenuPuente(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenuPuente(); });
    // «Mi unidad» en supervisión: el selector de unidad baja a la píldora (arriba ya no queda barra). Es una copia del de verdad.
    {
      const panel = $('panelMIUNIDAD');
      if (panel) {
        const grupo = document.createElement('div');
        grupo.className = 'nd-puente nd-fuera';
        grupo.dataset.panel = 'panelMIUNIDAD';
        const sel = document.createElement('select');
        sel.className = 'nd-unidad';
        sel.setAttribute('aria-label', 'Unidad');
        sel.setAttribute('data-pd', 'fuera');
        acciones.appendChild(grupo);
        fuentes.push({ nodo: grupo, ancla: panel });
        const origen = () => panel.querySelector('#diagnosticoUnidadHost')?.shadowRoot?.querySelector('[data-sel] select');
        sel.addEventListener('change', () => { const o = origen(); if (o) { o.value = sel.value; o.dispatchEvent(new Event('change')); } });
        setInterval(() => {
          const o = origen();
          // en «Planes por unidad» se elige tocando el renglón: ahí el selector sobra
          const enLista = !!panel.querySelector('#diagnosticoUnidadHost')?.shadowRoot?.querySelector('.tab[data-tab="unidades"][aria-selected="true"]');
          if (!o || enLista || !aLaVista(panel)) { if (sel.isConnected) { sel.remove(); revisar(); } return; }
          if (sel.innerHTML !== o.innerHTML) sel.innerHTML = o.innerHTML;
          if (sel.value !== o.value) sel.value = o.value;
          if (!sel.isConnected) { grupo.append(sel); revisar(); }
        }, 400);
      }
    }
    PUENTES.forEach(({ panel, sel, extra, filtro, raices }) => {
      const host = $(panel);
      if (!host) return;
      const grupo = document.createElement('div');
      grupo.className = 'nd-puente nd-fuera';
      grupo.dataset.panel = panel;
      acciones.appendChild(grupo);
      fuentes.push({ nodo: grupo, ancla: host });
      let firma = '';
      // Dónde buscar los botones: el shadow root del panel (o el panel mismo); algunos paneles anidan uno dentro de otro.
      const raicesDe = () => (raices ? raices(host) : [host.shadowRoot || host]);
      const origenes = () => {
        const l = new Set();
        raicesDe().forEach((raiz) => {
          raiz.querySelectorAll(sel).forEach((b) => l.add(b));
          if (extra) raiz.querySelectorAll('button').forEach((b) => { if (extra(b)) l.add(b); });
        });
        // solo los botones de la pestaña a la vista (las demás pestañas del panel tienen los suyos);
        // con `filtro` el módulo decide qué botón cuenta (sus botones pueden vivir en una barra que ya no se ve)
        return [...l].filter((b) => !b.closest('[role="dialog"]') && (filtro ? (filtro(b) && aLaVista(host)) : aLaVista((b.closest('.mx') || b).parentElement)));
      };
      const sincronizar = () => {
        const lista = origenes();
        lista.forEach((b) => { const h = b.closest('.mx') || b; if (h.style.display !== 'none') h.style.setProperty('display', 'none', 'important'); });
        const f = lista.map((b) => limpio(b) + '|' + (b.getAttribute('aria-haspopup') || '') + '|' + /\bpri\b/.test(b.className)).join('¦');
        if (f !== firma) {
          firma = f;
          cerrarMenuPuente();
          grupo.textContent = '';
          lista.forEach((b, i) => {
            const txt = limpio(b);
            const menu = b.getAttribute('aria-haspopup') === 'menu';
            const ic = (ICONO_PUENTE.find(([rx]) => rx.test(txt)) || [])[1];
            const p = document.createElement('button');
            p.type = 'button';
            p.className = 'pdb ' + (/\bpri\b/.test(b.className) ? 'pdb--pri' : 'pdb--sec');
            p.innerHTML = (ic ? glifo(ic) : '') + '<span>' + txt.replace(/[&<>]/g, '') + '</span>' + (menu ? glifo('expand_less') : '');
            if (menu) { p.setAttribute('aria-haspopup', 'menu'); p.setAttribute('aria-expanded', 'false'); p.setAttribute('aria-label', txt); p.setAttribute('data-pd-tip', txt); }
            p.addEventListener('click', (e) => {
              const o = origenes()[i];
              if (!o) return;
              if (!menu) { o.click(); return; }
              e.stopPropagation();
              if (menuPuente) { cerrarMenuPuente(); p.setAttribute('aria-expanded', 'false'); return; }
              const items = [...(o.closest('.mx') || o.parentElement).querySelectorAll('[role="menuitem"]')];
              menuPuente = document.createElement('div');
              menuPuente.className = 'nd-menu-puente';
              menuPuente.setAttribute('role', 'menu');
              items.forEach((it, k) => {
                const r = document.createElement('button');
                r.type = 'button'; r.setAttribute('role', 'menuitem'); r.className = 'pdb pdb--sec';
                r.disabled = it.disabled;
                const nom = limpio(it);
                const [ico, tono] = /pdf/i.test(nom) ? ['picture_as_pdf', 'c'] : /zip|archivo/i.test(nom) ? ['folder_zip', 'v'] : /imagen|jpeg|png/i.test(nom) ? ['image', 'v'] : /excel|xlsx|hoja/i.test(nom) ? ['table_chart', 'g'] : ['download', 'c'];
                r.innerHTML = `<span class="pd-op-ico ${tono}"><span class="material-symbols-rounded" aria-hidden="true">${ico}</span></span><span class="pd-op-txt"><b></b></span>`;
                r.querySelector('b').textContent = nom;
                r.addEventListener('click', () => { cerrarMenuPuente(); p.setAttribute('aria-expanded', 'false'); const orig = [...(origenes()[i].closest('.mx') || origenes()[i].parentElement).querySelectorAll('[role="menuitem"]')][k]; if (orig) orig.click(); });
                menuPuente.appendChild(r);
              });
              p.parentElement.appendChild(menuPuente);
              p.setAttribute('aria-expanded', 'true');
              menuPuente.querySelector('button:not(:disabled)')?.focus();
            });
            grupo.appendChild(p);
          });
          revisar();
        }
        // el estado «deshabilitado» y el texto cambiante («Generando…») se copian sin reconstruir
        [...grupo.querySelectorAll(':scope > button')].forEach((p, i) => { const o = lista[i]; if (o) p.disabled = !!o.disabled; });
      };
      let pend = false;
      const pedir = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; sincronizar(); }); };
      // El módulo crea su shadow root al abrirse por primera vez: se engancha en cuanto exista.
      let mirados = null;
      const vigilar = new MutationObserver(pedir);
      const enganchar = () => {
        const rs = raicesDe();
        if (mirados && rs.length === mirados.length && rs.every((r, i) => r === mirados[i])) return;
        mirados = rs; vigilar.disconnect();
        rs.forEach((r) => vigilar.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'class', 'style'] }));
        pedir();
      };
      enganchar();
      setInterval(enganchar, 1000);
      // Todo botón de exportar/descargar de la píldora es el mismo círculo de solo ícono (clase .pd-disp, con su nombre al pasar el cursor)
      const marcarExportar = () => {
        acciones.querySelectorAll('button:not(.pd-disp):not([role="menuitem"]):not(.nd-fuera)').forEach((b) => {
          if (b.closest('.nd-menu-puente, [role="menu"]')) return;
          const ic = b.querySelector(':scope > .material-symbols-rounded, :scope > svg');
          const c = b.cloneNode(true); c.querySelectorAll('svg, .material-symbols-rounded, .ico').forEach((x) => x.remove());
          const txt = (c.textContent || b.getAttribute('aria-label') || b.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
          if (!ic || !txt) return;   // todo botón con ícono y nombre de la píldora de acciones es un círculo (el nombre queda en tooltip y lector de pantalla)
          const esAct = /^actualizar/i.test(txt), esExp = /^(exportar|descargar)/i.test(txt);
          if (b.firstElementChild !== ic) b.prepend(ic);
          if (b.getAttribute('aria-haspopup') === 'menu') return;
          b.classList.add('pd-disp'); b.setAttribute('aria-label', txt); b.setAttribute('data-pd-tip', txt);
          if (ic.tagName.toLowerCase() === 'span') { if (esExp) ic.textContent = 'download'; }
        });
      };
      new MutationObserver(marcarExportar).observe(acciones, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      setInterval(marcarExportar, 800);
      setInterval(programar, 800); // las pestañas de «Mi unidad» se dibujan tarde y en su shadow root
      marcarExportar();
    });

    let enCola = false;
    const revisar = () => {
      if (enCola) return;
      enCola = true;
      requestAnimationFrame(() => { enCola = false; pintarAcciones(); });
    };
    const mo = new MutationObserver(revisar);
    const vistos = new Set();
    fuentes.forEach(({ nodo, ancla }) => {
      mo.observe(nodo, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'title', 'hidden'] });
      for (let n = ancla; n && n !== document.documentElement; n = n.parentElement) {
        if (!vistos.has(n)) { vistos.add(n); mo.observe(n, { attributes: true, attributeFilter: ['class', 'style'] }); }
      }
    });

    const alEscribir = (e) => {
      const forma = e.target.closest && e.target.closest('#captureContentArea > [id^="form"]');
      if (!forma) return;
      if (e.isTrusted && e.target.matches('input, textarea') && !/search|buscar/i.test(e.target.id + e.target.type)) tecleado = forma;
      revisar();
    };
    document.addEventListener('input', alEscribir, true);
    document.addEventListener('change', alEscribir, true);

    // El número de dosis da un pequeño latido cada vez que cambia.
    const numero = $('hubDosisSemana');
    if (numero) new MutationObserver(() => {
      numero.classList.remove('nd-late');
      void numero.offsetWidth;
      numero.classList.add('nd-late');
      revisar();
    }).observe(numero, { childList: true, characterData: true, subtree: true });
    revisar();
  }

  let dock, hojas, botonSeccion, menu, raya, firma = '', pendiente = false;

  function crear() {
    const estilo = document.createElement('style');
    estilo.textContent = CSS;
    document.head.appendChild(estilo);

    dock = document.createElement('nav');
    dock.id = 'navDock';
    dock.className = 'dock-sis';
    dock.setAttribute('aria-label', 'Navegación principal');
    dock.hidden = true;
    dock.innerHTML =
      '<button type="button" class="nd-seccion" aria-haspopup="true" aria-expanded="false" aria-controls="navDockMenu"></button>' +
      '<span class="nd-raya" aria-hidden="true"></span>' +
      '<div class="dock-hojas"></div>' +
      '<div class="nd-menu" id="navDockMenu" hidden></div>';
    document.body.appendChild(dock);
    botonSeccion = dock.querySelector('.nd-seccion');
    raya = dock.querySelector('.nd-raya');
    hojas = dock.querySelector('.dock-hojas');
    menu = dock.querySelector('.nd-menu');

    botonSeccion.addEventListener('click', () => abrirMenu(menu.hidden));
    document.addEventListener('click', (e) => { if (!menu.hidden && !dock.contains(e.target)) abrirMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { abrirMenu(false); botonSeccion.focus(); } });
  }

  function abrirMenu(abrir) {
    menu.hidden = !abrir;
    botonSeccion.setAttribute('aria-expanded', String(abrir));
  }

  const iconoHtml = (it) => `<span class="material-symbols-rounded${it.claseSvg}" aria-hidden="true">${it.icono}</span>`;

  function boton(it, clase) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = clase + (it.activo ? ' activo' : '');
    const tono = { 'Gestión': 'c', 'Insumos': 'g', 'Biológico': 'v', 'Seguimiento': 'c' }[it.nombre] || 'c';
    b.innerHTML = (clase === 'nd-opcion' ? `<span class="pd-op-ico ${tono}">${iconoHtml(it)}</span>` : iconoHtml(it)) + '<span class="hoja-nombre"></span>' + (it.aviso ? '<span class="hoja-pildora aviso"></span>' : '');
    b.querySelector('.hoja-nombre').textContent = it.nombre;
    if (it.aviso) b.querySelector('.hoja-pildora').textContent = it.aviso;
    b.title = it.nombre;
    b.setAttribute('aria-label', it.aviso ? `${it.nombre} (${it.aviso})` : it.nombre);
    if (it.activo) b.setAttribute('aria-current', 'page');
    b.dataset.origen = it.id;
    b.addEventListener('click', () => { abrirMenu(false); it.el.click(); programar(); });
    return b;
  }

  // «Mi unidad» (diagnostico_unidad.js) dibuja sus pestañas dentro de su shadow root: aquí se suben a la botonera.
  function pestanasMiUnidad() {
    const panel = $('panelMIUNIDAD'), host = panel && panel.querySelector('#diagnosticoUnidadHost');
    if (!host || !host.shadowRoot || !aLaVista(panel)) return [];
    host.classList.add('con-botonera');
    const ICONOS = { diag: 'monitoring', plan: 'assignment', unidades: 'groups', frio: 'ac_unit' };
    return [...host.shadowRoot.querySelectorAll('.tabs .tab')].map((el) => ({
      el, id: 'mu-' + el.dataset.tab, icono: ICONOS[el.dataset.tab] || 'circle', claseSvg: '',
      nombre: el.textContent.trim(), aviso: '', activo: el.getAttribute('aria-selected') === 'true'
    }));
  }

  function pintar() {
    pendiente = false;
    const unidad = $('panelUnidadOpsTabs');
    const ops = $('panelAdminOpsTabs');
    let secciones = [], pestanas = [];

    if (unidad && aLaVista(unidad)) {
      secciones = leer(unidad);
      const captura = $('desktopCaptureTabs');
      if (captura && aLaVista(captura.parentElement)) pestanas = leer(captura);
      // La sección se cambia siempre con la lista desplegable; a su lado van las subopciones de la que está abierta.
      if (!pestanas.length) pestanas = pestanasMiUnidad();
    } else if (ops && aLaVista(ops)) {
      ({ secciones, pestanas } = agrupar(leer(ops.querySelector('.nav-container'))));
      // «Mi unidad» abierta: igual que en la cuenta de unidad, la sección se cambia en la lista (con las hermanas de su grupo)
      // y a su lado van sus paneles (Diagnóstico, Plan de trabajo, Planes por unidad).
      const propias = pestanasMiUnidad();
      if (propias.length) { secciones = secciones.flatMap((x) => (x.activo ? pestanas : [x])); pestanas = propias; }
    }

    const nueva = JSON.stringify([secciones, pestanas], (k, v) => (k === 'el' ? undefined : v));
    if (nueva === firma) return;
    firma = nueva;

    const hayDock = pestanas.length > 0 || secciones.length > 0;
    dock.hidden = !hayDock;
    document.body.classList.toggle('con-dock', hayDock);

    const actual = secciones.find((s) => s.activo) || secciones[0];
    botonSeccion.style.display = actual ? '' : 'none';
    // La raya y el hueco de subopciones solo existen si hay subopciones que separar (Zonas, p. ej., no tiene).
    raya.style.display = actual && pestanas.length ? '' : 'none';
    hojas.style.display = pestanas.length ? '' : 'none';
    menu.replaceChildren(...secciones.map((s) => boton(s, 'nd-opcion')));
    if (actual) {
      botonSeccion.innerHTML = iconoHtml(actual) + '<span></span><span class="material-symbols-rounded" aria-hidden="true">expand_less</span>';
      botonSeccion.children[1].textContent = actual.nombre;
      botonSeccion.setAttribute('aria-label', `Sección: ${actual.nombre}. Cambiar de sección`);
    } else abrirMenu(false);

    const enfocado = hojas.contains(document.activeElement) ? document.activeElement.dataset.origen : null;
    const tinta = hojas.querySelector('.hoja-tinta') || Object.assign(document.createElement('span'), { className: 'hoja-tinta' });
    hojas.replaceChildren(tinta, ...pestanas.map((p) => boton(p, 'hoja-tab')));
    if (enfocado) hojas.querySelector(`[data-origen="${enfocado}"]`)?.focus();
    if (window.DockGlass) { window.DockGlass.instalar(hojas); window.DockGlass.mover(hojas); }
  }

  function programar() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(pintar);
  }


  // Clic en la marca de la cabecera (logo + SIREVAQ): regresa a la pantalla de inicio del perfil.
  function irAInicio() {
    const unidad = $('panelUnidadOpsTabs');
    const ops = $('panelAdminOpsTabs');
    if (unidad && aLaVista(unidad)) {
      leer(unidad)[0]?.el.click();
      setTimeout(() => { const c = $('desktopCaptureTabs'); if (c && aLaVista(c.parentElement)) leer(c)[0]?.el.click(); programar(); }, 60);
    } else if (ops && aLaVista(ops)) {
      const items = leer(ops.querySelector('.nav-container'));
      const casa = items.find((i) => i.id === 'tabOPS_CAPTURE') || items[0];
      grupoActual = 'seg';
      casa?.el.click();
      firma = '';
    } else return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    programar();
  }
  function marcaDeInicio() {
    const marca = $('logoCluster');
    if (!marca || marca.dataset.inicio) return;
    marca.dataset.inicio = '1';
    marca.style.cursor = 'pointer';
    marca.setAttribute('role', 'link');
    marca.setAttribute('tabindex', '0');
    marca.setAttribute('aria-label', 'Ir al inicio');
    marca.addEventListener('click', irAInicio);
    marca.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irAInicio(); } });
  }
  function iniciar() {
    document.documentElement.classList.add('nav-dock-on');
    crear();
    crearAcciones();
    marcaDeInicio();

    // Solo se vigilan las botoneras y sus contenedores (no toda la página).
    const mo = new MutationObserver(programar);
    const filtro = { attributes: true, attributeFilter: ['class', 'style'] };
    const vistos = new Set();
    ['panelUnidadOpsTabs', 'panelAdminOpsTabs', 'desktopCaptureTabs'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      mo.observe(el, { ...filtro, subtree: true, childList: true, characterData: true });
      for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
        if (!vistos.has(n)) { vistos.add(n); mo.observe(n, filtro); }
      }
    });

    if (window.DockGlass) programar();
    else {
      const s = document.createElement('script');
      s.src = 'dock_glass.js?v=6';
      s.onload = () => { firma = ''; programar(); };
      document.head.appendChild(s);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
