/* MUESTRA (móvil): los avisos se desprenden de la cabecera como una gota, igual que en escritorio
   (header_muestra.js), con cristal. Solo con la bandera ?dock=1. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const CSS = `
  html.mm #toastContainer { z-index:100002 !important; top:var(--mm-borde, calc(70px + env(safe-area-inset-top, 0px))) !important; align-items:center; gap:8px; left:12px !important; right:12px !important; }
  html.mm .toast-msg { --acento:#059669; --mm-tinte:color-mix(in srgb, var(--acento) 20%, #fff); max-width:100%; min-height:48px; padding:6px 18px 6px 7px; gap:11px; border:0 !important; border-radius:999px; color:#1e293b; transition:box-shadow .25s ease;
    animation:none; -webkit-backdrop-filter:none; backdrop-filter:none; /* mobile_style.css desliza el aviso desde la derecha y lo desenfoca */
    background:linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,0)), color-mix(in srgb, var(--mm-tinte) 96%, transparent);
    box-shadow:inset 0 1px 0 rgba(255,255,255,.8), inset 0 0 0 1px rgba(255,255,255,.45), 0 10px 28px -8px rgba(15,23,42,.3); }
  /* Solo sin gota. En la regla base se repetía al terminar la gota y el aviso parpadeaba */
  html.mm .toast-msg.mm-simple:not(.saliendo):not(.mm-boton) { animation:mm-brotar .34s cubic-bezier(.3,1.3,.5,1) backwards; }
  html.mm .toast-msg.saliendo.mm-boton { opacity:1 !important; transition:none !important; }
  html.mm .toast-msg.mm-boton { min-height:58px; padding:8px 20px 8px 9px; z-index:100003; box-shadow:inset 0 1px 0 rgba(255,255,255,.85), inset 0 0 0 1px rgba(255,255,255,.5), 0 22px 44px -14px rgba(15,23,42,.4); }
  html.mm .toast-msg.mm-boton > *:not(.toast-glyph) { animation:mm-ao-txt .34s ease .2s backwards; }
  html.mm .toast-msg.mm-boton > .toast-glyph path { animation-delay:.34s; }
  html.mm .toast-msg.mm-boton > .toast-glyph path + path { animation-delay:.5s; }
  @keyframes mm-ao-txt { from { opacity:0; translate:0 5px; } }
  html.mm .toast-msg.error { --acento:#e11d48; }
  html.mm .toast-msg.mm-alto { border-radius:26px; }
  html.mm .toast-msg > .material-symbols-rounded { flex:none; width:34px; height:34px; display:grid; place-items:center; border-radius:50%; background:var(--acento); color:#fff !important; font-size:20px !important; }
  html.mm .toast-msg.mm-liquido { background:transparent !important; box-shadow:none !important; }
  /* mobile_main.js lo retira al terminar: dura lo mismo que la salida dibujada */
  html.mm .toast-msg.saliendo { opacity:0 !important; transform:none !important; transition:opacity var(--mm-salida, .3s) steps(1, end) !important; }
  html.mm .toast-msg.saliendo.mm-simple { transition:opacity .22s ease !important; }
  @keyframes mm-brotar { from { opacity:0; translate:0 -14px; scale:.85; } }
  .mm-agua { position:fixed; z-index:100001; pointer-events:none; overflow:visible; --mm-tinte:color-mix(in srgb, var(--acento, #059669) 20%, #fff); fill:var(--mm-tinte); opacity:.97; }
  html.mm.dark .toast-msg { --mm-tinte:color-mix(in srgb, var(--acento) 32%, #17181c); color:#f1f5f9; background:linear-gradient(135deg, rgba(255,255,255,.1), rgba(255,255,255,.02)), color-mix(in srgb, var(--mm-tinte) 96%, transparent); box-shadow:inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.1), 0 12px 30px -8px rgba(0,0,0,.6); }
  html.dark .mm-agua { --mm-tinte:color-mix(in srgb, var(--acento, #059669) 32%, #17181c); }
  @media (prefers-reduced-motion:reduce) { html.mm .toast-msg { animation:none !important; } }
  `;

  /* Tiempos en milisegundos de diseño; CALMA los alarga. Mismo movimiento que header_muestra.js. */
  const CALMA = 1.18, ENTRA = 680, SALE = 470;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cl = (v) => Math.max(0, Math.min(1, v));
  const tr = (t, a, b) => cl((t - a) / (b - a));
  const mz = (a, b, p) => a + (b - a) * p;
  const suave = (p) => p * p * p * (p * (p * 6 - 15) + 10);
  const sale = (p) => 1 - Math.pow(1 - p, 3);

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

  const cabecera = () => document.querySelector('#mainApp > header');

  function lienzo(aviso) {
    const c = cabecera().getBoundingClientRect();
    const t = aviso.getBoundingClientRect();
    const i = aviso.firstElementChild.getBoundingClientRect();
    const g = { cx: t.left + t.width / 2, y0: c.bottom - 1, yr: t.top + t.height / 2, w: t.width, h: t.height, ix: i.left + i.width / 2, iy: i.top + i.height / 2 };
    g.radio = aviso.classList.contains('mm-alto') ? 26 : g.h / 2;
    const NS = 'http://www.w3.org/2000/svg';
    const acento = getComputedStyle(aviso).getPropertyValue('--acento').trim() || '#059669';
    g.svg = document.createElementNS(NS, 'svg');
    g.svg.setAttribute('class', 'mm-agua');
    g.svg.style.setProperty('--acento', acento);
    g.svg.setAttribute('aria-hidden', 'true');
    const izq = g.cx - g.w / 2 - 30, ancho = g.w + 60, alto = g.yr + g.h / 2 + 24 - g.y0;
    g.svg.setAttribute('viewBox', `${izq} ${g.y0 - 2} ${ancho} ${alto}`);
    g.svg.setAttribute('width', ancho);
    g.svg.setAttribute('height', alto);
    g.svg.style.left = izq + 'px';
    g.svg.style.top = (g.y0 - 2) + 'px';
    g.svg.innerHTML = '<path></path><rect></rect><circle></circle>';
    [g.agua, g.gota, g.punto] = g.svg.children;
    g.punto.style.fill = acento;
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
    const [ico, ...resto] = aviso.children;
    ico.style.opacity = icono;
    resto.forEach((n) => { n.style.opacity = texto; n.style.translate = `0 ${sube}px`; });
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
        g.ponPunto(mz(g.cx, g.ix, m), mz(yy, g.iy + (yy - g.yr), m), mz(6, 17, m), 1 - tr(t, 520, 600));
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
      const x = mz(g.ix, g.cx, m), r = mz(17, 6, m);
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

  // Corre el dibujo; el temporizador garantiza el estado final aunque la página quede en segundo plano.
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


  // ¿Sigue la pantalla de carga encima? La gota se dibuja cuando se pueda ver.
  const cargando = () => {
    const p = document.getElementById('premiumLoadingScreen');
    if (!p) return false;
    const c = getComputedStyle(p);
    return c.display !== 'none' && c.visibility !== 'hidden' && parseFloat(c.opacity) > .05;
  };

  function brotar(aviso) {
    aviso.classList.add('mm-liquido');
    const g = lienzo(aviso);
    let acabar = null;
    acabar = correr(entrada(aviso, g), ENTRA, () => { aviso.classList.remove('mm-liquido'); g.svg.remove(); contenido(aviso, '', '', 0); });
    aviso.dataset.salida = Math.round(SALE * CALMA) + 40;
    // Al irse: se vuelve gota y regresa a la cabecera
    new MutationObserver((_, ob) => {
      if (!aviso.classList.contains('saliendo')) return;
      ob.disconnect();
      acabar();
      const s = lienzo(aviso);
      aviso.classList.add('mm-liquido');
      correr(salida(aviso, s), SALE, () => s.svg.remove());
    }).observe(aviso, { attributes: true, attributeFilter: ['class'] });
  }

  // El aviso responde a un botón que se acaba de tocar: crece desde él y regresa a él
  function desdeBoton(aviso, boton) {
    aviso.classList.add('mm-simple', 'mm-boton');
    aviso.dataset.salida = 700;
    window.AvisoOrigen.crecer(aviso, boton, { color: 'color-mix(in srgb, ' + (getComputedStyle(aviso).getPropertyValue('--acento').trim() || '#059669') + ' 45%, transparent)' });
    new MutationObserver((_, ob) => {
      if (!aviso.classList.contains('saliendo')) return;
      ob.disconnect();
      window.AvisoOrigen.volver(aviso, 620);
    }).observe(aviso, { attributes: true, attributeFilter: ['class'] });
  }

  function iniciar() {
    const pila = document.getElementById('toastContainer');
    if (!pila || !cabecera()) return;
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
    document.documentElement.style.setProperty('--mm-salida', Math.round(SALE * CALMA) + 'ms');
    // Nunca hay dos a la vez: el siguiente sale cuando el anterior ya regresó a la cabecera
    const fila = [];
    let actual = null, esperando = false;
    const texto = (a) => a.textContent.replace(/\s+/g, ' ').trim(); // icono + mensaje

    // La entrada se dibuja cuando la página deja de estar ocupada (al entrar hay mucho trabajo)
    function enCalma(fin) {
      let seguidos = 0, antes = 0, listo = false;
      const termina = () => { if (!listo) { listo = true; clearTimeout(seguro); fin(); } };
      const seguro = setTimeout(termina, 1500);
      const paso = (ahora) => {
        if (listo) return;
        seguidos = antes && ahora - antes < 34 ? seguidos + 1 : 0;
        antes = ahora;
        if (seguidos >= 4) termina();
        else requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }

    // Si hay otro en espera, el que está a la vista se retira antes
    function apurar() {
      const a = actual;
      if (!a || !a._nacio || !fila.length) return;
      setTimeout(() => { if (actual === a) a._retirar?.(); }, Math.max(0, a._falta()));
    }

    function turno() {
      if (actual || esperando || !fila.length) return;
      if (cargando()) {
        esperando = true;
        const limite = performance.now() + 8000;
        const mirar = () => {
          if (cargando() && performance.now() < limite) return void setTimeout(mirar, 120);
          esperando = false;
          turno();
        };
        return mirar();
      }
      const aviso = fila.shift();
      if (!aviso.isConnected) return turno();
      actual = aviso;
      enCalma(() => {
        if (!aviso.isConnected) return;
        aviso.style.display = '';
        aviso._nacio = performance.now();
        const minimo = () => (aviso.classList.contains('error') ? 3500 : fila.length ? 1600 : 2800);
        aviso._falta = () => aviso._nacio + minimo() - performance.now();
        const caja = cabecera().getBoundingClientRect();
        const visible = caja.height > 0 && caja.bottom > 0;
        if (visible) pila.style.setProperty('--mm-borde', Math.round(caja.bottom + 18) + 'px');
        else pila.style.removeProperty('--mm-borde');
        if (aviso.offsetHeight > 56) aviso.classList.add('mm-alto');
        const boton = window.AvisoOrigen && !quieto.matches && !document.hidden ? window.AvisoOrigen.boton(12000) : null;
        if (boton) desdeBoton(aviso, boton);
        else if (!visible || quieto.matches || document.hidden) aviso.classList.add('mm-simple');
        else brotar(aviso);
        apurar();
      });
    }

    function recibe(aviso) {
      if (!aviso.classList?.contains('toast-msg')) return;
      // El mismo mensaje repetido (p. ej. varios toques) no vuelve a salir
      const repetido = [actual, ...fila].some((a) => a && a.isConnected && !a.classList.contains('saliendo') && texto(a) === texto(aviso));
      aviso.style.display = 'none';
      if (repetido) return aviso.remove();
      aviso._falta = () => 400; // todavía no sale: que mobile_main.js no lo retire
      fila.push(aviso);
      apurar();
      turno();
    }

    new MutationObserver((cambios) => {
      cambios.forEach((c) => c.addedNodes.forEach(recibe));
      if (actual && !actual.isConnected) { actual = null; turno(); }
    }).observe(pila, { childList: true });
    // Con sesión guardada, «Sesión iniciada» se crea antes de que cargue este archivo
    [...pila.children].forEach(recibe);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
