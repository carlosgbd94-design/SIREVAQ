/*
 * La hora de SIREVAQ es la del servidor, no la de la computadora.
 *
 * Los bloqueos de captura, las semanas, los cortes de mes y las fechas que se guardan salen de `new Date()` en cientos
 * de lugares. En vez de corregir cada uno, este archivo (el PRIMERO que carga cada página) le pide la hora a la base
 * (RPC hora_servidor) y, si el reloj del equipo está desviado, corrige `Date` para toda la página.
 *
 * - La diferencia se guarda en el equipo: la siguiente carga (o sin internet) ya arranca corregida.
 * - Si al llegar la respuesta resulta que la página arrancó con OTRO DÍA, se recarga una vez para que todo se
 *   calcule de nuevo.
 * - Si alguien mueve el reloj con la página abierta, se nota y se vuelve a preguntar.
 * - En las pruebas automáticas no actúa (ellas fijan su propio reloj), salvo window.__SIREVAQ_RELOJ_PRUEBA.
 */
(function () {
  'use strict';
  if (window.SirevaqReloj) return;
  if (navigator.webdriver && !window.__SIREVAQ_RELOJ_PRUEBA) return;

  var URL_RPC = 'https://utclfqjietlxzlorxhrs.supabase.co/rest/v1/rpc/hora_servidor';
  var KEY = 'sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH';
  var CLAVE = 'sirevaq_desfase_reloj';
  var TOLERANCIA = 60 * 1000;   // menos de un minuto no se toca
  var Real = window.Date;
  var desfase = 0;
  try {
    var guardado = Number(localStorage.getItem(CLAVE));
    if (isFinite(guardado)) desfase = guardado;
  } catch (e) { /* sin almacenamiento */ }

  function Fecha() {
    if (!new.target) return new Real(Real.now() + desfase).toString();
    return Reflect.construct(Real, arguments.length ? arguments : [Real.now() + desfase], new.target);
  }
  Fecha.prototype = Real.prototype;
  Object.setPrototypeOf(Fecha, Real);
  Fecha.now = function () { return Real.now() + desfase; };
  Fecha.parse = Real.parse;
  Fecha.UTC = Real.UTC;
  window.Date = Fecha;

  var dia = function (ms) { var d = new Real(ms); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
  var enCurso = false, verificado = false;

  function sincronizar() {
    if (enCurso || navigator.onLine === false) return Promise.resolve(desfase);
    enCurso = true;
    var t0 = Real.now(), p0 = performance.now();
    return fetch(URL_RPC, {
      method: 'POST', cache: 'no-store',
      headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}'
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (servidor) {
      var ida = performance.now() - p0;
      servidor = Number(servidor);
      if (!(servidor > 1.6e12) || ida > 30000) return desfase;
      var nuevo = Math.round(servidor - (t0 + ida / 2));
      if (Math.abs(nuevo) < TOLERANCIA) nuevo = 0;
      var antes = desfase;
      desfase = nuevo;
      verificado = true;
      try { localStorage.setItem(CLAVE, String(nuevo)); } catch (e) { /* sin almacenamiento */ }
      var real = Real.now();
      if (dia(real + antes) !== dia(real + nuevo)) {
        try {
          var ultima = Number(sessionStorage.getItem(CLAVE + '_recarga')) || 0;
          if (Math.abs(real + nuevo - ultima) > 60000) {
            sessionStorage.setItem(CLAVE + '_recarga', String(real + nuevo));
            location.reload();
          }
        } catch (e) { /* sin sessionStorage no se recarga, para no ciclar */ }
      }
      return desfase;
    }).catch(function () { return desfase; }).finally(function () { enCurso = false; });
  }

  // El reloj de pared y el monotónico deben avanzar igual; si se separan, alguien cambió la hora del equipo.
  var marcaReal = Real.now(), marcaMono = performance.now();
  function vigilar() {
    var salto = (Real.now() - marcaReal) - (performance.now() - marcaMono);
    if (Math.abs(salto) > TOLERANCIA || !verificado) {
      marcaReal = Real.now(); marcaMono = performance.now();
      sincronizar();
    }
  }
  setInterval(vigilar, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) vigilar(); });
  window.addEventListener('online', sincronizar);

  window.SirevaqReloj = {
    sincronizar: sincronizar,
    desfase: function () { return desfase; },
    verificado: function () { return verificado; }
  };
  sincronizar();
})();
