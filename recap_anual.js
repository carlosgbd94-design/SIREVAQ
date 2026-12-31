/* «Tu 2026 en SIREVAQ»: historias que salen de la píldora de avisos (tarjeta_aviso.js).
   Aparece sola al perfil UNIDAD hasta el 31 de enero de 2027 y deja de salir cuando la unidad llega al final
   (marca por cuenta, con VistoUsuario de recorrido.js). ?recap=CLUES es la vista previa de una unidad.
   Cuenta de junio a diciembre, que es desde cuando capturan casi todas. */
(function () {
  'use strict';
  const parametro = new URLSearchParams(location.search).get('recap');
  const previa = !!parametro && parametro !== '1';
  const HASTA = new Date(2027, 1, 1), CLAVE = 'recap2026';
  if (!parametro) {
    if (new Date() >= HASTA) return;
    // Equipo marcado para que nada se abra solo (pruebas automáticas o soporte), como en recorrido.js.
    try { if (localStorage.getItem('sirevaq_sin_recorrido') === '1') return; } catch (e) { /* sin almacenamiento */ }
  }

  const ANIO = 2026, DESDE = `${ANIO}-06`, DURA = 4800;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const INICIALES = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const CSS = `
  #recapVelo { position:fixed; inset:0; z-index:12000; display:grid; place-items:center; }
  #recapVelo .recap-caja { outline:none !important; position:relative; box-sizing:border-box; width:min(760px, calc(100vw - 24px)); height:min(430px, calc(100vh - 24px)); display:flex; flex-direction:column; overflow:hidden; border-radius:32px; background:#fff; color:#0f172a; border:1px solid rgba(15,23,42,.1); box-shadow:0 18px 50px rgba(15,23,42,.18); font-family:var(--sq-fuente,Inter,sans-serif); user-select:none; }
  html.dark #recapVelo .recap-caja { background:#0b0e12; color:#f1f5f9; border-color:rgba(255,255,255,.12); }
  #recapVelo [data-sq-petalos] { opacity:.45; }
  #recapVelo .recap-barras { position:relative; display:flex; gap:5px; padding:16px 20px 0; }
  #recapVelo .recap-barras i { flex:1; height:4px; border-radius:999px; background:rgba(100,116,139,.25); overflow:hidden; }
  #recapVelo .recap-barras b { display:block; height:100%; background:#0284c7; transform-origin:left; transform:scaleX(0); }
  #recapVelo .recap-cab { position:relative; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px 0 20px; font-size:12px; font-weight:700; color:#64748b; }
  #recapVelo .recap-escena { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:4px 32px 22px; text-align:center; cursor:pointer; }
  #recapVelo .recap-escena > * { animation:recap-sube .6s cubic-bezier(.2,.8,.3,1) backwards; animation-delay:calc(var(--i, 0) * .22s); }
  #recapVelo h2 { margin:0; font:800 30px/1.15 var(--sq-fuente-titulo,Poppins,sans-serif); color:inherit; }
  #recapVelo p { margin:0; font-size:15px; font-weight:600; line-height:1.45; color:#475569; }
  html.dark #recapVelo p { color:#cbd5e1; }
  #recapVelo .recap-cifra { font:800 84px/1 var(--sq-fuente-titulo,Poppins,sans-serif); color:#0369a1; font-variant-numeric:tabular-nums; }
  html.dark #recapVelo .recap-cifra { color:#7dd3fc; }
  #recapVelo .recap-par { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 64px; }
  #recapVelo p { max-width:520px; }
  #recapVelo .recap-fila { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 6px; }
  #recapVelo .recap-mes { width:40px; height:40px; border-radius:50%; display:grid; place-items:center; font-size:12px; font-weight:800; background:rgba(100,116,139,.14); color:#64748b; animation:recap-salta .5s cubic-bezier(.3,1.5,.5,1) backwards; animation-delay:calc(var(--n) * .18s + .4s); }
  #recapVelo .recap-mes.si { background:#bae6fd; color:#075985; }
  #recapVelo .recap-medalla { display:flex; flex-direction:column; align-items:center; gap:4px; width:74px; font-size:11px; font-weight:700; animation:recap-cae .7s cubic-bezier(.3,1.4,.5,1) backwards; animation-delay:calc(var(--n) * .2s + .3s); }
  #recapVelo .recap-pie { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; }
  @keyframes recap-sube { from { opacity:0; transform:translateY(18px); } }
  @keyframes recap-salta { from { opacity:0; transform:scale(.3); } }
  @keyframes recap-cae { from { opacity:0; transform:translateY(-40px) rotate(-14deg); } }
  #recapVelo.pausa * { animation-play-state:paused !important; }
  @media (prefers-reduced-motion:reduce) { #recapVelo .recap-escena * { animation:none !important; } }
  `;

  let datos = null, nombre = '', deQuien = '', abierto = false;
  const usuarioActual = () => (typeof USER !== 'undefined' ? USER : null);

  // Las capturas semanales se suman; COVID viene separado por marca.
  const sumar = (v) => (v && typeof v === 'object' ? Object.values(v).reduce((t, x) => t + sumar(x), 0) : Number(v) || 0);
  async function dosis(tabla, clues) {
    const { data } = await window.supabase.from(tabla).select('fecha, valores').eq('clues', clues)
      .gte('fecha', `${ANIO}-10-01`).lte('fecha', `${ANIO}-12-31`).order('fecha');
    return (data || []).reduce((t, c) => t + sumar(c.valores), 0);
  }

  async function cargar(clues) {
    const [{ data: unidad }, { data: filas, error }, medallas, influenza, covid] = await Promise.all([
      window.supabase.from('unidades').select('unidad').eq('clues', clues).maybeSingle(),
      window.supabase.rpc('get_year_medal_inputs_rpc', { p_anio: ANIO, p_clues: clues, p_municipio: null }),
      getYearMedals(ANIO, { clues }),
      dosis('influenza_capturas', clues),
      dosis('covid_capturas', clues),
    ]);
    if (error || !filas || !filas.length) return null;
    nombre = unidad?.unidad || clues;
    const meses = filas.filter((f) => f.mes >= DESDE);
    const suma = (campo) => meses.reduce((t, f) => t + (Number(f[campo]) || 0), 0);
    return {
      influenza, covid,
      bio: suma('bio_semanas_ok'),
      cons: suma('cons_semanas_ok'),
      pedidos: INICIALES.map((_, i) => !!meses.find((f) => Number(f.mes.slice(5)) === i + 6)?.pedido_mensual),
      medallas: (medallas || []).filter((m) => m.month >= DESDE),
    };
  }

  const nombreMes = (m) => MESES[Number(m.slice(5)) - 1];

  // Una escena por logro; lo que esté en cero no se muestra (no se señalan faltas).
  function escenas(d) {
    const lista = [`<h2 style="--i:0">¡Gracias,<br>${esc(nombre)}!</h2>
      <p style="--i:2">Así fue tu ${ANIO} en SIREVAQ,<br>de junio a diciembre.</p>`];
    if (d.bio) lista.push(`<p style="--i:0">Reportaste tu existencia de biológicos</p>
      <div class="recap-cifra" style="--i:1" data-cuenta="${d.bio}">0</div>
      <p style="--i:2">${d.bio === 1 ? 'semana' : 'semanas'}. Gracias a eso se supo qué surtir y a tiempo.</p>`);
    if (d.cons) lista.push(`<p style="--i:0">Y tus consumibles</p>
      <div class="recap-cifra" style="--i:1" data-cuenta="${d.cons}">0</div>
      <p style="--i:2">${d.cons === 1 ? 'semana' : 'semanas'} con el dato al día.</p>`);
    const enviados = d.pedidos.filter(Boolean).length;
    if (enviados) lista.push(`<h2 style="--i:0">${enviados} ${enviados === 1 ? 'pedido mensual' : 'pedidos mensuales'}</h2>
      <div class="recap-fila" style="--i:1">${INICIALES.filter((_, i) => d.pedidos[i]).map((m, n) => `<span class="recap-mes si" style="--n:${n}">${m}</span>`).join('')}</div>
      <p style="--i:3">Cada uno ayudó a que no faltaran vacunas.</p>`);
    if (d.influenza || d.covid) {
      const hoy = new Date();
      lista.push(`<p style="--i:0">En esta temporada invernal ya reportaste</p>
        <div class="recap-par" style="--i:1">${[['influenza', 'de influenza'], ['covid', 'contra COVID-19']].filter(([k]) => d[k]).map(([k, texto]) => `<div><div class="recap-cifra" data-cuenta="${d[k]}">0</div><p>dosis ${texto}</p></div>`).join('')}</div>
        <p style="--i:3">Corte al ${Math.min(31, hoy.getFullYear() > ANIO ? 31 : hoy.getDate())} de ${hoy.getFullYear() > ANIO ? 'diciembre' : MESES[hoy.getMonth()]}.</p>`);
    }
    if (d.medallas.length) {
      lista.push(`<h2 style="--i:0">Tus medallas</h2>
        <div class="recap-fila" style="--i:1">${d.medallas.map((m, n) => `<span class="recap-medalla" style="--n:${n}">${window.MedalBadges.svg(m.tier, 60)}${nombreMes(m.month)}</span>`).join('')}</div>`);
      const mejor = d.medallas.reduce((a, b) => (b.score >= a.score ? b : a));
      lista.push(`<p style="--i:0">Tu mejor mes fue</p>
        <div style="--i:1">${window.MedalBadges.svg(mejor.tier, 112)}</div>
        <h2 style="--i:2">${nombreMes(mejor.month).replace(/^./, (c) => c.toUpperCase())}</h2>
        <p style="--i:3">Medalla de ${esc(window.MedalBadges.label(mejor.tier).toLowerCase())}.</p>`);
    }
    lista.push(`<h2 style="--i:0">Gracias por cuidar<br>a tu comunidad</h2>
      <p style="--i:1">Detrás de cada captura hay una persona protegida. Nos vemos en ${ANIO + 1}.</p>
      <p style="--i:2">Jurisdicción Sanitaria 1</p>
      <div class="recap-pie" style="--i:3"><button type="button" class="recap-otra pdb pdb--sec">Ver de nuevo</button><button type="button" class="recap-fin pdb pdb--pri">Cerrar</button></div>`);
    return lista;
  }

  function montar() {
    if (!datos || document.getElementById('recapVelo')) return;
    const lista = escenas(datos);
    const velo = document.createElement('div');
    velo.id = 'recapVelo';
    velo.innerHTML = `<div class="recap-caja" tabindex="-1" role="dialog" aria-modal="true" aria-label="Tu ${ANIO} en SIREVAQ">
      <div data-sq-petalos></div>
      <div class="recap-barras" aria-hidden="true">${lista.map(() => '<i><b></b></i>').join('')}</div>
      <div class="recap-cab"><span>Tu ${ANIO} en SIREVAQ</span><button type="button" class="recap-x pdx" aria-label="Cerrar"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></div>
      <div class="recap-escena" aria-live="polite"></div></div>`;
    document.body.appendChild(velo);
    window.sqPetalos?.();

    const escena = velo.querySelector('.recap-escena');
    const barras = [...velo.querySelectorAll('.recap-barras b')];
    let n = 0, llevado = 0, antes = performance.now(), pausa = false, bajo = 0, cuadro = 0;

    function mostrar(i) {
      n = Math.max(0, Math.min(lista.length - 1, i));
      llevado = 0;
      escena.innerHTML = lista[n];
      barras.forEach((b, k) => { b.style.transform = `scaleX(${k < n ? 1 : 0})`; });
      if (n === lista.length - 1 && !previa) window.VistoUsuario?.una(CLAVE, '1', () => {});
    }

    function tic(t) {
      const dt = Math.min(100, t - antes);
      antes = t;
      if (!pausa) {
        llevado += dt;
        barras[n].style.transform = `scaleX(${Math.min(1, llevado / DURA)})`;
        escena.querySelectorAll('[data-cuenta]').forEach((cifra) => {
          const p = quieto.matches ? 1 : Math.min(1, llevado / 1600);
          cifra.textContent = Math.round(Number(cifra.dataset.cuenta) * (1 - Math.pow(1 - p, 3))).toLocaleString('es-MX');
        });
        if (llevado >= DURA && n < lista.length - 1) mostrar(n + 1);
      }
      cuadro = requestAnimationFrame(tic);
    }

    const cerrar = () => { cancelAnimationFrame(cuadro); document.removeEventListener('keydown', tecla, true); velo.remove(); setTimeout(() => window.dispatchEvent(new Event('sirevaq:recap')), 700); };
    const pausar = (si) => { pausa = si; velo.classList.toggle('pausa', si); };
    function tecla(e) {
      if (e.key === 'Escape') cerrar();
      else if (e.key === 'ArrowRight') mostrar(n + 1);
      else if (e.key === 'ArrowLeft') mostrar(n - 1);
    }
    abierto = true;   // ya abierto: la píldora vuelve a sus avisos de siempre
    velo.cerrar = cerrar;
    document.addEventListener('keydown', tecla, true);
    velo.querySelector('.recap-x').addEventListener('click', cerrar);
    escena.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { bajo = performance.now(); pausar(true); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => escena.addEventListener(ev, (e) => {
      if (!pausa) return;
      pausar(false);
      // Toque corto: adelanta (o regresa en el tercio izquierdo). Mantener presionado solo pausa.
      if (ev === 'pointerup' && performance.now() - bajo < 250) {
        const r = escena.getBoundingClientRect();
        mostrar(e.clientX - r.left < r.width / 3 ? n - 1 : n + 1);
      }
    }));
    escena.addEventListener('click', (e) => {
      if (e.target.closest('.recap-otra')) mostrar(0);
      else if (e.target.closest('.recap-fin')) cerrar();
    });

    mostrar(0);
    cuadro = requestAnimationFrame(tic);
    velo.querySelector('.recap-caja').focus({ preventScroll: true });
  }

  window.RecapAnual = {
    aviso: () => (datos && !abierto && usuarioActual()?.clues === deQuien ? { titulo: `Tu ${ANIO} en SIREVAQ`, detalle: 'Toca para verlo' } : null),
    abrir: montar,
  };

  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));

  async function yaLoVio() {
    const { data } = await window.supabase.auth.getSession();
    return !!data?.session?.user?.user_metadata?.guias?.[CLAVE];
  }

  async function preparar(usuario) {
    if (!previa && String(usuario.rol || '').toUpperCase() !== 'UNIDAD') return;
    const clues = previa ? parametro.toUpperCase() : usuario.clues;
    if (!clues || (!parametro && await yaLoVio())) return;
    datos = await cargar(clues);
    if (!datos) return;
    deQuien = usuario.clues;
    window.dispatchEvent(new Event('sirevaq:recap'));
    // En pantallas angostas la píldora de avisos no existe: se abre directo.
    if (window.matchMedia('(max-width:699.98px)').matches || !document.getElementById('hmIsla')) montar();
  }

  // Espera a que haya sesión y la app haya terminado de cargar.
  const espera = setInterval(() => {
    const usuario = usuarioActual();
    if (!usuario || !window.supabase || (window.sqCubierta && window.sqCubierta())) return;
    clearInterval(espera);
    preparar(usuario).catch((e) => console.warn('Recap anual:', e));
  }, 1000);
})();
