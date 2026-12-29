/* MUESTRA: al acercar el mouse (o enfocar con teclado) un icono de la botonera inferior se asoma una tarjeta
   con el nombre, para qué sirve y un boceto de la pantalla; sustituye al globito del navegador.
   Las pantallas que viven en otra página (SINBA-SIS, Requisiciones…) se van pidiendo desde que se asoma la
   tarjeta. Se abren en la misma pestaña (se regresa con «atrás»). Misma bandera que la botonera (?dock=1). */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  // [para qué sirve, forma del boceto]
  const PANTALLAS = {
    tabOPS_CAPTURE: ['Quién ya capturó y quién falta.', 'listas'],
    tabOPS_HISTORY: ['Cumplimiento y ranking de las unidades.', 'tabla'],
    tabOPS_RDA: ['Coberturas de vacunación contra la meta.', 'barras'],
    tabOPS_CONCENTRADO: ['Dosis aplicadas por biológico y mes.', 'barras'],
    tabOPS_INFLUENZA: ['Avance, metas y frascos de Influenza y COVID-19.', 'tablero'],
    tabOPS_BIOVAC: ['Capturar, revisar y validar el SINBA-SIS y el Movimiento.', 'pasos'],
    tabOPS_BIOVAC_JURISDICCION: ['Suma de municipios y hospitales, y tu revisión del mes.', 'pasos'],
    tabLOTES: ['Lotes por municipio y sus caducidades.', 'tabla'],
    tabOPS_REQUISICIONES: ['Repartir el biológico surtido a municipios y unidades.', 'pasos'],
    tabOPS_PINOL: ['Solicitudes y rutas de reparto de Pinol.', 'tabla'],
    tabOPS_JERINGAS: ['Existencia de jeringas por unidad.', 'tabla'],
    tabOPS_UNIDADES: ['Ruta de reparto de cada unidad.', 'tabla'],
    tabOPS_PARAMS: ['Máximos y mínimos de cada unidad.', 'tabla'],
    tabOPS_NOTIFS: ['Enviar avisos y ver los enviados.', 'listas'],
    tabOPS_CALENDARIO: ['Capacitaciones programadas.', 'calendario'],
    tabOPS_REDFRIO: ['Equipos de red de frío y su estado.', 'tablero'],
    tabOPS_ZONAS: ['Colonias y localidades de cada unidad.', 'mapa'],
    tabOPS_ADMIN: ['Cuentas y permisos.', 'tabla'],
  };

  const veces = (n, html) => new Array(n).fill(html).join('');
  const BOCETOS = {
    listas: `<div class="pv-dos"><div>${veces(4, '<i class="l"></i>')}</div><div>${veces(4, '<i class="l"></i>')}</div></div>`,
    tabla: `<i class="cab"></i>${veces(4, '<i class="f"><b></b><b></b><b></b></i>')}`,
    barras: `<div class="pv-barras">${[38, 62, 50, 80, 57, 92, 70].map((h) => `<i style="height:${h}%"></i>`).join('')}</div>`,
    tablero: `<div class="pv-kpis"><i></i><i></i><i></i></div>${veces(2, '<i class="f"><b></b><b></b><b></b></i>')}`,
    pasos: `<div class="pv-pasos"><b></b><s></s><b></b><s></s><b></b><s></s><b></b></div>${veces(3, '<i class="l"></i>')}`,
    calendario: `<div class="pv-cal">${veces(21, '<i></i>')}</div>`,
    mapa: '<div class="pv-mapa"><i></i><i></i><i></i></div>',
  };

  const CSS = `
    #pvTarjeta { position:fixed; z-index:950; width:250px; padding:12px; border-radius:20px; background:rgba(255,255,255,.96); -webkit-backdrop-filter:blur(14px) saturate(140%); backdrop-filter:blur(14px) saturate(140%); border:1px solid rgba(15,23,42,.08); box-shadow:0 16px 40px rgba(15,23,42,.2); color:#0f172a; opacity:0; transform:translateY(10px) scale(.94); transform-origin:50% 100%; transition:opacity .16s ease, transform .26s cubic-bezier(.34,1.4,.64,1), left .22s cubic-bezier(.2,.8,.2,1); pointer-events:none; visibility:hidden; }
    #pvTarjeta.ver { opacity:1; transform:none; pointer-events:auto; visibility:visible; }
    #pvTarjeta::after { content:''; position:absolute; left:0; right:0; top:100%; height:14px; }   /* puente para llegar con el mouse */
    #pvTarjeta .pv-boceto { height:104px; padding:10px; border-radius:12px; background:#f1f5f9; overflow:hidden; display:flex; flex-direction:column; gap:7px; }
    #pvTarjeta .pv-boceto i { display:block; font-style:normal; }
    #pvTarjeta .pv-boceto .l { height:11px; border-radius:6px; background:#fff; }
    #pvTarjeta .pv-boceto .cab { height:11px; border-radius:6px; background:#cbd5e1; }
    #pvTarjeta .pv-boceto .f { display:grid; grid-template-columns:1fr 2fr 1fr; gap:6px; }
    #pvTarjeta .pv-boceto .f b { height:11px; border-radius:6px; background:#fff; }
    #pvTarjeta .pv-dos { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
    #pvTarjeta .pv-dos > div { display:flex; flex-direction:column; gap:7px; }
    #pvTarjeta .pv-barras { display:flex; align-items:flex-end; gap:7px; height:100%; }
    #pvTarjeta .pv-barras i { flex:1; border-radius:5px 5px 2px 2px; background:#7dd3fc; }
    #pvTarjeta .pv-kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
    #pvTarjeta .pv-kpis i { height:36px; border-radius:9px; background:#e0f2fe; }
    html.dark #pvTarjeta .pv-kpis i { background:rgba(56,189,248,.2); }
    #pvTarjeta .pv-pasos { display:flex; align-items:center; gap:4px; }
    #pvTarjeta .pv-pasos b { width:18px; height:18px; border-radius:50%; background:#7dd3fc; }
    #pvTarjeta .pv-pasos s { flex:1; height:2px; background:#cbd5e1; }
    #pvTarjeta .pv-cal { display:grid; grid-template-columns:repeat(7,1fr); gap:5px; }
    #pvTarjeta .pv-cal i { height:23px; border-radius:6px; background:#fff; }
    #pvTarjeta .pv-cal i:nth-child(5n+4) { background:#bae6fd; }
    #pvTarjeta .pv-mapa { position:relative; height:100%; }
    #pvTarjeta .pv-mapa i { position:absolute; border-radius:46% 54% 40% 60%; background:#bae6fd; width:42%; height:56%; left:6%; top:8%; }
    #pvTarjeta .pv-mapa i:nth-child(2) { left:44%; top:30%; background:#ddd6fe; }
    #pvTarjeta .pv-mapa i:nth-child(3) { left:22%; top:48%; background:#bbf7d0; height:46%; }
    #pvTarjeta h4 { margin:10px 2px 2px; font:800 14px/1.25 var(--sq-fuente-titulo,Poppins,sans-serif); color:inherit; }
    #pvTarjeta p { margin:0 2px; font:500 12px/1.45 var(--sq-fuente,Inter,sans-serif); color:#475569; }
    html.dark #pvTarjeta { background:#141416; border-color:rgba(255,255,255,.12); color:#f1f5f9; }
    html.dark #pvTarjeta p { color:#cbd5e1; }
    html.dark #pvTarjeta .pv-boceto { background:rgba(255,255,255,.06); }
    html.dark #pvTarjeta .pv-boceto :is(.l, .f b, .pv-cal i) { background:rgba(255,255,255,.14); }
    @media (prefers-reduced-motion:reduce) { #pvTarjeta { transition:none; } }
  `;

  let tarjeta, actual = null, reloj = 0, destino = '';
  const precargadas = new Set();

  function crear() {
    const estilo = document.createElement('style');
    estilo.textContent = CSS;
    document.head.appendChild(estilo);
    tarjeta = document.createElement('div');
    tarjeta.id = 'pvTarjeta';
    tarjeta.innerHTML = '<div class="pv-boceto" aria-hidden="true"></div><h4></h4><p id="pvTexto"></p>';
    document.body.appendChild(tarjeta);
    tarjeta.addEventListener('mouseenter', () => clearTimeout(reloj));
    tarjeta.addEventListener('mouseleave', () => despedir(120));
  }

  function mostrar(boton) {
    // La botonera se vuelve a pintar sola: el botón sobre el que se esperaba puede haber desaparecido (SIREVAQ-1B)
    const barra = boton.closest('#navDock');
    if (!barra) { ocultar(); return; }
    const original = document.getElementById(boton.dataset.origen);
    if (!original) return;
    const [texto, forma] = PANTALLAS[boton.dataset.origen] || ['', 'tablero'];
    const nombre = (boton.querySelector('.hoja-nombre') || boton).textContent.trim();
    destino = original.tagName === 'A' ? original.href : '';
    tarjeta.querySelector('.pv-boceto').innerHTML = BOCETOS[forma];
    tarjeta.querySelector('h4').textContent = nombre;
    tarjeta.querySelector('p').textContent = texto;
    actual?.removeAttribute('aria-describedby');
    actual = boton;
    boton.setAttribute('aria-describedby', 'pvTexto');

    const r = boton.getBoundingClientRect();
    const ancho = tarjeta.offsetWidth;
    const tope = barra.getBoundingClientRect().top;
    tarjeta.style.left = Math.max(8, Math.min(window.innerWidth - ancho - 8, r.left + r.width / 2 - ancho / 2)) + 'px';
    tarjeta.style.bottom = (window.innerHeight - tope + 10) + 'px';
    tarjeta.classList.add('ver');

    // La otra página se va pidiendo desde ya: al hacer clic abre antes.
    if (destino && !precargadas.has(destino)) {
      precargadas.add(destino);
      document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'prefetch', href: destino }));
    }
  }

  function ocultar() {
    clearTimeout(reloj);
    tarjeta.classList.remove('ver');
    actual?.removeAttribute('aria-describedby');
    actual = null;
  }
  function despedir(ms) { clearTimeout(reloj); reloj = setTimeout(ocultar, ms); }

  const pestana = (e) => (e.target.closest ? e.target.closest('#navDock .hoja-tab') : null);

  function iniciar() {
    crear();
    document.addEventListener('mouseover', (e) => {
      const b = pestana(e);
      if (!b) return;
      b.removeAttribute('title');
      clearTimeout(reloj);
      if (b === actual) return;
      reloj = setTimeout(() => mostrar(b), tarjeta.classList.contains('ver') ? 40 : 110);
    });
    document.addEventListener('mouseout', (e) => {
      const b = pestana(e);
      if (b && !b.contains(e.relatedTarget) && !tarjeta.contains(e.relatedTarget)) despedir(180);
    });
    document.addEventListener('focusin', (e) => { const b = pestana(e); if (b && b.matches(':focus-visible')) { b.removeAttribute('title'); mostrar(b); } });
    document.addEventListener('focusout', (e) => { if (pestana(e) && !tarjeta.contains(e.relatedTarget)) despedir(150); });
    document.addEventListener('click', (e) => { if (pestana(e)) ocultar(); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ocultar(); });
    window.addEventListener('scroll', () => { if (tarjeta.classList.contains('ver')) ocultar(); }, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
