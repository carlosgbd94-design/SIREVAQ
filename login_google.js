/* Inicio de sesión con Google (escritorio y móvil).
 *
 * SOLO para cuentas que el administrador ya dio de alta: Google no crea cuentas.
 * La barrera real está en el servidor (registro de usuarios apagado en Supabase y el
 * disparador public.handle_new_user rechaza cuentas que no son de correo; ver
 * supabase/google_login_solo_cuentas_existentes.sql). Aquí solo se inicia el flujo y se
 * explica en español por qué un correo sin cuenta no puede entrar.
 *
 * Botones: #btnGoogleLogin (escritorio) y #btnGoogleLoginMobile (móvil).
 * Última cuenta: tras entrar con Google se recuerda nombre y correo SOLO en este equipo (localStorage) y el
 * inicio de sesión ofrece «Continuar como…»; «No soy yo» lo borra.
 * Mensaje: #loginGoogleMsg (se crea solo, debajo del botón). */
(function () {
  'use strict';

  var MSG_SIN_CUENTA = 'Ese correo de Google no tiene cuenta en SIREVAQ. Pide a tu jurisdicción o municipio que te den de alta con ese correo y vuelve a intentarlo.';
  var MSG_CANCELADO = 'Cancelaste el inicio de sesión con Google.';
  var MSG_GENERICO = 'No se pudo iniciar sesión con Google. Intenta de nuevo o entra con tu correo y contraseña.';

  function authClient() {
    return window.sirevaqAuth || (window.supabase && window.supabase.auth) || null;
  }

  // Traduce el error que Supabase deja en la URL al volver de Google.
  function mensajeDeError(codigo, descripcion) {
    var t = (String(codigo || '') + ' ' + String(descripcion || '')).toLowerCase();
    if (/access_denied|cancel/.test(t) && !/signup|database|not allowed/.test(t)) return MSG_CANCELADO;
    if (/signup|not allowed|database error|server_error|unexpected_failure|user_not_found|no tiene cuenta/.test(t)) return MSG_SIN_CUENTA;
    return MSG_GENERICO;
  }

  // Lee ?error=... o #error=... y lo limpia de la barra de direcciones.
  function leerErrorDeRegreso() {
    var fuentes = [window.location.search, window.location.hash.replace(/^#/, '')];
    for (var i = 0; i < fuentes.length; i++) {
      var s = fuentes[i].replace(/^\?/, '');
      if (!s || s.indexOf('error') === -1) continue;
      var p;
      try { p = new URLSearchParams(s); } catch (_) { continue; }
      if (!p.get('error') && !p.get('error_code')) continue;
      var res = mensajeDeError(p.get('error_code') || p.get('error'), p.get('error_description'));
      try { history.replaceState(null, '', window.location.pathname); } catch (_) { /* nada */ }
      return res;
    }
    return '';
  }

  function zonaMensaje(boton) {
    var el = document.getElementById('loginGoogleMsg');
    if (el) return el;
    el = document.createElement('p');
    el.id = 'loginGoogleMsg';
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'display:none;margin:10px 4px 0;font-size:12px;font-weight:700;line-height:1.45;color:#b91c1c;text-align:center;';
    boton.insertAdjacentElement('afterend', el);
    return el;
  }

  function mostrar(boton, texto) {
    var el = zonaMensaje(boton);
    el.textContent = texto || '';
    el.style.display = texto ? 'block' : 'none';
  }

  var K_ULTIMA = 'sq_google_ultima';
  var K_PENDIENTE = 'sq_google_pendiente';
  var PLAZO_MS = 10 * 60 * 1000;

  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }
  function poner(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* modo privado */ } }

  // Al volver de Google se guarda con qué cuenta se entró. Solo si se salió desde el botón de Google.
  function recordarAlEntrar(intentos) {
    var p = leer(K_PENDIENTE);
    if (!p || Date.now() - p > PLAZO_MS) return poner(K_PENDIENTE, null);
    var auth = authClient();
    if (!auth || typeof auth.onAuthStateChange !== 'function') {
      // El cliente de Supabase lo crea la app un momento después
      if ((intentos || 0) < 80) setTimeout(function () { recordarAlEntrar((intentos || 0) + 1); }, 250);
      return;
    }
    // Sin llamadas a Supabase aquí dentro: bloquearían la propia sesión
    auth.onAuthStateChange(function (_evento, sesion) {
      var u = sesion && sesion.user;
      if (!u || !u.email || !leer(K_PENDIENTE)) return;
      var proveedores = (u.app_metadata && u.app_metadata.providers) || [];
      if (proveedores.indexOf('google') === -1) return;
      var m = u.user_metadata || {};
      poner(K_ULTIMA, { email: u.email, nombre: String(m.full_name || m.name || '').trim() });
      poner(K_PENDIENTE, null);
    });
  }

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }

  // «Continuar como…» arriba de las otras formas de entrar
  function pintarUltima() {
    var u = leer(K_ULTIMA);
    var google = document.getElementById('btnGoogleLogin') || document.getElementById('btnGoogleLoginMobile');
    if (!u || !u.email || !google || document.getElementById('loginGoogleUltima')) return;
    var movil = google.id === 'btnGoogleLoginMobile';
    var rejilla = google.closest('.lga-grid, .mlg-grid') || google;

    var caja = crear('div', 'lgu');
    caja.id = 'loginGoogleUltima';
    var b = crear('button', (movil ? 'mlg-tile' : 'lga-tile') + ' lgu-boton');
    b.type = 'button';
    b.id = 'btnGoogleUltima';
    b.setAttribute('data-pd', 'fuera');
    var nombre = u.nombre ? u.nombre.split(/\s+/)[0] : u.email;
    var inicial = crear('span', 'lgu-inicial', (u.nombre || u.email).charAt(0).toUpperCase());
    inicial.setAttribute('aria-hidden', 'true');
    var texto = crear('span', 'lgu-texto');
    texto.append(crear('b', '', 'Continuar como ' + nombre), crear('small', '', u.email));
    var marca = google.querySelector('svg');
    b.append(inicial, texto);
    if (marca) b.append(marca.cloneNode(true));
    b.addEventListener('click', function () { iniciar(b, u.email); });

    var otra = crear('button', 'lgu-quitar', 'No soy yo');
    otra.type = 'button';
    otra.setAttribute('data-pd', 'fuera');
    otra.addEventListener('click', function () { poner(K_ULTIMA, null); caja.remove(); });

    caja.append(b, otra);
    rejilla.parentNode.insertBefore(caja, rejilla);

    if (!document.getElementById('lguCss')) {
      var css = crear('style', '', [
        '.lgu{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%}',
        'html body .lgu .lgu-boton,html body #cardLogin #loginAltOptions .lgu .lgu-boton{display:flex;align-items:center;flex:none;width:100%;height:56px!important;justify-content:flex-start;gap:10px;padding:0 16px 0 8px;text-align:left}',
        '.lgu-inicial{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#e0f2fe;color:#075985;font:700 17px var(--sq-fuente-titulo)}',
        '.lgu-texto{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;line-height:1.15}',
        '.lgu-texto b,.lgu-texto small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.lgu-texto b{font-size:13.5px;font-weight:700}.lgu-texto small{font-size:11.5px;font-weight:500;opacity:.75}',
        '.lgu-quitar{background:none;border:0;padding:6px 10px;cursor:pointer;font:600 12px var(--sq-fuente);color:#0369a1}',
        'html.dark .lgu-quitar{color:#7dd3fc}'
      ].join(''));
      css.id = 'lguCss';
      document.head.appendChild(css);
    }
  }

  async function iniciar(boton, correo) {
    var auth = authClient();
    if (!auth || typeof auth.signInWithOAuth !== 'function') {
      mostrar(boton, 'El inicio con Google no está disponible ahora. Entra con tu correo y contraseña.');
      return;
    }
    mostrar(boton, '');
    boton.disabled = true;
    poner(K_PENDIENTE, Date.now());
    try {
      var r = await auth.signInWithOAuth({
        provider: 'google',
        options: {
          // Vuelve a la misma pantalla (index.html o mobile.html) del mismo dominio.
          redirectTo: window.location.origin + window.location.pathname,
          // El botón «Google» siempre deja elegir la cuenta; «Continuar como…» va directo a la recordada.
          queryParams: correo ? { login_hint: correo } : { prompt: 'select_account' }
        }
      });
      if (r && r.error) throw r.error;
      // Si todo va bien, el navegador se va a Google y esta línea ya no se ejecuta.
    } catch (e) {
      console.error('[Google] ', e);
      boton.disabled = false;
      mostrar(boton, MSG_GENERICO);
    }
  }

  function iniciarPantalla() {
    ['btnGoogleLogin', 'btnGoogleLoginMobile'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b || b.dataset.googleListo) return;
      b.dataset.googleListo = '1';
      b.addEventListener('click', function () { iniciar(b); });
    });
    // Entrar de otra forma cancela lo pendiente: no se recordaría la cuenta equivocada
    document.addEventListener('submit', function () { poner(K_PENDIENTE, null); }, true);
    pintarUltima();
    var err = leerErrorDeRegreso();
    if (err) {
      poner(K_PENDIENTE, null);
      var b = document.getElementById('btnGoogleLogin') || document.getElementById('btnGoogleLoginMobile');
      if (b) mostrar(b, err);
    }
  }

  // Pulso del icono biométrico mientras el navegador pide la huella o el rostro (solo al tocarlo).
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('#btnBiometricLoginTrigger');
    if (!t) return;
    t.classList.add('lga-scan');
    setTimeout(function () { t.classList.remove('lga-scan'); }, 1900);
  });

  function arrancar() { iniciarPantalla(); recordarAlEntrar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();

  window.LoginGoogle = { iniciar: iniciar, mensajeDeError: mensajeDeError };
})();
