/* SIREVAQ — un solo cuadro de diálogo.
   Reconoce las ventanas de la app (también las creadas después y las de Shadow DOM) y les pone las clases .sq-* que
   define dialogos.css. No cambia qué hace cada botón: el «×», Escape y el clic fuera pulsan el Cancelar de la ventana.
   Un cuadro nuevo debe usar SqDialogo o entrar en VELOS (tests/dialogos.spec.js lo vigila).
   Para preguntas simples: await SqDialogo.confirmar({...}) / .pedir({...}) / .aviso({...}). */
(function () {
  'use strict';
  if (window.SqDialogo) return;

  const VELOS = [
    '.modalOverlay', '.modal-overlay', '.overlay:not(.cs-pantalla)', '.modal-fondo', '.detalle-overlay',
    // los menús de la cabecera del celular brotan de su botón (movil_muestra.js): no son cuadros
    '.dropdown-overlay:not(#profileDropdown, #topNotifDropdown, #archivosDropdown)',
    '.notif-modal-overlay', '.feedback-modal-overlay', '.spm-preview-overlay', '.evd-overlay', '.ayuda-overlay', '.cg-fondo',
    '.conc-fondo', '.lv-overlay', '.ov', '.velo', '.sq-propio',
    '#pinolEntregaModal', '#pinolBatchModal', '#createUserModal', '#premiumDeleteModal', '#csvUploadConfirmOverlay', '#bioConfirmOverlay',
    '#sinPedidoConfirmOverlay', '#aperturaFrascoOverlay', '#aperturaBatchOverlay', '#sinMovimientoSROverlay', '#sinMovimientoConsOverlay',
    '#prefillNoticeOverlay', '#prefillConfirmOverlay', '#apFondo', '#pbFondo', '#pmOverlay', '#pinolRutaOverlay', '#pinolRutaListo', '#pinolRutasOverlay', '#modalDriveQR',
  ].join(',');
  const CAJAS = '.sq-dlg, .modal, .modal-hoja, .modal-caja, .detalle-hoja, .dropdown-card, .gc-card, .notif-modal-card, .feedback-modal-card, .spm-preview-card, .evd-card, .card, .ap-caja, .pb-caja, .pm-card, .pr-box';
  const CABS = '.modalHead, .modalHeader, .modal-cab, .exp-head, .feedback-modal-header, .spm-preview-head, .evd-header, .detalle-cab, .pb-cab, .confirmar-cuerpo, .sq-cab, header';
  const PIES = '.modalFooter, .modal-pie, .exp-foot, .gc-acc, .modal-acciones, .feedback-actions, .spm-preview-foot, .notif-modal-footer, .detalle-pie, .evd-footer, .sq-pie';
  // Solo se cierran con su propio botón: el aviso de rechazo y las ventanas de avance
  const OBLIGATORIOS = '#apFondo, #pdfCompressionOverlay, #uploadProgressOverlay';
  const ICONOS = {
    genericConfirmOverlay: 'help', premiumDeleteModal: 'delete', passwordOverlay: 'lock', forgotOverlay: 'mail', forgotOverlayMobile: 'mail',
    magicLinkOverlay: 'link', pbFondo: 'event_upcoming', apFondo: 'event_busy', calendarioCapHost: 'event', exportOverlay: 'download', createUserModal: 'person_add', uploadFilesOverlay: 'upload_file', modalOverlay: 'help',
  };
  const ICONO_TONO = { info: 'info', aviso: 'warning', peligro: 'delete', ok: 'check_circle' };
  const CANCELAR = /^(cancelar|cerrar|después|despues|regresar|no\b)/i;

  const vistos = new WeakSet();
  const abiertos = [];                    // pila: el último es el que manda el teclado
  let focoFuera = null;

  const $1 = (raiz, sel) => raiz.querySelector(`:scope > ${sel.split(',').map((s) => s.trim()).join(', :scope > ')}`);
  const hijos = (e) => [...e.children].filter((c) => !/^(STYLE|SCRIPT|LINK|DATALIST)$/.test(c.tagName));
  const seVe = (e) => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && e.getClientRects().length > 0; };
  const esIcono = (e) => e.matches('.material-symbols-rounded, .material-symbols-outlined') || (e.children.length === 1 && e.firstElementChild.matches('.material-symbols-rounded, .material-symbols-outlined, svg') && e.textContent.trim() === e.firstElementChild.textContent.trim());
  const esX = (b) => b.matches('.pdx, .js1-modal-close-x, .icon-btn-pure, .btn-icono, .feedback-close-x, .notif-close-btn, [data-sq-x]') ||
    /^(close|×|✕|x)$/i.test((b.textContent || '').trim()) || /^cerrar$/i.test(b.getAttribute('aria-label') || '');
  const esOscuro = () => document.documentElement.classList.contains('dark');
  const clase = (e, c, si = true) => { if (e && e.classList.contains(c) !== si) e.classList.toggle(c, si); };

  function cajaDe(velo) {
    const kids = hijos(velo);
    return kids.find((k) => k.matches(CAJAS)) || kids[0] || null;
  }

  function partes(caja) {
    let cab = $1(caja, CABS) || caja.querySelector(':scope > * > .head');
    let pie = $1(caja, PIES) || caja.querySelector(PIES);
    if (!pie) {   // pie sin clase: el último bloque que solo trae botones
      const u = hijos(caja).filter((k) => !k.matches('.sq-x, [data-sq-x]')).pop();
      const bs = u && u !== hijos(caja)[0] ? [...u.querySelectorAll('button')] : [];
      const sinTexto = (t) => t.replace(/\s+/g, '');
      if (bs.length && !u.querySelector('input, select, textarea, table') && sinTexto(u.textContent) === sinTexto(bs.map((b) => b.textContent).join(''))) pie = u;
    }
    if (!cab) {   // encabezado sin clase: el primer bloque que trae título o «×»
      const p = hijos(caja)[0];
      const titulo = p && (p.querySelector('h1,h2,h3,h4,button') || (p.children.length > 1 && p.querySelector(':scope > * > .material-symbols-rounded')));
      if (titulo && p !== pie && hijos(caja).length > 1 && !p.matches('h1,h2,h3,h4,button,p,label,span') && !p.matches(PIES) && !p.querySelector('input,select,textarea,table')) cab = p;
    }
    return { cab, pie };
  }

  function encabezado(velo, caja, cab) {
    const cont = cab || caja;
    // «×»
    let x = [...caja.querySelectorAll('button')].find((b) => !b.closest('.sq-pie') && esX(b) && (b.parentElement === cont || b.parentElement === caja || b.parentElement.parentElement === cont));
    // título y subtítulo
    let kids = hijos(cont).filter((k) => k !== x && !k.matches('button, .sq-ico'));
    const icono = hijos(cont).find((k) => k !== x && !k.matches('button, .sq-ico') && esIcono(k));
    if (icono) kids = kids.filter((k) => k !== icono);
    let tit = cont.querySelector('.sq-tit') || kids.find((k) => k.matches('h1,h2,h3,h4,.modalTitle,.gc-title,.notif-title,[id$="Title"],[id$="Titulo"]'));
    if (!tit) tit = cont.querySelector('h1,h2,h3,h4,.modalTitle,.gc-title,.notif-title');
    let ceja = null;
    if (cab && !tit && kids.length > 1) {   // bloque suelto: ceja (ícono + texto), título, explicación
      const i = kids[0].querySelector('.material-symbols-rounded') ? 1 : 0;
      tit = kids[i] || null;
    }
    if (tit && tit.parentElement === cont) {
      const i = kids.indexOf(tit);
      ceja = i > 0 && kids[i - 1].querySelector('.material-symbols-rounded') ? kids[i - 1] : null;
      clase(tit, 'sq-tit');
      if (cab) kids.slice(i + 1).forEach((k) => clase(k, 'sq-sub'));
    } else if (tit) {                       // título y explicación envueltos en un div
      clase(tit, 'sq-tit');
      if (tit.parentElement !== caja) hijos(tit.parentElement).filter((k) => k !== tit && k.tagName === 'P').forEach((k) => clase(k, 'sq-sub'));
    }
    if (!tit) { if (x) clase(x, 'sq-x'); return { x }; }
    if (cab) clase(cab, 'sq-cab'); else clase(caja, 'sq-plano');
    // ícono
    let ico = hijos(cont).find((k) => k.classList.contains('sq-ico')) || icono || (cont !== caja && hijos(caja).find((k) => esIcono(k)));
    if (!ico) {
      ico = document.createElement('span');
      ico.dataset.sqIco = '1';
      ico.setAttribute('aria-hidden', 'true');
      ico.innerHTML = '<span class="material-symbols-rounded"></span>';
      cont.prepend(ico);
    } else if (ico.parentElement !== cont) cont.prepend(ico);
    clase(ico, 'sq-ico');
    if (ceja) clase(ceja, 'sq-ceja');
    else if (cab) ceja = cab.querySelector('.sq-ceja');
    // «×»: si la ventana no lo trae, se agrega y pulsa su Cancelar
    if (!x && !velo.matches(OBLIGATORIOS)) {
      x = document.createElement('button');
      x.type = 'button';
      x.dataset.sqX = '1';
      x.tabIndex = -1;                    // repite a Cancelar (y a Escape): no cambia el recorrido con Tab
      x.setAttribute('aria-label', 'Cerrar');
      x.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">close</span>';
      x.addEventListener('click', (ev) => { ev.stopPropagation(); const c = cancelarDe(caja); if (c) c.click(); });
      cont.appendChild(x);
    }
    if (x) { if (x.parentElement !== cont) cont.appendChild(x); clase(x, 'sq-x'); }
    return { x, ico, ceja };
  }

  function cancelarDe(caja) {
    const b = [...caja.querySelectorAll('button')].filter((n) => !n.dataset.sqX);
    return b.find((n) => CANCELAR.test((n.textContent || '').replace(/^\s*(close|arrow_back|edit)\s*/i, '').trim()) || /cancel|btnNo\b/i.test(n.id) || n.matches('.gc-no, [data-sq-no]'));
  }

  function botones(caja, pie) {
    caja.querySelectorAll('#btnForgotSendMobile').forEach((b) => b.classList.add('sq-btn', 'sq-btn--pri'));
    const lista = pie ? [...pie.querySelectorAll('button')] : [];
    lista.forEach((b) => {
      if (/(^|\s)(pdb|sq-btn)(\s|$)/.test(b.className) || b.matches('.pdx, .pdi') || esX(b)) return;
      const t = (b.textContent || '').trim();
      const tono = CANCELAR.test(t) ? 'sec' : /eliminar|borrar|descartar/i.test(t) ? 'pel' : 'pri';
      b.classList.add('sq-btn', `sq-btn--${tono}`);
    });
  }

  function vestir(velo) {
    const h = velo.getRootNode().host;
    if (h && h.classList.contains('pagina')) return;   // «Mi unidad» a página completa no es un cuadro
    if (getComputedStyle(velo).position !== 'fixed' && !velo.matches('.sq-velo')) return;   // p. ej. el diagnóstico a página completa
    const caja = cajaDe(velo);
    if (!caja) return;
    clase(velo, 'sq-velo');
    clase(velo, 'sq-oscuro', esOscuro());
    clase(caja, 'sq-dlg');
    const { cab, pie } = partes(caja);
    if (pie) clase(pie, 'sq-pie');
    const { x, ico, ceja } = encabezado(velo, caja, cab);
    // cuerpo: lo que queda entre encabezado y pie
    if (cab) hijos(caja).forEach((k) => { if (k !== cab && k !== pie && !k.matches('button, .sq-ico, .sq-x')) clase(k, 'sq-cuerpo'); });
    botones(caja, pie);
    const tono = caja.dataset.tono === 'peligro' || velo.matches('.gc-peligro, #premiumDeleteModal, #apFondo') || caja.querySelector('.sq-pie .pdb--pel, .sq-pie .btn-peligro, .sq-pie .sq-btn--pel') ? 'peligro'
      : caja.dataset.tono === 'aviso' || caja.querySelector('input[type=checkbox] + span, #modalInputPalabra') ? 'aviso' : 'info';
    ['aviso', 'peligro', 'ok'].forEach((t) => clase(caja, `sq-${t}`, t === tono));
    if (ico && ico.dataset.sqIco) {
      const nombre = (ceja && ceja.querySelector('.material-symbols-rounded')?.textContent.trim()) || (tono !== 'peligro' && ICONOS[velo.id || velo.getRootNode().host?.id]) || (velo.id === 'apFondo' && ICONOS.apFondo)
        || (tono === 'peligro' && !/elimina|borra|quita|descart/i.test(caja.textContent) ? ICONO_TONO.aviso : ICONO_TONO[tono]);
      const g = ico.firstElementChild;
      if (g.textContent !== nombre) g.textContent = nombre;
    }
    if (x && x.dataset.sqX) {               // sin Cancelar visible (aviso informativo) no hay «×»
      const c = cancelarDe(caja);
      const oculta = !c || c.hidden || getComputedStyle(c).display === 'none';
      if (x.hidden !== oculta) x.hidden = oculta;
    }
  }

  const obligatorio = (velo) => velo.matches(OBLIGATORIOS) || (() => {
    const x = velo.querySelector('.sq-x');
    return !!x && x.hidden;
  })();

  function cerrar(velo) {
    const caja = velo.querySelector(':scope > .sq-dlg');
    if (!caja) return;
    const b = caja.querySelector('.sq-x:not([hidden])') || cancelarDe(caja);
    if (b) b.click();
  }

  function estado(velo) {
    const ahora = velo.isConnected && seVe(velo);
    const i = abiertos.indexOf(velo);
    vestir(velo);                       // se viste aunque esté oculta: así no «cambia de ropa» al aparecer
    if (ahora) {
      if (i < 0 && velo.classList.contains('sq-velo')) { abiertos.push(velo); velo.__sqVuelve = focoFuera; }
    } else if (i >= 0) {
      abiertos.splice(i, 1);
      const v = velo.__sqVuelve;
      // solo si la ventana no devolvió el foco por su cuenta
      if (!abiertos.length && v && v.isConnected && (!document.activeElement || document.activeElement === document.body || velo.contains(document.activeElement))) { try { v.focus({ preventScroll: true }); } catch (e) { /* sin foco */ } }
    }
  }

  const pendientes = new Set();
  let programado = false;
  function revisar(velo) {
    pendientes.add(velo);
    if (programado) return;
    programado = true;
    queueMicrotask(() => {
      programado = false;
      const l = [...pendientes]; pendientes.clear();
      l.forEach((v) => { try { estado(v); } catch (e) { console.warn('[dialogos]', e); } });
    });
  }

  function registrar(velo) {
    if (vistos.has(velo)) return;
    vistos.add(velo);
    new MutationObserver((muts) => {
      // nuestras propias clases no vuelven a disparar la revisión: clase() solo escribe si algo cambia
      if (!muts.length) return;
      if (muts.some((m) => m.target === velo && m.type === 'attributes')) velo.__sqCambios = (velo.__sqCambios || 0) + 1;
      // reescribir una clase sin cambiarla también cuenta como mutación (la marca de las pestañas lo hace en cada
      // cuadro): revisar por eso dejaba la página de celular sin terminar de cargar
      if (muts.every((m) => m.type === 'attributes' && m.oldValue === m.target.getAttribute(m.attributeName))) return;
      revisar(velo);
      // con transition en visibility, al cambiar la clase todavía «no se ve»: se vuelve a mirar al terminar
      clearTimeout(velo.__sqLuego);
      velo.__sqLuego = setTimeout(() => revisar(velo), 360);
    }).observe(velo, { attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'data-tono'], attributeOldValue: true, childList: true, subtree: true });
    revisar(velo);
  }

  function buscar(nodo) {
    if (!nodo || nodo.nodeType !== 1 && nodo.nodeType !== 11) return;
    if (nodo.nodeType === 1 && nodo.matches(VELOS)) registrar(nodo);
    nodo.querySelectorAll(VELOS).forEach(registrar);
  }

  const vigilar = (raiz) => {
    new MutationObserver((muts) => {
      for (const m of muts) {
        m.addedNodes.forEach(buscar);
        m.removedNodes.forEach((n) => { abiertos.slice().forEach((v) => { if (!v.isConnected) estado(v); }); });
      }
    }).observe(raiz, { childList: true, subtree: true });
    buscar(raiz);
  };

  const ESTILO = (document.currentScript && document.currentScript.src.replace(/dialogos\.js/, 'dialogos.css')) || 'dialogos.css';
  const adjuntar = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const raiz = adjuntar.call(this, init);
    if (init && init.mode === 'open') {
      try {
        // el módulo escribe su innerHTML después: la hoja se (re)pone cuando aparece su primera ventana
        const poner = () => {
          if (!raiz.querySelector(VELOS) || raiz.querySelector('link[data-sq-css]')) return;
          const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ESTILO; l.dataset.sqCss = '1';
          l.addEventListener('load', () => raiz.querySelectorAll(VELOS).forEach(revisar));
          raiz.appendChild(l);
        };
        new MutationObserver(poner).observe(raiz, { childList: true, subtree: true });
        vigilar(raiz);
      } catch (e) { /* el sistema nunca debe romper un panel */ }
    }
    return raiz;
  };

  // ── Teclado y clic fuera ──
  function siNadieRespondio(v) {
    const antes = v.__sqCambios || 0;
    setTimeout(() => { if (arriba() === v && (v.__sqCambios || 0) === antes && seVe(v)) cerrar(v); }, 0);
  }
  const arriba = () => abiertos[abiertos.length - 1];
  const activo = () => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a; };
  document.addEventListener('focusin', (e) => {
    const t = e.composedPath()[0];
    if (t && t.closest && !t.closest('.sq-velo')) focoFuera = t;
  }, true);
  window.addEventListener('keydown', (e) => {
    const v = arriba();
    if (!v) return;
    if (e.key === 'Escape') {
      if (obligatorio(v)) return;
      siNadieRespondio(v);
    } else if (e.key === 'Tab' && !e.defaultPrevented) {
      const f = [...v.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])')].filter((n) => n.tabIndex >= 0 && !n.disabled && n.offsetParent !== null);
      if (!f.length) return;
      const a = activo(), i = f.indexOf(a);
      if (i < 0 && !v.contains(a)) { e.preventDefault(); f[0].focus(); }
      else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  window.addEventListener('click', (e) => {
    const v = arriba();
    if (!v || e.composedPath()[0] !== v || obligatorio(v)) return;
    if (v.querySelector('input:not([type=checkbox]):not([type=radio]), textarea, select')) return;   // con datos capturados no se cierra solo
    siNadieRespondio(v);
  }, true);

  // ── Preguntas simples (en lugar de confirm/prompt/alert del navegador) ──
  function abrir({ titulo, mensaje = '', aceptar = 'Aceptar', cancelar = 'Cancelar', tono = 'info', campo = null, sinCancelar = false }) {
    return new Promise((resolve) => {
      const velo = document.createElement('div');
      velo.className = 'sq-propio sq-velo';
      velo.innerHTML = '<div class="sq-dlg" role="alertdialog" aria-modal="true" aria-labelledby="sqTit"><div class="sq-cab"><h3 id="sqTit"></h3></div><div class="sq-cuerpo"><div></div></div><div class="sq-pie"></div></div>';
      const caja = velo.firstElementChild;
      if (tono !== 'info') caja.dataset.tono = tono;
      velo.querySelector('h3').textContent = titulo;
      velo.querySelector('.sq-cuerpo > div').textContent = mensaje;
      const pie = velo.querySelector('.sq-pie');
      let input = null;
      if (campo) {
        input = document.createElement('input');
        input.type = campo.tipo || 'text';
        if (input.type === 'password') input.autocomplete = 'current-password';
        input.value = campo.valor || '';
        input.placeholder = campo.placeholder || '';
        input.setAttribute('aria-label', campo.etiqueta || titulo);
        velo.querySelector('.sq-cuerpo').appendChild(input);
      }
      const boton = (texto, t, fn) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = `sq-btn sq-btn--${t}`; b.textContent = texto;
        b.addEventListener('click', fn);
        pie.appendChild(b);
        return b;
      };
      const fin = (val) => { velo.remove(); estado(velo); resolve(val); };
      const no = sinCancelar ? null : boton(cancelar, 'sec', () => fin(campo ? null : false));
      if (no) no.dataset.sqNo = '1';
      const si = boton(aceptar, tono === 'peligro' ? 'pel' : 'pri', () => fin(campo ? input.value : true));
      if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') si.click(); });
      document.body.appendChild(velo);
      registrar(velo);
      estado(velo);
      const primero = input || (tono === 'peligro' && no) || si;
      primero.focus();
    });
  }

  window.SqDialogo = {
    VELOS,
    confirmar: (o) => abrir({ titulo: '¿Continuar?', ...(typeof o === 'string' ? { mensaje: o } : o) }),
    pedir: (o) => abrir({ titulo: 'Escribe el dato', ...o, campo: { valor: o.valor, placeholder: o.placeholder, etiqueta: o.etiqueta, tipo: o.tipo } }),
    aviso: (o) => abrir({ titulo: 'Aviso', aceptar: 'Entendido', ...(typeof o === 'string' ? { mensaje: o } : o), sinCancelar: true }),
  };

  const iniciar = () => {
    vigilar(document.body);
    new MutationObserver(() => abiertos.forEach(revisar)).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
