/* Inicio de sesión con Google (escritorio y móvil).
 *
 * SOLO para cuentas que el administrador ya dio de alta: Google no crea cuentas.
 * La barrera real está en el servidor (registro de usuarios apagado en Supabase y el
 * disparador public.handle_new_user rechaza cuentas que no son de correo; ver
 * supabase/google_login_solo_cuentas_existentes.sql). Aquí solo se inicia el flujo y se
 * explica en español por qué un correo sin cuenta no puede entrar.
 *
 * Botones: #btnGoogleLogin (escritorio) y #btnGoogleLoginMobile (móvil).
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

  async function iniciar(boton) {
    var auth = authClient();
    if (!auth || typeof auth.signInWithOAuth !== 'function') {
      mostrar(boton, 'El inicio con Google no está disponible ahora. Entra con tu correo y contraseña.');
      return;
    }
    mostrar(boton, '');
    boton.disabled = true;
    try {
      var r = await auth.signInWithOAuth({
        provider: 'google',
        options: {
          // Vuelve a la misma pantalla (index.html o mobile.html) del mismo dominio.
          redirectTo: window.location.origin + window.location.pathname,
          // Siempre deja elegir la cuenta: en equipos compartidos no entra con la que haya abierta.
          queryParams: { prompt: 'select_account' }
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
    var err = leerErrorDeRegreso();
    if (err) {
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarPantalla);
  else iniciarPantalla();

  window.LoginGoogle = { iniciar: iniciar, mensajeDeError: mensajeDeError };
})();
