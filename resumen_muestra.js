/* MUESTRA: Resumen de captura y Métricas rediseñados. Misma bandera que la botonera (?dock=1).
   No cambia datos, consultas ni la regla de puntaje: solo reordena lo que main.js ya pintó.
   Resumen: conserva sus filtros por municipio y su leyenda; listas agrupadas por municipio (capturadas a la izquierda y
   faltantes a la derecha, siempre) y el estatus escrito.
   Métricas: una sola línea de totales que filtra y, por unidad, qué le falta en palabras. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const R = '#panelCaptureSummary';
  const M = '#panelHISTORY';
  const css = `
  #rmFiltro { display: none; }
  @media (min-width: 900px) {
    /* ---- Resumen de captura ---- */
    ${R} .src-custom-scroll { height: max(380px, calc(100vh - 250px)) !important; max-height: none !important; }
    ${R} div:has(> .src-custom-scroll) > div:first-child { height: 32px; margin-bottom: 6px !important; }
    ${R} .whatsapp-copy-btn { height: 32px !important; min-height: 0 !important; margin: 0 !important; }
    ${R} .rm-cero .ci-ico { filter: grayscale(1); opacity: .5; }   /* solo el ícono: el texto conserva su contraste */
    /* Listas: un renglón por unidad, con el municipio como encabezado de grupo */
    ${R}.rm-hero table { border-spacing: 0 !important; }
    ${R}.rm-hero thead { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    ${R}.rm-hero tbody tr { box-shadow: none !important; border: 0 !important; background: transparent !important; }
    ${R}.rm-hero tbody td { padding: 7px 10px !important; background: transparent !important; border: 0 !important; border-bottom: 1px solid #eef2f7 !important; border-radius: 0 !important; }
    ${R}.rm-hero tbody td:first-child { width: 112px; }
    ${R}.rm-hero tbody td:first-child > div:first-child:not(:only-child) { display: none; }
    ${R}.rm-hero tbody td:first-child > div:last-child { margin: 0 !important; font-size: 11px !important; }
    ${R}.rm-hero tbody tr.rm-grupo th { position: sticky; top: 0; z-index: 3; text-align: left; padding: 9px 10px 6px; font: 800 13px var(--sq-fuente-titulo,Poppins,sans-serif); color: #0f172a; background: #fff; border-bottom: 2px solid #e2e8f0; }
    ${R}.rm-hero tbody tr.rm-grupo th span { font: 700 12px var(--sq-fuente,Inter,sans-serif); color: #475569; margin-left: 8px; }
    ${R} .rm-estado { display: inline-block; padding: 2px 9px; border-radius: 99px; font-size: 11px; font-weight: 800; white-space: nowrap; margin-left: 6px; }
    ${R} .rm-estado.pend { background: #fef3c7; color: #78350f; }
    ${R} .rm-estado.bien { background: #d1fae5; color: #064e3b; }
    ${R} .rm-estado.ojo { background: #ffe4e6; color: #881337; }
    ${R} .rm-estado.otro { background: #e0f2fe; color: #0c4a6e; }

    /* ---- Métricas ---- */
    ${M}.rm-activo .dashboardKpis { display: none !important; }
    #rmFiltro { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 18px; font-family: var(--sq-fuente,Inter,sans-serif); }
    #rmFiltro .rm-sep { width: 1px; height: 24px; background: #cbd5e1; margin: 0 4px; }
    #rmFiltro button { margin: 0 !important; min-height: 0 !important; width: auto !important; height: 38px !important; display: inline-flex !important; align-items: center; gap: 8px; padding: 0 14px !important; border-radius: 99px !important; border: 1.500px solid transparent !important; background: #f1f5f9 !important; color: #1e293b !important; font: 700 12.500px var(--sq-fuente,Inter,sans-serif) !important; text-transform: none !important; letter-spacing: 0 !important; box-shadow: none !important; cursor: pointer; transform: none !important; transition: background-color .15s ease !important; }
    #rmFiltro button b { font-size: 15px; font-weight: 800; font-variant-numeric: tabular-nums; }
    #rmFiltro button[aria-pressed="true"] { background: #e0f2fe !important; border-color: #7dd3fc !important; color: #0c4a6e !important; }
    #rmFiltro button:focus-visible { outline: 3px solid #0369a1 !important; outline-offset: 2px; }
    #rmFiltro .rm-nada { font-size: 12.500px; font-weight: 700; color: #475569; }
    ${M} .tableWrap { max-height: max(491px, calc(100vh - 200px)) !important; margin-top: 14px !important; }
    ${M} .leaderboard-table thead th { position: sticky; top: 0; z-index: 2; }
    ${M} .leaderboard-table tbody td { padding: 8px 12px !important; }
    ${M} .leaderboard-table tbody tr { content-visibility: auto; contain-intrinsic-size: auto 52px; }
    ${M} .leaderboard-table tbody tr.rm-oculta { display: none !important; }
    ${M} .rm-que { display: flex; align-items: center; gap: 10px; }
    ${M} .rm-chip { flex: none; min-width: 88px; text-align: center; padding: 4px 10px; border-radius: 99px; font-size: 11.500px; font-weight: 800; }
    ${M} .rm-chip.completo { background: #d1fae5; color: #064e3b; }
    ${M} .rm-chip.parcial { background: #fef3c7; color: #78350f; }
    ${M} .rm-chip.sin { background: #ffe4e6; color: #881337; }
    ${M} .rm-detalle { font-size: 12.500px; font-weight: 600; color: #334155; line-height: 1.35; }
    ${M}.rm-empate .rank-badge { background: #e2e8f0 !important; color: #334155 !important; box-shadow: none !important; border-color: transparent !important; }

    html.dark #rmFiltro button[aria-pressed="true"] { background: rgba(125,211,252,.18) !important; border-color: rgba(125,211,252,.5) !important; color: #e0f2fe !important; }
    html.dark #rmFiltro button { background: rgba(255,255,255,.07) !important; color: #e2e8f0 !important; }
    html.dark ${R}.rm-hero tbody td { border-bottom-color: rgba(255,255,255,.08) !important; }
    html.dark ${R}.rm-hero tbody tr.rm-grupo th { background: #0e0e10; color: #f1f5f9; border-bottom-color: rgba(255,255,255,.14); }
    html.dark ${R}.rm-hero tbody tr.rm-grupo th span { color: #cbd5e1; }
    html.dark ${M} .rm-detalle { color: #cbd5e1; }
  }`;

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MUNIS = [['CORREGIDORA', 'Corregidora'], ['HUIMILPAN', 'Huimilpan'], ['MARQUES', 'El Marqués'], ['QUERETARO', 'Querétaro']];
  const bonito = (m) => {
    const n = String(m).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return (MUNIS.find(([k]) => n.includes(k)) || [])[1] || String(m);
  };
  // Escribe solo si cambió: así el observador no se llama a sí mismo sin fin.
  const poner = (nodo, html) => { if (nodo.dataset.rm !== html) { nodo.dataset.rm = html; nodo.innerHTML = html; } };

  /* ───────── Resumen ───────── */
  const ESTADOS = [
    [/sin existencia/i, 'ojo', 'Con ceros'],
    [/editado/i, 'otro', 'Editado'],
    [/sin pedido/i, 'otro', 'Sin pedido'],
    [/sin movimiento/i, 'otro', 'Sin movimiento'],
    [/al d[ií]a/i, 'bien', 'Capturó'],
    [/pendiente/i, 'pend', 'Pendiente'],
  ];

  function agrupar(tbody, esFaltante) {
    if (!tbody || tbody.querySelector('.rm-grupo, .esq-fila')) return;   // el relleno de la carga no se agrupa
    const filas = [...tbody.rows].filter((f) => f.cells.length >= 3);
    if (!filas.length) return;
    filas.forEach((f) => {
      const celda = f.cells[2];
      const marca = celda.querySelector('[data-hint]');
      const estado = marca && ESTADOS.find(([re]) => re.test(marca.getAttribute('data-hint')));
      if (estado && !celda.querySelector('.rm-estado')) marca.insertAdjacentHTML('beforeend', `<span class="rm-estado ${estado[1]}">${estado[2]}</span>`);
    });
    const muniDe = (f) => (f.cells[0].firstElementChild?.textContent || '').trim();
    let actual = null;
    filas.forEach((f) => {
      const muni = muniDe(f);
      if (muni === actual) return;
      actual = muni;
      const n = filas.filter((x) => muniDe(x) === muni).length;
      const cuenta = esFaltante ? (n === 1 ? 'falta 1' : `faltan ${n}`) : (n === 1 ? '1 capturó' : `${n} capturaron`);
      const tr = document.createElement('tr');
      tr.className = 'rm-grupo';
      tr.innerHTML = `<th scope="colgroup" colspan="${f.cells.length}">${esc(bonito(muni))}<span>${cuenta}</span></th>`;
      f.before(tr);
    });
  }

  /* ───────── Métricas ───────── */
  let filtro = 'todas';
  const FILTROS = [['todas', 'Todas'], ['diamante', 'Liga Diamante'], ['riesgo', 'Zona de riesgo'], null, ['completo', 'Completas'], ['parcial', 'Parciales'], ['sin', 'Sin captura']];
  const ETIQUETA = { completo: 'Completo', parcial: 'Parcial', sin: 'Sin captura' };

  // De las barras que pintó main.js (BIO a/b, CONS c/d, INF %, pedido) sale la frase.
  function leer(celda) {
    const t = celda.textContent.replace(/\s+/g, ' ');
    const par = (re) => { const m = re.exec(t); return m ? [Number(m[1]), Number(m[2])] : null; };
    const bio = par(/BIO \((\d+)\/(\d+)\)/);
    const cons = par(/CONS \((\d+)\/(\d+)\)/);
    if (!bio || !cons) return null;
    const inf = /INF \((\d+)%\)/.exec(t);
    const hecho = !!celda.querySelector('[title="Pedido Registrado"]');
    return { bio, cons, inf: inf ? Number(inf[1]) : null, sinPedido: !!celda.querySelector('[title="Falta Pedido"]'), hecho };
  }

  function frase(d) {
    const faltaBio = Math.max(0, d.bio[1] - d.bio[0]);
    const faltaCons = Math.max(0, d.cons[1] - d.cons[0]);
    const partes = [];
    const de = [faltaBio && `${faltaBio} de biológico`, faltaCons && `${faltaCons} de consumibles`].filter(Boolean);
    if (de.length) partes.push(`${faltaBio + faltaCons === 1 ? 'Falta' : 'Faltan'} ${de.join(' y ')}`);
    if (d.sinPedido) partes.push(partes.length ? 'falta el pedido' : 'Falta el pedido');
    if (d.inf != null && d.inf < 100) partes.push(`Influenza al ${d.inf} %`);
    const nada = d.bio[0] === 0 && d.cons[0] === 0 && !d.inf && !d.hecho;
    const estado = !partes.length ? 'completo' : nada ? 'sin' : 'parcial';
    return { estado, texto: partes.join(' · ') || 'Todo capturado' };
  }

  function metricas(panel) {
    const tbody = panel.querySelector('#historyTbody');
    if (!tbody || tbody.querySelector('.esq-fila')) return;   // ni se cuenta como unidades
    const filas = [...tbody.rows].filter((f) => f.cells.length >= 6);
    filas.forEach((f) => {
      const celda = f.cells[5];
      if (celda.querySelector('.rm-que')) return;
      const d = leer(celda);
      if (!d) return;
      const { estado, texto } = frase(d);
      f.dataset.rmEstado = estado;
      celda.style.minWidth = '300px';
      celda.innerHTML = `<div class="rm-que" title="Biológico ${d.bio[0]} de ${d.bio[1]} · Consumibles ${d.cons[0]} de ${d.cons[1]}"><span class="rm-chip ${estado}">${ETIQUETA[estado]}</span><span class="rm-detalle">${esc(texto)}</span></div>`;
    });
    const titulo = panel.querySelector('#metricsDesempenoHeader');
    if (titulo && titulo.textContent !== 'Qué le falta') titulo.textContent = 'Qué le falta';

    // Los primeros cinco empatados: sin colores de 1.º, 2.º y 3.º.
    const primeros = filas.slice(0, 5).map((f) => f.cells[4].textContent.trim());
    panel.classList.toggle('rm-empate', primeros.length > 1 && primeros.every((c) => c === primeros[0]));

    const kpis = panel.querySelector('.dashboardKpis');
    if (!kpis) return;
    let barra = panel.querySelector('#rmFiltro');
    if (!barra) {
      barra = document.createElement('div');
      barra.id = 'rmFiltro';
      barra.setAttribute('role', 'group');
      barra.setAttribute('aria-label', 'Totales; elige uno para filtrar la tabla');
      kpis.before(barra);
      barra.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-f]');
        if (!b) return;
        filtro = b.dataset.f === filtro ? 'todas' : b.dataset.f;
        const id = b.dataset.f;
        metricas(panel);
        barra.querySelector(`button[data-f="${id}"]`)?.focus();
      });
    }
    const cumple = (f, cual) => cual === 'todas' || (cual === 'diamante' || cual === 'riesgo'
      ? !!f.cells[1].querySelector(`.tier-${cual}`)
      : f.dataset.rmEstado === cual);
    let visibles = 0;
    filas.forEach((f) => { const si = cumple(f, filtro); f.classList.toggle('rm-oculta', !si); if (si) visibles++; });
    // Encabezados de municipio sin unidades visibles: se ocultan con ellas.
    [...tbody.rows].filter((f) => f.cells.length === 1 && f.cells[0].colSpan === 6 && filas.length).forEach((g) => {
      let alguna = false;
      for (let n = g.nextElementSibling; n && n.cells.length >= 6; n = n.nextElementSibling) if (!n.classList.contains('rm-oculta')) alguna = true;
      g.classList.toggle('rm-oculta', !alguna);
    });
    poner(barra, FILTROS.map((x) => (x
      ? `<button type="button" data-f="${x[0]}" aria-pressed="${filtro === x[0]}">${x[1]} <b>${filas.filter((f) => cumple(f, x[0])).length}</b></button>`
      : '<span class="rm-sep" aria-hidden="true"></span>')).join('')
      + (filas.length && !visibles ? '<span class="rm-nada" role="status">Ninguna unidad en este grupo</span>' : ''));
    panel.classList.add('rm-activo');
  }

  function iniciar() {
    const estilo = document.createElement('style');
    estilo.textContent = css;
    document.head.appendChild(estilo);

    const resumen = document.getElementById('panelCaptureSummary');
    const historial = document.getElementById('panelHISTORY');
    const escritorio = window.matchMedia('(min-width: 900px)');

    const vigilar = (nodo, tarea) => {
      if (!nodo) return;
      let enCola = false;
      const correr = () => { enCola = false; if (escritorio.matches) tarea(); };
      new MutationObserver(() => { if (!enCola) { enCola = true; requestAnimationFrame(correr); } }).observe(nodo, { childList: true, subtree: true });
      correr();
    };
    vigilar(resumen, () => {
      // Tarjetas en cero: se atenúan para que resalte lo que sí requiere atención.
      resumen.querySelectorAll('.ci-val').forEach((v) => v.parentElement.classList.toggle('rm-cero', v.textContent.trim() === '0'));
      resumen.classList.add('rm-hero');
      agrupar(resumen.querySelector('#capturadasTbody'), false);
      agrupar(resumen.querySelector('#faltantesTbody'), true);
    });
    vigilar(historial, () => metricas(historial));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
