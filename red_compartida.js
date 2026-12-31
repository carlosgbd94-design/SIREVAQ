/*
 * Red compartida de BIOVAC: menos consultas repetidas a la base, sin mostrar datos atrasados tras guardar.
 *
 * - Las comparaciones costosas (paloteo contra Movimiento, cuadre COVID, resúmenes, ediciones) pedidas otra vez
 *   con los mismos datos y la misma sesión se contestan con la respuesta que ya llegó, durante 15 s. Cualquier
 *   guardado de este equipo las olvida, y el servidor sigue validando Enviar/Validar con datos frescos.
 * - Los catálogos que casi no cambian se piden una vez cada 10 min (o al escribir en ellos) y se guardan en la
 *   pestaña (sessionStorage, por usuario): recargar o volver a entrar no los pide otra vez.
 * - Lo demás pasa directo, con el mismo tope de tiempo que la pantalla principal (25 s leer, 90 s el resto).
 *
 * Uso: window.supabase.createClient(url, key, window.SirevaqRed.opciones())
 */
(function () {
  'use strict';
  if (window.SirevaqRed) return;

  var TTL_COMPARACION = 15000;
  var TTL_CATALOGO = 10 * 60000;
  var RPC_COMPARACION = /\/rest\/v1\/rpc\/(sis06p_comparativo|sis06p_resumen_seguimiento|sis06p_ventana_envio|covid_cuadre_marcas|biovac_ultimas_ediciones_jurisdiccionales|biovac_correcciones_pendientes_lote|biovac_correcciones_pendientes)(\?|$)/;
  var RPC_SOLO_LECTURA = /\/rest\/v1\/rpc\/(get_[a-z0-9_]+|hora_servidor|biovac_concentrado_jurisdiccion)(\?|$)/;
  var RPC_SINCRONIZA = /\/rest\/v1\/rpc\/biovac_sincronizar_recibido_unidad(\?|$)/;
  var CATALOGOS = /\/rest\/v1\/(sis_biovac_mapa|biovac_catalogo_biologicos|biovac_bloques_catalogo|sis_variables|sis_variables_mapeo|sis_config|biovac_unidades|requi_unidades)(\?|$)/;

  var PREFIJO = 'sqred:';
  var instancias = [];

  // De quién es la sesión (el «sub» del token). Sin sesión no se guarda nada en la pestaña.
  function usuarioDe(autorizacion) {
    try {
      var p = autorizacion.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(p)).sub || '';
    } catch (e) { return ''; }
  }

  function almacenDeLaPestana() {
    try { return window.sessionStorage; } catch (e) { return null; }
  }

  function borrarGuardados(almacen) {
    try {
      for (var i = almacen.length - 1; i >= 0; i--) {
        var k = almacen.key(i);
        if (k && k.indexOf(PREFIJO) === 0) almacen.removeItem(k);
      }
    } catch (e) { /* sin almacenamiento */ }
  }

  function cabecera(init, nombre) {
    var h = init && init.headers;
    if (!h) return '';
    if (typeof h.get === 'function') return h.get(nombre) || '';
    return h[nombre] || h[nombre.toLowerCase()] || '';
  }

  function crear(opciones) {
    var real = (opciones && opciones.fetch) || function (i, n) { return window.fetch(i, n); };
    var ahora = (opciones && opciones.ahora) || function () { return performance.now(); };
    var almacen = (opciones && opciones.almacen) || almacenDeLaPestana();
    var hora = (opciones && opciones.hora) || function () { return Date.now(); };
    var comparaciones = new Map();
    var catalogos = new Map();

    function conTope(input, init, metodo) {
      var tope = (metodo === 'GET' || metodo === 'HEAD') ? 25000 : 90000;
      var externa = init && init.signal;
      var ctl = new AbortController();
      var t = setTimeout(function () { ctl.abort(); }, tope);
      if (externa) {
        if (externa.aborted) ctl.abort();
        else externa.addEventListener('abort', function () { ctl.abort(); }, { once: true });
      }
      return real(input, Object.assign({}, init, { signal: ctl.signal })).then(
        function (r) { clearTimeout(t); return r; },
        function (e) { clearTimeout(t); throw e; }
      );
    }

    function compartir(mapa, ttl, clave, pedir) {
      var previo = mapa.get(clave);
      if (previo && ahora() - previo.t < ttl) return previo.p.then(function (r) { return r.clone(); });
      var entrada = { t: ahora() };
      var borrar = function () { if (mapa.get(clave) === entrada) mapa.delete(clave); };
      entrada.p = pedir().then(
        function (r) { if (!r.ok) borrar(); return r; },
        function (e) { borrar(); throw e; }
      );
      mapa.set(clave, entrada);
      return entrada.p.then(function (r) { return r.clone(); });
    }

    // Un catálogo: primero lo que ya guardó esta pestaña; si no, la base (y se guarda).
    function delCatalogo(url, init, pedir) {
      var quien = usuarioDe(cabecera(init, 'Authorization'));
      if (!almacen || !quien) return pedir;
      var clave = PREFIJO + [quien, url, cabecera(init, 'Accept'), cabecera(init, 'Prefer'), cabecera(init, 'Range')].join('|');
      return function () {
        try {
          var g = JSON.parse(almacen.getItem(clave));
          if (g && hora() - g.t < TTL_CATALOGO) {
            var h = { 'content-type': g.tipo };
            if (g.rango) h['content-range'] = g.rango;
            return Promise.resolve(new Response(g.cuerpo, { status: 200, headers: h }));
          }
        } catch (e) { /* guardado ilegible: se pide de nuevo */ }
        return pedir().then(function (r) {
          if (!r.ok) return r;
          return r.clone().text().then(function (cuerpo) {
            try {
              almacen.setItem(clave, JSON.stringify({
                t: hora(), cuerpo: cuerpo,
                tipo: r.headers.get('content-type') || 'application/json', rango: r.headers.get('content-range') || ''
              }));
            } catch (e) { /* sin espacio: sigue sin guardarse */ }
            return r;
          });
        });
      };
    }

    function fetchCompartido(input, init) {
      var metodo = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var url = typeof input === 'string' ? input : (input && (input.url || input.href)) || '';
      var pedir = function () { return conTope(input, init, metodo); };
      var compartible = !(init && init.signal);
      // Accept distingue «lista» de «un solo objeto» (maybeSingle): misma URL, distinta respuesta.
      var clave = function (extra) {
        return [url, cabecera(init, 'Authorization'), cabecera(init, 'Accept'), cabecera(init, 'Prefer'), cabecera(init, 'Range'), extra].join('|');
      };

      if (metodo === 'GET') {
        return compartible && CATALOGOS.test(url) ? compartir(catalogos, TTL_CATALOGO, clave(''), delCatalogo(url, init, pedir)) : pedir();
      }
      if (metodo === 'HEAD' || metodo === 'OPTIONS' || url.indexOf('/auth/v1/') >= 0) return pedir();

      if (metodo === 'POST' && RPC_COMPARACION.test(url)) {
        return compartible && typeof (init && init.body) === 'string'
          ? compartir(comparaciones, TTL_COMPARACION, clave(init.body), pedir) : pedir();
      }
      if (metodo === 'POST' && RPC_SOLO_LECTURA.test(url)) return pedir();

      // Sincronizar con Requisiciones se llama al abrir cada Movimiento y casi nunca cambia algo.
      if (metodo === 'POST' && RPC_SINCRONIZA.test(url)) {
        return pedir().then(function (r) {
          if (!r.ok) { comparaciones.clear(); return r; }
          return r.clone().json().then(function (d) {
            var cambio = !d || Object.keys(d).some(function (k) { return Number(d[k]) > 0; });
            if (cambio) comparaciones.clear();
            return r;
          }, function () { comparaciones.clear(); return r; });
        }, function (e) { comparaciones.clear(); throw e; });
      }

      // Todo lo demás es un guardado: lo comparado deja de valer al empezar y al terminar.
      var olvidar = function () {
        comparaciones.clear();
        if (CATALOGOS.test(url)) { catalogos.clear(); if (almacen) borrarGuardados(almacen); }
      };
      olvidar();
      var p = pedir();
      p.then(olvidar, olvidar);
      return p;
    }

    fetchCompartido.olvidar = function () { comparaciones.clear(); };
    instancias.push(fetchCompartido);
    return fetchCompartido;
  }

  var compartida = null;
  window.SirevaqRed = {
    crear: crear,
    // Todos los clientes de una misma página comparten las respuestas.
    opciones: function () {
      if (!compartida) compartida = crear();
      return { global: { fetch: compartida } };
    },
    // Llegó un aviso de que otro equipo cambió algo: volver a preguntar.
    olvidar: function () { instancias.forEach(function (f) { f.olvidar(); }); }
  };
})();
