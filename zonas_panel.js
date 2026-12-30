/**
 * zonas_panel.js — Panel "Zonas": qué comunidades y colonias le tocan a cada unidad (microrregionalización 2025, ERO)
 * y cuáles faltan por delimitar en el mapa.
 *
 * Los datos fijos (nombres, habitantes del ERO y si hay borrador del DENUE o punto guía) viven en assets/zonas/resumen.json;
 * lo que cada unidad dibuja o confirma vive en public.zonas_colonias (RLS en supabase/zonas_colonias.sql).
 * El mapa para delimitar es la página zonas.html (con botón para volver a SIREVAQ).
 *
 *   ZonasPanel.init({ getClient, getUser, toast })
 *   ZonasPanel.mount(elemento)     incrustado en una pestaña "Zonas"
 *
 *   UNIDAD / CARAVANAS -> directo a su ficha
 *   MUNICIPAL          -> lista de las unidades de su(s) municipio(s)
 *   JURISDICCIONAL / ADMIN / VISUALIZADOR_JURISDICCIONAL -> todas las unidades (el visualizador solo consulta)
 *
 * Todo vive en Shadow DOM (los resets !important de style.css no deforman los controles).
 */
(function () {
  'use strict';

  const TABLE = 'zonas_colonias';
  const URL_DATOS = 'assets/zonas/resumen.json';
  const PUEDEN_EDITAR = ['ADMIN', 'JURISDICCIONAL', 'MUNICIPAL', 'UNIDAD', 'CARAVANAS'];
  let cfg = null;
  let resumen = null;                                  // { clues: { u, m, mov, c:[[nombre,hab,tipo]], k:[[nombre,estado,cp?]] } }
  let cache = { at: 0, filas: [] };                    // filas de zonas_colonias (sin geometría)

  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => c != null && c !== false && n.append(c));
    return n;
  };
  const user = () => (cfg && cfg.getUser && cfg.getUser()) || {};
  const role = () => String(user().rol || '').trim().toUpperCase();
  const toast = (m, kind) => { if (cfg && cfg.toast) cfg.toast(m, kind); };
  const nf = (n) => Math.round(n).toLocaleString('es-MX');
  const quitar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const normM = (s) => quitar(s).toUpperCase().trim();
  // Comparación exacta (sin acentos ni signos): «Barrio La Cruz» y «La Cruz» son colonias distintas
  const clave = (s) => quitar(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const puedeEditar = () => PUEDEN_EDITAR.includes(role());

  function misMunicipios() {
    const u = user();
    let raw = u.municipios_allowed || u.municipiosAllowed || u.municipio_asignado || u.municipio || '';
    if (typeof raw === 'string') raw = raw.replace(/[\[\]"]/g, '').split(',');
    return (raw || []).map(normM).filter((m) => m && m !== '*');
  }

  // ── Datos ────────────────────────────────────────────────────────────────
  async function cargarResumen() {
    if (resumen) return resumen;
    const r = await fetch(URL_DATOS);
    if (!r.ok) throw new Error('resumen');
    resumen = await r.json();
    return resumen;
  }
  async function cargarFilas(force) {
    if (!force && Date.now() - cache.at < 20000) return cache.filas;
    const db = cfg.getClient();
    const out = []; const paso = 1000;
    for (let desde = 0; ; desde += paso) {
      let q = db.from(TABLE).select('clues,nombre,ero,ok,src').order('clues').order('id').range(desde, desde + paso - 1);
      if (role() === 'UNIDAD' || role() === 'CARAVANAS') q = q.eq('clues', user().clues);
      const { data, error } = await q;
      if (error) throw error;
      out.push(...(data || []));
      if (!data || data.length < paso) break;
    }
    cache = { at: Date.now(), filas: out };
    return out;
  }
  async function unidadesVisibles() {
    const R = await cargarResumen();
    const muns = [...new Set(Object.values(R).map((x) => x.m))];
    const todas = Object.keys(R).sort((a, b) => muns.indexOf(R[a].m) - muns.indexOf(R[b].m) || a.localeCompare(b));
    const r = role();
    if (r === 'UNIDAD' || r === 'CARAVANAS') return todas.filter((c) => c === user().clues);
    if (r === 'MUNICIPAL') {
      const mm = misMunicipios(); let porClues = null;
      try {
        const { data } = await cfg.getClient().from('unidades').select('clues,municipio').in('clues', todas);
        if (data && data.length) porClues = new Map(data.map((x) => [x.clues, normM(x.municipio)]));
      } catch (e) { /* se usa el municipio de los datos */ }
      return todas.filter((c) => { const m = porClues ? porClues.get(c) : normM(R[c].m); return m && mm.some((x) => m === x || m.includes(x) || x.includes(m)); });
    }
    return todas;
  }

  // Estado de cada colonia del ERO de una unidad, cruzando lo fijo (borrador/punto) con lo que ya hay en la base.
  function estadoUnidad(clues, filas) {
    const R = resumen[clues];
    const suyas = filas.filter((f) => f.clues === clues);
    const por = new Map();
    suyas.forEach((f) => por.set(clave(f.ero || f.nombre), f));
    const colonias = R.k.map(([nombre, est, cp]) => {
      const f = por.get(clave(nombre));
      let k, txt;
      if (f) { k = (f.ok || !f.src) ? 'ok' : 'rev'; txt = k === 'ok' ? 'Lista' : 'Revisar borrador'; }
      else if (est === 'b' || est === 'a') { k = 'bor'; txt = est === 'a' ? 'Revisar borrador (nombre aproximado)' : 'Revisar borrador'; }
      else if (est === 'p') { k = 'pin'; txt = 'Por dibujar · punto naranja en el mapa' + (cp ? ' (CP ' + cp + ')' : ''); }
      else { k = 'pend'; txt = 'Por dibujar'; }
      return { nombre, k, txt, enBase: !!f };
    });
    const nombresERO = new Set(R.k.map((x) => clave(x[0])));
    const extra = suyas.filter((f) => !nombresERO.has(clave(f.ero || f.nombre)));
    const cuenta = (...k) => colonias.filter((c) => k.includes(c.k)).length;
    return {
      R, colonias, extra,
      total: colonias.length, listas: cuenta('ok'), porRevisar: cuenta('bor', 'rev'), porDibujar: cuenta('pin', 'pend'),
      comunidades: R.c.filter((x) => x[2] !== 'U').length,
    };
  }

  function csv(clues, filas) {
    const e = estadoUnidad(clues, filas), R = e.R;
    const rows = [['Unidad', 'Tipo', 'Nombre', 'Habitantes (microrregionalización 2025)', 'Estado']];
    R.c.forEach(([n, p, t]) => rows.push([R.u, t === 'U' ? 'Zona urbana' : 'Comunidad' + (t === 'SUBSEDE' || t === 'LAI' ? ' (' + t + ')' : ''), n, p, t === 'U' ? 'Se reparte entre las colonias' : 'Automática (límite de INEGI)']));
    e.colonias.forEach((c) => rows.push([R.u, 'Colonia', c.nombre, '', c.txt]));
    e.extra.forEach((f) => rows.push([R.u, 'Colonia agregada', f.nombre, '', (f.ok || !f.src) ? 'Lista' : 'Revisar borrador']));
    return rows;
  }
  function bajar(nombre, rows) {
    const celda = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const txt = '\ufeff' + rows.map((a) => a.map(celda).join(',')).join('\n');
    const a = el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), download: nombre });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ── Estilos ──────────────────────────────────────────────────────────────
  const CSS = `
    :host{all:initial;display:block;
      --bg:#ffffff;--surface:#f3f5f8;--fg:#0f172a;--muted:#4b5a6e;--line:#e3e8ef;--track:#e3e8ef;
      --brand:#0f172a;--brand-fg:#ffffff;--accent:#0369a1;--ring:#0ea5e9;
      --ok:#047857;--ok-bg:#e8f7f0;--warn:#a15c07;--warn-bg:#fff4dc;--bad:#b42318;--bad-bg:#fdecea;--info:#0369a1;--info-bg:#e6f3fb;
      --tonal:rgba(15,23,42,.07);--tonal-h:rgba(15,23,42,.13);--ease:cubic-bezier(.2,.7,.2,1)}
    :host(.dark){--bg:#000;--surface:#09090b;--fg:#f1f5f9;--muted:#a9b4c3;--line:#27272a;--track:#27272a;
      --brand:#f1f5f9;--brand-fg:#000;--accent:#38bdf8;--ring:#5cc8fb;
      --ok:#4ade9a;--ok-bg:rgba(74,222,154,.12);--warn:#f4b73f;--warn-bg:rgba(244,183,63,.13);--bad:#ff8a80;--bad-bg:rgba(255,138,128,.12);--info:#5cc8fb;--info-bg:rgba(92,200,251,.12);
      --tonal:rgba(255,255,255,.09);--tonal-h:rgba(255,255,255,.16)}
    *{box-sizing:border-box;font-family:var(--sq-fuente,Inter,sans-serif)}
    [hidden]{display:none!important}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    .box{background:var(--bg);color:var(--fg);border-radius:28px;padding:28px;border:1px solid var(--line)}
    h2,h3,p{margin:0}
    h2{font-size:28px;font-weight:800;letter-spacing:-.025em;line-height:1.1;font-family:var(--sq-fuente-titulo,Poppins,sans-serif)}
    h3{font-size:15px;font-weight:800;font-family:var(--sq-fuente-titulo,Poppins,sans-serif)}
    .sub{margin-top:8px;font-size:14px;color:var(--muted);line-height:1.5;font-weight:500;max-width:70ch}
    :is(.btn,.row,.chip,input,select):focus-visible{outline:3px solid var(--ring);outline-offset:2px}
    .cab{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:20px}
    .tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .btn{all:unset;box-sizing:border-box;cursor:pointer;min-height:46px;padding:0 20px;border-radius:999px;font-size:14px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center;transition:transform .15s var(--ease),background .2s,opacity .2s}
    .btn.pri{background:rgba(14,165,233,.2);color:#075985;box-shadow:inset 0 0 0 1px rgba(14,165,233,.4)}
    :host(.dark) .btn.pri{background:rgba(56,189,248,.26);color:#e0f2fe;box-shadow:inset 0 0 0 1px rgba(56,189,248,.5)}
    .btn.sec{background:var(--tonal);color:var(--fg)}
    .btn.sm{min-height:40px;padding:0 16px;font-size:13px}
    .btn svg{width:18px;height:18px}
    @media (hover:hover) and (pointer:fine){.btn:hover{transform:translateY(-2px)}.btn.sec:hover{background:var(--tonal-h)}.btn.pri:hover{filter:brightness(1.08)}}
    .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:20px}
    .tile{background:transparent;border:0;border-left:3px solid var(--line);border-radius:0;padding:2px 0 2px 14px}
    .tile b{display:block;font-size:26px;font-weight:800;font-family:var(--sq-fuente-titulo,Poppins,sans-serif);letter-spacing:-.02em}
    .tile span{font-size:12.5px;color:var(--muted);font-weight:600}
    .bar{height:10px;border-radius:99px;background:var(--track);overflow:hidden;display:flex}
    .bar i{display:block;height:100%}
    .bar .a{background:var(--ok)}
    .guia{border:1px solid var(--line);border-radius:18px;padding:16px 18px;font-size:14px;line-height:1.55;margin:18px 0 6px}
    .guia h4{margin:12px 0 2px;font-size:11.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);font-weight:800}
    .guia h4:first-child{margin-top:0}
    .guia p{margin:0}
    .guia b{font-weight:800}
    .guia ol{margin:6px 0 0;padding-left:20px}
    .filtros{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}
    .filtros input,.filtros select{all:unset;box-sizing:border-box;min-height:44px;padding:0 16px;border-radius:99px;background:var(--surface);border:1px solid var(--line);font-size:14px;color:var(--fg);min-width:200px}
    .filtros select{cursor:pointer}
    .lista{border:1px solid var(--line);border-radius:18px;overflow:hidden}
    .row{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.6fr) minmax(90px,.6fr) minmax(150px,1.3fr);gap:14px;align-items:center;width:100%;padding:12px 16px;border-bottom:1px solid var(--line);cursor:pointer;font-size:14px}
    .row:last-child{border-bottom:0}.row:not(.cab2){border-radius:22px;border-bottom-color:transparent}
    .row.cab2{cursor:default;font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;background:var(--surface)}
    @media (hover:hover) and (pointer:fine){.row:not(.cab2):hover{background:var(--surface)}}
    .row .n b{display:block;font-weight:700}
    .row .n small{color:var(--muted);font-size:12.5px}
    .sec2{margin:22px 0 8px;display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .item{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line);font-size:14px}
    .item:last-child{border-bottom:0}
    .item .t{flex:1;min-width:0;font-weight:600}
    .item .t small{display:block;font-weight:500;color:var(--muted);font-size:12.5px}
    .chip{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;text-align:right}
    .chip::before{content:'';width:15px;height:15px;border-radius:50%;flex:none;box-sizing:border-box;border:2px solid currentColor}
    .chip.ok{color:var(--ok)} .chip.ok::before{background:currentColor;box-shadow:inset 0 0 0 3px var(--bg)}
    .chip.rev,.chip.bor{color:var(--info)} .chip.rev::before,.chip.bor::before{border-style:dashed}
    .chip.pin{color:var(--warn)} .chip.pin::before{background:radial-gradient(currentColor 38%,transparent 42%)}
    .chip.pend{color:var(--warn)}
    .chip.auto{color:var(--muted)} .chip.auto::before{border-color:var(--muted);background:var(--muted);box-shadow:inset 0 0 0 3px var(--bg)}
    .vacio,.err{padding:26px;text-align:center;color:var(--muted);font-size:14px}
    .err{color:var(--bad)}
    .back{margin-bottom:14px}
    @media (max-width:640px){.box{padding:18px;border-radius:22px}h2{font-size:23px}.row{grid-template-columns:1fr;gap:6px}.row.cab2{display:none}}
    @media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}.btn:hover{transform:none!important}}
  `;
  const IC_MAPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4zM9 4v13M15 7v13"/></svg>';
  const IC_DESC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>';
  const IC_ATRAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

  // ── Vista ────────────────────────────────────────────────────────────────
  function crearVista(root) {
    root.innerHTML = '';
    root.append(el('style', { text: CSS }));
    const host = root.host;
    host.setAttribute('data-pd-propio', '');   // controles de diseño propio (pildoras_botones.js)
    const sincTema = () => host.classList.toggle('dark', document.documentElement.classList.contains('dark'));
    sincTema();
    if (!host.__zonasObs) { host.__zonasObs = new MutationObserver(sincTema); host.__zonasObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); }

    const caja = el('section', { class: 'box', 'aria-label': 'Zonas por colonia' });
    const aviso = el('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
    root.append(caja, aviso);
    let visibles = [], filas = [], abierta = null, fTexto = '', fMun = '';

    const abrirMapa = (clues) => { location.href = 'zonas.html' + (clues ? '?u=' + encodeURIComponent(clues) : ''); };
    const cargando = (t) => { caja.innerHTML = ''; caja.append(el('div', { class: 'vacio', role: 'status', text: t || 'Cargando…' })); };
    const falla = (t) => { caja.innerHTML = ''; caja.append(el('div', { class: 'err', role: 'alert', text: t }), el('div', { style: 'text-align:center' }, el('button', { class: 'btn sec', type: 'button', text: 'Reintentar', onclick: () => iniciar(true) }))); };

    function cabecera(titulo, sub, botones) {
      return el('div', { class: 'cab' }, el('div', null, el('h2', { text: titulo }), sub ? el('p', { class: 'sub', text: sub }) : null), el('div', { class: 'tools' }, botones));
    }
    const btn = (txt, ico, clase, fn) => el('button', { class: 'btn ' + (clase || 'sec'), type: 'button', onclick: fn, html: (ico || '') + '<span></span>' }, null);
    function boton(txt, ico, clase, fn) { const b = btn(txt, ico, clase, fn); b.querySelector('span').textContent = txt; return b; }

    function fichaUnidad(clues) {
      abierta = clues;
      const e = estadoUnidad(clues, filas), R = e.R;
      caja.innerHTML = '';
      if (visibles.length > 1) caja.append(el('div', { class: 'back' }, boton('Volver a unidades', IC_ATRAS, 'sec sm sq-volver', () => { abierta = null; lista(); })));
      const editar = puedeEditar();
      caja.append(cabecera(R.u, R.mov ? 'Caravana: recorre estas localidades y colonias según la microrregionalización 2025 de la Jurisdicción I.' : 'Estas son las comunidades y colonias que le tocan a la unidad según la microrregionalización 2025.', [
        boton(editar ? 'Abrir mapa y marcar colonias' : 'Ver en el mapa', IC_MAPA, 'pri', () => abrirMapa(clues)),
        boton('Descargar lista', IC_DESC, 'sec sm', () => bajar(`lo_que_le_toca_${clues}.csv`, csv(clues, filas))),
      ]));
      const pct = e.total ? Math.round(e.listas / e.total * 100) : 100;
      caja.append(el('div', { class: 'tiles' },
        tile(e.comunidades, 'Comunidades (no hay que dibujarlas)'),
        tile(e.total, 'Colonias que le tocan'),
        tile(e.listas, 'Listas'),
        tile(e.porRevisar, 'Con borrador por revisar'),
        tile(e.porDibujar, 'Por dibujar'),
      ));
      if (e.total) {
        caja.append(el('div', { class: 'bar', role: 'img', 'aria-label': `${pct}% de las colonias listas` }, el('i', { class: 'a', style: `width:${e.listas / e.total * 100}%` })));
        caja.append(el('p', { class: 'sub', text: `${e.listas} de ${e.total} colonias listas (${pct} %).` }));
      }
      if (e.total) caja.append(el('div', { class: 'guia', html: '<h4>Qué es esto</h4><p>La Jurisdicción Sanitaria I publicó en 2025 la <b>microrregionalización operativa</b>: la lista oficial de <b>qué comunidades y colonias atiende cada unidad</b>. Esa lista solo trae nombres. Marcar cada colonia en el mapa permite calcular cuántos niños de menos de 1 año, 1 año y 4 años le tocan a la unidad.</p>' + (editar ? '<h4>Qué hay que hacer</h4><p>Pulsa <b>Abrir mapa y marcar colonias</b>. Las comunidades ya vienen listas. Las colonias con <b>borrador</b> solo se revisan y se confirman; las <b>por dibujar</b> se trazan en el mapa. Todo se guarda solo y puedes avanzar poco a poco.</p>' : '') }));

      // comunidades
      const com = R.c.filter((x) => x[2] !== 'U');
      if (com.length) {
        caja.append(el('div', { class: 'sec2' }, el('h3', { text: `${R.mov ? 'Localidades en ruta' : 'Comunidades'} · ${com.length}` })));
        caja.append(el('div', { class: 'lista' }, com.map(([n, p, t]) => el('div', { class: 'item' },
          el('div', { class: 't' }, n, el('small', { text: `${nf(p)} habitantes` + (t === 'SUBSEDE' ? ' · subsede de la caravana' : t === 'LAI' ? ' · área de influencia' : '') })),
          el('span', { class: 'chip auto', text: 'No se dibuja' })))));
      }
      if (e.colonias.length) {
        caja.append(el('div', { class: 'sec2' }, el('h3', { text: `Colonias · ${e.colonias.length}` })));
        caja.append(el('div', { class: 'lista' }, e.colonias.map((c) => el('div', { class: 'item' }, el('div', { class: 't', text: c.nombre }), el('span', { class: 'chip ' + c.k, text: c.txt })))));
      }
      if (e.extra.length) {
        caja.append(el('div', { class: 'sec2' }, el('h3', { text: `Otras colonias que agregó la unidad · ${e.extra.length}` })));
        caja.append(el('div', { class: 'lista' }, e.extra.map((f) => el('div', { class: 'item' }, el('div', { class: 't', text: f.nombre }), el('span', { class: 'chip ' + ((f.ok || !f.src) ? 'ok' : 'rev'), text: (f.ok || !f.src) ? 'Lista' : 'Revisar borrador' })))));
      }
      aviso.textContent = `Ficha de ${R.u}`;
    }
    const tile = (n, t) => el('div', { class: 'tile' }, el('b', { text: nf(n) }), el('span', { text: t }));

    function lista() {
      abierta = null;
      caja.innerHTML = '';
      const est = visibles.map((c) => ({ c, e: estadoUnidad(c, filas) }));
      const sum = (f) => est.reduce((a, x) => a + f(x.e), 0);
      const tot = sum((e) => e.total), listas = sum((e) => e.listas), rev = sum((e) => e.porRevisar), dib = sum((e) => e.porDibujar);
      caja.append(cabecera('Zonas por colonia', 'Qué comunidades y colonias atiende cada unidad de salud (microrregionalización 2025) y cuántas faltan por marcar en el mapa.', [
        puedeEditar() ? boton('Abrir el mapa', IC_MAPA, 'pri', () => abrirMapa(visibles[0])) : boton('Ver el mapa', IC_MAPA, 'pri', () => abrirMapa(visibles[0])),
        boton('Descargar todo', IC_DESC, 'sec sm', () => { const rows = []; visibles.forEach((c, i) => { const r = csv(c, filas); rows.push(...(i ? r.slice(1) : r)); }); bajar('zonas_por_colonia.csv', rows); }),
      ]));
      caja.append(el('div', { class: 'tiles' }, tile(visibles.length, 'Unidades'), tile(tot, 'Colonias que les tocan'), tile(listas, 'Listas'), tile(rev, 'Con borrador por revisar'), tile(dib, 'Por dibujar')));
      const muns = [...new Set(visibles.map((c) => resumen[c].m))];
      const fil = el('div', { class: 'filtros' },
        el('input', { type: 'search', placeholder: 'Buscar unidad…', 'aria-label': 'Buscar unidad', value: fTexto, oninput: (ev) => { fTexto = ev.target.value; pintarFilas(); } }),
        muns.length > 1 ? el('select', { 'aria-label': 'Filtrar por municipio', onchange: (ev) => { fMun = ev.target.value; pintarFilas(); } }, el('option', { value: '', text: 'Todos los municipios' }), muns.map((m) => el('option', { value: m, text: m, selected: m === fMun }))) : null);
      caja.append(fil);
      const cont = el('div', { class: 'lista' });
      caja.append(cont);
      function pintarFilas() {
        cont.innerHTML = '';
        cont.append(el('div', { class: 'row cab2', role: 'presentation' }, el('span', { text: 'Unidad' }), el('span', { text: 'Colonias' }), el('span', { text: 'Avance' })));
        const q = quitar(fTexto).toLowerCase();
        const vis = est.filter(({ c }) => (!q || quitar(resumen[c].u).toLowerCase().includes(q)) && (!fMun || resumen[c].m === fMun));
        vis.forEach(({ c, e }) => {
          const pct = e.total ? Math.round(e.listas / e.total * 100) : 100;
          cont.append(el('button', { class: 'row', type: 'button', onclick: () => fichaUnidad(c), 'aria-label': `${resumen[c].u}: ${e.listas} de ${e.total} colonias listas` },
            el('span', { class: 'n' }, el('b', { text: resumen[c].u }), el('small', { text: resumen[c].m + (e.comunidades ? ` · ${e.comunidades} comunidades` : '') })),
            el('span', { text: e.total ? `${e.listas}/${e.total}` : 'Sin colonias' }),
            el('span', null, el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { class: 'a', style: `width:${e.total ? e.listas / e.total * 100 : 100}%` })),
              el('small', { style: 'color:var(--muted);font-size:12px', text: e.total ? `${pct} % listo` : 'Sin colonias que dibujar' }))));
        });
        if (!vis.length) cont.append(el('div', { class: 'vacio', text: 'No hay unidades con ese filtro.' }));
      }
      pintarFilas();
      aviso.textContent = 'Lista de unidades';
    }

    async function iniciar(force) {
      cargando('Cargando las zonas…');
      try {
        visibles = await unidadesVisibles();
        if (!visibles.length) { caja.innerHTML = ''; caja.append(el('div', { class: 'vacio', text: 'La microrregionalización 2025 no asigna colonias a las unidades de tu perfil.' })); return; }
        filas = await cargarFilas(force);
        if (visibles.length === 1) fichaUnidad(visibles[0]); else if (abierta && visibles.includes(abierta)) fichaUnidad(abierta); else lista();
      } catch (e) { console.warn('zonas', e); falla('No se pudieron cargar las zonas. Revisa tu conexión.'); }
    }
    iniciar(true);
    return { recargar: () => iniciar(true) };
  }

  // ── API pública ──────────────────────────────────────────────────────────
  function init(config) { cfg = config; }
  function mount(host) {
    if (!host) return;
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    if (!root.querySelector('link[data-volver]')) { const lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'volver.css?v=5'; lk.dataset.volver = '1'; root.append(lk); }
    host.style.display = '';
    host.classList.remove('hidden');
    crearVista(root);
  }
  window.ZonasPanel = { init, mount, _estadoUnidad: estadoUnidad, _clave: clave };
})();
