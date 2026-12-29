/* MUESTRA: cabecera con píldora de clima animada y píldora de cumplimiento (medallas).
   Sustituye al bloque de inicio (saludo, tarjeta de cumplimiento y consejo del día) en escritorio.
   Solo con la misma bandera de la botonera (?dock=1). La tarjeta de cumplimiento NO se rehace: se
   mueve la original (mismos ids) a un desplegable, así main.js la sigue actualizando igual. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const $ = (id) => document.getElementById(id);
  const escritorio = window.matchMedia('(min-width:320px)');

  const CSS = `
  .hm-pill, .hm-pop { font-family:var(--sq-fuente,Inter,sans-serif); }
  @media (max-width:699.98px) { .hm-pill, .hm-pop { display:none !important; } }
  @media (min-width:320px) {
    html.hm-activo #welcomeBlock, html.hm-activo .hm-hueco { display:none !important; }
    html.hm-activo #contenidoPrincipal { padding-top:100px !important; }

    /* ── Píldoras: al centro de la barra ── */
    #mainHeader > div { position:relative; }
    #mainHeader .hm-centro { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); display:flex; align-items:center; gap:10px; }
    #mainHeader .hm-pill { position:relative; display:inline-flex; align-items:center; gap:8px; height:44px; padding:0 14px 0 8px; border:1px solid rgba(15,23,42,.08); border-radius:999px; background:rgba(15,23,42,.035); color:#0f172a; cursor:pointer; overflow:hidden; isolation:isolate; box-shadow:none; transition:background-color .15s ease; }
    @media (hover:hover) { #mainHeader .hm-pill:not(#hmClima):hover { background:rgba(15,23,42,.07); } }
    #mainHeader .hm-pill[hidden] { display:none; }
    #mainHeader .hm-pill:focus-visible { outline:2px solid #0284c7; outline-offset:2px; }
    .hm-dato { display:flex; flex-direction:column; align-items:flex-start; line-height:1.1; position:relative; z-index:1; }
    .hm-dato b { font-size:15px; font-weight:800; font-variant-numeric:tabular-nums; }
    .hm-dato small { font-size:10px; font-weight:700; opacity:.72; white-space:nowrap; }
    .hm-ico { width:34px; height:34px; position:relative; z-index:1; flex:none; }

    /* ── Clima: fondo según el cielo ── */
    #hmClima[data-cielo="sol"]      { background:linear-gradient(110deg,#fef3c7,#e0f2fe); }
    #hmClima[data-cielo="parcial"]  { background:linear-gradient(110deg,#e0f2fe,#f1f5f9); }
    #hmClima[data-cielo="nublado"]  { background:linear-gradient(110deg,#e2e8f0,#f1f5f9); }
    #hmClima[data-cielo="niebla"]   { background:linear-gradient(110deg,#e5e7eb,#f3f4f6); }
    #hmClima[data-cielo="nieve"]    { background:linear-gradient(110deg,#e0f2fe,#ffffff); }
    #hmClima[data-cielo="llovizna"] { background:linear-gradient(110deg,#475569,#64748b); color:#fff; }
    #hmClima[data-cielo="lluvia"]   { background:linear-gradient(110deg,#1e3a5f,#334e6f); color:#fff; }
    #hmClima[data-cielo="tormenta"] { background:linear-gradient(110deg,#1e1b4b,#334155); color:#fff; }
    #hmClima[data-cielo="noche"]    { background:linear-gradient(110deg,#0f172a,#312e81); color:#fff; }

    .hm-fx { position:absolute; inset:0; pointer-events:none; z-index:0; overflow:hidden; border-radius:inherit; }
    .hm-fx i { position:absolute; display:block; will-change:transform,opacity; }

    [data-cielo="sol"] .hm-fx i:nth-child(1), [data-cielo="parcial"] .hm-fx i:nth-child(1) { left:-6px; top:-6px; width:56px; height:56px; border-radius:50%; background:radial-gradient(circle,rgba(251,191,36,.55),rgba(251,191,36,0) 68%); animation:hm-latido 3.6s ease-in-out infinite; }
    [data-cielo="parcial"] .hm-fx i:nth-child(n+2):nth-child(-n+3), [data-cielo="nublado"] .hm-fx i:nth-child(-n+3) { width:60px; height:22px; border-radius:50%; background:radial-gradient(ellipse,rgba(255,255,255,.95),rgba(255,255,255,0) 70%); animation:hm-nube 11s linear infinite; left:-60px; }
    .hm-fx i:nth-child(2) { top:2px; } .hm-fx i:nth-child(3) { top:22px; animation-delay:-5.5s !important; }

    [data-cielo="lluvia"] .hm-fx i, [data-cielo="llovizna"] .hm-fx i, [data-cielo="tormenta"] .hm-fx i:nth-child(-n+8) { top:-14px; width:1.5px; height:11px; border-radius:2px; background:linear-gradient(rgba(186,230,253,0),rgba(186,230,253,.85)); animation:hm-gota .75s linear infinite; }
    [data-cielo="llovizna"] .hm-fx i { height:6px; animation-duration:1.15s; opacity:.7; }
    [data-cielo="nieve"] .hm-fx i { top:-8px; width:4px; height:4px; border-radius:50%; background:#7dd3fc; animation:hm-copo 3.2s linear infinite; }
    [data-cielo="noche"] .hm-fx i { width:2px; height:2px; border-radius:50%; background:#fff; animation:hm-estrella 2.8s ease-in-out infinite; }
    [data-cielo="niebla"] .hm-fx i:nth-child(-n+3) { left:-30%; width:80%; height:7px; border-radius:99px; background:linear-gradient(90deg,rgba(148,163,184,0),rgba(148,163,184,.45),rgba(148,163,184,0)); animation:hm-banda 7s ease-in-out infinite alternate; }
    [data-cielo="niebla"] .hm-fx i:nth-child(1) { top:8px; } [data-cielo="niebla"] .hm-fx i:nth-child(2) { top:21px; animation-delay:-3s; } [data-cielo="niebla"] .hm-fx i:nth-child(3) { top:33px; animation-delay:-5s; }
    [data-cielo="tormenta"] .hm-fx::after { content:''; position:absolute; inset:0; background:#fff; opacity:0; animation:hm-rayo 5s linear infinite; }
    .hm-fx i:nth-child(1) { --x:8%;  --d:-.1s; --y:20%; } .hm-fx i:nth-child(2) { --x:21%; --d:-.5s;  --y:68%; }
    .hm-fx i:nth-child(3) { --x:34%; --d:-.3s; --y:35%; } .hm-fx i:nth-child(4) { --x:47%; --d:-.65s; --y:14%; }
    .hm-fx i:nth-child(5) { --x:59%; --d:-.2s; --y:74%; } .hm-fx i:nth-child(6) { --x:71%; --d:-.55s; --y:28%; }
    .hm-fx i:nth-child(7) { --x:83%; --d:-.4s; --y:60%; } .hm-fx i:nth-child(8) { --x:93%; --d:-.7s;  --y:18%; }
    [data-cielo="lluvia"] .hm-fx i, [data-cielo="llovizna"] .hm-fx i, [data-cielo="tormenta"] .hm-fx i, [data-cielo="nieve"] .hm-fx i { left:var(--x); animation-delay:var(--d); }
    [data-cielo="nieve"] .hm-fx i { animation-delay:calc(var(--d) * 4); }
    [data-cielo="noche"] .hm-fx i { left:var(--x); top:var(--y); animation-delay:calc(var(--d) * 4); }
    /* Viento: rachas encima de cualquier cielo (de 18 km/h en adelante) */
    .hm-viento { display:none; }
    #hmClima[data-viento="si"] .hm-viento { display:block; position:absolute; left:-45%; width:40%; height:1.5px; border-radius:2px; background:linear-gradient(90deg,transparent,currentColor,transparent); opacity:.35; animation:hm-racha 1.9s ease-in infinite; }
    #hmClima[data-viento="si"] .hm-viento.v1 { top:12px; } #hmClima[data-viento="si"] .hm-viento.v2 { top:31px; animation-delay:-1s; }

    @keyframes hm-latido { 50% { transform:scale(1.22); opacity:.65; } }
    @keyframes hm-nube { to { transform:translateX(260px); } }
    @keyframes hm-gota { to { transform:translate(-5px,62px); } }
    @keyframes hm-copo { 50% { transform:translate(5px,28px); } to { transform:translate(-3px,58px); } }
    @keyframes hm-estrella { 50% { opacity:.15; transform:scale(.6); } }
    @keyframes hm-banda { to { transform:translateX(80%); } }
    @keyframes hm-rayo { 0%,91%,95%,100% { opacity:0; } 92% { opacity:.55; } 96% { opacity:.3; } }
    @keyframes hm-racha { to { transform:translateX(370%); } }

    /* ── Cumplimiento ── */
    .hm-aro { width:34px; height:34px; flex:none; border-radius:50%; display:grid; place-items:center; background:conic-gradient(var(--tono) calc(var(--pct) * 1%), rgba(15,23,42,.09) 0); position:relative; }
    .hm-aro::before { content:''; position:absolute; inset:3px; border-radius:50%; background:#fff; }
    .hm-aro > * { position:relative; }
    .hm-aro .material-symbols-rounded { font-size:17px; color:#475569; }

    /* ── Desplegables ── */
    .hm-pop { position:fixed; z-index:1005; top:84px; width:380px; padding:8px; border-radius:24px; background:rgba(255,255,255,.96); border:1px solid rgba(15,23,42,.08); box-shadow:0 22px 50px rgba(15,23,42,.18); color:#0f172a; visibility:hidden; opacity:0; transform:translateY(-8px) scale(.97); transform-origin:top center; transition:opacity .18s ease, transform .24s cubic-bezier(.34,1.4,.64,1), visibility 0s linear .24s; }
    .hm-pop.abierto { visibility:visible; opacity:1; transform:none; transition:opacity .18s ease, transform .24s cubic-bezier(.34,1.4,.64,1); }
    #hmPopCum, html.dark #hmPopCum { width:400px; padding:0; background:none; border:none; box-shadow:none; }
    #hmPopCum #bCumplimiento { width:100% !important; box-shadow:0 22px 50px rgba(15,23,42,.28) !important; }
    #hmPopClima { width:280px; padding:16px; }
    #hmPopClima h3 { margin:0; font:800 19px var(--sq-fuente-titulo,Poppins,sans-serif); }
    #hmPopClima p { margin:4px 0 0; font-size:12.5px; font-weight:600; color:#475569; }
    #hmPopClima .hm-fila { display:flex; align-items:center; gap:10px; margin-top:12px; padding-top:12px; border-top:1px solid rgba(15,23,42,.08); }
    #hmPopClima .hm-fila img { width:52px; height:52px; }
    #hmPopClima .hm-fila b { font-size:28px; font-weight:800; }

    /* ── Iconos de la cabecera: sueltos; al acercar el mouse aparece detrás una píldora como las del centro ── */
    #mainHeader #headerActions :is(.GlassContainer, .GlassContent) { margin:0 !important; padding:0 !important; min-width:0 !important; width:auto !important; height:auto !important; background:none !important; border:0 !important; box-shadow:none !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; transform:none !important; }
    #mainHeader #headerActions .GlassContainer::before, #mainHeader #headerActions .GlassContainer::after, #mainHeader #headerActions .GlassContent::before, #mainHeader #headerActions .GlassContent::after { display:none !important; }
    #mainHeader .header-action-btn { width:58px !important; min-width:58px !important; height:40px !important; min-height:0 !important; padding:0 !important; margin:0 !important; display:inline-flex !important; align-items:center; justify-content:center; border-radius:999px !important; background:transparent !important; border:1px solid transparent !important; box-shadow:none !important; transition:background-color .15s ease, border-color .15s ease !important; }
    #mainHeader .header-action-btn .material-symbols-rounded { color:#334155 !important; font-size:23px !important; font-weight:400 !important; font-variation-settings:'FILL' 0 !important; transition:none !important; }
    #mainHeader :is(.header-action-btn, #btnProfileToggle, .hm-pill, .header-action-btn .material-symbols-rounded):is(:hover, :active) { transform:none !important; animation:none !important; }
    #mainHeader .GlassContainer:hover .GlassContent { transform:none !important; box-shadow:none !important; }
    #mainHeader .header-action-btn:focus-visible { outline:2px solid #0284c7; outline-offset:1px; }
    @media (hover:hover) { #mainHeader .header-action-btn:hover { background:rgba(15,23,42,.05) !important; border-color:rgba(15,23,42,.1) !important; } }

    /* ── Avisos: se desprenden de la cabecera como una gota (el movimiento lo dibuja el script) ── */
    .toast-stack-container.hm-bajo { top:var(--hm-borde) !important; }
    .toast-stack-container .toast-new.hm-gota { transform:none !important; border-radius:999px !important; padding:10px 14px 10px 12px !important; background:color-mix(in srgb, var(--hm-tinte) 72%, transparent) !important; border:0 !important; box-shadow:0 6px 18px -4px rgba(15,23,42,.2) !important; backdrop-filter:blur(7px) saturate(170%) !important; -webkit-backdrop-filter:blur(7px) saturate(170%) !important; transition:none; will-change:auto; }
    .toast-stack-container .toast-new.hm-gota.hm-alto { border-radius:28px !important; }
    .toast-stack-container .toast-new.hm-gota::before { display:none !important; }
    .toast-stack-container .toast-new.hm-gota * { transition:none !important; }
    .toast-stack-container .toast-new.hm-gota.hm-liquido { background:transparent !important; box-shadow:none !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
    .toast-stack-container .toast-new.hm-gota:not(.hm-liquido) { background:linear-gradient(135deg, rgba(255,255,255,.55), rgba(255,255,255,.22)), color-mix(in srgb, var(--toast-accent,#0284c7) 16%, transparent) !important; backdrop-filter:blur(18px) saturate(190%) !important; -webkit-backdrop-filter:blur(18px) saturate(190%) !important; box-shadow:inset 0 1px 0 rgba(255,255,255,.75), inset 0 0 0 1px rgba(255,255,255,.4), 0 10px 28px -8px rgba(15,23,42,.28) !important; }
    .toast-stack-container .toast-new.hm-gota .toast-ring-icon { border-radius:50%; background:var(--toast-accent,#0284c7); }
    .toast-stack-container .toast-new.hm-gota .toast-ring-bg { color:transparent !important; }
    .toast-stack-container .toast-new.hm-gota .toast-ring-circle { color:rgba(255,255,255,.75) !important; }
    .toast-stack-container .toast-new.hm-gota .toast-ring-symbol { color:#fff !important; }
    .toast-stack-container .toast-new.hm-gota .toast-close-btn { background:transparent !important; border:0 !important; box-shadow:none !important; transform:none !important; }
    @media (hover:hover) { .toast-stack-container .toast-new.hm-gota .toast-close-btn:hover { background:#f1f5f9 !important; } }
    .toast-stack-container .toast-new.hm-gota.hm-simple.show { animation:hm-brotar .34s cubic-bezier(.3,1.3,.5,1) backwards; }
    .toast-stack-container .toast-new.hm-gota.hm-boton.show { animation:none; }
    /* La salida dibujada (regreso al botón) dura lo mismo que la transición: sin esto la regla de «simple» la cortaba a 220 ms */
    .toast-stack-container .toast-new.hm-gota.hm-simple.hm-boton.removing { opacity:1 !important; transition:none !important; }
    /* Aviso que nace de un botón: más grande y con más presencia que el de la cabecera */
    .toast-stack-container .toast-new.hm-gota.hm-boton { min-width:400px; max-width:min(560px, calc(100vw - 24px)); padding:16px 20px 16px 16px !important; gap:14px !important; z-index:2100000; }
    .toast-stack-container .toast-new.hm-gota.hm-boton:not(.hm-liquido) { background:linear-gradient(135deg, rgba(255,255,255,.78), rgba(255,255,255,.5)), color-mix(in srgb, var(--toast-accent,#0284c7) 22%, rgba(255,255,255,.55)) !important; box-shadow:inset 0 1px 0 rgba(255,255,255,.9), inset 0 0 0 1px color-mix(in srgb, var(--toast-accent,#0284c7) 28%, rgba(255,255,255,.4)), 0 22px 46px -14px rgba(15,23,42,.38) !important; }
    .toast-stack-container .toast-new.hm-gota.hm-boton .toast-title { font-size:15.5px !important; }
    .toast-stack-container .toast-new.hm-gota.hm-boton .toast-message { font-size:13.5px !important; }
    /* main.js retira el aviso cuando termina esta transición: dura lo mismo que la salida dibujada */
    .toast-stack-container .toast-new.hm-gota.removing { opacity:0 !important; transition:opacity var(--hm-salida,560ms) steps(1,end) !important; }
    .toast-stack-container .toast-new.hm-gota.hm-simple.removing { animation:none !important; transition:opacity .22s ease !important; }
    @keyframes hm-brotar { from { opacity:0; translate:0 -14px; scale:.85; } }
    .hm-agua { position:fixed; z-index:2099999; pointer-events:none; overflow:visible; fill:var(--hm-tinte); opacity:.72; will-change:transform; contain:layout style; }
    .toast-stack-container .toast-new.hm-gota, .hm-agua { --hm-tinte:color-mix(in srgb, var(--toast-accent,#0284c7) 20%, #fff); }
    #mainHeader #topNotifBadge:not(:empty) { position:absolute !important; top:-10px !important; right:-13px !important; left:auto !important; bottom:auto !important; min-width:17px !important; width:auto !important; height:17px !important; padding:0 4px !important; border-radius:99px !important; background:#dc2626 !important; color:#fff !important; font:800 10px/17px var(--sq-fuente,Inter,sans-serif) !important; text-align:center; border:2px solid #fff !important; box-sizing:content-box; animation:none !important; box-shadow:none !important; }

    /* Perfil */
    #mainHeader #btnProfileToggle { height:48px !important; padding:0 14px 0 10px !important; gap:10px !important; border-radius:999px !important; background:transparent !important; }
    #mainHeader #btnProfileToggle { transition:background-color .15s ease !important; }
    #mainHeader #btnProfileToggle > div:first-child { width:36px !important; height:36px !important; background:#0f172a !important; }
    #mainHeader #btnProfileToggle > div:first-child .material-symbols-rounded { color:#fff !important; font-size:21px !important; font-weight:400 !important; }
    #mainHeader #rolTxt { font-size:12.5px !important; }
    @media (hover:hover) { #mainHeader #btnProfileToggle:hover { background:rgba(15,23,42,.05) !important; } }
    #mainHeader #userControlsGroup { gap:8px !important; }
  }
  @media (min-width:320px) and (max-width:1279.98px) {
    /* Con menos ancho, centradas en el hueco libre para no encimarse con los iconos */
    #mainHeader .hm-centro { position:static; transform:none; }
    #mainHeader .header-action-btn { width:46px !important; min-width:46px !important; }
  }
  @media (min-width:320px) and (max-width:1359.98px) {
    #mainHeader .hm-dato small { display:none; }
    #mainHeader #btnProfileToggle > div:last-of-type { display:none !important; }
  }
  html.dark #mainHeader .hm-pill:not(#hmClima) { background:rgba(255,255,255,.07); border-color:rgba(255,255,255,.12); color:#f1f5f9; }
  html.dark .toast-stack-container .toast-new.hm-gota, html.dark .hm-agua { --hm-tinte:color-mix(in srgb, var(--toast-accent,#0284c7) 30%, #17181c); }
  html.dark .toast-stack-container .toast-new.hm-gota:not(.hm-liquido) { background:linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), color-mix(in srgb, var(--toast-accent,#0284c7) 22%, transparent) !important; box-shadow:inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.1), 0 12px 30px -8px rgba(0,0,0,.6) !important; }
  html.dark .toast-stack-container .toast-new.hm-gota.hm-liquido { background:transparent !important; }
  html.dark .hm-agua { fill:var(--hm-tinte); }
  .toast-stack-container .toast-new.hm-gota .toast-content, .toast-stack-container .toast-new.hm-gota .toast-content * { color:#1e293b !important; }
  html.dark .toast-stack-container .toast-new.hm-gota .toast-content, html.dark .toast-stack-container .toast-new.hm-gota .toast-content * { color:#f1f5f9 !important; }
  html.dark .toast-stack-container .toast-new.hm-gota .toast-close-btn { color:#cbd5e1 !important; }
  html.dark .hm-aro { background:conic-gradient(var(--tono) calc(var(--pct) * 1%), rgba(255,255,255,.14) 0); }
  html.dark .hm-aro::before { background:#0f1115; }
  html.dark .hm-pop { background:rgba(14,14,16,.97); border-color:rgba(255,255,255,.12); color:#f1f5f9; }
  html.dark #hmPopClima p { color:#cbd5e1; }
  html.dark #mainHeader .header-action-btn .material-symbols-rounded { color:#e2e8f0 !important; }
  html.dark #mainHeader .header-action-btn:hover { background:rgba(255,255,255,.09) !important; border-color:rgba(255,255,255,.14) !important; }
  html.dark #mainHeader #topNotifBadge:not(:empty) { border-color:#0e0e10 !important; }
  html.dark #mainHeader #btnProfileToggle > div:first-child { background:#e2e8f0 !important; }
  html.dark #mainHeader #btnProfileToggle > div:first-child .material-symbols-rounded { color:#0f172a !important; }
  @media (prefers-reduced-motion:reduce) {
    .hm-fx i, .hm-fx::after, .hm-viento, .toast-stack-container .toast-new.hm-gota { animation:none !important; }
    .hm-pop, #mainHeader .hm-pill { transition:none !important; }
  }
  `;

  const TIERS = { 'podium-diamond-chip': 'diamante', 'podium-gold-chip': 'oro', 'podium-silver-chip': 'plata', 'podium-bronze-chip': 'bronce', 'podium-steel-chip': 'acero', 'podium-emerald-chip': 'jade' };
  const TONOS = { good: '#059669', ok: '#0284c7', warn: '#d97706', bad: '#dc2626', neutral: '#64748b' };

  // Icono de Meteocons → tipo de cielo para el fondo animado.
  function cieloDe(url) {
    const n = String(url || '').split('/').pop().replace('.svg', '');
    return ({ 'clear-day': 'sol', 'clear-night': 'noche', 'partly-cloudy-day': 'parcial', 'partly-cloudy-night': 'noche', overcast: 'nublado', fog: 'niebla', drizzle: 'llovizna', rain: 'lluvia', snow: 'nieve', thunderstorms: 'tormenta' })[n] || 'parcial';
  }

  const crear = (tag, props, html) => {
    const n = Object.assign(document.createElement(tag), props || {});
    if (html) n.innerHTML = html;
    return n;
  };

  /* ── Avisos como gota. Los tiempos van en milisegundos de diseño; CALMA los alarga. ── */
  const CALMA = 1.18, ENTRA = 680, SALE = 470;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cl = (v) => Math.max(0, Math.min(1, v));
  const tr = (t, a, b) => cl((t - a) / (b - a));
  const mz = (a, b, p) => a + (b - a) * p;
  const suave = (p) => p * p * p * (p * (p * 6 - 15) + 10);
  const sale = (p) => 1 - Math.pow(1 - p, 3);

  // Curva continua por puntos [tiempo, valor]: la velocidad no se corta entre tramos.
  function curva(k) {
    return (t) => {
      const n = k.length;
      if (t <= k[0][0]) return k[0][1];
      if (t >= k[n - 1][0]) return k[n - 1][1];
      let i = 0;
      while (t > k[i + 1][0]) i++;
      const m = (j) => (j <= 0 || j >= n - 1) ? 0 : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]);
      const a = k[i], b = k[i + 1], d = b[0] - a[0], u = (t - a[0]) / d, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * d * m(i) + (-2 * u3 + 3 * u2) * b[1] + (u3 - u2) * d * m(i + 1);
    };
  }
  function resorte(seg, w, z) {
    if (seg <= 0) return 0;
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * seg) * (Math.cos(wd * seg) + (z * w / wd) * Math.sin(wd * seg));
  }
  const estira = (f, t) => Math.min(.26, Math.abs(f(t + 8) - f(t - 8)) / 16 * .55);

  // Lienzo y piezas de una gota, medidos sobre el aviso ya colocado.
  function lienzo(aviso) {
    const cab = $('mainHeader').firstElementChild || $('mainHeader');
    const c = cab.getBoundingClientRect();
    const t = aviso.getBoundingClientRect();
    const i = aviso.querySelector('.toast-ring-icon').getBoundingClientRect();
    const g = { cx: t.left + t.width / 2, y0: c.bottom - 1, yr: t.top + t.height / 2, w: t.width, h: t.height, ix: i.left + i.width / 2, iy: i.top + i.height / 2 };
    g.radio = aviso.classList.contains('hm-alto') ? 28 : g.h / 2;
    const NS = 'http://www.w3.org/2000/svg';
    g.svg = document.createElementNS(NS, 'svg');
    g.svg.setAttribute('class', 'hm-agua');
    g.svg.style.setProperty('--toast-accent', getComputedStyle(aviso).getPropertyValue('--toast-accent').trim() || '#0284c7');
    g.svg.setAttribute('aria-hidden', 'true');
    const izq = g.cx - g.w / 2 - 40, ancho = g.w + 80, alto = g.yr + g.h / 2 + 24 - g.y0;
    g.svg.setAttribute('viewBox', `${izq} ${g.y0 - 2} ${ancho} ${alto}`);
    g.svg.setAttribute('width', ancho);
    g.svg.setAttribute('height', alto);
    g.svg.style.left = izq + 'px';
    g.svg.style.top = (g.y0 - 2) + 'px';
    g.svg.innerHTML = '<path></path><rect></rect><circle></circle>';
    [g.agua, g.gota, g.punto] = g.svg.children;
    g.punto.style.fill = getComputedStyle(aviso).getPropertyValue('--toast-accent').trim() || '#0284c7';
    document.body.appendChild(g.svg);

    const a = g.y0 - 2, { cx, y0 } = g;
    g.cuello = (bw, nw, yd, r) => {
      const ym = y0 + Math.max(0, yd - r * .6 - y0) * .55;
      return `M${cx - bw} ${a}C${cx - bw * .5} ${y0} ${cx - nw} ${mz(y0, ym, .35)} ${cx - nw} ${ym}C${cx - nw} ${mz(ym, yd, .45)} ${cx - r} ${yd - r * .75} ${cx - r} ${yd}A${r} ${r} 0 0 0 ${cx + r} ${yd}C${cx + r} ${yd - r * .75} ${cx + nw} ${mz(ym, yd, .45)} ${cx + nw} ${ym}C${cx + nw} ${mz(y0, ym, .35)} ${cx + bw * .5} ${y0} ${cx + bw} ${a}Z`;
    };
    g.loma = (b, d) => (d <= .2 ? '' : `M${cx - b} ${a}C${cx - b * .5} ${y0} ${cx - b * .35} ${y0 + d} ${cx} ${y0 + d}C${cx + b * .35} ${y0 + d} ${cx + b * .5} ${y0} ${cx + b} ${a}Z`);
    g.ponGota = (w, h, y, rx) => {
      const q = { x: cx - w / 2, y: y - h / 2, width: Math.max(0, w), height: Math.max(0, h), rx: Math.max(0, rx ?? Math.min(w, h) / 2) };
      Object.entries(q).forEach(([k, v]) => g.gota.setAttribute(k, v));
    };
    g.ponPunto = (x, y, r, o = 1) => { g.punto.setAttribute('cx', x); g.punto.setAttribute('cy', y); g.punto.setAttribute('r', Math.max(0, r)); g.punto.setAttribute('opacity', o); };
    return g;
  }

  function contenido(aviso, icono, texto, sube) {
    aviso.querySelector('.toast-ring-icon').style.opacity = icono;
    aviso.querySelectorAll('.toast-content, .toast-close-btn').forEach((n) => { n.style.opacity = texto; n.style.translate = `0 ${sube}px`; });
  }

  function entrada(aviso, g) {
    const y = curva([[0, g.y0 - 13], [90, g.y0 + 2], [200, g.y0 + 29], [300, g.yr + 5], [390, g.yr - 2], [480, g.yr]]);
    const bw = curva([[0, 30], [100, 50], [200, 30]]), nw = curva([[0, 24], [110, 16], [200, 1.5]]), r = curva([[0, 9], [110, 16], [200, 17]]);
    return (t) => {
      const yy = y(t);
      if (t < 200) {
        g.agua.setAttribute('d', g.cuello(bw(t), nw(t), yy, r(t)));
        g.ponGota(0, 0, yy);
        g.ponPunto(g.cx, yy, 6 * suave(tr(t, 20, 160)));
      } else {
        g.agua.setAttribute('d', g.loma(34, 12 * Math.exp(-(t - 200) / 90) * Math.cos((t - 200) / 38)));
        const seg = (t - 245) / 1000, gw = resorte(seg, 19, .68), gh = resorte(seg, 24, .75);
        const w = mz(34, g.w, gw), h = mz(34, g.h, gh), e = estira(y, t) * suave(tr(t, 200, 240)) * (1 - cl(gw * 1.4));
        g.ponGota(w * (1 - e * .45), h * (1 + e), yy, mz(Math.min(w, h) / 2, Math.min(g.radio, w / 2, h / 2), cl(gw)));
        const m = suave(tr(t, 285, 500));
        // El punto de color viaja hasta el sitio del icono y le cede el lugar
        g.ponPunto(mz(g.cx, g.ix, m), mz(yy, g.iy + (yy - g.yr), m), mz(6, 20, m), 1 - tr(t, 520, 600));
      }
      const o = sale(tr(t, 360, 560));
      contenido(aviso, tr(t, 470, 540), o, 6 * (1 - o));
    };
  }

  function salida(aviso, g) {
    const y = curva([[0, g.yr], [90, g.yr + 4], [170, g.yr - 5], [265, g.y0 + 24], [325, g.y0 + 4], [385, g.y0 - 17]]);
    return (t) => {
      const yy = y(t), o = 1 - tr(t, 0, 90);
      contenido(aviso, 1 - tr(t, 0, 50), o, -4 * (1 - o));
      const c = suave(tr(t, 10, 235)), w = mz(g.w, 32, c), h = mz(g.h, 32, c), m = suave(tr(t, 10, 210));
      const x = mz(g.ix, g.cx, m), r = mz(20, 6, m);
      if (t < 285) {
        const e = estira(y, t) * suave(tr(t, 150, 220));
        g.ponGota(w * (1 - e * .45), h * (1 + e), yy, mz(g.radio, Math.min(w, h) / 2, c));
        g.ponPunto(x, mz(yy + (g.iy - g.yr), yy, m), r);
        g.agua.setAttribute('d', g.loma(44, 13 * suave(tr(t, 180, 285))));
      } else if (t < 385) {
        const p = tr(t, 285, 385);
        g.ponGota(0, 0, yy);
        g.agua.setAttribute('d', g.cuello(mz(46, 26, p), mz(7, 22, p), yy, mz(16, 8, p)));
        g.ponPunto(g.cx, yy, 6, 1 - tr(t, 310, 370));
      } else {
        const q = t - 385;
        g.ponGota(0, 0, g.y0);
        g.ponPunto(g.cx, g.y0, 0, 0);
        g.agua.setAttribute('d', g.loma(52, 8 * Math.exp(-q / 55) * Math.sin(q / 24)));
      }
    };
  }

  // Corre el dibujo; el temporizador garantiza el estado final aunque la pestaña quede en segundo plano.
  function correr(cuadro, dur, fin) {
    let listo = false, ini = null;
    const terminar = () => { if (listo) return; listo = true; clearTimeout(seguro); cuadro(dur); fin(); };
    const seguro = setTimeout(terminar, dur * CALMA + 250);
    const paso = (ahora) => {
      if (listo) return;
      ini ??= ahora;
      const t = Math.min(dur, (ahora - ini) / CALMA);
      if (t >= dur) return terminar();
      cuadro(t);
      requestAnimationFrame(paso);
    };
    cuadro(0);
    requestAnimationFrame(paso);
    return terminar;
  }

  function brotar(aviso) {
    const g = lienzo(aviso);
    aviso.classList.add('hm-liquido');
    aviso._hmFin = correr(entrada(aviso, g), ENTRA, () => { aviso.classList.remove('hm-liquido'); g.svg.remove(); contenido(aviso, '', '', 0); aviso._hmFin = null; });
    // Al irse: se vuelve gota y regresa a la cabecera
    new MutationObserver((_, ob) => {
      if (!aviso.classList.contains('removing')) return;
      ob.disconnect();
      aviso._hmFin?.();
      const s = lienzo(aviso);
      aviso.classList.add('hm-liquido');
      correr(salida(aviso, s), SALE, () => s.svg.remove());
    }).observe(aviso, { attributes: true, attributeFilter: ['class'] });
  }

  // Espera a que el navegador lleve unos cuadros seguidos sin trabarse (máx. 700 ms) antes de dibujar la gota.
  function enCalma(fin) {
    let seguidos = 0, antes = 0, listo = false;
    const termina = () => { if (!listo) { listo = true; clearTimeout(seguro); fin(); } };
    const seguro = setTimeout(termina, 700);
    const paso = (ahora) => {
      if (listo) return;
      seguidos = antes && ahora - antes < 34 ? seguidos + 1 : 0;
      antes = ahora;
      if (seguidos >= 3) termina();
      else requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function gotear() {
    const pila = $('toast-container');
    const cabecera = $('mainHeader');
    if (!pila || !cabecera) return;
    document.documentElement.style.setProperty('--hm-salida', Math.round(SALE * CALMA) + 'ms');
    new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach((aviso) => {
      if (!aviso.classList?.contains('toast-new')) return;
      const caja = (cabecera.firstElementChild || cabecera).getBoundingClientRect();
      const visible = escritorio.matches && caja.height > 0 && caja.bottom > 0 && getComputedStyle(cabecera).display !== 'none';
      pila.classList.toggle('hm-bajo', visible);
      if (!visible) return;
      // Si el aviso responde a un botón que se acaba de tocar (guardar, enviar…), nace de ese botón y regresa a él
      const boton = window.AvisoOrigen && !quieto.matches && !document.hidden ? window.AvisoOrigen.boton(12000) : null;
      if (boton) {
        aviso.classList.add('hm-gota', 'hm-simple', 'hm-boton');
        if (aviso.querySelector('.toast-details-box, .toast-action-btn')) aviso.classList.add('hm-alto');
        const previos = [...pila.children].filter((a) => a !== aviso && a.classList.contains('hm-boton') && !a.classList.contains('removing')).length;
        window.AvisoOrigen.crecer(aviso, boton, { previos, color: 'color-mix(in srgb, ' + (getComputedStyle(aviso).getPropertyValue('--toast-accent').trim() || '#0284c7') + ' 45%, transparent)' });
        new MutationObserver((_, ob) => {
          if (!aviso.classList.contains('removing')) return;
          ob.disconnect();
          window.AvisoOrigen.volver(aviso, 620);
          setTimeout(() => aviso.remove(), 820);
        }).observe(aviso, { attributes: true, attributeFilter: ['class'] });
        return;
      }
      pila.style.setProperty('--hm-borde', Math.round(caja.bottom + 22) + 'px');
      aviso.classList.add('hm-gota');
      if (aviso.querySelector('.toast-details-box, .toast-action-btn')) aviso.classList.add('hm-alto');
      // La gota completa solo para el aviso pegado a la cabecera; los que se apilan brotan sin ella
      if (pila.firstElementChild !== aviso || quieto.matches || document.hidden) aviso.classList.add('hm-simple');
      else {
        // La gota se dibuja cuando la página deja de estar ocupada (al guardar hay mucho trabajo): así no se entrecorta
        aviso.style.visibility = 'hidden';
        enCalma(() => {
          aviso.style.visibility = '';
          if (aviso.isConnected && !aviso.classList.contains('removing')) brotar(aviso);
        });
      }
      // Respaldo: si el navegador no avisa que terminó la transición, el aviso se retira de todos modos
      new MutationObserver((_, ob) => {
        if (!aviso.classList.contains('removing')) return;
        ob.disconnect();
        setTimeout(() => aviso.remove(), SALE * CALMA + 200);
      }).observe(aviso, { attributes: true, attributeFilter: ['class'] });
    }))).observe(pila, { childList: true });

    // Cerrar con la «×» también regresa la gota, en vez de desaparecer de golpe
    pila.addEventListener('click', (e) => {
      const aviso = e.target.closest('.toast-close-btn')?.closest('.toast-new.hm-gota');
      if (!aviso) return;
      e.stopPropagation();
      if (aviso.classList.contains('removing')) return;
      aviso.addEventListener('transitionend', () => aviso.remove(), { once: true });
      aviso.classList.add('removing');
      setTimeout(() => aviso.remove(), SALE * CALMA + 300);
    }, true);
  }

  function iniciar() {
    const grupo = $('userControlsGroup');
    const acciones = $('headerActions');
    const tarjeta = $('bCumplimiento');
    const bloque = $('welcomeBlock');
    if (!grupo || !acciones || !tarjeta || !bloque) return;

    document.head.appendChild(crear('style', { textContent: CSS }));
    gotear();
    if (bloque.parentElement.children.length === 1) bloque.parentElement.classList.add('hm-hueco');

    const clima = crear('button', { type: 'button', id: 'hmClima', className: 'hm-pill', hidden: true },
      '<span class="hm-fx" aria-hidden="true">' + '<i></i>'.repeat(8) + '<span class="hm-viento v1"></span><span class="hm-viento v2"></span></span><img class="hm-ico" alt="" width="34" height="34"><span class="hm-dato"><b></b><small></small></span>');
    const cum = crear('button', { type: 'button', id: 'hmCum', className: 'hm-pill', hidden: true },
      '<span class="hm-aro" aria-hidden="true"></span><span class="hm-dato"><b></b><small></small></span>');
    const popClima = crear('div', { id: 'hmPopClima', className: 'hm-pop' }, '<h3></h3><p></p><div class="hm-fila"><img alt="" width="52" height="52"><div><b></b><p></p></div></div>');
    const popCum = crear('div', { id: 'hmPopCum', className: 'hm-pop' });
    popClima.setAttribute('role', 'dialog');
    popClima.setAttribute('aria-label', 'Clima de Querétaro');
    popCum.setAttribute('role', 'dialog');
    popCum.setAttribute('aria-label', 'Cumplimiento y medallas');
    [clima, cum].forEach((b) => b.setAttribute('aria-expanded', 'false'));
    const centro = crear('div', { className: 'hm-centro' });
    centro.append(clima, cum);
    grupo.parentElement.insertBefore(centro, grupo);
    document.body.append(popClima, popCum);

    // La tarjeta original vuelve a su lugar en pantallas angostas (el móvil no cambia).
    const marcador = document.createComment('bCumplimiento');
    tarjeta.before(marcador);

    /* ── Desplegables ── */
    const pares = [[clima, popClima], [cum, popCum]];
    const cerrar = () => pares.forEach(([b, p]) => { p.classList.remove('abierto'); b.setAttribute('aria-expanded', 'false'); });
    pares.forEach(([b, p]) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const abrir = !p.classList.contains('abierto');
      cerrar();
      if (!abrir) return;
      const r = b.getBoundingClientRect();
      p.style.left = Math.max(12, Math.min(innerWidth - p.offsetWidth - 12, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px';
      p.style.top = (r.bottom + 14) + 'px';
      p.classList.add('abierto');
      b.setAttribute('aria-expanded', 'true');
    }));
    document.addEventListener('click', (e) => { if (!popClima.contains(e.target) && !popCum.contains(e.target)) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

    /* ── Clima ── */
    function pintarClima(c) {
      if (!c || c.temp == null || !escritorio.matches) return;
      const cielo = cieloDe(c.iconUrl);
      clima.hidden = false;
      clima.dataset.cielo = cielo;
      clima.dataset.viento = (c.viento || 0) >= 18 ? 'si' : 'no';
      clima.querySelector('img').src = c.iconUrl;
      clima.querySelector('b').textContent = c.temp + '°';
      clima.querySelector('small').textContent = c.text === 'Parcialmente nublado' ? 'Parc. nublado' : c.text;
      clima.setAttribute('aria-label', `Clima en Querétaro: ${c.temp} grados, ${c.text}`);
      const h = new Date().getHours();
      popClima.querySelector('h3').textContent = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
      const hoy = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      popClima.querySelector('p').textContent = hoy.charAt(0).toUpperCase() + hoy.slice(1);
      popClima.querySelector('.hm-fila img').src = c.iconUrl;
      popClima.querySelector('.hm-fila b').textContent = c.temp + ' °C';
      popClima.querySelector('.hm-fila p').textContent = `${c.text} · viento ${c.viento || 0} km/h`;
    }
    window.addEventListener('sirevaq:clima', () => pintarClima(window.SIREVAQ_CLIMA));
    // Para ver las animaciones sin esperar al cielo real: SirevaqClima.probar('rain', 25)
    window.SirevaqClima = {
      probar: (icono, viento = 0) => pintarClima({ temp: 19, text: icono, viento, iconUrl: `assets/weather/${icono}.svg` }),
      real: () => pintarClima(window.SIREVAQ_CLIMA),
    };

    /* ── Cumplimiento ── */
    function pintarCum() {
      if (!escritorio.matches) return;
      const texto = ($('dayTxt')?.textContent || '').trim();
      const pct = parseFloat(texto) || 0;
      const tier = Object.keys(TIERS).find((k) => tarjeta.classList.contains(k));
      // Sin rango vigente (unidades): se muestra la última medalla mensual ganada.
      const ultima = tarjeta.querySelector('#bCumplimientoMedals .chip-medal-icon.is-latest');
      const rango = tier ? TIERS[tier] : (/cumplimiento (\S+) -/i.exec(ultima?.getAttribute('title') || '')?.[1] || '').toLowerCase();
      const medalla = (window.MedalBadges && window.MedalBadges.svg(rango, 22)) || '<span class="material-symbols-rounded">leaderboard</span>';
      const aro = cum.querySelector('.hm-aro');
      aro.style.setProperty('--pct', Math.max(0, Math.min(100, pct)));
      aro.style.setProperty('--tono', TONOS[tarjeta.dataset.tone] || TONOS.neutral);
      if (aro.dataset.html !== medalla) { aro.dataset.html = medalla; aro.innerHTML = medalla; }
      // Aviso corto del periodo (p. ej. "Periodo activo"): primer renglón del aviso o del estatus.
      const corto = (id) => {
        const n = $(id);
        if (!n) return '';
        const hoja = [...n.querySelectorAll('*')].find((x) => !x.children.length && !x.classList.contains('material-symbols-rounded') && x.textContent.trim());
        return (hoja?.textContent || '').trim();
      };
      const aviso = corto('bCumplimientoNotification') || corto('bCumplimientoStatusBadge') || 'Cumplimiento';
      const bonito = aviso.charAt(0).toUpperCase() + aviso.slice(1).toLowerCase();
      cum.querySelector('b').textContent = texto || '—';
      cum.querySelector('small').textContent = bonito;
      cum.setAttribute('aria-label', `Cumplimiento ${texto}, ${bonito}. Ver medallas`);
    }
    let pendiente = 0;
    new MutationObserver(() => { if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; pintarCum(); }); })
      .observe(tarjeta, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-tone'] });

    // main.js oculta el inicio en algunas pantallas o roles: las píldoras lo siguen.
    function acomodar() {
      const si = escritorio.matches;
      document.documentElement.classList.toggle('hm-activo', si);
      if (si) { if (tarjeta.parentElement !== popCum) popCum.appendChild(tarjeta); }
      else { cerrar(); if (marcador.nextSibling !== tarjeta) marcador.after(tarjeta); }
      cum.hidden = !si || !document.body.contains(tarjeta) || bloque.style.display === 'none' || tarjeta.style.display === 'none';
      pintarCum();
      pintarClima(window.SIREVAQ_CLIMA);
    }
    escritorio.addEventListener('change', acomodar);
    new MutationObserver(acomodar).observe(bloque, { attributes: true, attributeFilter: ['style', 'class'] });
    acomodar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
