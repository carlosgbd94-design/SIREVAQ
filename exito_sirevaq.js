/* Confirmación de SIREVAQ en las páginas que no tienen la «gota» de avisos del header (SINBA-SIS, Requisiciones…).
   Mismo lenguaje que la gota: una píldora de cristal teñida con el color del resultado cae desde arriba, con un
   círculo de color donde se dibuja la palomita / la X / el «!», y regresa hacia arriba al terminar.
   En index.html y mobile.html NO hace nada: ahí el propio aviso (gota del header) dibuja el ícono.
     window.exitoSirevaq(etiqueta?)        -> éxito
     window.falloSirevaq('error'|'aviso', etiqueta?) -> no éxito (X roja con sacudida / «!» ámbar)
     window.exitoSiGuardado(mensaje)       -> éxito solo si el aviso suena a «se guardó / se envió…» y no es error. */
(function () {
  'use strict';
  if (window.exitoSirevaq) return;

  var TONOS = {
    exito: { acento: '#059669', etiqueta: 'Guardado', rol: 'status',
      trazos: '<path pathLength="1" d="M6.5 12.6l3.9 3.9 7.1-8.4"/>' },
    fallo: { acento: '#e11d48', etiqueta: 'No se pudo', rol: 'alert',
      trazos: '<path pathLength="1" d="M8 8l8 8"/><path pathLength="1" d="M16 8l-8 8"/>' },
    aviso: { acento: '#d97706', etiqueta: 'Revisa los datos', rol: 'alert',
      trazos: '<path pathLength="1" d="M12 6.8v6.4"/><path class="ex-punto" pathLength="1" d="M12 17.2v.01"/>' }
  };

  var CSS = '' +
    '#exitoSirevaq{position:fixed;left:50%;top:18px;z-index:2147483000;pointer-events:none;display:flex;align-items:center;gap:11px;max-width:calc(100vw - 24px);' +
    'padding:6px 20px 6px 7px;border-radius:999px;color:#1e293b;font:700 13.5px/1.2 var(--sq-fuente,Inter,sans-serif);' +
    '--tinte:color-mix(in srgb,var(--ex-c) 20%,#fff);' +
    'background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,0)),color-mix(in srgb,var(--tinte) 96%,transparent);' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 0 0 0 1px rgba(255,255,255,.45),0 10px 28px -8px rgba(15,23,42,.3);' +
    'opacity:0;visibility:hidden;transform:translate(-50%,-140%) scale(.4,.3);transform-origin:50% 0}' +
    '#exitoSirevaq.show{visibility:visible;animation:exCae .62s linear forwards}' +
    '#exitoSirevaq.sale{visibility:visible;animation:exSube .34s cubic-bezier(.5,0,.75,0) forwards}' +
    '#exitoSirevaq.ex-boton,#exitoSirevaq.ex-boton.show{animation:none;opacity:1;visibility:visible;transform:none}' +
    '#exitoSirevaq .ex-ico{position:relative;flex:none;width:34px;height:34px;border-radius:50%;background:var(--ex-c);color:#fff;display:grid;place-items:center}' +
    '#exitoSirevaq .ex-ico svg{width:20px;height:20px;overflow:visible}' +
    '#exitoSirevaq .ex-ico path{stroke-dasharray:1;stroke-dashoffset:1}' +
    '#exitoSirevaq .ex-ico .ex-punto{stroke-dasharray:none;stroke-dashoffset:0;opacity:0}' +
    '#exitoSirevaq.show .ex-ico path{animation:exTrazo .36s cubic-bezier(.65,0,.35,1) .34s forwards}' +
    '#exitoSirevaq.show .ex-ico path+path{animation-delay:.5s}' +
    '#exitoSirevaq.show .ex-ico .ex-punto{animation:exPunto .2s ease .56s forwards}' +
    '#exitoSirevaq .ex-ico::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--ex-c);opacity:0}' +
    '#exitoSirevaq[data-tono=exito].show .ex-ico::after{animation:exHalo .75s ease-out .62s}' +
    '#exitoSirevaq[data-tono=fallo].show .ex-ico{animation:exSacude .46s ease-in-out .6s}' +
    '#exitoSirevaq[data-tono=aviso].show .ex-ico{animation:exRebote .5s cubic-bezier(.34,1.56,.64,1) .6s}' +
    '#exitoSirevaq .ex-txt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    'html.dark #exitoSirevaq{--tinte:color-mix(in srgb,var(--ex-c) 32%,#17181c);color:#f1f5f9;' +
    'background:linear-gradient(135deg,rgba(255,255,255,.1),rgba(255,255,255,.02)),color-mix(in srgb,var(--tinte) 96%,transparent);' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 0 0 1px rgba(255,255,255,.1),0 12px 30px -8px rgba(0,0,0,.6)}' +
    /* Caída con rebote (resorte de dos oscilaciones): nace como gota pequeña, se estira, se asienta */
    '@keyframes exCae{0%{opacity:0;transform:translate(-50%,-140%) scale(.4,.3)}' +
    '18%{opacity:1;transform:translate(-50%,-10%) scale(.7,1.18)}' +
    '42%{transform:translate(-50%,14%) scale(1.07,.93)}' +
    '62%{transform:translate(-50%,0) scale(.98,1.03)}' +
    '80%{transform:translate(-50%,2%) scale(1.01,.995)}' +
    '100%{opacity:1;transform:translate(-50%,0) scale(1)}}' +
    '@keyframes exSube{0%{opacity:1;transform:translate(-50%,0) scale(1)}' +
    '35%{transform:translate(-50%,6%) scale(1.04,.95)}' +
    '100%{opacity:0;transform:translate(-50%,-150%) scale(.5,1.15)}}' +
    '@keyframes exTrazo{to{stroke-dashoffset:0}}@keyframes exPunto{to{opacity:1}}' +
    '@keyframes exHalo{0%{opacity:.6;transform:scale(1)}100%{opacity:0;transform:scale(1.75)}}' +
    '@keyframes exSacude{0%,100%{translate:0 0}20%{translate:-4px 0}40%{translate:4px 0}60%{translate:-3px 0}80%{translate:2px 0}}' +
    '@keyframes exRebote{0%{scale:1}45%{scale:1.22}100%{scale:1}}' +
    '@media (prefers-reduced-motion:reduce){#exitoSirevaq.show,#exitoSirevaq.sale{animation:none;opacity:1;transform:translate(-50%,0)}#exitoSirevaq.sale{opacity:0}' +
    '#exitoSirevaq .ex-ico path{animation:none!important;stroke-dashoffset:0}#exitoSirevaq .ex-ico .ex-punto{animation:none!important;opacity:1}' +
    '#exitoSirevaq .ex-ico,#exitoSirevaq .ex-ico::after{animation:none!important}}';

  var caja = null, t1 = null, t2 = null, ultimo = 0;

  // Donde ya hay gota de avisos (escritorio y móvil principal), el aviso mismo es la confirmación.
  function hayGota() { return !!(document.getElementById('toast-container') || document.getElementById('toastContainer')); }

  function montar() {
    if (caja && document.body.contains(caja)) return caja;
    if (!document.getElementById('exitoSirevaqCss')) {
      var st = document.createElement('style'); st.id = 'exitoSirevaqCss'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    caja = document.createElement('div');
    caja.id = 'exitoSirevaq';
    caja.setAttribute('aria-hidden', 'true');
    caja.innerHTML = '<span class="ex-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"></svg></span><span class="ex-txt"></span>';
    document.body.appendChild(caja);
    return caja;
  }

  function mostrar(tono, etiqueta) {
    try {
      if (hayGota()) return;
      var ahora = Date.now();
      if (ahora - ultimo < 1100) return;           // una sola confirmación aunque varias partes la pidan a la vez
      ultimo = ahora;
      var d = TONOS[tono], c = montar();
      c.setAttribute('data-tono', tono);
      c.style.setProperty('--ex-c', d.acento);
      c.querySelector('svg').innerHTML = d.trazos;
      c.querySelector('.ex-txt').textContent = etiqueta ? String(etiqueta) : d.etiqueta;
      clearTimeout(t1); clearTimeout(t2);
      c.classList.remove('show', 'sale', 'ex-boton');
      c.getAnimations().forEach(function (a) { a.cancel(); });
      c.style.cssText = '--ex-c:' + d.acento;
      var boton = botonReciente(12000), dur = tono === 'exito' ? 2200 : 2600;
      void c.offsetWidth;                           // reinicia la animación
      if (boton) {                                  // nace del botón que se tocó y regresa a él
        c.classList.add('ex-boton', 'show');
        crecer(c, boton, { color: d.acento + '73' });
        t1 = setTimeout(function () { volver(c, 620); }, dur);
        t2 = setTimeout(function () { c.classList.remove('show', 'ex-boton'); c.getAnimations().forEach(function (a) { a.cancel(); }); c.style.cssText = '--ex-c:' + d.acento; }, dur + 700);
      } else {
        c.classList.add('show');
        t1 = setTimeout(function () { c.classList.remove('show'); c.classList.add('sale'); }, dur);
        t2 = setTimeout(function () { c.classList.remove('sale'); }, dur + 380);
      }
    } catch (e) { /* la confirmación visual nunca debe romper un guardado */ }
  }


  /* ── Origen del aviso: nace del botón que lo causó ──────────────────────────────────────────────
     Se recuerda el último botón de acción tocado (guardar, enviar, confirmar…). Si el aviso llega poco después,
     crece desde ese botón y al terminar regresa a él, en vez de caer desde el header. */
  var PIDE = /guard|env[ií]a|enviar|confirm|registr|crear|aplicar|publicar|cerrar|solicitar|aceptar|asignar|liberar|capturar|marcar|abrir/i;
  var ult = { el: null, t: 0 };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button,[role=button],input[type=submit]') : null;
    if (!b || (b.closest && b.closest('header,#mainHeader,#toast-container,#toastContainer'))) return;
    var txt = (b.id + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.title || '') + ' ' + (b.textContent || '')).slice(0, 200);
    if (b.id === 'hubSaveBtn' || PIDE.test(txt)) ult = { el: b, t: Date.now() };
  }, true);

  function botonReciente(ms) {
    var b = ult.el;
    if (!b || !b.isConnected || Date.now() - ult.t > (ms || 12000)) return null;
    var r = b.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
    return b;
  }

  /* La «píldora» del botón: el ancestro redondeado y con fondo de cristal (la cápsula de guardado). Si no hay, el propio botón. */
  function pildaDe(boton) {
    var el = boton;
    for (var i = 0; i < 4 && el && el !== document.body; i++, el = el.parentElement) {
      var c = getComputedStyle(el), r = el.getBoundingClientRect();
      var radio = parseFloat(c.borderTopLeftRadius) || 0;
      var fondo = c.backgroundImage !== 'none' || !/rgba?\(\s*0,\s*0,\s*0,\s*0\)|transparent/.test(c.backgroundColor);
      if (i > 0 && radio >= 18 && fondo && r.width < 520 && r.height < 120) return el;
    }
    return boton;
  }
  function restaurar(aviso) {
    var o = aviso._origen;
    if (!o || o.listo) return;
    o.listo = true;
    clearInterval(o.guardia);
    try { o.pilda.getAnimations().forEach(function (an) { if (an._ao) an.cancel(); }); } catch (e) { /* nada */ }
    o.pilda.style.removeProperty('visibility');
  }
  // El botón «responde» al toque: se hunde, rebota y lanza un anillo del color del resultado.
  function reaccion(el, color) {
    try {
      el.animate([{ scale: 1 }, { scale: .9, offset: .22 }, { scale: 1.07, offset: .6 }, { scale: 1 }], { duration: 480, easing: 'ease-out' });
      el.animate([{ boxShadow: '0 0 0 0 ' + color }, { boxShadow: '0 0 0 16px rgba(0,0,0,0)' }], { duration: 720, easing: 'ease-out', delay: 60 });
    } catch (e) { /* sin WAAPI */ }
  }
  // Coloca el aviso (fixed) al centro de la pantalla (los siguientes, apilados debajo).
  function colocar(aviso, pilda, previos) {
    var r = pilda.getBoundingClientRect(), st = aviso.style;
    var fija = function (k, v) { st.setProperty(k, v, 'important'); };   // el CSS de los avisos fija position/margin con !important
    fija('position', 'fixed'); fija('margin', '0'); fija('right', 'auto'); fija('bottom', 'auto'); fija('left', '0px'); fija('top', '0px');
    var w = aviso.offsetWidth, h = aviso.offsetHeight;
    var left = Math.max(12, (innerWidth - w) / 2);
    var top = Math.max(12, innerHeight * .42 - h / 2) + (previos || 0) * (h + 10);
    fija('left', left + 'px'); fija('top', top + 'px');
    return { left: left, top: top, w: w, h: h, r: r,
      sx: Math.max(.2, r.width / w), sy: Math.max(.3, r.height / h),
      dx: r.left + r.width / 2 - (left + w / 2), dy: r.top + r.height / 2 - (top + h / 2) };
  }
  var DUR_ENTRA = 1000;
  // Entrada: la píldora de guardado se transforma en el aviso, sube al centro con resorte y se asienta.
  function crecer(aviso, boton, opciones) {
    var o = opciones || {};
    var pilda = pildaDe(boton);
    var c = colocar(aviso, pilda, o.previos);
    var ini = c.dx + 'px ' + c.dy + 'px', escalaIni = c.sx + ' ' + c.sy;
    aviso._origen = { boton: boton, pilda: pilda, c: c, listo: false };
    try {
      aviso.animate([
        { translate: ini, scale: escalaIni, opacity: 0, offset: 0, easing: 'ease-out' },
        { translate: ini, scale: escalaIni, opacity: 1, offset: .07, easing: 'cubic-bezier(.32,.6,.3,1)' },
        { translate: '0px -12px', scale: '1.04 1.07', opacity: 1, offset: .6, easing: 'cubic-bezier(.4,0,.3,1)' },
        { translate: '0px 3px', scale: '.99', offset: .8, easing: 'ease-out' },
        { translate: '0px 0px', scale: '1', opacity: 1, offset: 1 }
      ], { duration: DUR_ENTRA, fill: 'backwards' });
      // La cápsula real se oculta mientras es aviso (queda su lugar vacío)
      var an = pilda.animate([{ opacity: 1 }, { opacity: 0, offset: .07 }, { opacity: 0 }], { duration: DUR_ENTRA, fill: 'forwards' });
      an._ao = true;
    } catch (e) { /* sin WAAPI: aparece sin movimiento */ }
    pilda.style.setProperty('visibility', 'visible');
    // Respaldo: si el aviso desaparece sin pasar por la salida, la cápsula vuelve igual
    aviso._origen.guardia = setInterval(function () { if (!aviso.isConnected) restaurar(aviso); }, 400);
    reaccion(pilda, o.color || 'rgba(16,185,129,.45)');
    return c;
  }
  // Salida: toma impulso, vuelve a la cápsula (se encoge hacia ella) y la cápsula reaparece con un pequeño rebote.
  function volver(aviso, dur) {
    var o = aviso._origen;
    if (!o || o.listo) return;
    dur = dur || 620;
    var r = o.pilda.isConnected ? o.pilda.getBoundingClientRect() : o.c.r;
    var fin = (r.left + r.width / 2 - (o.c.left + o.c.w / 2)) + 'px ' + (r.top + r.height / 2 - (o.c.top + o.c.h / 2)) + 'px';
    var escalaFin = Math.max(.2, r.width / o.c.w) + ' ' + Math.max(.3, r.height / o.c.h);
    try {
      aviso.animate([
        { translate: '0px 0px', scale: '1', filter: 'opacity(1)', offset: 0, easing: 'ease-out' },
        { translate: '0px -10px', scale: '1.035 1.06', filter: 'opacity(1)', offset: .22, easing: 'cubic-bezier(.5,0,.75,.3)' },
        { translate: fin, scale: escalaFin, filter: 'opacity(1)', offset: .85, easing: 'ease-in' },
        { translate: fin, scale: escalaFin, filter: 'opacity(0)', offset: 1 }
      ], { duration: dur, fill: 'forwards' });
      var an = o.pilda.animate([{ opacity: 0 }, { opacity: 0, offset: .86 }, { opacity: 1 }], { duration: dur, fill: 'forwards' });
      an._ao = true;
      setTimeout(function () {
        restaurar(aviso);
        try { o.pilda.animate([{ scale: 1 }, { scale: 1.07, offset: .4 }, { scale: .985, offset: .7 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); } catch (e) { /* nada */ }
      }, dur);
    } catch (e) { restaurar(aviso); }
  }
  window.AvisoOrigen = { boton: botonReciente, crecer: crecer, volver: volver };

  function exitoSirevaq(etiqueta) { mostrar('exito', etiqueta); }
  function falloSirevaq(tipo, etiqueta) { mostrar(tipo === 'aviso' || tipo === 'warn' ? 'aviso' : 'fallo', etiqueta); }

  var SI = /(guardad|enviad|registrad|creado|creada|confirmad|eliminad|dado de alta|aplicad|publicad|cerrad|liberad|asignad|cargad|exito|éxito|exitos|correctamente|todo guardado|listo)/i;
  var NO = /(error|no se |no pudo|no se pudo|sin conexi|localmente|pendiente|falta|faltan|inv[aá]lid|corrige|sesi[oó]n|recuperamos|recuper[eé]|regres[oó]|guardando|descarg|pdf|zip|excel)/i;

  function exitoSiGuardado(msg) {
    var t = String(msg == null ? '' : msg);
    if (!t || t.length > 220) return;
    if (SI.test(t) && !NO.test(t)) exitoSirevaq('');
  }

  window.exitoSirevaq = exitoSirevaq;
  window.falloSirevaq = falloSirevaq;
  window.exitoSiGuardado = exitoSiGuardado;
})();
