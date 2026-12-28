/* Recuerda el panel abierto: tras recargar (Ctrl+F5) o volver desde otra página (Requisiciones, SINBA-SIS, Zonas…)
   SIREVAQ regresa al mismo panel en lugar de «Seguimiento». Se guarda en sessionStorage (por pestaña del navegador y por
   usuario; cerrar sesión lo borra). Envuelve las funciones de navegación de main.js; los enlaces directos
   (?captura=…, ?zonas=1) mandan sobre lo recordado. */
(function () {
  const CLAVE = 'sirevaq_panel';
  const usuario = () => {
    try { return String((USER && (USER.uid || USER.usuario || USER.clues)) || ''); } catch (e) { return ''; }
  };
  const esUnidad = () => {
    try { return String(USER.rol || '').trim().toUpperCase() === 'UNIDAD'; } catch (e) { return false; }
  };
  const leer = () => {
    try { const d = JSON.parse(sessionStorage.getItem(CLAVE)); return d && d.u === usuario() ? d : null; } catch (e) { return null; }
  };
  const guardar = (cambios) => {
    const u = usuario();
    if (!u) return;
    try { sessionStorage.setItem(CLAVE, JSON.stringify(Object.assign(leer() || { u }, cambios))); } catch (e) { /* sin almacenamiento */ }
  };

  let callado = 0;   // mientras arranca o restaura no se guarda: lo que se activa solo no es elección de la persona
  const envolver = (nombre, anotar) => {
    const original = window[nombre];
    if (typeof original !== 'function') return;
    window[nombre] = function (valor) {
      const r = original.apply(this, arguments);
      if (!callado) anotar(valor);
      return r;
    };
  };
  envolver('activateUnidadTab', (t) => guardar({ unidad: t }));
  envolver('activateCapture', (t) => guardar({ unidad: 'CAPTURE', captura: t }));
  envolver('activateOpsTab', (t) => { if (!esUnidad()) guardar({ ops: t }); });
  envolver('activateAdminSubPanel', (t) => guardar({ admin: t }));

  // El arranque (setLoggedInUI, dos veces al cargar) pinta la pantalla inicial de cada rol; después se vuelve a lo recordado.
  const arranque = window.setLoggedInUI;
  if (typeof arranque !== 'function') return;
  const enlaceDirecto = /[?&](captura|zonas)=/i.test(window.location.search) ? Date.now() + 20000 : 0;

  window.setLoggedInUI = function () {
    const previo = leer();
    callado++;
    try {
      const r = arranque.apply(this, arguments);
      if (previo && Date.now() >= enlaceDirecto) restaurar(previo);
      return r;
    } finally {
      callado--;
    }
  };

  function restaurar(d) {
    try {
      if (esUnidad()) {
        if (d.unidad && d.unidad !== 'CAPTURE') window.activateUnidadTab(d.unidad);
        else if (d.captura) window.activateCapture(d.captura);
      } else if (d.ops) {
        if (d.ops !== 'CAPTURE') window.activateOpsTab(d.ops);
        if (d.admin && /^(SECURITY|ADMIN|PARAMS|JERINGAS|UNIDADES)$/.test(d.ops) && typeof window.activateAdminSubPanel === 'function') window.activateAdminSubPanel(d.admin);
      }
    } catch (e) { console.warn('[recordar_panel] no se pudo restaurar el panel', e); }
  }
})();
