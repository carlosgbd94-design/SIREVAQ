/* Pantalla de carga única de SIREVAQ: la píldora donde avanza el logo y suelta logos al azar.
   <carga-sirevaq></carga-sirevaq>          pantalla completa (va y viene)
   <carga-sirevaq avance="42">              avance real de un archivo
   <carga-sirevaq de="idBarra"></carga-sirevaq> avance leído del ancho de esa barra
   <carga-sirevaq mini></carga-sirevaq>     dentro de un panel o ventana
   .cs-tarjeta                           ventana blanca: píldora en gris para que se distinga
   La clase .cs-pantalla pinta el fondo de las cargas a pantalla completa. */
(function () {
  if (!window.customElements || customElements.get('carga-sirevaq')) return;

  const css = document.createElement('style');
  css.textContent = `
    :root { --cs-fondo:#f3f4f6; --cs-tinta:#1c2530; --cs-suave:#64748b; --cs-riel:#fff;
            --cs-sombra:0 14px 34px -18px rgba(15,23,42,.32); --cs-aro1:#4b5a6b; --cs-aro2:#1c2530; --cs-riel-mini:#eceef1; }
    html.dark { --cs-fondo:#000; --cs-tinta:#f8fafc; --cs-suave:#a1a1aa; --cs-riel:#121214;
                --cs-sombra:none; --cs-aro1:#c3ccd8; --cs-aro2:#f8fafc; --cs-riel-mini:#1c1c1f; }
    .cs-tarjeta { --cs-riel:#f1f3f5; --cs-sombra:none; }
    html.dark .cs-tarjeta { --cs-riel:#1c1c1f; }
    .cs-pantalla:not(#_):not(#__) { background:var(--cs-fondo) !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
    .cs-caja { display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;
               width:100%; max-width:460px; padding:24px; box-sizing:border-box; color:var(--cs-tinta); }
    .cs-caja .cs-titulo { font-size:19px !important; font-weight:600 !important; margin:28px 0 4px !important; color:var(--cs-tinta) !important; }
    .cs-caja .cs-texto { font-size:13px !important; font-weight:500 !important; margin:0 !important; color:var(--cs-suave) !important; line-height:1.5; }
    .cs-caja .loading-progreso:not([hidden]) { display:block !important; width:100%; margin:0 !important; }
    .cs-caja > :not(carga-sirevaq), .cs-pantalla .cs-marca { transition:opacity .22s ease; }
    .cs-entrando .cs-caja > :not(carga-sirevaq) { opacity:0; transition:none; }
    .cs-pct.cs-pct.cs-pct { font-size:52px !important; font-weight:600; line-height:1; margin:0 0 22px !important; font-variant-numeric:tabular-nums; color:var(--cs-tinta); }
    .cs-marca { position:absolute; left:0; right:0; bottom:calc(18px + env(safe-area-inset-bottom)); text-align:center;
                font-size:12px; letter-spacing:3px; font-weight:600; color:var(--cs-suave); }
  `;
  (document.head || document.documentElement).appendChild(css);

  const ARO = 'M192 4C296 4 380 88 380 192C380 222 373 248 361.5 270.5C360 273.5 357 274.5 354.5 273L292 233C289.5 231.5 288.5 229 289.5 226C293 215 295 204 295 192C295 135 249 89 192 89C135 89 90 135 90 192C90 249 135 295 192 295C196 295 198 297 198.5 300L209 372C209.5 376 207 379 203 379.5C199 380 196 380 192 380C88 380 4 296 4 192C4 88 88 4 192 4Z';
  const COLA = 'M199 213C196 203 209 199 218 206L340 284C347 289 347 297 343 303C318 337 283 361 243 372C234 374 226 369 224 360Z';

  // El logo se dibuja una sola vez por tema y se reutiliza: en equipos sin aceleración repintar el
  // degradado por cada logo pequeño se nota.
  const sellos = {};
  function sello() {
    const estilo = getComputedStyle(document.documentElement);
    const a1 = estilo.getPropertyValue('--cs-aro1').trim() || '#4b5a6b';
    const a2 = estilo.getPropertyValue('--cs-aro2').trim() || '#1c2530';
    const clave = a1 + a2;
    if (!sellos[clave]) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.scale(128 / 384, 128 / 384);
      const gr = g.createRadialGradient(192, 192, 95, 192, 192, 188);
      gr.addColorStop(0, a1); gr.addColorStop(1, a2);
      g.fillStyle = gr; g.fill(new Path2D(ARO));
      g.fillStyle = '#6b8296'; g.fill(new Path2D(COLA));
      sellos[clave] = c;
    }
    return sellos[clave];
  }

  const azar = (a, b) => a + Math.random() * (b - a);
  const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // ── La gota: solo en las cargas a pantalla completa ──────────────────────
  // Va en un lienzo aparte, sin recibir clics, y nada de la app espera a que termine.
  const cl = (v) => Math.max(0, Math.min(1, v));
  const mz = (a, b, t) => a + (b - a) * t;
  const tr = (t, a, b) => cl((t - a) / (b - a));
  const alisa = (t) => t * t * (3 - 2 * t);
  const resorte = (s, w, z) => (s <= 0 ? 0 : 1 - Math.exp(-z * w * s) * Math.cos(w * Math.sqrt(1 - z * z) * s));
  const curva = (k) => (t) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mz(k[i - 1][1], k[i][1], alisa(tr(t, k[i - 1][0], k[i][0])));
    return k[k.length - 1][1];
  };
  const rgb = (v, otro) => {
    const h = (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || otro).replace('#', '');
    const l = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return [0, 2, 4].map((i) => parseInt(l.slice(i, i + 2), 16));
  };
  const hayAviso = () => !!document.querySelector('#toast-container > *, .hm-agua');
  let ultimoCierre = -1e9, salidaActiva = null;

  function gota(tipo, caja, z, alTerminar) {
    const c = document.createElement('canvas');
    const izq = caja.left - 40, ancho = caja.width + 80, alto = caja.bottom + 40;
    const D = Math.min(window.devicePixelRatio || 1, 2);
    c.className = 'cs-gota';
    c.setAttribute('aria-hidden', 'true');
    c.width = Math.round(ancho * D); c.height = Math.round(alto * D);
    c.style.cssText = `position:fixed;left:${izq}px;top:0;width:${ancho}px;height:${alto}px;pointer-events:none;z-index:${z}`;
    document.body.appendChild(c);
    const g = c.getContext('2d');
    const cx = ancho / 2, cy = caja.top + caja.height / 2, W = caja.width, H = caja.height;
    const tinta = rgb('--cs-tinta', '#1c2530'), riel = rgb('--cs-riel', '#ffffff');
    const mezcla = (k) => `rgb(${tinta.map((v, i) => Math.round(mz(v, riel[i], k))).join(',')})`;
    const cuello = (bw, nw, yd, r) => {
      const ym = Math.max(0, yd - r * 0.6) * 0.55;
      g.beginPath(); g.moveTo(cx - bw, -4);
      g.bezierCurveTo(cx - bw * 0.5, 0, cx - nw, ym * 0.35, cx - nw, ym);
      g.bezierCurveTo(cx - nw, mz(ym, yd, 0.45), cx - r, yd - r * 0.75, cx - r, yd);
      g.arc(cx, yd, r, Math.PI, 0, true);
      g.bezierCurveTo(cx + r, yd - r * 0.75, cx + nw, mz(ym, yd, 0.45), cx + nw, ym);
      g.bezierCurveTo(cx + nw, ym * 0.35, cx + bw * 0.5, 0, cx + bw, -4);
      g.closePath(); g.fill();
    };
    const loma = (b, d) => {
      if (Math.abs(d) < 0.3) return;
      g.beginPath(); g.moveTo(cx - b, -4);
      g.bezierCurveTo(cx - b * 0.5, 0, cx - b * 0.35, d, cx, d);
      g.bezierCurveTo(cx + b * 0.35, d, cx + b * 0.5, 0, cx + b, -4);
      g.closePath(); g.fill();
    };
    const cuerpo = (y, w, h, color) => {
      g.fillStyle = color; g.beginPath();
      const r = Math.max(0, Math.min(w, h) / 2);
      if (g.roundRect) g.roundRect(cx - w / 2, y - h / 2, Math.max(0, w), Math.max(0, h), r);
      else g.ellipse(cx, y, w / 2, h / 2, 0, 0, 6.2832);
      g.fill();
    };
    const baja = curva([[0, -14], [90, 12], [210, Math.min(100, cy * 0.45)], [340, cy + 10], [430, cy - 6], [520, cy]]);
    const sube = curva([[0, cy], [110, cy + 9], [220, cy - 14], [400, Math.min(50, cy * 0.4)], [480, 6], [560, -22]]);
    const dura = tipo === 'entrada' ? 680 : 600;
    const inicio = performance.now();
    let cuadro = 0, vivo = true;
    const quita = () => { if (!vivo) return; vivo = false; cancelAnimationFrame(cuadro); c.remove(); };
    const paso = () => {
      if (!vivo) return;
      const t = performance.now() - inicio;
      // Un aviso que cae justo ahora tiene preferencia: dos gotas encimadas se ven mal.
      if (t >= dura || (tipo === 'salida' && hayAviso())) { quita(); if (alTerminar) alTerminar(); return; }
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, ancho, alto);
      g.fillStyle = mezcla(0);
      if (tipo === 'entrada') {
        const y = baja(t);
        if (t < 230) cuello(curva([[0, 34], [120, 58], [230, 30]])(t), curva([[0, 26], [120, 16], [230, 1.5]])(t), y, curva([[0, 10], [150, 20], [230, 22]])(t));
        else {
          loma(38, 15 * Math.exp(-(t - 230) / 100) * Math.cos((t - 230) / 40));
          const s = (t - 350) / 1000, gw = resorte(s, 19, 0.66), gh = resorte(s, 24, 0.74);
          const estira = Math.min(0.5, Math.abs(baja(t + 16) - y) / 22) * (1 - cl(gw * 2));
          cuerpo(y, Math.max(0, mz(44, W, gw)) * (1 - estira * 0.4), Math.max(0, mz(44, H, gh)) * (1 + estira), mezcla(alisa(tr(t, 370, 610))));
        }
      } else {
        const s = alisa(tr(t, 0, 200)), y = sube(t);
        if (t < 560) cuerpo(y, mz(W, 40, s) * (1 - 0.12 * Math.sin(Math.PI * s)), mz(H, 40, s) * (1 + 0.5 * tr(t, 220, 380) * (1 - tr(t, 440, 520))), mezcla(1 - alisa(tr(t, 40, 210))));
        g.fillStyle = mezcla(0);
        loma(52, t < 420 ? 14 * alisa(tr(t, 280, 420)) : 14 * Math.exp(-(t - 420) / 80) * Math.cos((t - 420) / 38));
      }
      cuadro = requestAnimationFrame(paso);
    };
    paso();
    return quita;
  }

  class CargaSirevaq extends HTMLElement {
    // 'oculta' → 'entrada' (cae la gota) → 'lista' (píldora cargando)
    _entra() {
      this._estado = 'lista';
      this._pildora.style.visibility = '';
      const p = this._pantalla;
      if (!p || this._quieto || document.hidden) return;
      this._marca(false);
      if (salidaActiva) { salidaActiva(); salidaActiva = null; }
      // Si se acaba de cerrar otra carga (cerrar y volver a abrir seguido), no se repite la gota.
      if (performance.now() - ultimoCierre < 700) return;
      const caja = this.getBoundingClientRect();
      if (!caja.width || caja.top < 40) return;
      this._estado = 'entrada';
      this._pildora.style.visibility = 'hidden';
      this._marca(true);
      this._caja = caja;
      this._quita = gota('entrada', caja, this._capa(), () => this._aterriza());
    }

    _aterriza() {
      this._estado = 'lista';
      this._pildora.style.visibility = '';
      this._marca(false);
      this._logos = []; this._x = null; this._inicio = this._antes = performance.now();
    }

    // Solo toca la clase si de verdad cambia: classList.remove de una clase ausente también avisa al
    // observador y entraba en un ciclo sin fin.
    _marca(si) {
      const p = this._pantalla;
      if (p && p.classList.contains('cs-entrando') !== si) p.classList.toggle('cs-entrando', si);
    }

    // La carga se cerró: la píldora se recoge en una gota y sube.
    _sale() {
      if (this._quita) { this._quita(); this._quita = null; }
      const estaba = this._estado;
      this._estado = 'oculta';
      this._marca(false);
      if (estaba === 'oculta') return;
      ultimoCierre = performance.now();
      if (estaba !== 'lista' || !this._caja || this._quieto || document.hidden || hayAviso()) return;
      this._pildora.style.visibility = 'hidden';
      if (salidaActiva) salidaActiva();
      salidaActiva = gota('salida', this._caja, this._capaZ, () => { salidaActiva = null; });
    }

    _capa() {
      this._capaZ = (parseInt(getComputedStyle(this._pantalla).zIndex, 10) || 100000) + 1;
      return this._capaZ;
    }

    _abierta() {
      const p = this._pantalla;
      if (!p) return true;
      if (p.classList.contains('hidden')) return false;
      if (p.id === 'overlay' || p.id === 'progressOverlay') return p.classList.contains('show');
      if (p.id === 'loadingOverlay' || p.id === 'exportOverlay') return p.classList.contains('abierto');
      return p.isConnected;
    }

    connectedCallback() {
      if (!this.shadowRoot) {
        const mini = this.hasAttribute('mini');
        this._alto = mini ? 36 : 80;
        this.attachShadow({ mode: 'open' }).innerHTML = `<style>
          :host { display:block; width:${mini ? '150px' : 'min(420px, 86vw)'}; max-width:100%; height:${this._alto}px;
                  margin:${mini ? '0 auto 8px' : '0 auto'}; flex:none; }
          .p { width:100%; height:100%; border-radius:99px; overflow:hidden; background:var(--cs-riel, #fff);
               box-shadow:var(--cs-sombra, 0 14px 34px -18px rgba(15,23,42,.32)); }
          canvas { display:block; width:100%; height:100%; }
          :host([mini]) .p { background:var(--cs-riel-mini, #eceef1); box-shadow:none; }
        </style><div class="p" aria-hidden="true"><canvas></canvas></div>`;
        this._lienzo = this.shadowRoot.querySelector('canvas');
      }
      this._logos = []; this._antes = performance.now(); this._inicio = this._antes;
      this._x = null; this._recorrido = 0;
      this._quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this._pildora = this.shadowRoot.querySelector('.p');
      this._pantalla = this.hasAttribute('mini') ? null : this.closest('.cs-pantalla');
      this._estado = 'oculta';
      if (this._pantalla && window.MutationObserver) {
        this._mira = new MutationObserver(() => { if (this._estado !== 'oculta' && !this._abierta()) this._sale(); });
        this._mira.observe(this._pantalla, { attributes: true, attributeFilter: ['class'] });
      }
      const paso = (ahora) => {
        if (!this.isConnected) return;
        // Oculta (pantalla cerrada): no dibuja; solo vuelve a mirar de vez en cuando.
        const visible = this.checkVisibility
          ? this.checkVisibility({ visibilityProperty: true, opacityProperty: true, checkVisibilityCSS: true, checkOpacity: true })
          : this.getClientRects().length > 0;
        if (!visible || !this._abierta()) {
          if (this._pantalla && !this._quieto) this._pildora.style.visibility = 'hidden';
          if (this._estado !== 'oculta' && !this._abierta()) this._sale();
          this._logos = []; this._x = null; this._inicio = this._antes = performance.now();
          this._espera = setTimeout(() => paso(performance.now()), 100);
          return;
        }
        if (this._estado === 'oculta') this._entra();
        if (this._estado === 'entrada') { this._antes = performance.now(); this._cuadro = requestAnimationFrame(paso); return; }
        this._pintar(ahora);
        if (this._quieto) this._espera = setTimeout(() => paso(performance.now()), 400);
        else this._cuadro = requestAnimationFrame(paso);
      };
      clearTimeout(this._espera); cancelAnimationFrame(this._cuadro);
      this._espera = setTimeout(() => paso(performance.now()), 0);
    }

    disconnectedCallback() {
      clearTimeout(this._espera); cancelAnimationFrame(this._cuadro);
      if (this._mira) this._mira.disconnect();
      if (this._pantalla && this._estado !== 'oculta') this._sale();
    }

    _pintar(ahora) {
      const c = this._lienzo, W = c.clientWidth, H = this._alto;
      if (!W) return;
      const D = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
      const g = c.getContext('2d');
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
      const dt = Math.max(0, Math.min(0.05, (ahora - this._antes) / 1000)); this._antes = ahora;

      const mini = H < 50, k = H / 80, tam = H * 0.68, ini = H / 2, fin = W - H / 2, largo = fin - ini;
      // El avance sale del atributo o del ancho de la barra que ya actualiza cada exportación (de="id").
      let pct = this.getAttribute('avance');
      if (this.hasAttribute('de')) {
        const barra = this.getRootNode().getElementById(this.getAttribute('de'));
        const n = barra ? parseFloat(barra.style.width) : NaN;
        pct = n > 0 ? n : null;
      }
      const conAvance = pct !== null;
      let x;
      if (conAvance) {
        const meta = ini + largo * Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
        x = this._x === null ? meta : this._x + (meta - this._x) * Math.min(1, dt * 8);
      } else if (this._quieto) {
        x = W / 2;
      } else {
        const ciclo = ((ahora - this._inicio) % 3800) / 1900, ida = ciclo < 1, t = ida ? ciclo : ciclo - 1;
        x = ini + largo * (ida ? suave(t) : 1 - suave(t));
      }
      const v = this._x === null ? 0 : x - this._x; this._x = x;

      if (!this._quieto) {
        // En un avance real el logo puede estar quieto: sigue soltando logos para que se note que trabaja.
        this._recorrido += Math.min(Math.abs(v), 40) + (conAvance ? dt * 40 : 0);
        const cada = mini ? 7 : 4;
        while (this._recorrido > cada) {
          this._recorrido -= cada;
          const lado = conAvance ? 1 : Math.sign(v) || 1;
          this._logos.push({
            x: x - v * Math.random() - lado * azar(10, 32) * k, y: azar(12, 68) * k, s: azar(7, 19) * (mini ? 0.55 : 1),
            r: azar(0, 6.28), w: azar(-3, 3), vx: -lado * azar(4, 36) * k, vy: azar(-14, 14) * k, a: azar(0.2, 0.7),
            t: 0, vida: conAvance ? azar(1, 2.4) : azar(0.35, 1.15)
          });
        }
      }
      const img = sello();
      const logo = (px, py, lado, giro, alfa) => {
        g.save(); g.globalAlpha = alfa; g.translate(px, py); g.rotate(giro); g.drawImage(img, -lado / 2, -lado / 2, lado, lado); g.restore();
      };
      this._logos = this._logos.filter((p) => (p.t += dt) < p.vida);
      for (const p of this._logos) {
        const q = p.t / p.vida;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt;
        logo(p.x, p.y, p.s * (1 - q * 0.45), p.r, p.a * (1 - q));
      }
      logo(x, H / 2, tam, ((x - ini) / (largo || 1)) * 6.2832, 1);
    }
  }
  customElements.define('carga-sirevaq', CargaSirevaq);
})();
