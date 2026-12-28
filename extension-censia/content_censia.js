// Corre solo en la pantalla «Captura de dosis aplicadas» de CeNSIA (Influenza).
// Rellena las casillas con lo que dejó SIREVAQ. NUNCA pulsa Guardar.
(function () {
  "use strict";
  var MAX_MS = 12 * 3600 * 1000;

  var host = document.createElement("div");
  host.id = "sirevaq-censia-aviso";
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    '<style>' +
    '.b{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483647;width:min(560px,94vw);box-sizing:border-box;' +
    'background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:14px;padding:16px 18px;' +
    'box-shadow:0 10px 30px rgba(15,23,42,.16);font:400 14px/1.5 Inter,system-ui,Segoe UI,sans-serif;display:flex;gap:14px;align-items:flex-start;' +
    'animation:ent .9s cubic-bezier(.3,.7,.4,1) both,flota 2.2s ease-in-out .9s infinite}' +
    '.b:hover{animation-play-state:running,paused}' +
    '@keyframes flota{0%,100%{translate:0 0}50%{translate:0 -6px}}' +
    '@keyframes ent{0%{opacity:0;transform:translate(-50%,-120px)}35%{opacity:1;transform:translate(-50%,10px)}55%{transform:translate(-50%,-14px)}75%{transform:translate(-50%,5px)}90%{transform:translate(-50%,-2px)}100%{opacity:1;transform:translate(-50%,0)}}' +
    '@media (prefers-reduced-motion:reduce){.b{animation:none}}' +
    '.i{flex:none;width:24px;height:24px;color:#15803d;margin-top:1px}.mal .i{color:#b45309}.i svg{width:24px;height:24px;display:block}' +
    '.c{flex:1;min-width:0}.h{font:600 16px/1.35 system-ui,Segoe UI,sans-serif;margin:0 0 2px}' +
    '.m{height:.82em;width:auto;vertical-align:-.04em}.p .m{height:.74em;vertical-align:-.01em}' +
    '.r{margin:0 0 10px;color:#64748b;font-size:13px}' +
    '.p{margin:0;color:#334155}.p strong{color:#0f172a;font-weight:700}' +
    '.p b{display:inline-block;background:#15803d;color:#fff;font-weight:700;font-size:13px;letter-spacing:.04em;text-transform:uppercase;border-radius:6px;padding:0 8px;line-height:1.6}' +
    'button{flex:none;font:600 13px system-ui,sans-serif;min-height:32px;padding:0 12px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;color:#475569;cursor:pointer}' +
    'button:hover{background:#f8fafc}button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}' +
    '</style><div class="b" role="status" aria-live="polite"><div class="i"></div><div class="c"></div><button type="button">Cerrar</button></div>';
  var box = root.querySelector(".b"), ico = root.querySelector(".i"), cuerpo = root.querySelector(".c");
  // Marca como en la cabecera de SIREVAQ: la palabra oficial
  var MARCA = '<img class="m" alt="SIREVAQ" src="data:image/png;base64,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">';
  var SVG_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>';
  var SVG_AV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>';
  root.querySelector("button").addEventListener("click", function () { host.remove(); });
  // estado: "ok" | "mal" (falta elegir la unidad)
  function aviso(titulo, resumen, pie, estado) {
    ico.innerHTML = estado === "mal" ? SVG_AV : SVG_OK;
    cuerpo.innerHTML = '<p class="h">' + titulo + '</p><p class="r">' + resumen + '</p><p class="p">' + pie + '</p>';
    box.className = "b" + (estado === "mal" ? " mal" : "");
    if (!host.isConnected) document.body.appendChild(host);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function ev(el, t) { el.dispatchEvent(new Event(t, { bubbles: true })); }

  var esperar = function (cond, ms) {
    return new Promise(function (ok) {
      var t0 = Date.now();
      (function paso() {
        if (cond()) return ok(true);
        if (Date.now() - t0 > ms) return ok(false);
        setTimeout(paso, 120);
      })();
    });
  };
  var opciones = function (sel) { return sel ? Array.prototype.filter.call(sel.options, function (o) { return o.value; }) : []; };
  var tiene = function (sel, v) { return opciones(sel).some(function (o) { return o.value === v; }); };

  // Elige la unidad aunque CeNSIA la cargue por pasos (institución -> municipio -> unidades)
  function elegirUnidad(clues) {
    var cl = document.querySelector("[name=s_clues]");
    if (!cl) return Promise.resolve(false);
    var fin = function () { if (tiene(cl, clues)) { cl.value = clues; ev(cl, "change"); return true; } return false; };
    if (fin()) return Promise.resolve(true);
    var inst = document.querySelector("[name=s_institucion]");
    var mun = document.querySelector("[name=s_municipio]");
    var p = Promise.resolve();
    if (inst && !inst.value) {
      var o = opciones(inst);
      if (o.length === 1 || o.some(function (x) { return x.value === "1"; })) {
        inst.value = o.length === 1 ? o[0].value : "1"; ev(inst, "change");
        p = esperar(function () { return opciones(mun).length > 0; }, 4000);
      }
    }
    return p.then(function () {
      if (fin()) return true;
      var munis = opciones(mun);
      // Si no sabemos el municipio, se prueba uno por uno hasta que aparezca la unidad
      return munis.reduce(function (prev, m) {
        return prev.then(function (hallado) {
          if (hallado) return true;
          mun.value = m.value; ev(mun, "change");
          return esperar(function () { return tiene(cl, clues); }, 1500).then(function (ok) { return ok ? fin() : false; });
        });
      }, Promise.resolve(false));
    });
  }

  function rellenar(d) {
    var f = document.querySelector("input[type=date]");
    if (f) { f.value = d.fecha; ev(f, "input"); ev(f, "change"); }
    var n = 0, total = 0, por = { inf: 0, mod: 0, pfz: 0 };
    Object.keys(d.valores).forEach(function (k) {
      var el = document.getElementById(k);
      if (!el || el.disabled) return;
      el.value = d.valores[k]; ev(el, "input"); ev(el, "change");
      n++; total += d.valores[k];
      // COVID-19: el sufijo del id marca la vacuna (CM = Moderna, CP = Pfizer; 2ª dosis termina en 2); lo demás es Influenza
      if (/CM\d?$/.test(k)) por.mod += d.valores[k]; else if (/CP\d?$/.test(k)) por.pfz += d.valores[k]; else por.inf += d.valores[k];
    });
    var fecha = esc(d.fecha.split("-").reverse().join("/"));
    var fm = function (x) { return x.toLocaleString("es-MX"); };
    var partes = [];
    if (por.inf > 0) partes.push("<strong>" + fm(por.inf) + "</strong> de Influenza");
    if (por.mod > 0) partes.push("<strong>" + fm(por.mod) + "</strong> de COVID-19 Moderna");
    if (por.pfz > 0) partes.push("<strong>" + fm(por.pfz) + "</strong> de COVID-19 Pfizer");
    var resumen = "Se copiaron " + n + (n === 1 ? " casilla" : " casillas") + " · " + fm(total) + " dosis · " + fecha +
      (partes.length > 1 ? "<br>" + partes.join(" · ") : "");
    var guardar = "<strong>Verifica y revisa las dosis:</strong> compara cada cifra con tu reporte y confirma que todo esté bien antes de pulsar <b>Guardar</b>. " + MARCA + " nunca guarda por ti.";
    aviso(MARCA + " rellenó tu reporte", resumen, "Eligiendo tu unidad…", "ok");
    elegirUnidad(d.clues).then(function (ok) {
      if (ok) {
        // CeNSIA muestra la unidad como «CLUES - NOMBRE»: se antepone el nombre al CLUES
        var cl = document.querySelector("[name=s_clues]");
        var tx = cl && cl.selectedIndex >= 0 ? cl.options[cl.selectedIndex].text : "";
        var nombre = tx.indexOf(d.clues) === 0 ? tx.slice(d.clues.length).replace(/^[\s\-–]+/, "").trim() : "";
        aviso(MARCA + " rellenó tu reporte", (nombre ? esc(nombre) + " · " : "") + esc(d.clues) + "<br>" + resumen, guardar, "ok");
      } else aviso("Falta elegir tu unidad", resumen, "Elige <b>" + esc(d.clues) + "</b> en «Unidades médicas (CLUES)». Después <strong>verifica y revisa las dosis</strong> y pulsa <b>Guardar</b>.", "mal");
    });
  }

  var ultimoT = 0, enganchado = false;
  var hayFormulario = function () { return !!document.getElementById("BIE01"); };

  // Al guardar en CeNSIA, el paquete se descarta para que no se rellene dos veces
  function enganchar() {
    if (enganchado) return;
    enganchado = true;
    var descartar = function () { setTimeout(function () { chrome.storage.local.remove("pending"); }, 1500); };
    var btn = document.getElementById("enviar_dosis");
    if (btn) btn.addEventListener("click", descartar, true);
    if (document.forms[0]) document.forms[0].addEventListener("submit", descartar, true);
  }

  // Rellena si ya hay formulario y hay un paquete sin usar. Se llama cuando la pantalla termina de cargar,
  // cuando el formulario aparece tarde (CeNSIA lo arma con scripts / tras el inicio de sesión) y cuando
  // SIREVAQ entrega un paquete con CeNSIA ya abierta: así no hace falta recargar con F5.
  function intentar() {
    if (!hayFormulario()) return;
    chrome.storage.local.get("pending", function (r) {
      var d = r && r.pending;
      if (!d || d.v !== 1) return;                         // nada pendiente: no hacemos ruido
      if (Date.now() - d.t > MAX_MS) { chrome.storage.local.remove("pending"); return; }
      if (d.t === ultimoT) return;                         // ese paquete ya se rellenó en esta pantalla
      ultimoT = d.t;
      rellenar(d);
      enganchar();
    });
  }

  if (hayFormulario()) intentar();
  else {
    var obs = new MutationObserver(function () {
      if (!hayFormulario()) return;
      obs.disconnect();
      // un instante para que CeNSIA termine de pintar los selectores antes de tocarlos
      setTimeout(intentar, 400);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 10 * 60 * 1000);
  }
  chrome.storage.onChanged.addListener(function (cambios, area) {
    if (area === "local" && cambios.pending && cambios.pending.newValue) intentar();
  });
})();
