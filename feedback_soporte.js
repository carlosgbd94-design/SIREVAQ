/* Soporte técnico: aspecto y animación del botón y panel de Feedback, y ventana previa antes de abrir WhatsApp.
   Lo cargan index.html, biovac.html y mobile.html. El formulario y su envío siguen siendo los de cada página. */
(function () {
  'use strict';

  const TELEFONO = '524425507146';
  const RESORTE = 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)';
  const ICONO_MENSAJE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  // La fuente de iconos de la app es un subconjunto: el insecto va como SVG para no depender de ella.
  const ICONO_FALLA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1v-1a3 3 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>';

  // ── Botón y panel (escritorio y SINBA-SIS) ─────────────────────────────────
  const ESTILO = `
    html body button.feedback-fab {
      background: linear-gradient(to top right, #334155, #0f172a); color: #fff;
      border: 2px solid rgba(255,255,255,.2); border-radius: 9999px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,.18), 0 8px 10px -6px rgba(0,0,0,.18);
      transition: transform .15s cubic-bezier(.4,0,.2,1), box-shadow .15s cubic-bezier(.4,0,.2,1);
    }
    /* style.css fuerza relleno y ancho en los botones: sin esto el icono queda en cero */
    html body button.feedback-fab { width: 56px !important; height: 56px !important; min-width: 0 !important; min-height: 0 !important; padding: 0 !important; display: flex; align-items: center; justify-content: center; }
    html body.con-dock button.feedback-fab { width: 48px !important; height: 48px !important; }
    html body button.feedback-fab svg { flex: 0 0 auto; width: 24px; height: 24px; }
    html.dark body button.feedback-fab { background: linear-gradient(to top right, #475569, #1e293b); }
    html body button.feedback-fab:hover { transform: scale(1.05); box-shadow: 0 25px 50px -12px rgba(0,0,0,.35); }
    html body button.feedback-fab:active { transform: scale(.95); }
    html body button.feedback-fab svg { display: block; pointer-events: none; }

    html body #feedbackModal.feedback-modal-overlay {
      align-items: center; justify-content: center; padding: 16px;
      background: rgba(0,0,0,.35); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
    }
    html body #feedbackModal .feedback-modal-card {
      width: 100%; max-width: 512px; max-height: calc(100vh - 32px); display: flex; flex-direction: column;
      border-radius: 24px; overflow: hidden; box-shadow: 0 30px 70px -30px rgba(15,23,42,.55);
      transform: none; transition: none;
    }
    html body #feedbackModal.show .feedback-modal-card { animation: fs-panel .55s cubic-bezier(.2,.9,.25,1.15) both; animation-timing-function: ${RESORTE}; }
    html body #feedbackModal .feedback-form { flex: 1 1 auto; min-height: 0; max-height: none; overflow-y: auto; }
    html body #feedbackModal .feedback-modal-header { gap: 12px; justify-content: flex-start; }
    html body #feedbackModal .feedback-modal-header .feedback-close-x { margin-left: auto !important; }
    .fs-insignia { width: 40px; height: 40px; flex: 0 0 auto; border-radius: 9999px; display: grid; place-items: center; background: rgba(100,116,139,.13); color: var(--md-sys-color-primary, #334155); }
    html.dark .fs-insignia { color: #e2e8f0; }
    @keyframes fs-panel { from { opacity: 0; transform: translate3d(0,18px,0) scale(.95); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) {
      html body button.feedback-fab { transition: none; }
      html body #feedbackModal.show .feedback-modal-card { animation: none; }
    }
  `;

  function vestirFeedback() {
    const boton = document.getElementById('btnFeedbackFAB');
    if (!boton) return;
    const estilo = document.createElement('style');
    estilo.textContent = ESTILO;
    document.head.appendChild(estilo);
    boton.innerHTML = ICONO_MENSAJE;
    colocarBoton(boton);
    boton.title = 'Reportar un problema o enviar una sugerencia';
    boton.setAttribute('aria-label', 'Reportar un problema o enviar una sugerencia');
    const encabezado = document.querySelector('#feedbackModal .feedback-modal-header');
    if (encabezado && !encabezado.querySelector('.fs-insignia')) {
      encabezado.insertAdjacentHTML('afterbegin', '<span class="fs-insignia" aria-hidden="true">' + ICONO_FALLA + '</span>');
    }
  }

  // ── Posición del botón ─────────────────────────────────────────────────────
  // Va en la esquina, a la altura de la barra inferior; solo sube si la barra llega hasta ahí.
  function colocarBoton(boton) {
    const vistas = new Set();
    const medidor = window.ResizeObserver ? new ResizeObserver(() => programar()) : null;
    let pendiente = false;
    const barras = () => [...document.querySelectorAll('#ndBarra, .dock-sis')].filter((b) => {
      if (b.id !== 'ndBarra' && (b.closest('#ndBarra') || getComputedStyle(b).position !== 'fixed')) return false;
      if (medidor && !vistas.has(b)) { vistas.add(b); medidor.observe(b); }
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > window.innerHeight - 60;
    });
    function ajustar() {
      pendiente = false;
      const lista = barras();
      if (!lista.length) { ['bottom', 'right'].forEach((p) => boton.style.removeProperty(p)); return; }
      const lado = boton.offsetWidth || 48;
      const margen = window.innerWidth < 761 ? 12 : 18;
      const izquierda = document.documentElement.clientWidth - margen - lado;
      const estorban = lista.filter((b) => b.getBoundingClientRect().right > izquierda - 10);
      const r = (estorban.length ? estorban : lista)[0].getBoundingClientRect();
      const abajo = estorban.length
        ? Math.max(...estorban.map((b) => window.innerHeight - b.getBoundingClientRect().top)) + 10
        : Math.max(8, window.innerHeight - r.bottom + (r.height - lado) / 2);
      boton.style.setProperty('bottom', `${Math.round(abajo)}px`, 'important');
      boton.style.setProperty('right', `${margen}px`, 'important');
    }
    function programar() {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(ajustar);
    }
    window.addEventListener('resize', programar);
    window.addEventListener('sirevaq:barra', programar);
    document.addEventListener('click', () => setTimeout(programar, 120));
    new MutationObserver(programar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // La barra se arma después de cargar la sesión.
    [0, 600, 2000, 5000].forEach((ms) => setTimeout(programar, ms));
  }

  // ── Ventana previa de WhatsApp ─────────────────────────────────────────────
  // Cada página guarda la sesión en un sitio distinto; aquí solo se lee.
  function perfilActual() {
    /* global USER, estado */
    try { if (typeof USER !== 'undefined' && USER) return USER; } catch (e) { /* sin sesión */ }
    try { if (typeof estado !== 'undefined' && estado.perfil) return estado.perfil; } catch (e) { /* sin sesión */ }
    return window.SIREVAQ_PERFIL || {};
  }

  const valorDe = (id) => String((document.getElementById(id) || {}).value || '').trim();
  const claveNombre = (perfil) => `sirevaq_soporte_nombre:${perfil.usuario || perfil.email || 'anon'}`;

  function datosIniciales() {
    const perfil = perfilActual();
    let recordado = '';
    try { recordado = localStorage.getItem(claveNombre(perfil)) || ''; } catch (e) { /* sin almacenamiento */ }
    const enPantalla = (perfil.rol === 'UNIDAD' ? valorDe('selUsuario') : '') || valorDe('nombreSR');
    return { nombre: recordado || enPantalla || String(perfil.nombre || '').trim(), centro: String(perfil.unidad || '').trim() };
  }

  function saludo(fecha) {
    const h = (fecha || new Date()).getHours();
    return h < 12 ? 'buenos días' : h < 19 ? 'buenas tardes' : 'buenas noches';
  }

  function armarMensaje({ nombre, centro, detalle }, fecha) {
    const lineas = [
      `Hola Carlos, ${saludo(fecha)}.`,
      'Solicito apoyo con la plataforma *SIREVAQ*.',
      '',
      `*Solicita:* ${nombre.trim()}`,
      `*Centro de salud:* ${centro.trim()}`
    ];
    if (detalle && detalle.trim()) lineas.push('', '*Necesito ayuda con:*', detalle.trim());
    lineas.push('', 'Quedo al pendiente, gracias.');
    return lineas.join('\n');
  }

  const PLANTILLA = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; font-family: var(--sq-fuente,Inter,sans-serif); }
      .velo { position: fixed; inset: 0; display: grid; place-items: center; padding: 16px; background: rgba(0,0,0,.4); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); animation: entra .3s ease both; }
      .caja { width: 100%; max-width: 440px; max-height: calc(100vh - 32px); overflow-y: auto; background: var(--fondo); color: var(--texto); border-radius: 24px; box-shadow: 0 30px 70px -30px rgba(15,23,42,.6); animation: sube .55s cubic-bezier(.2,.9,.25,1.15) both; animation-timing-function: ${RESORTE}; --fondo: #fff; --texto: #0f172a; --suave: #64748b; --linea: #e2e8f0; --campo: #f8fafc; }
      :host(.oscuro) .caja { --fondo: #0b0b0d; --texto: #f1f5f9; --suave: #94a3b8; --linea: #26272b; --campo: #141518; border: 1px solid #26272b; }
      header { padding: 20px 24px 14px; border-bottom: 1px solid var(--linea); }
      h2 { margin: 0; font: 800 17px var(--sq-fuente-titulo,Poppins,sans-serif); }
      header p { margin: 3px 0 0; font-size: 12px; color: var(--suave); }
      form { display: grid; gap: 14px; padding: 18px 24px 22px; }
      label { display: grid; gap: 6px; font-size: 10.5px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--suave); }
      input, textarea { width: 100%; font-size: 14px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--texto); background: var(--campo); border: 1px solid var(--linea); border-radius: 14px; padding: 11px 14px; outline: none; }
      textarea { resize: vertical; min-height: 64px; font-weight: 500; }
      input:focus-visible, textarea:focus-visible { border-color: #0ea5e9; box-shadow: 0 0 0 3px rgba(14,165,233,.18); }
      .rotulo { margin: 2px 0 -8px; font-size: 10.5px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--suave); }
      .globo { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; line-height: 1.5; color: #0b2e1a; background: #dcf8c6; border-radius: 16px 16px 4px 16px; padding: 12px 14px; margin-left: 24px; }
      :host(.oscuro) .globo { color: #e7ffdb; background: #054a3a; }
      .pie { display: flex; justify-content: flex-end; gap: 10px; }
      button { border: 0; border-radius: 14px; padding: 11px 18px; font-size: 13px; font-weight: 800; cursor: pointer; transition: transform .15s ease, filter .15s ease; }
      button:active { transform: scale(.96); }
      button:focus-visible { outline: 2px solid #0ea5e9; outline-offset: 2px; }
      .cancelar { background: transparent; color: var(--suave); }
      .abrir { background: #0f7a43; color: #fff; }
      .abrir:hover:not(:disabled) { filter: brightness(1.1); }
      .abrir:disabled { opacity: .45; cursor: default; }
      @keyframes entra { from { opacity: 0; } }
      @keyframes sube { from { opacity: 0; transform: translate3d(0,18px,0) scale(.95); } }
      @media (prefers-reduced-motion: reduce) { .velo, .caja { animation: none; } button { transition: none; } }
    </style>
    <div class="velo">
      <div class="caja" role="dialog" aria-modal="true" aria-labelledby="titulo">
        <header>
          <h2 id="titulo">Soporte por WhatsApp</h2>
          <p>Revisa tu mensaje antes de enviarlo.</p>
        </header>
        <form novalidate>
          <label>Quién solicita la atención<input name="nombre" autocomplete="name" placeholder="Tu nombre completo" required></label>
          <label>Centro de salud<input name="centro" placeholder="Nombre del centro de salud" required></label>
          <label>¿En qué te ayudamos? (opcional)<textarea name="detalle" placeholder="Ej. No me deja enviar el SINBA-SIS"></textarea></label>
          <p class="rotulo">Así se verá</p>
          <div class="globo" aria-live="polite"></div>
          <div class="pie">
            <button type="button" class="cancelar">Cancelar</button>
            <button type="submit" class="abrir">Abrir WhatsApp</button>
          </div>
        </form>
      </div>
    </div>`;

  let abierta = null;

  function cerrarVentana() {
    if (!abierta) return;
    const { host, regreso } = abierta;
    abierta = null;
    host.remove();
    if (regreso && regreso.focus) regreso.focus();
  }

  function abrirVentana(regreso) {
    if (abierta) return;
    const host = document.createElement('div');
    host.id = 'soporteWhatsApp';
    host.style.cssText = 'position:fixed; inset:0; z-index:100001;';
    if (document.documentElement.classList.contains('dark')) host.classList.add('oscuro');
    host.setAttribute('data-pd-propio', '');   // sus campos y botones son de diseño propio (pildoras_botones.js)
    const raiz = host.attachShadow({ mode: 'open' });
    raiz.innerHTML = PLANTILLA;
    document.body.appendChild(host);
    abierta = { host, regreso };

    const forma = raiz.querySelector('form');
    const { nombre, centro, detalle } = forma.elements;
    const globo = raiz.querySelector('.globo');
    const abrir = raiz.querySelector('.abrir');
    const iniciales = datosIniciales();
    nombre.value = iniciales.nombre;
    centro.value = iniciales.centro;
    detalle.value = valorDe('feedbackMessage');

    const datos = () => ({ nombre: nombre.value, centro: centro.value, detalle: detalle.value });
    const refrescar = () => {
      // Igual que lo pintará WhatsApp: *así* va en negritas.
      globo.textContent = '';
      armarMensaje(datos()).split(/\*([^*\n]+)\*/).forEach((trozo, i) => {
        const nodo = i % 2 ? document.createElement('b') : document.createTextNode(trozo);
        if (i % 2) nodo.textContent = trozo;
        globo.appendChild(nodo);
      });
      abrir.disabled = !nombre.value.trim() || !centro.value.trim();
    };
    forma.addEventListener('input', refrescar);
    refrescar();

    forma.addEventListener('submit', (e) => {
      e.preventDefault();
      if (abrir.disabled) return;
      try { localStorage.setItem(claveNombre(perfilActual()), nombre.value.trim()); } catch (err) { /* sin almacenamiento */ }
      window.open(`https://wa.me/${TELEFONO}?text=${encodeURIComponent(armarMensaje(datos()))}`, '_blank', 'noopener');
      cerrarVentana();
      const cancelar = document.getElementById('btnCancelFeedback');
      if (cancelar) cancelar.click();
    });
    raiz.querySelector('.cancelar').addEventListener('click', cerrarVentana);
    raiz.querySelector('.velo').addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrarVentana(); });
    // Las teclas y clics de esta ventana no deben llegar al panel de Feedback que está detrás.
    host.addEventListener('click', (e) => e.stopPropagation());
    host.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') cerrarVentana();
      if (e.key === 'Tab') {
        const foco = [...raiz.querySelectorAll('input, textarea, button:not(:disabled)')];
        const i = foco.indexOf(raiz.activeElement);
        const siguiente = e.shiftKey ? i - 1 : i + 1;
        if (siguiente < 0 || siguiente >= foco.length) { e.preventDefault(); foco[(siguiente + foco.length) % foco.length].focus(); }
      }
    });
    (nombre.value ? detalle : nombre).focus();
  }

  document.addEventListener('click', (e) => {
    const enlace = e.target.closest && e.target.closest(`a[href^="https://wa.me/${TELEFONO}"]`);
    if (!enlace) return;
    e.preventDefault();
    abrirVentana(enlace);
  }, true);

  window.SoporteWhatsApp = { armarMensaje, abrir: abrirVentana };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vestirFeedback);
  else vestirFeedback();
})();
