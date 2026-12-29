/* Recorrido animado del diseño nuevo + «ya lo vi» guardado en la CUENTA (no en el equipo).
 *
 *   · VistoUsuario.una(clave, version, mostrar, yaEnEsteEquipo) — muestra algo una sola vez por usuario.
 *     Se guarda en los metadatos de su cuenta (user_metadata.guias), así que no vuelve a salir en otro dispositivo.
 *   · Recorrido.abrir() — vuelve a verlo (Mi perfil → «Ver recorrido»). Con ?recorrido=ver se abre al cargar sin
 *     marcar nada en la cuenta (para revisarlo).
 *
 * El recorrido solo aparece donde el diseño nuevo está puesto (botonera inferior en escritorio, `html.mm` en móvil).
 */
(function () {
  'use strict';

  const VERSION = '2026-12';
  const $ = (id) => document.getElementById(id);
  const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

  /* ───────── «Ya lo vi», por usuario ───────── */
  const auth = () => window.sirevaqAuth || window.supabase?.auth || null;

  async function cuenta() {
    try {
      const a = auth();
      if (!a || typeof a.getUser !== 'function' || typeof a.updateUser !== 'function') return null;
      const { data, error } = await a.getUser();   // del servidor, no de la copia guardada en el equipo
      return error ? null : data?.user || null;
    } catch (e) { return null; }
  }

  async function marcar(usuario, clave, version) {
    const guias = { ...(usuario.user_metadata?.guias || {}), [clave]: version };
    try { await auth().updateUser({ data: { guias } }); } catch (e) { console.warn('[Recorrido] No se pudo guardar el «ya lo vi»', e); }
  }

  // Devuelve true/false si pudo decidir, o null si no hay cuenta (sin sesión o sin conexión): se intenta después.
  async function una(clave, version, mostrar, yaEnEsteEquipo) {
    const u = await cuenta();
    if (!u) return null;
    if (u.user_metadata?.guias?.[clave] === version) return false;
    let antes = false;
    try { antes = !!yaEnEsteEquipo?.(); } catch (e) { /* sin almacenamiento */ }
    if (!antes) mostrar();
    await marcar(u, clave, version);
    return !antes;
  }

  /* ───────── Pasos ───────── */
  const enMovil = () => document.documentElement.classList.contains('mm');
  const disenoNuevo = () => enMovil() || !!$('navDock');
  const listoParaVerse = () => (enMovil()
    ? visible(document.querySelector('#mainApp > header'))
    : visible($('navDock')))
    && !visible($('premiumLoadingScreen')) && !document.querySelector('.overlay.show, .ayuda-overlay.abierto');

  function pasos() {
    const movil = enMovil();
    const barra = movil ? '#mobileCaptureDock, .dock-container' : '#navDock';
    const lista = [
      { escena: true, titulo: 'SIREVAQ se ve distinto', texto: 'Todo funciona igual; algunas cosas cambiaron de lugar. Te las enseño en menos de un minuto.' },
      { en: barra, titulo: movil ? 'Tu botonera, aquí abajo' : 'Tu botonera ahora está aquí abajo', texto: movil
        ? 'Los módulos están en esta barra. El que tiene nombre es donde estás; toca otro icono para cambiar.'
        : 'Las pestañas que antes estaban arriba ahora flotan al pie de la pantalla. La que tiene nombre es donde estás; pasa el puntero por las demás para ver qué son.' },
      { en: '#navDock .nd-seccion', titulo: 'Primero elige la sección', texto: 'Aquí cambias de grupo. Al lado aparecen solo las pantallas de ese grupo.' },
      { en: '#ndAcciones', titulo: 'Guardar, junto a la botonera', texto: 'Guardar, editar y el estatus de tu reporte aparecen aquí cuando estás capturando.' },
      { en: movil ? '#mainApp > header' : '#mainHeader .hm-centro', titulo: 'Todo lo tuyo, en una barra', texto: movil
        ? 'Avisos, archivos y tu perfil están en esta barra, que se queda arriba aunque bajes.'
        : 'El clima y tu cumplimiento ahora están al centro. Tócalos para ver el detalle y tus medallas.' },
      { en: '#hmIsla', titulo: 'Lo urgente se asoma aquí', texto: 'Esta píldora solo aparece cuando hay algo que atender. Tócala para ver qué es.' },
      { en: '#btnProfileToggle', titulo: 'Para verlo otra vez', texto: 'Entra a tu perfil, pestaña «Más», y elige «Ver recorrido».' },
    ];
    return lista.map((p) => ({ ...p, el: p.en ? [...document.querySelectorAll(p.en)].find(visible) : null }))
      .filter((p) => !p.en || p.el);
  }

  /* ───────── Pantalla ───────── */
  const CSS = `
  #recorridoCapa { position:fixed; inset:0; z-index:100000; font-family:var(--sq-fuente,Inter,sans-serif); }
  #recorridoCapa .rc-fondo { position:absolute; inset:0; background:rgba(15,23,42,.64); }
  #recorridoCapa.rc-con-foco .rc-fondo { display:none; }
  #recorridoCapa .rc-foco { position:absolute; display:none; border-radius:999px; box-shadow:0 0 0 3px #7dd3fc, 0 0 0 9999px rgba(15,23,42,.64); pointer-events:none; transition:left .45s cubic-bezier(.3,1.2,.4,1), top .45s cubic-bezier(.3,1.2,.4,1), width .45s, height .45s; }
  #recorridoCapa.rc-con-foco .rc-foco { display:block; }
  #recorridoCapa .rc-foco::after { content:''; position:absolute; inset:-3px; border-radius:inherit; border:3px solid #7dd3fc; animation:rc-pulso 1.6s ease-out infinite; }
  @keyframes rc-pulso { from { opacity:.9; transform:scale(1); } to { opacity:0; transform:scale(1.12, 1.35); } }
  #recorridoCapa .rc-dedo { position:absolute; display:none; font-size:40px !important; color:#fff; filter:drop-shadow(0 3px 6px rgba(0,0,0,.5)); pointer-events:none; animation:rc-toca 1.1s ease-in-out infinite alternate; }
  #recorridoCapa.rc-con-foco .rc-dedo { display:block; }
  @keyframes rc-toca { from { translate:0 0; } to { translate:0 var(--rc-dir, 12px); } }
  #recorridoCapa .rc-tarjeta { position:absolute; box-sizing:border-box; width:min(380px, calc(100vw - 24px)); max-height:calc(100dvh - 24px); overflow:auto; padding:20px 22px 16px; border-radius:28px; background:#fff; color:#0f172a; box-shadow:0 20px 50px rgba(0,0,0,.35); animation:rc-entra .35s cubic-bezier(.2,.9,.25,1.2) both; }
  @keyframes rc-entra { from { opacity:0; transform:translateY(10px) scale(.96); } }
  #recorridoCapa h2 { margin:0 0 6px; font:800 18px/1.25 var(--sq-fuente-titulo,Poppins,sans-serif); color:inherit; }
  #recorridoCapa p { margin:0; font:500 13.5px/1.5 var(--sq-fuente,Inter,sans-serif); color:#334155; }
  #recorridoCapa .rc-pie { display:flex; align-items:center; gap:8px; margin-top:16px; }
  #recorridoCapa .rc-puntos { display:flex; gap:5px; margin-right:auto; }
  #recorridoCapa .rc-puntos i { width:7px; height:7px; border-radius:99px; background:#cbd5e1; transition:width .3s; }
  #recorridoCapa .rc-puntos i.si { width:20px; background:#0284c7; }
  #recorridoCapa .rc-pie button { width:auto !important; min-height:0 !important; height:38px !important; margin:0 !important; padding:0 16px !important; display:inline-flex !important; align-items:center; justify-content:center; line-height:1 !important; border:0 !important; border-radius:999px !important; box-shadow:none !important; font:800 12.5px var(--sq-fuente-titulo,Poppins,sans-serif) !important; text-transform:none !important; letter-spacing:0 !important; cursor:pointer; background:#f1f5f9 !important; color:#334155 !important; }
  #recorridoCapa .rc-pie button.rc-sig { background:#e0f2fe !important; color:#075985 !important; }
  #recorridoCapa .rc-pie button:focus-visible { outline:3px solid #0284c7 !important; outline-offset:2px; }

  /* Escena: la botonera baja de arriba al pie de la pantalla */
  #recorridoCapa .rc-escena { position:relative; height:140px; margin:0 0 14px; border-radius:20px; background:#f1f5f9; overflow:hidden; }
  #recorridoCapa .rc-escena .rc-cab { position:absolute; left:14px; right:14px; top:10px; height:16px; border-radius:99px; background:#fff; }
  #recorridoCapa .rc-escena .rc-renglon { position:absolute; left:22px; height:9px; border-radius:99px; background:#dbe3ec; }
  #recorridoCapa .rc-escena .rc-barra { position:absolute; left:50%; top:34px; transform:translateX(-50%); display:flex; gap:6px; padding:5px; border-radius:99px; background:#fff; box-shadow:0 6px 16px rgba(15,23,42,.18); animation:rc-baja 3.2s cubic-bezier(.5,0,.2,1.2) infinite; }
  #recorridoCapa .rc-escena .rc-barra i { width:16px; height:16px; border-radius:99px; background:#cbd5e1; }
  #recorridoCapa .rc-escena .rc-barra i:first-child { width:40px; background:#7dd3fc; }
  @keyframes rc-baja { 0%, 22% { top:34px; } 52%, 92% { top:102px; } 100% { top:34px; } }

  html.dark #recorridoCapa .rc-tarjeta { background:#17171a; color:#f1f5f9; }
  html.dark #recorridoCapa p { color:#cbd5e1; }
  html.dark #recorridoCapa .rc-pie button { background:rgba(255,255,255,.09) !important; color:#e2e8f0 !important; }
  html.dark #recorridoCapa .rc-pie button.rc-sig { background:rgba(125,211,252,.2) !important; color:#e0f2fe !important; }
  @media (prefers-reduced-motion:reduce) {
    #recorridoCapa *, #recorridoCapa *::after { animation:none !important; transition:none !important; }
    #recorridoCapa .rc-escena .rc-barra { top:102px; }
  }`;

  let abierto = null;   // { lista, i, capa, retorno }

  function abrir() {
    if (abierto) return;
    const lista = pasos();
    if (!lista.length) return;
    if (!$('recorridoCss')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'recorridoCss', textContent: CSS }));
    const capa = document.createElement('div');
    capa.id = 'recorridoCapa';
    capa.innerHTML = `
      <div class="rc-fondo"></div><div class="rc-foco"></div>
      <span class="material-symbols-rounded rc-dedo" aria-hidden="true">touch_app</span>
      <div class="rc-tarjeta" role="dialog" aria-modal="true" aria-labelledby="rcTitulo" aria-describedby="rcTexto">
        <div class="rc-escena" aria-hidden="true"><span class="rc-cab"></span>
          <span class="rc-renglon" style="top:66px;width:55%"></span><span class="rc-renglon" style="top:84px;width:40%"></span>
          <span class="rc-barra"><i></i><i></i><i></i><i></i></span></div>
        <h2 id="rcTitulo"></h2><p id="rcTexto"></p>
        <div class="rc-pie"><span class="rc-puntos" aria-hidden="true"></span>
          <button type="button" class="rc-saltar">Saltar</button>
          <button type="button" class="rc-ant">Anterior</button>
          <button type="button" class="rc-sig">Siguiente</button></div>
      </div>`;
    document.body.appendChild(capa);
    abierto = { lista, i: 0, capa, retorno: document.activeElement };
    capa.querySelector('.rc-saltar').addEventListener('click', cerrar);
    capa.querySelector('.rc-ant').addEventListener('click', () => ir(abierto.i - 1));
    capa.querySelector('.rc-sig').addEventListener('click', () => ir(abierto.i + 1));
    // Los clics del recorrido no deben llegar a la página (cerrarían menús o dispararían atajos).
    capa.addEventListener('click', (e) => e.stopPropagation());
    window.addEventListener('resize', colocar);
    document.addEventListener('keydown', teclas, true);
    ir(0);
  }

  function ir(i) {
    if (!abierto) return;
    const { lista, capa } = abierto;
    if (i >= lista.length) return cerrar();
    abierto.i = Math.max(0, i);
    const paso = lista[abierto.i];
    capa.querySelector('.rc-escena').hidden = !paso.escena;
    capa.querySelector('.rc-escena').style.display = paso.escena ? '' : 'none';
    $('rcTitulo').textContent = paso.titulo;
    $('rcTexto').textContent = paso.texto;
    capa.querySelector('.rc-puntos').innerHTML = lista.map((_, k) => `<i class="${k === abierto.i ? 'si' : ''}"></i>`).join('');
    capa.querySelector('.rc-ant').style.setProperty('display', abierto.i ? 'inline-flex' : 'none', 'important');
    const ultimo = abierto.i === lista.length - 1;
    capa.querySelector('.rc-saltar').style.setProperty('display', ultimo ? 'none' : 'inline-flex', 'important');
    capa.querySelector('.rc-sig').textContent = ultimo ? 'Entendido' : 'Siguiente';
    colocar();
    capa.querySelector('.rc-sig').focus({ preventScroll: true });
  }

  function colocar() {
    if (!abierto) return;
    const { lista, i, capa } = abierto;
    const tarjeta = capa.querySelector('.rc-tarjeta');
    const foco = capa.querySelector('.rc-foco');
    const dedo = capa.querySelector('.rc-dedo');
    const el = lista[i].el;
    const W = capa.clientWidth, H = capa.clientHeight;
    const caja = el && visible(el) ? el.getBoundingClientRect() : null;
    capa.classList.toggle('rc-con-foco', !!caja);
    const ancho = tarjeta.offsetWidth, alto = tarjeta.offsetHeight;
    if (!caja) {
      tarjeta.style.left = Math.max(12, (W - ancho) / 2) + 'px';
      tarjeta.style.top = Math.max(12, (H - alto) / 2) + 'px';
      return;
    }
    const m = 8;
    Object.assign(foco.style, { left: caja.left - m + 'px', top: caja.top - m + 'px', width: caja.width + 2 * m + 'px', height: caja.height + 2 * m + 'px' });
    const abajo = caja.top + caja.height / 2 > H / 2;   // ¿lo señalado está en la mitad de abajo?
    const centro = caja.left + caja.width / 2;
    dedo.style.left = centro - 20 + 'px';
    dedo.style.top = (abajo ? caja.top - 54 : caja.bottom + 14) + 'px';
    dedo.style.transform = abajo ? 'rotate(180deg)' : '';
    dedo.style.setProperty('--rc-dir', abajo ? '10px' : '-10px');
    tarjeta.style.left = Math.min(Math.max(12, centro - ancho / 2), W - ancho - 12) + 'px';
    tarjeta.style.top = Math.max(12, Math.min(abajo ? caja.top - alto - 70 : caja.bottom + 70, H - alto - 12)) + 'px';
  }

  function teclas(e) {
    if (!abierto) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir(abierto.i + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    if (e.key !== 'Tab') return;
    const botones = [...abierto.capa.querySelectorAll('button')].filter(visible);
    const k = botones.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    e.preventDefault();
    botones[(k + botones.length) % botones.length].focus();
  }

  function cerrar() {
    if (!abierto) return;
    const { capa, retorno } = abierto;
    abierto = null;
    capa.remove();
    window.removeEventListener('resize', colocar);
    document.removeEventListener('keydown', teclas, true);
    retorno?.focus?.({ preventScroll: true });
  }

  /* ───────── «Ver recorrido» en Mi perfil ───────── */
  function ponerBoton() {
    if ($('btnVerRecorrido') || !disenoNuevo()) return;
    const movil = enMovil();
    const junto = movil ? $('btnCalendarioCapMobile') : $('profileCalCapSection');
    if (!junto) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'btnVerRecorrido';
    b.className = movil ? $('btnCalendarioCapMobile').className : 'pf-row pf-row--btn';
    if (movil) b.style.minHeight = '44px';
    b.innerHTML = movil
      ? '<span class="material-symbols-rounded text-lg" style="flex:none;line-height:1;" aria-hidden="true">play_circle</span><span>Ver recorrido</span>'
      : '<span class="pf-ico"><span class="material-symbols-rounded" aria-hidden="true">play_circle</span></span><span class="pf-txt"><span class="pf-val">Ver recorrido</span></span><span class="material-symbols-rounded pf-chev" aria-hidden="true">chevron_right</span>';
    b.addEventListener('click', () => {
      $('btnProfileToggle')?.click();                 // cierra el perfil antes de señalar la pantalla
      setTimeout(abrir, 350);
    });
    junto.after(b);
  }

  /* ───────── Primera vez ───────── */
  let decidido = false;
  function vigilar() {
    // Equipo marcado para no abrirlo solo (las pruebas automáticas, o un equipo compartido de soporte).
    try { if (localStorage.getItem('sirevaq_sin_recorrido') === '1') decidido = true; } catch (e) { /* sin almacenamiento */ }
    let vueltas = 0, ocupado = false;
    const soloVer = new URLSearchParams(location.search).get('recorrido') === 'ver';
    const reloj = setInterval(async () => {
      ponerBoton();
      if (decidido && $('btnVerRecorrido')) return clearInterval(reloj);
      if (decidido) return;
      if (ocupado || !disenoNuevo() || !listoParaVerse()) return;
      if (soloVer) { decidido = true; return abrir(); }
      ocupado = true;
      const r = await una('recorrido', VERSION, abrir);
      ocupado = false;
      // Sin cuenta o sin red: unos cuantos intentos más y se deja para la próxima visita.
      if (r !== null || ++vueltas > 5) decidido = true;
    }, 1500);
  }

  window.VistoUsuario = { una };
  window.Recorrido = { abrir, cerrar, pendiente: () => disenoNuevo() && (!decidido || !!abierto), VERSION };
  vigilar();
})();
