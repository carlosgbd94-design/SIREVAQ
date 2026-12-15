/* Confirmación de éxito de SIREVAQ: una palomita que se dibuja dentro de un círculo con un halo que se expande,
   igual a la insignia de éxito del festejo de la página principal. Se usa en todas las pantallas para confirmar
   que algo se guardó/envió bien.
     window.exitoSirevaq(etiqueta?)  -> la muestra siempre (etiqueta opcional: «Guardado»).
     window.exitoSiGuardado(mensaje) -> la muestra solo si el aviso suena a «se guardó / se envió / se creó…»
                                        y no es un error o un guardado pendiente. Pensada para engancharse a los toast. */
(function () {
  'use strict';
  if (window.exitoSirevaq) return;

  var CSS = '' +
    '#exitoSirevaq{position:fixed;left:50%;top:50%;z-index:2147483000;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:12px;' +
    'transform:translate(-50%,-50%);opacity:0;visibility:hidden;transition:opacity .22s ease,visibility 0s linear .22s}' +
    '#exitoSirevaq.show{opacity:1;visibility:visible;transition:opacity .18s ease}' +
    '#exitoSirevaq .ex-disco{position:relative;width:92px;height:92px;border-radius:50%;background:#fff;display:grid;place-items:center;' +
    'box-shadow:0 18px 44px -12px rgba(16,185,129,.55),0 4px 16px rgba(15,23,42,.14);transform:scale(.7)}' +
    '#exitoSirevaq.show .ex-disco{animation:exDisco .5s cubic-bezier(.34,1.56,.64,1) forwards}' +
    '#exitoSirevaq .ex-halo{position:absolute;inset:0;border-radius:50%;border:3px solid #10b981;opacity:0}' +
    '#exitoSirevaq.show .ex-halo{animation:exHalo .9s ease-out .15s forwards}' +
    '#exitoSirevaq svg{width:56px;height:56px;overflow:visible}' +
    '#exitoSirevaq .ex-aro{stroke-dasharray:126;stroke-dashoffset:126}' +
    '#exitoSirevaq .ex-palo{stroke-dasharray:32;stroke-dashoffset:32}' +
    '#exitoSirevaq.show .ex-aro{animation:exTrazo .45s cubic-bezier(.65,0,.35,1) .05s forwards}' +
    '#exitoSirevaq.show .ex-palo{animation:exTrazo .3s cubic-bezier(.65,0,.35,1) .38s forwards}' +
    '#exitoSirevaq .ex-txt{padding:7px 16px;border-radius:999px;background:#fff;color:#047857;font:700 13px/1.2 Inter,system-ui,sans-serif;' +
    'box-shadow:0 8px 22px -10px rgba(15,23,42,.3);opacity:0;transform:translateY(6px)}' +
    '#exitoSirevaq.show .ex-txt{animation:exTxt .35s ease .45s forwards}' +
    '#exitoSirevaq .ex-txt:empty{display:none}' +
    'html.dark #exitoSirevaq .ex-disco,html.dark #exitoSirevaq .ex-txt{background:#000;box-shadow:0 0 0 1px #14532d,0 18px 44px -12px rgba(16,185,129,.5)}' +
    'html.dark #exitoSirevaq .ex-txt{color:#6ee7b7}' +
    '@keyframes exDisco{from{transform:scale(.7)}to{transform:scale(1)}}' +
    '@keyframes exHalo{0%{opacity:.55;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}' +
    '@keyframes exTrazo{to{stroke-dashoffset:0}}' +
    '@keyframes exTxt{to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){#exitoSirevaq .ex-disco,#exitoSirevaq.show .ex-disco{animation:none;transform:none}' +
    '#exitoSirevaq .ex-halo{display:none}#exitoSirevaq .ex-aro,#exitoSirevaq .ex-palo{stroke-dashoffset:0;animation:none!important}' +
    '#exitoSirevaq .ex-txt{animation:none!important;opacity:1;transform:none}}';

  var caja = null, ocultar = null, ultimo = 0;

  function montar() {
    if (caja && document.body.contains(caja)) return caja;
    if (!document.getElementById('exitoSirevaqCss')) {
      var st = document.createElement('style'); st.id = 'exitoSirevaqCss'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    caja = document.createElement('div');
    caja.id = 'exitoSirevaq';
    caja.setAttribute('aria-hidden', 'true');
    caja.innerHTML = '<div class="ex-disco"><span class="ex-halo"></span>' +
      '<svg viewBox="0 0 48 48" fill="none"><circle class="ex-aro" cx="24" cy="24" r="20" stroke="#10b981" stroke-width="3"/>' +
      '<path class="ex-palo" d="M15 24l6 6 12-13" stroke="#10b981" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<div class="ex-txt"></div>';
    document.body.appendChild(caja);
    return caja;
  }

  function exitoSirevaq(etiqueta) {
    try {
      var ahora = Date.now();
      if (ahora - ultimo < 1100) return;          // un solo festejo aunque varias partes lo pidan a la vez
      ultimo = ahora;
      var c = montar();
      c.querySelector('.ex-txt').textContent = etiqueta ? String(etiqueta) : '';
      c.classList.remove('show');
      void c.offsetWidth;                          // reinicia la animación
      c.classList.add('show');
      clearTimeout(ocultar);
      ocultar = setTimeout(function () { c.classList.remove('show'); }, 1500);
    } catch (e) { /* la confirmación visual nunca debe romper un guardado */ }
  }

  var SI = /(guardad|enviad|registrad|creado|creada|confirmad|eliminad|dado de alta|aplicad|publicad|cerrad|liberad|asignad|cargad|exito|éxito|exitos|correctamente|todo guardado|listo)/i;
  var NO = /(error|no se |no pudo|no se pudo|sin conexi|localmente|pendiente|falta|faltan|inv[aá]lid|corrige|sesi[oó]n|recuperamos|recuper[eé]|regres[oó]|guardando|descarg|pdf|zip|excel)/i;

  function exitoSiGuardado(msg) {
    var t = String(msg == null ? '' : msg);
    if (!t || t.length > 220) return;
    if (SI.test(t) && !NO.test(t)) exitoSirevaq('');
  }

  window.exitoSirevaq = exitoSirevaq;
  window.exitoSiGuardado = exitoSiGuardado;
})();
