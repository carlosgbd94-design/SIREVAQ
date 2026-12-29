/**
 * red_frio.js — Panel de captura del "Diagnóstico de la red de frío".
 *
 * Refrigeradores, congeladores, vehículos refrigerados, termos y termómetros, y dataloggers, con los
 * mismos datos del formato oficial CeNSIA (ver red_frio_campos.js). La información de junio-2026 ya viene
 * precargada: la unidad solo revisa, corrige, completa y ENVÍA su revisión. Quién ve y edita qué lo decide la
 * base (RLS de public.red_frio_equipos y public.red_frio_envios); aquí solo se ajusta la pantalla:
 *   UNIDAD         -> directo a su ficha; exporta su unidad; envía su revisión
 *   MUNICIPAL      -> unidades de su(s) municipio(s) (puede capturar y editar) + «Seguimiento de envíos»; exporta su municipio
 *   JURISDICCIONAL / ADMIN -> toda la jurisdicción (más las oficinas de la Jurisdicción) + seguimiento; exporta todo
 *   VISUALIZADOR_JURISDICCIONAL -> igual, solo lectura
 *   CARAVANAS      -> solo la ficha de termos y termómetros de las oficinas de la Jurisdicción
 *
 *   RedFrio.init({ getClient, getUser, toast })
 *   RedFrio.mount(elemento)   incrustado en un panel (pestaña "Red de frío")
 *   RedFrio.openModal()       ventana emergente
 *
 * Lenguaje visual: el de SIREVAQ/One UI (listas agrupadas, filas con etiqueta a la izquierda y control a la
 * derecha, barra flotante de vidrio como la del SINBA-SIS). Accesible: etiquetas visibles, controles de 46 px,
 * foco visible, teclado completo, avisos para lector de pantalla, nada depende solo del color y las animaciones
 * se apagan con «reducir movimiento». Todo vive en Shadow DOM.
 */
(function () {
  'use strict';

  const C = window.RedFrioCampos;
  const X = window.RedFrioExport;
  const TABLE = 'red_frio_equipos';
  const TABLE_ENVIOS = 'red_frio_envios';
  // Los hospitales manejan su propio presupuesto: no entran en el diagnóstico de la red de frío (HENM y NHGQ)
  const HOSPITALES = ['QTSSA001740', 'QTSSA002901'];
  const esHospital = (clues) => HOSPITALES.includes(String(clues || '').trim().toUpperCase());
  const OFICINAS = { clues: 'QTSSA012154', nombre: 'OFICINAS DE LA JURISDICCIÓN', municipio: 'QUERETARO', almacen: true };
  const EDIT_ROLES = ['ADMIN', 'JURISDICCIONAL', 'MUNICIPAL', 'UNIDAD', 'CARAVANAS'];
  const VER_TODO = ['ADMIN', 'JURISDICCIONAL', 'VISUALIZADOR_JURISDICCIONAL'];

  let cfg = null;
  let cache = { at: 0, unidades: [], equipos: [], envios: {} };

  // ── Utilidades ────────────────────────────────────────────────────────────
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'value') n.value = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => c != null && c !== false && n.append(c));
    return n;
  };
  const user = () => (cfg && cfg.getUser && cfg.getUser()) || {};
  const role = () => String(user().rol || '').trim().toUpperCase();
  const toast = (m, kind) => { if (cfg && cfg.toast) cfg.toast(m, kind); };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'n' + Date.now() + Math.random().toString(16).slice(2);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const lleno = (v) => v != null && String(v).trim() !== '';

  function misMunicipios() {
    const u = user();
    let raw = u.municipios_allowed || u.municipiosAllowed || u.municipio || '';
    if (typeof raw === 'string') raw = raw.replace(/[\[\]"]/g, '').split(',');
    return (raw || []).map((m) => norm(m)).filter((m) => m && m !== '*');
  }
  const puedeEditar = (clues) => {
    const r = role();
    if (r === 'ADMIN' || r === 'JURISDICCIONAL') return true;
    if (r === 'MUNICIPAL') return cache.unidades.some((u) => u.clues === clues && !u.almacen);
    if (r === 'UNIDAD' || r === 'CARAVANAS') return norm(user().clues) === norm(clues);
    return false;
  };

  // ¿Este dato es obligatorio ahora mismo / está vacío? (misma regla que C.avance)
  const esObligatorio = (c, d) => c.t !== 'calc' && !c.oculto && (c.req ? c.req(d) : !c.opt);
  const estaVacio = (c, d) => !lleno(d[c.k]) && !(c.k === 'fecha_adq' && d.fecha_desc === 'SI');

  // Fechas: DD-MMM-AA (09-SEP-24). Se guardan como fecha ISO.
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const dos = (n) => String(n).padStart(2, '0');
  const fmtDMA = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${MESES[+m[2] - 1] || '???'}-${m[1].slice(2)}` : ''; };
  const fmtFechaHora = (ts) => { const d = new Date(ts); return isNaN(d) ? '' : `${dos(d.getDate())}-${MESES[d.getMonth()]}-${String(d.getFullYear()).slice(2)} ${dos(d.getHours())}:${dos(d.getMinutes())}`; };
  function leerFecha(t) {
    const s = norm(t).replace(/\./g, '');
    if (!s) return { vacio: true };
    const anio = (y) => (y.length === 4 ? +y : (+y >= 70 ? 1900 + +y : 2000 + +y));
    const valida = (y, m, d) => { const f = new Date(y, m - 1, d); return f.getFullYear() === y && f.getMonth() === m - 1 && f.getDate() === d; };
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m && valida(+m[1], +m[2], +m[3])) return { iso: s };
    m = s.match(/^(\d{1,2})[-/ ]*([A-Z]{3})[A-Z]*[-/ ]*(\d{2}|\d{4})$/);
    if (m && MESES.includes(m[2])) { const y = anio(m[3]), mo = MESES.indexOf(m[2]) + 1; if (valida(y, mo, +m[1])) return { iso: `${y}-${dos(mo)}-${dos(m[1])}` }; }
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/);
    if (m) { const y = anio(m[3]); if (valida(y, +m[2], +m[1])) return { iso: `${y}-${dos(m[2])}-${dos(m[1])}` }; }
    return { error: true };
  }

  // ── Textos claros (lo que ve la persona; el Excel conserva los encabezados oficiales) ──────────────
  const TXT = {
    domicilio: ['Domicilio', 'Calle, número y colonia donde está el equipo.'],
    funciona: ['¿Funciona actualmente?'],
    cumple: ['¿Cumple la norma vigente?', 'Características normativas vigentes del equipo.'],
    condiciones: ['Condición del equipo'],
    cond_elec: ['Instalación y suministro eléctrico'],
    fecha_adq: ['Fecha de adquisición', 'Día, mes y año. Ejemplo: 09-SEP-24. Si no se sabe, marca la casilla.'],
    marca: ['Marca'], modelo: ['Modelo'], serie: ['Número de serie'],
    pies3: ['Volumen en pies cúbicos', 'Opcional.'],
    vol_l: ['Volumen total', 'Alto × ancho × fondo (en metros) × 1000.'],
    cap_util: ['Capacidad útil', 'Se calcula sola: la mitad del volumen total.'],
    congelador: ['¿Tiene congelador?'],
    alimentacion: ['Tipo de alimentación'],
    proteccion: ['Protección eléctrica'],
    t_vastago: ['¿Tiene termómetro de vástago?'], t_lineal: ['¿Tiene termómetro lineal?'], t_digital: ['¿Tiene termómetro digital?'],
    termografo: ['¿Tiene termo graficador funcionando?'],
    datalogger: ['¿Tiene data logger?'],
    calibrados: ['¿Están calibrados los instrumentos?', 'Los que miden la temperatura interna.'],
    alarma: ['Alarma visual y auditiva'],
    mantenimiento: ['¿Tiene mantenimiento vigente?', 'Según los anexos del Manual de Vacunación.'],
    comentarios: ['Comentarios', 'Solo si hace falta aclarar algo.'],
    compartido: ['Equipo compartido', 'Márcalo solo si lo usan todas las unidades FAM o todas las UMME.'],
    almacena: ['¿Almacena vacunas?'],
    tmin: ['Temperatura mínima de operación', 'En °C, según el fabricante. Ejemplo: -50'],
    tmax: ['Temperatura máxima de operación', 'En °C, según el fabricante. Ejemplo: -10'],
    instrumentos: ['¿Tiene instrumentos de temperatura interna?'],
    nivel: ['Nivel al que corresponde'], institucion: ['Institución a la que pertenece'],
    cap_l: ['Capacidad total', 'De la caja refrigerante, en litros.'],
    congelacion: ['¿Llega a congelación?', '−20 °C o menos.'],
    respaldo: ['¿Tiene respaldo de energía de emergencia?'],
    visualizador: ['¿Muestra la temperatura en la cabina?'],
    t_laser: ['Termómetros láser', 'Si no hay, escribe 0.'],
    marca_modelo: ['Marca y modelo'], calibracion: ['¿Tiene calibración vigente?'],
  };
  const UNIDAD_DE = { vol_l: 'L', cap_util: 'L', cap_l: 'L', pies3: 'pies³', tmin: '°C', tmax: '°C' };
  const SECCION = { Ubicación: 'Dónde está', Estado: 'Estado del equipo', Identificación: 'Identificación', Capacidad: 'Capacidad', Energía: 'Energía',
    'Medición de temperatura': 'Control de temperatura', Mantenimiento: 'Mantenimiento', Termos: 'Termos', Termómetros: 'Termómetros', Comentarios: 'Comentarios' };
  const textoDe = (tipo, c) => {
    if (tipo === 'TERMOS' && c.k === 't_vastago') return ['Termómetros de vástago', 'Si no hay, escribe 0.'];
    if (tipo === 'TERMOS' && c.k === 't_lineal') return ['Termómetros lineales (mercurio o alcohol)', 'Si no hay, escribe 0.'];
    return TXT[c.k] || [c.l];
  };
  const TERMOS_TAM = [['t9', 'Termos de 9 litros'], ['t45', 'Termos de 45 litros'], ['t90', 'Termos de 90 litros o más']];

  // ── Iconos (SVG propios: no dependen de ninguna fuente externa) ───────────────────────────────────
  const P = {
    fridge: '<rect x="5" y="2.5" width="14" height="19" rx="3"/><path d="M5 10.5h14M9 6v1.5M9 13.5V16"/>',
    snow: '<path d="M12 2.5v19M4.2 7l15.6 10M4.2 17L19.8 7"/><path d="M9.5 4L12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>',
    truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    thermo: '<path d="M10 14.2V5.5a2 2 0 014 0v8.7a4 4 0 11-4 0z"/><path d="M12 9v6"/>',
    logger: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7 14l2.5-3 2.5 2.5 2-4 2 3"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M12 3.5v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="M8.2 10.8l7-3.6M8.2 13.2l7 3.6"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
    send: '<path d="M21 3L10 14M21 3l-6.5 18-3.5-7.5L3.5 10z"/>',
    save: '<path d="M5 3.5h11l3.5 3.5v13.5H5zM8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
    undo: '<path d="M9 7L4.5 11.5 9 16M5 11.5h9.5a5 5 0 010 10H12"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  };
  const ico = (n, cls) => el('span', { class: 'ico' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true',
    html: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${P[n] || ''}</svg>` });
  const ICONO_TIPO = { REFRIGERADOR: 'fridge', CONGELADOR: 'snow', VEHICULO: 'truck', TERMOS: 'thermo', DATALOGGER: 'logger' };

  // ── Datos ─────────────────────────────────────────────────────────────────
  async function leerTodo(client) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await client.from(TABLE).select('*').order('created_at', { ascending: true }).order('id', { ascending: true }).range(desde, desde + 999);
      if (error) throw error;
      filas.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return filas;
  }

  async function cargar(force) {
    if (!force && cache.at && Date.now() - cache.at < 45000) return cache;
    const client = cfg.getClient();
    const r = role();
    const [uRes, equipos, enviosRes] = await Promise.all([
      client.from('unidades').select('clues,municipio,unidad,activo').eq('activo', 'SI').order('clues'),
      leerTodo(client),
      Promise.resolve(client.from(TABLE_ENVIOS).select('*')).catch((e) => ({ data: [], error: e })),
    ]);
    if (uRes.error) throw uRes.error;
    let unidades = (uRes.data || []).map((u) => ({ clues: String(u.clues || '').toUpperCase(), nombre: u.unidad || u.clues, municipio: String(u.municipio || '').toUpperCase() }))
      .filter((u) => !esHospital(u.clues));
    if (r === 'UNIDAD') {
      const mi = norm(user().clues);
      unidades = unidades.filter((u) => norm(u.clues) === mi);
      if (!unidades.length && !esHospital(mi)) unidades = [{ clues: mi, nombre: user().unidad || mi, municipio: norm(user().municipio) }];
    } else if (r === 'MUNICIPAL') {
      const mm = misMunicipios();
      unidades = unidades.filter((u) => mm.includes(norm(u.municipio)));
    }
    if (VER_TODO.includes(r) || r === 'CARAVANAS') unidades.push({ ...OFICINAS });
    if (r === 'CARAVANAS') unidades = unidades.filter((u) => u.clues === OFICINAS.clues);
    unidades = X.ordenarUnidades(unidades);
    const permitidas = new Set(unidades.map((u) => u.clues));
    const envios = {};
    ((enviosRes && enviosRes.data) || []).forEach((e) => { if (permitidas.has(e.clues)) envios[e.clues] = e; });
    cache = { at: Date.now(), unidades, equipos: equipos.filter((e) => permitidas.has(e.clues)), envios };
    return cache;
  }

  // Avance de una unidad. La ficha de termos y termómetros la llena toda unidad: si aún no existe, sus datos cuentan como faltantes.
  function resumen(clues) {
    const filas = cache.equipos.filter((x) => !x._nuevo && x.clues === clues);
    const r = C.resumenUnidad(filas);
    if (!filas.some((x) => x.tipo === 'TERMOS')) {
      const a = C.avance('TERMOS', C.nuevo('TERMOS', cache.unidades.find((u) => u.clues === clues)));
      r.sinTermos = true; r.total += a.total; r.llenos += a.llenos;
      r.pct = r.total ? Math.round((r.llenos / r.total) * 100) : 0;
    }
    return r;
  }

  // Estado del envío de una unidad: sin | ok | pend (envío incompleto: no cuenta como enviado) | cambios
  function estadoEnvio(clues) {
    const e = cache.envios[clues];
    if (!e) return { k: 'sin', txt: 'Sin enviar' };
    const t = Date.parse(e.enviado_at);
    const propios = cache.equipos.filter((x) => !x._nuevo && x.clues === clues);
    const cambio = propios.length !== (e.equipos || 0) || propios.some((x) => Date.parse(x.updated_at || x.created_at) > t + 1000);
    if (cambio) return { k: 'cambios', txt: 'Con cambios después de enviar', e };
    const r = resumen(clues);
    if (e.pendientes || r.total - r.llenos) return { k: 'pend', txt: 'Incompleta: debe enviarse de nuevo', e };
    return { k: 'ok', txt: 'Enviada', e };
  }

  // ── Estilos ───────────────────────────────────────────────────────────────
  const CSS = `
    :host{all:initial;display:block;
      --bg:#ffffff;--surface:#f3f5f8;--fg:#0f172a;--muted:#4b5a6e;--line:#e3e8ef;--track:#e3e8ef;--field:#f3f5f8;
      --brand:#0f172a;--brand-fg:#ffffff;--accent:#0369a1;--accent-soft:rgba(14,165,233,.12);--ring:#0ea5e9;--ring-fg:#ffffff;
      --ok:#047857;--ok-bg:#e8f7f0;--warn:#a15c07;--warn-bg:#fff4dc;--bad:#b42318;--bad-bg:#fdecea;
      --glass:rgba(255,255,255,.98);--glass-line:rgba(255,255,255,.75);--tonal:rgba(15,23,42,.07);--tonal-h:rgba(15,23,42,.13);
      --ease:cubic-bezier(.2,.7,.2,1)}
    :host(.dark){--bg:#0b0d10;--surface:#13171c;--fg:#f1f5f9;--muted:#a9b4c3;--line:#262d36;--track:#262d36;--field:#1a2027;
      --brand:#f1f5f9;--brand-fg:#0b0d10;--accent:#5cc8fb;--accent-soft:rgba(92,200,251,.13);--ring:#5cc8fb;--ring-fg:#06222f;
      --ok:#4ade9a;--ok-bg:rgba(74,222,154,.12);--warn:#f4b73f;--warn-bg:rgba(244,183,63,.13);--bad:#ff8a80;--bad-bg:rgba(255,138,128,.12);
      --glass:rgba(24,29,35,.98);--glass-line:rgba(255,255,255,.1);--tonal:rgba(255,255,255,.09);--tonal-h:rgba(255,255,255,.16)}
    *{box-sizing:border-box;font-family:var(--sq-fuente,Inter,sans-serif)}
    [hidden]{display:none!important}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    .ico{display:inline-flex;flex:none;font-size:20px;line-height:1}
    .ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.55);animation:fade .2s var(--ease)}
    .modal{width:100%;max-width:1040px;max-height:calc(100dvh - 32px);overflow:auto;background:var(--bg);color:var(--fg);border-radius:28px;padding:24px 26px;box-shadow:0 24px 64px rgba(0,0,0,.28);animation:pop .3s var(--ease)}
    .embedded{background:var(--bg);color:var(--fg);border-radius:28px;padding:28px;border:1px solid var(--line)}
    h1,h2,h3,h4,p{margin:0}
    h2{font-size:28px;font-weight:800;letter-spacing:-.025em;line-height:1.1;font-family:var(--sq-fuente-titulo,Poppins,sans-serif)}
    .sub{margin-top:8px;font-size:14px;color:var(--muted);line-height:1.5;font-weight:500}
    :is(.btn,.ib,.tab,.conm button,.urow,.srow,.eqh,.seg button,.link,.add,.chk,.dbtn,.filtro button):focus-visible{outline:3px solid var(--ring);outline-offset:2px}

    /* Cabecera y acciones */
    .cab{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:22px}
    .cab .txt{min-width:0}
    .tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .btn{all:unset;box-sizing:border-box;cursor:pointer;min-height:46px;padding:0 20px;border-radius:999px;font-size:14px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center;transition:background .2s,transform .2s var(--ease),opacity .2s;user-select:none}
    .btn.pri{background:var(--brand);color:var(--brand-fg)}
    .btn.sec{background:var(--tonal);color:var(--fg)}
    .btn.ghost{color:var(--muted);padding:0 14px}
    .btn.bad{background:var(--bad-bg);color:var(--bad)}
    .btn.sm{min-height:40px;padding:0 16px;font-size:13px}
    .mx{position:relative;display:inline-block}
    .mx-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:30;min-width:260px;padding:6px;border-radius:24px;background:var(--bg,#fff);border:1px solid var(--line,#e2e8f0);box-shadow:0 12px 32px rgba(15,23,42,.16);display:flex;flex-direction:column;gap:2px}
    .mx-menu[hidden]{display:none}
    .mx-menu button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-radius:999px;font-size:14px;font-weight:600;color:var(--fg)}
    .mx-menu button:hover,.mx-menu button:focus-visible{background:var(--tonal)}
    .mx-menu button[disabled]{opacity:.45;cursor:not-allowed}
    .btn[disabled]{opacity:.45;cursor:not-allowed}
    .btn:not([disabled]):active{transform:scale(.97)}
    @media (hover:hover) and (pointer:fine){.btn.sec:not([disabled]):hover{background:var(--tonal-h)}.btn.pri:not([disabled]):hover{opacity:.88}.btn.ghost:hover{color:var(--fg)}}
    .ib{all:unset;cursor:pointer;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:var(--muted);transition:background .2s,color .2s}
    .ib:hover{color:var(--fg);background:var(--tonal)}
    .link{all:unset;cursor:pointer;color:var(--accent);font-weight:700;font-size:13.5px;display:inline-flex;align-items:center;gap:6px;min-height:36px}
    .link:hover{text-decoration:underline}

    /* Avance de la unidad: una sola barra fina, sin tarjetas */
    .avance{margin:0 0 26px}
    .avance .linea{display:flex;align-items:baseline;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:10px}
    .avance .linea b{font-size:34px;font-weight:800;letter-spacing:-.03em;font-family:var(--sq-fuente-titulo,Poppins,sans-serif);line-height:1}
    .avance .linea b small{font-size:16px;color:var(--muted);margin-left:2px}
    .avance .texto{font-size:14px;font-weight:600;color:var(--muted);display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .avance .texto .ico{font-size:18px}
    .avance .texto.warn{color:var(--warn)}.avance .texto.ok{color:var(--ok)}
    .barra{height:6px;border-radius:99px;background:var(--track);overflow:hidden}
    .barra i{display:block;height:100%;background:var(--ring);border-radius:99px;transform-origin:left;transition:width .8s var(--ease)}
    .barra.ok i{background:var(--ok)}
    .envio-linea{margin-top:12px;font-size:13px;color:var(--muted);font-weight:600;display:flex;align-items:center;gap:8px}
    .envio-linea .ico{font-size:17px}

    /* Ruta de la cadena de frío: sustituye las pestañas */
    .riel{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(112px,1fr);margin:0 0 28px;overflow-x:auto;scrollbar-width:none;padding:12px 8px 4px}
    .riel::-webkit-scrollbar{display:none}
    .riel::before{content:'';position:absolute;left:64px;right:64px;top:35px;height:2px;background:var(--track);border-radius:2px}
    .tab{all:unset;box-sizing:border-box;position:relative;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 6px 6px;text-align:center;border-radius:18px}
    .nodo{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--bg);color:var(--muted);box-shadow:inset 0 0 0 2px var(--track);font-size:22px;transition:background .3s var(--ease),color .3s,box-shadow .3s,transform .35s var(--ease)}
    .nodo .n{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:var(--brand);color:var(--brand-fg);font-size:11px;font-weight:800;display:grid;place-items:center}
    .nodo .n.cero{background:var(--track);color:var(--muted)}
    .tab strong{font-size:13px;font-weight:700;line-height:1.25;color:var(--fg)}
    .tab em{font-style:normal;font-size:12px;font-weight:600;color:var(--muted)}
    .tab em.pend{color:var(--warn)}
    .tab.on .nodo{background:var(--ring);color:var(--ring-fg);box-shadow:none;transform:scale(1.1)}
    .tab.on strong{color:var(--accent)}
    @media (hover:hover) and (pointer:fine){.tab:not(.on):hover .nodo{box-shadow:inset 0 0 0 2px var(--ring);color:var(--accent)}}

    /* Equipos: listas agrupadas */
    .eq{background:var(--surface);border-radius:28px;margin-bottom:14px;overflow:clip;transition:box-shadow .3s}
    .eq.dirty{box-shadow:inset 0 0 0 2px var(--ring)}
    .eq.flash{animation:flash 1.1s var(--ease)}
    .eqh{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:stretch;gap:16px;width:100%;padding:18px 22px 18px 0;transition:background .2s}
    .eqh:hover{background:color-mix(in srgb,var(--fg) 4%,transparent)}
    .eqh.fijo{cursor:default}.eqh.fijo:hover{background:none}
    .eqh .rail{width:6px;border-radius:0 6px 6px 0;background:var(--track);flex:none;transition:background .3s}
    .eqh .rail.ok{background:var(--ok)}.eqh .rail.warn{background:var(--warn)}.eqh .rail.bad{background:var(--bad)}
    .eqh .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;justify-content:center}
    .eqh .t b{font-size:16.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .eqh .t .s{font-size:13px;color:var(--muted);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .estados{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;font-weight:600;color:var(--muted)}
    .estados span{display:inline-flex;align-items:center;gap:6px}
    .estados .pt{width:8px;height:8px;border-radius:50%;background:var(--muted);flex:none}
    .estados .ok .pt{background:var(--ok)}.estados .warn .pt{background:var(--warn)}.estados .bad .pt{background:var(--bad)}
    .estados .ok{color:var(--ok)}.estados .warn{color:var(--warn)}.estados .bad{color:var(--bad)}
    .eqh .chev{align-self:center;color:var(--muted);transition:transform .35s var(--ease)}
    .eqh[aria-expanded=true] .chev{transform:rotate(180deg)}
    .acc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s var(--ease)}
    .acc.open{grid-template-rows:1fr}
    .acc>.form{min-height:0;overflow:clip;padding-bottom:0;transition:padding-bottom .4s var(--ease)}
    .acc.open>.form{overflow:visible;padding-bottom:18px}
    .form{padding:0 16px 18px}
    .form:focus{outline:none}
    .intro{margin:2px 6px 0;font-size:13.5px;color:var(--muted);line-height:1.5}
    section.sec{margin-top:22px}
    section.sec h4{margin:0 8px 10px;font-size:12px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--muted)}
    .grupo{background:var(--bg);border-radius:22px;overflow:hidden}
    .fila{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:8px 24px;align-items:center;padding:14px 20px}
    .fila+.fila{border-top:1px solid var(--line)}
    .fl{min-width:0;display:flex;flex-direction:column;gap:3px}
    .fl label,.fl .lt{font-size:14.5px;font-weight:700;line-height:1.3}
    .fl .hint{font-size:12.5px;color:var(--muted);line-height:1.4}
    .pend-tag{display:none;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--warn)}
    .pend-tag .ico{font-size:15px}
    .f.pend .pend-tag,.trow.pend .pend-tag{display:inline-flex}
    .fc{min-width:0}
    .err{margin-top:6px;font-size:12.5px;color:var(--bad);font-weight:600;display:none}
    .f.malo .err{display:block}
    .in,.sel{all:unset;box-sizing:border-box;width:100%;min-height:46px;padding:0 14px;border-radius:14px;background:var(--field);color:var(--fg);font-size:15px;font-weight:500;box-shadow:inset 0 0 0 1.5px transparent;transition:box-shadow .2s,background .2s}
    .in::placeholder{color:var(--muted);opacity:.75}
    .f.pend .in,.f.pend .sel,.trow.pend .in{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--warn) 55%,transparent)}
    .f.malo .in{box-shadow:inset 0 0 0 1.5px var(--bad)}
    .in:focus,.sel:focus{box-shadow:inset 0 0 0 2px var(--ring);background:var(--bg)}
    .in[disabled],.sel[disabled]{opacity:.7;cursor:not-allowed}
    textarea.in{padding:12px 14px;min-height:84px;resize:vertical;display:block;line-height:1.45}
    .sel{all:revert;-webkit-appearance:none;appearance:none;width:100%;height:46px;padding:0 38px 0 14px;border:0;border-radius:14px;background:var(--field) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1.5 1.5l4.5 4.5 4.5-4.5' fill='none' stroke='%2364748b' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 14px center;color:var(--fg);font:500 15px/1 var(--sq-fuente,Inter,sans-serif);text-overflow:ellipsis;box-sizing:border-box;transition:box-shadow .2s}
    .sel:focus{outline:none;box-shadow:inset 0 0 0 2px var(--ring)}
    .sel option{color:#0f172a;background:#fff}
    .withu{position:relative}
    .withu .in{padding-right:48px}
    .withu .u{position:absolute;right:14px;top:50%;transform:translateY(-50%);font-size:13px;font-weight:700;color:var(--muted);pointer-events:none}
    .calc{min-height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;border-radius:14px;border:1.5px dashed var(--line);font-size:15px;font-weight:700}
    .calc span{font-size:13px;color:var(--muted);font-weight:700}
    .seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border-radius:999px;background:var(--field)}
    .seg button{all:unset;box-sizing:border-box;cursor:pointer;min-height:40px;text-align:center;border-radius:999px;color:var(--muted);font-size:14.5px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;transition:background .25s var(--ease),color .2s,transform .15s var(--ease)}
    .seg button:not([disabled]):active{transform:scale(.96)}
    .seg button .ico{display:none;font-size:17px}
    .seg button[aria-checked=true] .ico{display:inline-flex;animation:pop .3s var(--ease)}
    .seg button[aria-checked=true].si{background:var(--ok-bg);color:var(--ok);box-shadow:inset 0 0 0 1.5px var(--ok)}
    .seg button[aria-checked=true].no{background:var(--bad-bg);color:var(--bad);box-shadow:inset 0 0 0 1.5px var(--bad)}
    .seg.off button{cursor:default}
    @media (hover:hover) and (pointer:fine){.seg:not(.off) button[aria-checked=false]:hover{background:var(--tonal);color:var(--fg)}}
    .chk{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13.5px;font-weight:600;cursor:pointer;min-height:36px}
    .chk input{appearance:none;-webkit-appearance:none;margin:0;width:22px;height:22px;border-radius:7px;background:var(--field);box-shadow:inset 0 0 0 1.5px var(--muted);display:grid;place-items:center;cursor:pointer;flex:none;transition:background .2s,box-shadow .2s}
    .chk input:checked{background:var(--ring);box-shadow:none}
    .chk input:checked::after{content:'';width:10px;height:6px;border-left:2.5px solid var(--ring-fg);border-bottom:2.5px solid var(--ring-fg);transform:translateY(-1px) rotate(-45deg)}
    .chk input:focus-visible{outline:3px solid var(--ring);outline-offset:2px}
    .chk input[disabled]{opacity:.6;cursor:not-allowed}
    .trow{display:grid;grid-template-columns:minmax(150px,1.3fr) minmax(0,1fr) minmax(0,1fr) 84px;gap:14px;align-items:center;padding:14px 20px}
    .trow+.trow{border-top:1px solid var(--line)}
    .trow.th{font-size:12px;font-weight:800;color:var(--muted);letter-spacing:.05em;text-transform:uppercase;padding-top:12px;padding-bottom:4px}
    .trow .nom{font-size:14.5px;font-weight:700;display:flex;flex-direction:column;gap:3px;align-items:flex-start}
    .trow .tot{font-size:22px;font-weight:800;text-align:center;letter-spacing:-.02em}
    .trow .tot small{display:block;font-size:11px;color:var(--muted);font-weight:700;letter-spacing:0}
    .trow .celda{display:flex;flex-direction:column;gap:4px}
    .trow .celda>span{display:none;font-size:12px;font-weight:700;color:var(--muted)}
    .nota{margin:12px 8px 0;font-size:13px;color:var(--muted);line-height:1.5;display:flex;gap:8px;align-items:flex-start}
    .nota .ico{margin-top:1px;font-size:16px}
    .msgs{margin:18px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
    .msgs li{display:flex;gap:10px;align-items:flex-start;padding:2px 8px;font-size:13.5px;font-weight:600;line-height:1.45}
    .msgs li.e{color:var(--bad)}.msgs li.a{color:var(--warn)}
    .msgs .ico{font-size:18px;margin-top:1px}
    .quitar{margin:18px 0 0 4px}
    .confirma{display:flex;gap:8px;align-items:center;margin:18px 0 0 4px;font-size:13.5px;font-weight:600}

    /* Barra flotante (misma que el SINBA-SIS: cápsula de vidrio esmerilado, botones de píldora) */
    .dock{position:sticky;bottom:var(--rf-dock-b,14px);z-index:8;width:max-content;max-width:100%;margin:28px auto 0;display:flex;align-items:center;gap:8px;padding:6px 6px 6px 20px;border-radius:999px;color:var(--fg);
      background:var(--vd-bg, rgba(255,255,255,.38));-webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));border:1px solid var(--vd-bd, rgba(255,255,255,.7));
      box-shadow:var(--vd-sombra-baja, 0 0 0 1px rgba(15,23,42,.035), 0 3px 10px rgba(15,23,42,.10), 0 12px 36px rgba(15,23,42,.18), 0 22px 90px 12px rgba(15,23,42,.23));animation:up .5s var(--ease) backwards}
    :host([data-kb]) .dock{opacity:0;pointer-events:none;transform:translateY(24px);transition:opacity .15s,transform .15s}
    .dock-estado{min-width:0;max-width:300px;display:flex;flex-direction:column;gap:1px;padding-right:8px}
    .dock-estado b{display:flex;align-items:center;gap:7px;font-size:12.5px;font-family:var(--sq-fuente-titulo,Poppins,sans-serif);white-space:nowrap}
    .dock-estado b .ico{font-size:17px}
    .dock-estado.cambios b{color:var(--accent)}
    .dock-estado.falta b{color:var(--warn)}
    .dock-estado small{font-size:11.5px;color:var(--muted);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dock-acc{display:flex;gap:4px;align-items:center}
    .dbtn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;cursor:pointer;border-radius:999px;padding:10px 16px;min-height:44px;font:800 12.5px var(--sq-fuente-titulo,Poppins,sans-serif);white-space:nowrap;background:var(--tonal);color:var(--fg);transition:background .2s,color .2s,transform .15s var(--ease),opacity .2s}
    .dbtn .ico{font-size:19px}
    .dbtn:not([disabled]):active{transform:scale(.96)}
    .dbtn[disabled]{opacity:.5;cursor:not-allowed}
    .d-guardar{background:rgba(3,105,161,.14);color:#075985}
    .d-guardar[disabled]{background:var(--tonal);color:var(--muted);opacity:.8}
    .d-enviar{background:rgba(14,165,233,.2);color:#075985;box-shadow:inset 0 0 0 1px rgba(14,165,233,.4)}
    :host(.dark) .d-guardar{background:rgba(56,189,248,.18);color:#e0f2fe}
    :host(.dark) .d-enviar{background:rgba(56,189,248,.26);color:#e0f2fe;box-shadow:inset 0 0 0 1px rgba(56,189,248,.5)}
    .d-enviar[disabled],.d-enviar[aria-disabled="true"]{background:var(--tonal);color:var(--muted);opacity:.8}
    @media (hover:hover) and (pointer:fine){.dbtn:not([disabled]):not([aria-disabled="true"]):hover{background:var(--tonal-h)}.d-guardar:not([disabled]):hover{background:rgba(3,105,161,.24)}.d-enviar:not([disabled]):not([aria-disabled="true"]):hover{opacity:.88;background:var(--brand)}}

    .add{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:68px;border:2px dashed var(--ring);border-radius:24px;background:var(--accent-soft);color:var(--accent);font-size:15.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:12px;transition:background .25s,transform .25s var(--ease),box-shadow .25s}
    .add .plus{width:36px;height:36px;border-radius:50%;background:var(--ring);color:var(--ring-fg);display:grid;place-items:center;font-size:20px;transition:transform .35s var(--ease)}
    .add:active{transform:scale(.99)}
    @media (hover:hover) and (pointer:fine){.add:hover{background:color-mix(in srgb,var(--ring) 20%,transparent);transform:translateY(-2px)}.add:hover .plus{transform:rotate(90deg) scale(1.08)}}
    .aviso{display:flex;align-items:center;gap:12px;padding:14px 18px;border-radius:20px;margin-bottom:18px;font-size:14px;font-weight:600;line-height:1.45;background:var(--accent-soft);color:var(--accent)}
    .aviso .ico{font-size:22px}
    .aviso .grow{flex:1;min-width:0}
    .vacio{padding:36px 8px 28px;text-align:center}
    .vacio .ico{font-size:34px;color:var(--muted);margin-bottom:10px}
    .vacio h3{font-size:16px;font-weight:700}
    .vacio p{color:var(--muted);font-size:14px;line-height:1.5;margin:6px auto 0;max-width:460px}
    .pie-pag{margin-top:22px;font-size:12.5px;color:var(--muted);line-height:1.55}

    /* Vista de varias unidades */
    .conm{display:inline-flex;gap:2px;padding:4px;border-radius:999px;background:var(--tonal);margin-bottom:22px;position:relative}
    .conm button{all:unset;box-sizing:border-box;cursor:pointer;position:relative;z-index:1;min-height:40px;padding:0 20px;border-radius:999px;font-size:13.5px;font-weight:700;color:var(--muted);display:inline-flex;align-items:center;gap:8px;transition:background .3s var(--ease),color .2s}
    .conm button[aria-selected=true]{background:var(--bg);color:var(--fg);box-shadow:0 1px 3px rgba(15,23,42,.14)}
    .conm button .ico{font-size:18px}
    .cinta{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:0 0 24px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
    .cinta>div{padding:16px 22px 16px 0}
    .cinta>div+div{padding-left:22px;border-left:1px solid var(--line)}
    .cinta span{display:block;font-size:13px;font-weight:600;color:var(--muted)}
    .cinta b{display:block;font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-top:2px;font-family:var(--sq-fuente-titulo,Poppins,sans-serif)}
    .cinta small{display:block;font-size:12.5px;color:var(--muted);font-weight:500;margin-top:2px}
    .cinta .bad b{color:var(--bad)}.cinta .warn b{color:var(--warn)}.cinta .ok b{color:var(--ok)}
    .filtros{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
    .buscar{position:relative;flex:1 1 240px}
    .buscar .ico{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
    .buscar .in{padding-left:44px;border-radius:999px}
    .filtros .sel{width:auto;min-width:200px;flex:0 1 240px;border-radius:999px}
    .filtro{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:14px}
    .filtro button{all:unset;box-sizing:border-box;cursor:pointer;min-height:38px;padding:0 14px;border-radius:999px;font-size:13.5px;font-weight:700;color:var(--muted);display:inline-flex;align-items:center;gap:7px;transition:background .2s,color .2s}
    .filtro button b{font-weight:800;color:var(--fg);opacity:.75}
    .filtro button[aria-pressed=true]{background:var(--tonal);color:var(--fg)}
    .filtro button[aria-pressed=true] b{opacity:1}
    @media (hover:hover) and (pointer:fine){.filtro button:hover{background:var(--tonal)}}
    .ulist{background:var(--surface);border-radius:26px;overflow:hidden}
    .urow,.srow{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:18px;align-items:center;padding:16px 22px;width:100%;transition:background .2s}
    .urow{grid-template-columns:minmax(0,1.4fr) minmax(0,1.5fr) minmax(130px,.8fr) minmax(120px,.7fr) 20px}
    .srow{grid-template-columns:minmax(0,1.4fr) minmax(0,1.3fr) minmax(0,1.1fr) 90px 20px}
    .urow,.srow{border-radius:22px}.urow+.urow,.srow+.srow{margin-top:4px}
    .urow:hover,.srow:hover{background:color-mix(in srgb,var(--fg) 4%,transparent)}
    .urow>.ico,.srow>.ico{color:var(--muted);font-size:18px}
    .un{min-width:0}
    .un b{display:block;font-size:15.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .un span{display:block;font-size:13px;color:var(--muted);margin-top:2px}
    .cnt{display:flex;gap:4px 14px;flex-wrap:wrap;font-size:13px;color:var(--muted);font-weight:600}
    .cnt b{color:var(--fg);font-weight:800}
    .pct{display:block;margin-top:6px;font-size:12.5px;font-weight:700;color:var(--muted)}
    .est1{font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:7px}
    .est1 .pt{width:9px;height:9px;border-radius:50%;background:var(--muted);flex:none}
    .est1.ok{color:var(--ok)}.est1.ok .pt{background:var(--ok)}
    .est1.warn{color:var(--warn)}.est1.warn .pt{background:var(--warn)}
    .est1.bad{color:var(--bad)}.est1.bad .pt{background:var(--bad)}
    .menor{font-size:13px;color:var(--muted);font-weight:600;line-height:1.4}
    .menor b{color:var(--fg);font-weight:700;display:block}
    .mun-cab{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 22px 8px;border-top:1px solid var(--line)}
    .mun-cab:first-child{border-top:0;padding-top:18px}
    .mun-cab h3{margin:0;font-size:12.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--fg)}
    .mun-cab span{font-size:12.5px;font-weight:600;color:var(--muted)}
    .vacia{text-align:center;padding:36px 12px;color:var(--muted);font-size:14.5px;font-weight:600}
    .pilas{display:flex;height:10px;border-radius:99px;overflow:hidden;background:var(--track);margin:0 0 24px;gap:2px}
    .pilas i{display:block;height:100%;transition:flex .8s var(--ease)}
    .pilas .a{background:var(--ok)}.pilas .b{background:var(--warn)}.pilas .c{background:var(--track)}

    .in-anim{animation:up .5s var(--ease) backwards;animation-delay:calc(var(--i,0) * 40ms)}
    @keyframes up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
    @keyframes fade{from{opacity:0}to{opacity:1}}
    @keyframes pop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
    @keyframes flash{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ok) 55%,transparent)}100%{box-shadow:0 0 0 14px transparent}}
    @media (max-width:900px){.dock{flex-direction:column;align-items:stretch;border-radius:28px;padding:8px 6px 6px}.dock-estado{max-width:none;align-items:center;text-align:center;padding:0 8px}.dock-estado b{white-space:normal;justify-content:center}.dock-estado small{white-space:normal}.dock-acc{justify-content:center}}
    @media (max-width:760px){
      .ov{padding:0;align-items:stretch}
      .modal{max-width:none;width:100%;height:100dvh;max-height:100dvh;border-radius:0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px))}
      .un b,.eqh .t b,.eqh .t .s{white-space:normal;overflow-wrap:anywhere;line-height:1.3}
      .embedded{padding:18px;border-radius:22px}
      h2{font-size:23px}
      .fila{grid-template-columns:1fr}
      .urow{grid-template-columns:minmax(0,1fr) auto 18px}.urow .cnt,.urow .prog{grid-column:1 / -1}
      .srow{grid-template-columns:minmax(0,1fr) 18px}.srow .menor{grid-column:1 / -1}
      .cab .tools{width:100%;flex-direction:column;align-items:stretch}.cab .tools .btn{flex:none;width:100%;margin:0;padding:10px 20px;line-height:1.3}
      .trow{grid-template-columns:1fr 1fr 70px}.trow .nom{grid-column:1 / -1}.trow.th{display:none}
      .trow .celda>span{display:block}
      .dock{bottom:var(--rf-dock-b,8px);width:100%;padding:6px;gap:6px}
      .dock-acc{width:100%;gap:6px}
      .dbtn{flex:1;justify-content:center;padding:10px 8px;min-width:0}
      .dbtn .ico{display:none}
      .cab{position:relative}
      .eqh .t b{white-space:normal;overflow:visible}
      .eqh{padding-right:14px}
      .modal .cab .ib{position:absolute;top:-6px;right:-8px}
      .modal .cab .txt{padding-right:44px}
      .cinta>div,.cinta>div+div{padding:12px 14px;border-left:0}
    }
    @media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
    input[type=number]{-moz-appearance:textfield}
    input::-webkit-outer-spin-button,input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
  `;

  const isDark = () => { const d = document.documentElement; return d.classList.contains('dark') || d.dataset.theme === 'dark' || document.body.classList.contains('dark'); };

  // ── Descargas ─────────────────────────────────────────────────────────────
  function descargar(blobOrBuf, nombre, mime) {
    const blob = blobOrBuf instanceof Blob ? blobOrBuf : new Blob([blobOrBuf], { type: mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  async function libExcel() {
    if (!window.ExcelJS && typeof window.ensureLibsLoaded === 'function') { try { await window.ensureLibsLoaded('exceljs'); } catch (e) { console.warn('[RedFrio] exceljs:', e); } }
    if (!window.ExcelJS) throw new Error('No cargó la librería de Excel. Revisa tu conexión e inténtalo de nuevo.');
    return window.ExcelJS;
  }
  async function libZip() {
    if (window.JSZip) return window.JSZip;
    await new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      s.onload = ok; s.onerror = () => mal(new Error('No cargó la librería del ZIP. Revisa tu conexión.'));
      document.head.appendChild(s);
    });
    return window.JSZip;
  }
  const guardados = () => cache.equipos.filter((e) => !e._nuevo);

  async function exportar(unidades, nombreArchivo) {
    const [ExcelJS, plantilla] = await Promise.all([libExcel(), X.cargarPlantilla()]);
    const modelo = X.armarModelo(unidades, guardados());
    descargar(await X.generar(modelo, { ExcelJS, plantilla }), nombreArchivo);
    return modelo;
  }
  async function exportarZip(unidades, nombreZip) {
    const [ExcelJS, plantilla, JSZip] = await Promise.all([libExcel(), X.cargarPlantilla(), libZip()]);
    const zip = new JSZip();
    let n = 0;
    for (const u of unidades) {
      if (!guardados().some((e) => e.clues === u.clues)) continue;
      n += 1;
      const modelo = X.armarModelo([u], guardados());
      zip.file(`${X.limpiarNombre(u.municipio)}/${X.limpiarNombre(u.nombre)}_${u.clues}.xlsx`, await X.generar(modelo, { ExcelJS, plantilla }));
    }
    if (!n) throw new Error('Ninguna unidad tiene equipos capturados.');
    descargar(await zip.generateAsync({ type: 'blob' }), nombreZip, 'application/zip');
    return n;
  }
  const csvCelda = (v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  // ── Vista ─────────────────────────────────────────────────────────────────
  function crearVista(raiz, { modal, onClose }) {
    const st = { vista: 'unidades', sel: null, tipo: 'REFRIGERADOR', q: '', mun: '', estado: 'todas', envF: 'todas', abiertos: new Set(), cerrados: new Set(), borradores: new Map(), confirmar: null, cargando: true, error: null, ocupado: '', foco: null, animar: true, flash: null };
    const host = el('div', { class: modal ? 'modal' : 'embedded', role: modal ? 'dialog' : 'region', 'aria-modal': modal ? 'true' : null, 'aria-label': 'Diagnóstico de la red de frío' });
    const vivo = el('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
    raiz.replaceChildren(el('style', { text: CSS }), modal ? el('div', { class: 'ov', onclick: (e) => { if (e.target.classList.contains('ov') && onClose) onClose(); } }, host) : host, vivo);
    if (raiz.host) { raiz.host.setAttribute('data-pd-propio', ''); raiz.host.classList.toggle('dark', isDark()); }   // controles de diseño propio
    // Teclado del teléfono abierto: la barra flotante se esconde (si no, quedaría detrás del teclado o tapando el campo que se escribe)
    const vv = window.visualViewport;
    const sincronizaTeclado = () => {
      if (!raiz.host || !raiz.host.isConnected) { if (vv) { vv.removeEventListener('resize', sincronizaTeclado); vv.removeEventListener('scroll', sincronizaTeclado); } return; }
      raiz.host.toggleAttribute('data-kb', !!vv && (window.innerHeight - vv.height - vv.offsetTop) > 120);
    };
    if (vv) { vv.addEventListener('resize', sincronizaTeclado); vv.addEventListener('scroll', sincronizaTeclado); }
    const anuncia = (t) => { vivo.textContent = ''; setTimeout(() => { vivo.textContent = t; }, 30); };

    const unidad = (clues) => cache.unidades.find((u) => u.clues === clues);
    const equiposDe = (clues, tipo) => cache.equipos.filter((e) => e.clues === clues && (!tipo || e.tipo === tipo));
    const unico = () => cache.unidades.length === 1;
    // Las caravanas (unidades UMME y FAM) no tienen refrigeradores ni congeladores asignados
    const esCaravana = (u) => /^(UMME|FAM)\b/i.test(String((u && u.nombre) || '').trim());
    const tiposVisibles = (u) => (role() === 'CARAVANAS' ? ['TERMOS'] : C.ORDEN_TIPOS.filter((t) => !(esCaravana(u) && (t === 'REFRIGERADOR' || t === 'CONGELADOR'))));
    const datosDe = (eq) => st.borradores.get(eq.id) || eq.datos || {};
    const cajaDe = (eq) => host.querySelector(`[data-eq="${eq.id}"]`);
    const campoDe = (eq, k) => C.TIPOS[eq.tipo].campos.find((c) => c.k === k);
    const sucios = () => cache.equipos.filter((e) => st.borradores.has(e.id) && (st.sel ? e.clues === st.sel : true));

    // ---------- Acciones ----------
    async function recargar(force) {
      st.cargando = true; st.error = null; pintar();
      try { await cargar(force); } catch (e) { console.error('[RedFrio]', e); st.error = e.message || String(e); }
      st.cargando = false; st.animar = true;
      if (unico() && !st.sel && cache.unidades[0]) st.sel = cache.unidades[0].clues;
      pintar();
    }

    async function guardarUno(eq) {
      const v = C.validar(eq.tipo, datosDe(eq));
      if (v.errores.length) return { error: v.errores[0], eq };
      if (eq._nuevo && C.TIPOS[eq.tipo].multiple && !Object.keys(v.datos).some((k) => !['institucion', 'domicilio', 'compartido'].includes(k))) return { error: 'Escribe al menos un dato del equipo (marca, modelo, serie…) antes de guardarlo.', eq };
      const quien = user().usuario || user().email || '';
      const client = cfg.getClient();
      if (eq._nuevo) {
        const { data, error } = await client.from(TABLE).insert({ clues: eq.clues, tipo: eq.tipo, datos: v.datos, created_by: quien, updated_by: quien }).select().single();
        if (error) throw error;
        cache.equipos = cache.equipos.filter((x) => x.id !== eq.id).concat(data);
        st.borradores.delete(eq.id); st.abiertos.delete(eq.id); st.abiertos.add(data.id); st.flash = data.id;
      } else {
        const { data, error } = await client.from(TABLE).update({ datos: v.datos, updated_by: quien }).eq('id', eq.id).select().single();
        if (error) throw error;
        Object.assign(eq, data); st.borradores.delete(eq.id); st.flash = eq.id;
      }
      return { avisos: v.avisos };
    }

    async function guardarTodo() {
      const lista = sucios();
      if (!lista.length || st.ocupado) return;
      st.ocupado = 'guardar'; pintar();
      let avisos = [];
      try {
        for (const eq of lista) {
          const r = await guardarUno(eq);
          if (r.error) { st.abiertos.add(eq.id); st.cerrados.delete(eq.id); st.tipo = eq.tipo; toast(r.error, 'bad'); anuncia('No se guardó: ' + r.error); st.ocupado = ''; pintar(); return; }
          avisos = avisos.concat(r.avisos);
        }
        const m = avisos.length ? 'Guardado. Revisa: ' + avisos[0] : (lista.length > 1 ? `Se guardaron ${lista.length} equipos.` : 'Cambios guardados.');
        toast(m, avisos.length ? 'bad' : 'good'); anuncia(m);
      } catch (e) {
        console.error('[RedFrio] guardar:', e);
        toast('No se pudo guardar: ' + (e.message || e), 'bad'); anuncia('No se pudo guardar.');
      }
      st.ocupado = ''; pintar();
    }

    function descartarTodo() {
      sucios().forEach((eq) => {
        st.borradores.delete(eq.id);
        if (eq._nuevo) { cache.equipos = cache.equipos.filter((x) => x.id !== eq.id); st.abiertos.delete(eq.id); }
      });
      anuncia('Cambios descartados.'); pintar();
    }

    async function eliminar(eq) {
      if (!eq._nuevo) {
        const { error } = await cfg.getClient().from(TABLE).delete().eq('id', eq.id);
        if (error) { toast('No se pudo eliminar: ' + error.message, 'bad'); return; }
      }
      cache.equipos = cache.equipos.filter((x) => x.id !== eq.id);
      st.borradores.delete(eq.id); st.abiertos.delete(eq.id); st.confirmar = null;
      anuncia('Equipo eliminado.'); pintar();
    }

    function agregar(clues, tipo) {
      const dom = (equiposDe(clues).find((e) => e.datos && lleno(e.datos.domicilio)) || { datos: {} }).datos.domicilio;
      const base = C.nuevo(tipo, unidad(clues)); if (dom && !base.domicilio) base.domicilio = dom;
      const eq = { id: 'nuevo:' + uid(), clues, tipo, datos: base, _nuevo: true, created_at: new Date().toISOString() };
      cache.equipos.push(eq);
      st.borradores.set(eq.id, { ...eq.datos });
      st.abiertos.add(eq.id);
      st.foco = `${eq.id}-${C.TIPOS[tipo].campos.find((c) => c.t === 'txt' || c.t === 'sel').k}`;
      pintar();
    }

    async function enviar(u) {
      if (st.ocupado || sucios().length) return;
      const r = resumen(u.clues);
      const faltan = r.total - r.llenos;
      if (faltan) {
        const m = `No se envió: ${faltan === 1 ? 'falta 1 dato' : `faltan ${faltan} datos`}. Complétalos, guarda y vuelve a enviar.`;
        toast(m, 'bad'); anuncia(m); irAlPendiente(u);
        return;
      }
      st.ocupado = 'enviar'; pintar();
      try {
        const fila = { clues: u.clues, enviado_at: new Date().toISOString(), enviado_por: user().usuario || user().email || '', equipos: r.equipos, pendientes: 0 };
        const { data, error } = await cfg.getClient().from(TABLE_ENVIOS).upsert(fila, { onConflict: 'clues' }).select().single();
        if (error) throw error;
        cache.envios[u.clues] = data || fila;
        const m = 'Revisión enviada. ¡Gracias!';
        toast(m, 'good'); anuncia(m);
      } catch (e) {
        console.error('[RedFrio] enviar:', e);
        toast('No se pudo enviar la revisión: ' + (e.message || e), 'bad'); anuncia('No se pudo enviar la revisión.');
      }
      st.ocupado = ''; pintar();
    }

    // Lleva a la primera ficha con datos por llenar
    function irAlPendiente(u) {
      const e = equiposDe(u.clues).find((x) => !x._nuevo && C.avance(x.tipo, x.datos).faltan.length);
      if (e) { st.tipo = e.tipo; st.abiertos.add(e.id); st.cerrados.delete(e.id); st.foco = `${e.id}-panel`; }
      else if (resumen(u.clues).sinTermos) { st.tipo = 'TERMOS'; st.foco = 'tab-TERMOS'; }
      st.animar = true; pintar();
    }

    // Vuelve a leer la base sin recargar la página (no se pierde lo que está sin guardar)
    async function actualizar() {
      if (st.ocupado || st.cargando) return;
      if (st.borradores.size) { const m = 'Guarda o descarta tus cambios antes de actualizar.'; toast(m, 'bad'); anuncia(m); return; }
      await recargar(true);
      if (!st.error) { toast('Información actualizada.', 'good'); anuncia('Información actualizada.'); }
    }
    const botonActualizar = () => el('button', { type: 'button', class: 'btn sec', 'data-actualizar': '1', disabled: st.cargando || st.ocupado ? true : null, onclick: actualizar }, ico('refresh'), st.cargando ? 'Actualizando…' : 'Actualizar');

    // Encabezado por municipio en los listados (el almacén jurisdiccional va aparte, al final)
    const grupoMun = (u) => (u.almacen ? 'Almacén jurisdiccional' : u.municipio || 'Sin municipio');
    function porMunicipio(cont, visibles, todas, unidadDe, fila, detalle) {
      const varios = new Set(todas.map((x) => grupoMun(unidadDe(x)))).size > 1;
      let actual = null;
      visibles.forEach((x) => {
        const g = grupoMun(unidadDe(x));
        if (varios && g !== actual) {
          actual = g;
          cont.append(el('div', { class: 'mun-cab' }, el('h3', { text: g }), el('span', { text: detalle(todas.filter((y) => grupoMun(unidadDe(y)) === g)) })));
        }
        cont.append(fila(x));
      });
    }

    async function accionExportar(tipoAccion, u, lista) {
      if (st.ocupado) return;
      if (sucios().length) toast('Hay cambios sin guardar: el Excel lleva solo lo que ya está guardado.', 'bad');
      st.ocupado = 'export'; pintar(); anuncia('Generando el archivo de Excel…');
      try {
        if (tipoAccion === 'unidad') await exportar([u], X.nombreArchivo('Unidad', u.nombre + '_' + u.clues));
        else if (tipoAccion === 'zip') {
          const n = await exportarZip(lista, X.nombreArchivo('PorUnidad', st.mun || 'Jurisdiccion').replace(/\.xlsx$/, '.zip'));
          toast(`ZIP listo: ${plural(n, 'unidad', 'unidades')}.`, 'good');
        } else await exportar(lista, X.nombreArchivo(st.mun || role() === 'MUNICIPAL' ? 'Municipio' : 'Jurisdiccion', st.mun || (role() === 'MUNICIPAL' ? misMunicipios().join('_') : 'JS1')));
        anuncia('Archivo listo. Revisa tus descargas.');
      } catch (e) { console.error('[RedFrio] exportar:', e); toast(e.message || 'No se pudo exportar.', 'bad'); anuncia('No se pudo generar el archivo.'); }
      st.ocupado = ''; pintar();
    }

    function descargarSeguimiento(lista) {
      const filas = [['Unidad', 'CLUES', 'Municipio', 'Estado', 'Enviada el', 'Enviada por', 'Equipos', 'Datos pendientes']];
      lista.forEach((u) => { const es = estadoEnvio(u.clues); const rs = resumen(u.clues);
        filas.push([u.nombre, u.clues, u.municipio, es.txt, es.e ? fmtFechaHora(es.e.enviado_at) : '', es.e ? es.e.enviado_por || '' : '', rs.equipos, rs.total - rs.llenos]); });
      descargar(new Blob(['﻿' + filas.map((f) => f.map(csvCelda).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), X.nombreArchivo('Seguimiento', st.mun || 'Envios').replace(/\.xlsx$/, '.csv'), 'text/csv');
    }

    // ---------- Edición en caliente (sin volver a dibujar) ----------
    function setDatos(eq, cambios) {
      const b = Object.assign({}, st.borradores.get(eq.id) || eq.datos || {});
      Object.entries(cambios).forEach(([k, v]) => { if (v === '' || v == null) delete b[k]; else b[k] = v; });
      st.borradores.set(eq.id, b);
      const caja = cajaDe(eq); if (!caja) return;
      caja.classList.add('dirty');
      caja.querySelectorAll('[data-calc]').forEach((n) => { const def = campoDe(eq, n.dataset.calc); if (def) n.querySelector('b').textContent = fmtCalc(def.calc(b)); });
      caja.querySelectorAll('[data-total]').forEach((n) => { const k = n.dataset.total; n.querySelector('b').textContent = b[k] == null ? '—' : String(b[k]); });
      caja.querySelectorAll('[data-k]').forEach((n) => {
        const c = campoDe(eq, n.dataset.k); if (!c) return;
        n.classList.toggle('pend', esObligatorio(c, b) && estaVacio(c, b));
      });
      refrescarDock();
    }
    const fmtCalc = (v) => (v == null ? '—' : String(v));

    // ---------- Campos ----------
    function campo(eq, c, editable) {
      const id = `${eq.id}-${c.k}`;
      const [etiqueta, ayuda] = textoDe(eq.tipo, c);
      const d0 = datosDe(eq);
      const val0 = c.t === 'calc' ? c.calc(d0) : d0[c.k];
      const marcable = c.t !== 'calc' && (c.req || !c.opt);
      const caja = el('div', { class: 'f fila' + (esObligatorio(c, d0) && estaVacio(c, d0) ? ' pend' : ''), 'data-k': c.k });
      const hid = ayuda ? `${id}-h` : null, eid = `${id}-e`;
      const dd = [hid, eid].filter(Boolean).join(' ');
      const fl = el('div', { class: 'fl' },
        c.t === 'sino' ? el('span', { class: 'lt', id: `${id}-l`, text: etiqueta }) : el('label', { for: id, text: etiqueta }),
        ayuda ? el('div', { class: 'hint', id: hid, text: ayuda }) : null,
        marcable ? el('span', { class: 'pend-tag' }, ico('alert'), 'Pendiente') : null);
      const cambia = (v) => setDatos(eq, { [c.k]: v });
      let ctl;
      if (c.t === 'sino') {
        const seg = el('div', { class: 'seg' + (editable ? '' : ' off'), role: 'radiogroup', 'aria-labelledby': `${id}-l`, 'aria-describedby': dd || null });
        ['SI', 'NO'].forEach((o) => {
          const b = el('button', { type: 'button', role: 'radio', id: o === 'SI' ? id : `${id}-no`, 'aria-checked': String(val0 === o), class: o.toLowerCase(), disabled: !editable ? true : null,
            onclick: () => {
              if (!editable) return;
              const actual = (st.borradores.get(eq.id) || eq.datos || {})[c.k];
              const nuevoV = actual === o ? '' : o;
              cambia(nuevoV);
              seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(nuevoV === (x.classList.contains('si') ? 'SI' : 'NO'))));
            } }, ico('check'), o === 'SI' ? 'Sí' : 'No');
          seg.append(b);
        });
        ctl = seg;
      } else if (c.t === 'sel') {
        const lista = c.lista.slice(); if (val0 && !lista.includes(val0)) lista.push(val0);
        const s = el('select', { class: 'sel', id, disabled: !editable ? true : null, 'aria-describedby': dd || null, onchange: (e) => cambia(e.target.value) },
          el('option', { value: '', text: 'Elige una opción' }), lista.map((o) => el('option', { value: o, text: o.trim() })));
        s.value = val0 || ''; ctl = s;
      } else if (c.t === 'area') {
        ctl = el('textarea', { class: 'in', id, rows: 3, disabled: !editable ? true : null, 'aria-describedby': dd || null, oninput: (e) => cambia(e.target.value) });
        ctl.value = val0 || '';
      } else if (c.t === 'calc') {
        ctl = el('div', { class: 'calc', 'data-calc': c.k, 'aria-live': 'polite' }, el('b', { text: fmtCalc(val0) }), el('span', { text: UNIDAD_DE[c.k] || '' }));
      } else if (c.t === 'fecha') {
        const desc = d0.fecha_desc === 'SI';
        const input = el('input', { class: 'in', id, type: 'text', autocomplete: 'off', placeholder: 'DD-MMM-AA', maxlength: 12, disabled: (!editable || desc) ? true : null, 'aria-describedby': dd || null,
          oninput: () => { caja.classList.remove('malo'); input.removeAttribute('aria-invalid'); },
          onchange: (e) => {
            const r = leerFecha(e.target.value);
            if (r.error) { caja.classList.add('malo'); input.setAttribute('aria-invalid', 'true'); return; }
            caja.classList.remove('malo');
            if (r.vacio) { cambia(''); return; }
            cambia(r.iso); e.target.value = fmtDMA(r.iso);
          } });
        input.value = fmtDMA(val0 || '');
        const chk = el('label', { class: 'chk' },
          el('input', { type: 'checkbox', id: `${id}-desc`, checked: desc ? true : null, disabled: !editable ? true : null,
            onchange: (e) => {
              const on = e.target.checked;
              if (on) { input.value = ''; input.setAttribute('disabled', ''); caja.classList.remove('malo'); setDatos(eq, { fecha_adq: '', fecha_desc: 'SI' }); }
              else { input.removeAttribute('disabled'); setDatos(eq, { fecha_desc: '' }); input.focus(); }
            } }), 'No se conoce la fecha');
        ctl = el('div', {}, input, chk);
      } else {
        const num = c.t === 'num' || c.t === 'int';
        const input = el('input', { class: 'in', id, type: 'text', inputmode: num ? (c.t === 'int' ? 'numeric' : 'decimal') : 'text', autocomplete: 'off', disabled: !editable ? true : null, 'aria-describedby': dd || null, placeholder: c.t === 'int' ? '0' : null,
          oninput: (e) => { const t = e.target.value; if (num) { const n = C.toNum(t); cambia(n == null ? '' : (c.t === 'int' ? Math.round(n) : n)); } else cambia(t); } });
        input.value = val0 == null ? '' : String(val0);
        ctl = UNIDAD_DE[c.k] ? el('div', { class: 'withu' }, input, el('span', { class: 'u', 'aria-hidden': 'true', text: UNIDAD_DE[c.k] })) : input;
      }
      caja.append(fl, el('div', { class: 'fc' }, ctl, el('div', { class: 'err', id: eid, role: c.t === 'fecha' ? 'alert' : null,
        text: c.t === 'fecha' ? 'No entendí la fecha. Escribe día, mes y año, por ejemplo 09-SEP-24.' : '' })));
      return caja;
    }

    // Termos: «en buen estado» + «desgastados» = total (el Excel recibe total y desgastados, como el formato oficial)
    function tablaTermos(eq, editable) {
      const d0 = datosDe(eq);
      const g = el('div', { class: 'grupo', role: 'group', 'aria-label': 'Termos de la unidad' });
      g.append(el('div', { class: 'trow th', 'aria-hidden': 'true' }, el('span', { text: 'Tamaño' }), el('span', { text: 'En buen estado' }), el('span', { text: 'Desgastados' }), el('span', { style: 'text-align:center', text: 'Total' })));
      TERMOS_TAM.forEach(([k, nombre]) => {
        const c = campoDe(eq, k); const km = k + '_mal';
        const total = d0[k]; const mal = d0[km] || 0;
        const buenos = total == null ? '' : Math.max(0, total - mal);
        const fila = el('div', { class: 'trow' + (esObligatorio(c, d0) && estaVacio(c, d0) ? ' pend' : ''), 'data-k': k, role: 'group', 'aria-label': nombre });
        const ib = el('input', { class: 'in', id: `${eq.id}-${k}_ok`, type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', disabled: !editable ? true : null, 'aria-label': `${nombre}: en buen estado` });
        const im = el('input', { class: 'in', id: `${eq.id}-${km}`, type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', disabled: !editable ? true : null, 'aria-label': `${nombre}: desgastados` });
        ib.value = buenos === '' ? '' : String(buenos); im.value = total == null ? '' : String(mal);
        const recalcular = () => {
          const b = C.toNum(ib.value), m = C.toNum(im.value);
          if (b == null && m == null) { setDatos(eq, { [k]: '', [km]: '' }); return; }
          const bb = Math.max(0, Math.round(b || 0)), mm = Math.max(0, Math.round(m || 0));
          setDatos(eq, { [k]: bb + mm, [km]: mm });
        };
        ib.addEventListener('input', recalcular); im.addEventListener('input', recalcular);
        fila.append(
          el('div', { class: 'nom' }, nombre, el('span', { class: 'pend-tag' }, ico('alert'), 'Pendiente')),
          el('div', { class: 'celda' }, el('span', { 'aria-hidden': 'true', text: 'En buen estado' }), ib),
          el('div', { class: 'celda' }, el('span', { 'aria-hidden': 'true', text: 'Desgastados' }), im),
          el('div', { class: 'tot', 'data-total': k, 'aria-live': 'polite' }, el('b', { text: total == null ? '—' : String(total) }), el('small', { text: 'en total' })));
        g.append(fila);
      });
      return el('div', {}, g, el('p', { class: 'nota' }, ico('info'),
        el('span', { text: '«Desgastados» son los termos que todavía funcionan pero ya muestran mucho uso y están por terminar su vida útil. Si de algún tamaño no hay ninguno, escribe 0.' })));
    }

    // ---------- Piezas ----------
    function estadosDe(eq) {
      const d = datosDe(eq);
      const items = [];
      const it = (txt, tono) => el('span', { class: tono }, el('i', { class: 'pt' }), txt);
      let rail = '';
      if (eq.tipo === 'TERMOS') {
        const t = (d.t9 || 0) + (d.t45 || 0) + (d.t90 || 0);
        const mal = (d.t9_mal || 0) + (d.t45_mal || 0) + (d.t90_mal || 0);
        items.push(it(plural(t, 'termo', 'termos'), ''));
        if (mal) { items.push(it(plural(mal, 'desgastado', 'desgastados'), 'warn')); rail = 'warn'; }
      } else {
        if (d.funciona === 'SI') { items.push(it('Funciona', 'ok')); rail = 'ok'; }
        if (d.funciona === 'NO') { items.push(it('No funciona', 'bad')); rail = 'bad'; }
        const cc = C.condCorta(d.condiciones);
        if (cc) { items.push(it('Condición ' + cc.toLowerCase(), cc === 'Buena' ? 'ok' : cc === 'Regular' ? 'warn' : 'bad')); if (cc !== 'Buena' && rail !== 'bad') rail = cc === 'Regular' ? 'warn' : 'bad'; }
        if (d.calibrados === 'NO' || d.calibracion === 'NO') { items.push(it('Sin calibrar', 'warn')); if (!rail || rail === 'ok') rail = 'warn'; }
        if (d.compartido) items.push(it(`Compartido por las ${d.compartido}`, ''));
      }
      const av = C.avance(eq.tipo, d), falt = av.total - av.llenos;
      items.push(falt ? it(`Faltan ${plural(falt, 'dato', 'datos')}`, 'warn') : it('Completo', 'ok'));
      if (falt && !rail) rail = 'warn';
      if (!falt && !rail) rail = 'ok';
      return { items, rail };
    }

    function tarjeta(eq, editable, abiertaPorDefecto) {
      const def = C.TIPOS[eq.tipo];
      const datos = datosDe(eq);
      const fijo = !def.multiple;
      const abierto = (st.abiertos.has(eq.id) || fijo || abiertaPorDefecto) && !st.cerrados.has(eq.id);
      const caja = el('article', { class: 'eq' + (st.borradores.has(eq.id) ? ' dirty' : '') + (st.flash === eq.id ? ' flash' : ''), 'data-eq': eq.id });
      const fid = `${eq.id}-panel`;
      const sub = def.multiple ? (datos.serie ? `Serie ${datos.serie}` : 'Sin número de serie todavía') : 'Cantidades de la unidad';
      const acc = el('div', { class: 'acc' + (abierto ? ' open' : '') });
      if (!abierto) acc.setAttribute('inert', '');
      const { items, rail } = estadosDe(eq);
      const cab = el('button', { type: 'button', class: 'eqh' + (fijo ? ' fijo' : ''), 'aria-expanded': String(abierto), 'aria-controls': fid,
        onclick: () => {
          if (fijo) return;
          const abre = !acc.classList.contains('open');
          acc.classList.toggle('open', abre); cab.setAttribute('aria-expanded', String(abre));
          if (abre) acc.removeAttribute('inert'); else acc.setAttribute('inert', '');
          if (abre) { st.cerrados.delete(eq.id); st.abiertos.add(eq.id); } else { st.abiertos.delete(eq.id); st.cerrados.add(eq.id); }
        } },
        el('span', { class: 'rail ' + rail, 'aria-hidden': 'true' }),
        el('span', { class: 't' }, el('b', { text: def.titulo(datos) }), el('span', { class: 's', text: sub }), el('span', { class: 'estados' }, items)),
        fijo ? null : ico('chev', 'chev'));
      caja.append(cab);

      const form = el('div', { class: 'form', id: fid, tabindex: '-1' });
      form.append(el('p', { class: 'intro', text: editable
        ? 'Revisa los datos y corrige lo que haga falta. Los marcados como «Pendiente» todavía no tienen información.'
        : 'Estás en modo consulta: puedes ver los datos, pero no modificarlos.' }));
      const secs = [];
      def.campos.filter((c) => !c.oculto && (c.k !== 'compartido' || eq.clues === OFICINAS.clues || datos.compartido)).forEach((c) => { let s = secs.find((x) => x.n === c.sec); if (!s) { s = { n: c.sec, cs: [] }; secs.push(s); } s.cs.push(c); });
      secs.forEach((s, i) => {
        const hid = `${eq.id}-s${i}`;
        const cuerpo = (eq.tipo === 'TERMOS' && s.n === 'Termos')
          ? tablaTermos(eq, editable)
          : el('div', { class: 'grupo' }, s.cs.map((c) => campo(eq, c, editable)));
        form.append(el('section', { class: 'sec', 'aria-labelledby': hid }, el('h4', { id: hid, text: SECCION[s.n] || s.n }), cuerpo));
      });
      const v = C.validar(eq.tipo, datos);
      const msgs = [...v.errores.map((t) => ['e', t]), ...v.avisos.map((t) => ['a', t])];
      if (def.multiple && datos.serie) {
        const rep = equiposDe(eq.clues, eq.tipo).filter((o) => o.id !== eq.id && datosDe(o).serie === datos.serie).length;
        if (rep) msgs.push(['a', 'Este número de serie ya está capturado en otro equipo de la unidad. Revisa que no esté repetido.']);
      }
      if (msgs.length) form.append(el('ul', { class: 'msgs' }, msgs.map(([k, t]) => el('li', { class: k }, ico(k === 'e' ? 'alert' : 'info'), el('span', { text: t })))));
      if (editable && def.multiple) {
        form.append(st.confirmar === eq.id
          ? el('div', { class: 'confirma' }, '¿Eliminar este equipo?', el('button', { type: 'button', class: 'btn bad sm', onclick: () => eliminar(eq), text: 'Sí, eliminar' }), el('button', { type: 'button', class: 'btn ghost sm', onclick: () => { st.confirmar = null; pintar(); }, text: 'Cancelar' }))
          : el('button', { type: 'button', class: 'btn ghost sm quitar', onclick: () => { st.confirmar = eq.id; pintar(); } }, ico('trash'), 'Eliminar equipo'));
      }
      acc.append(form);
      caja.append(acc);
      return caja;
    }

    // Barra flotante de la unidad (vidrio esmerilado, igual que la del SINBA-SIS)
    function dock(u) {
      const lista = sucios();
      const sucio = lista.length > 0;
      const es = estadoEnvio(u.clues);
      const r = resumen(u.clues);
      const pend = r.total - r.llenos;
      const b = el('b', {}, ico(sucio ? 'info' : pend ? 'alert' : (es.k === 'ok' ? 'check' : es.k === 'sin' ? 'send' : 'alert')),
        sucio ? (lista.length > 1 ? `${lista.length} equipos con cambios sin guardar` : 'Tienes cambios sin guardar')
          : pend ? `NO enviada · ${pend === 1 ? 'falta 1 dato' : `faltan ${pend} datos`}`
            : es.k === 'sin' ? 'Todo guardado · falta enviar' : es.k === 'cambios' ? 'Hay cambios sin enviar' : es.k === 'pend' ? 'Completa · falta enviar de nuevo' : 'Revisión enviada');
      const small = pend ? 'Complétalos para poder enviar' : es.e ? `Último envío: ${fmtFechaHora(es.e.enviado_at)}` : 'La información está completa';
      return el('div', { class: 'dock', role: 'region', 'aria-label': 'Acciones de la unidad' },
        el('div', { class: 'dock-estado' + (sucio ? ' cambios' : pend ? ' falta' : ''), 'aria-live': 'polite' }, b, el('small', { text: small })),
        el('div', { class: 'dock-acc' },
          el('button', { type: 'button', class: 'dbtn', 'data-descartar': '1', hidden: !sucio ? true : null, onclick: descartarTodo }, ico('undo'), 'Descartar'),
          el('button', { type: 'button', class: 'dbtn d-guardar', 'data-guardar': '1', disabled: !sucio || st.ocupado ? true : null, onclick: guardarTodo }, ico('save'), st.ocupado === 'guardar' ? 'Guardando…' : 'Guardar cambios'),
          // Con datos faltantes se ve apagado pero responde al toque: explica por qué y lleva al primer pendiente
          el('button', { type: 'button', class: 'dbtn d-enviar', 'data-enviar': '1', disabled: sucio || st.ocupado ? true : null, 'aria-disabled': pend ? 'true' : null, onclick: () => enviar(u),
            title: sucio ? 'Guarda tus cambios para poder enviar' : pend ? 'Completa los datos pendientes para poder enviar' : '' }, ico('send'), st.ocupado === 'enviar' ? 'Enviando…' : (es.k === 'sin' ? 'Enviar revisión' : 'Enviar de nuevo'))));
    }
    // En escritorio la barra de acciones va a la derecha de la botonera inferior, en su misma fila.
    // La botonera es la de la página principal o, en «Mi unidad», la de secciones (vive en el shadow root de quien nos monta).
    const botonera = () => {
      const fuera = host.getRootNode().host;
      return document.getElementById('ndBarra') || document.getElementById('navDock') || (fuera && fuera.getRootNode().querySelector('.dock-sis'));
    };
    function acomodarDock() {
      const nav = botonera();
      const d = host.querySelector('.dock');
      const volver = () => { if (nav && nav.dataset.rfDesp) { nav.style.removeProperty('translate'); nav.style.removeProperty('transition'); delete nav.dataset.rfDesp; } };
      const visible = d && host.getClientRects().length && getComputedStyle(host).visibility !== 'hidden';
      const principal = !!nav && (nav.id === 'ndBarra' || nav.id === 'navDock');
      if (!visible || !nav || !nav.offsetWidth || (principal && document.documentElement.classList.contains('nav-dock-off'))) {
        volver(); if (d) ['position', 'right', 'left', 'bottom', 'margin', 'top'].forEach((k) => d.style.removeProperty(k)); return;
      }
      // Botonera + barra de acciones se centran juntas. Solo se usan medidas de layout (no cambian con la animación)
      const vw = document.documentElement.clientWidth, gap = 8;
      const nw = nav.offsetWidth, nh = nav.offsetHeight, dw = d.offsetWidth, dh = d.offsetHeight;
      const grupoIzq = (vw - (nw + gap + dw)) / 2, navIzq = (vw - nw) / 2;
      // Si no caben en la misma fila, las acciones van arriba sin encimarse
      if (grupoIzq < 8) {
        volver(); ['position', 'right', 'left', 'margin', 'top'].forEach((k) => d.style.removeProperty(k));
        d.style.bottom = (14 + nh + gap) + 'px'; return;
      }
      const desp = Math.round(grupoIzq - navIzq);
      if (String(desp) !== nav.dataset.rfDesp) { nav.style.transition = 'translate .45s cubic-bezier(.34,1.3,.64,1)'; nav.style.translate = desp + 'px 0'; nav.dataset.rfDesp = String(desp); }
      d.style.position = 'fixed'; d.style.margin = '0'; d.style.right = 'auto'; d.style.top = 'auto';
      d.style.left = Math.round(grupoIzq + nw + gap) + 'px';
      d.style.bottom = Math.round(14 + (nh - dh) / 2) + 'px';
    }
    document.addEventListener('click', () => { setTimeout(acomodarDock, 60); setTimeout(acomodarDock, 500); }, true);
    try { if (window.ResizeObserver) { const ro = new ResizeObserver(() => acomodarDock()); ro.observe(host); const n0 = botonera(); if (n0) ro.observe(n0); } } catch (e) { /* sin observador */ }
    window.addEventListener('resize', () => requestAnimationFrame(acomodarDock));
    function refrescarDock() {
      const viejo = host.querySelector('.dock'); const u = unidad(st.sel);
      if (!viejo || !u) return;
      const nuevo = dock(u); nuevo.style.animation = 'none';
      viejo.replaceWith(nuevo);
    }

    // ---------- Pantallas ----------
    function pantallaUnidad() {
      const u = unidad(st.sel);
      if (!u) { st.sel = null; return pantallaLista(); }
      const editable = puedeEditar(u.clues);
      const r = resumen(u.clues);
      const faltan = r.total - r.llenos;
      const kids = [];
      const equiposPend = equiposDe(u.clues).filter((e) => !e._nuevo && C.avance(e.tipo, e.datos).faltan.length);
      kids.push(el('div', { class: 'cab' },
        el('div', { class: 'txt' },
          unico() ? null : el('button', { type: 'button', class: 'link back', onclick: () => { st.sel = null; st.animar = true; pintar(); } }, ico('back'), 'Todas las unidades'),
          el('h2', { text: u.nombre }),
          el('p', { class: 'sub', text: `${u.clues} · ${u.municipio}` })),
        el('div', { class: 'tools' },
          botonActualizar(),
          el('button', { type: 'button', class: 'btn sec', disabled: st.ocupado ? true : null, onclick: () => accionExportar('unidad', u) }, ico('down'), st.ocupado === 'export' ? 'Generando…' : 'Descargar Excel de la unidad'),
          modal ? el('button', { type: 'button', class: 'ib', 'aria-label': 'Cerrar', onclick: onClose }, ico('x')) : null)));

      const es = estadoEnvio(u.clues);
      let msg, tono = '', icono = 'info';
      if (!editable) { msg = 'Solo consulta: tu perfil puede ver esta información pero no modificarla.'; icono = 'lock'; }
      else if (!r.equipos) msg = 'Esta unidad todavía no tiene equipos registrados. Agrega los que tengas en cada paso de la ruta y llena «Termos y termómetros».';
      else if (faltan) { const fichas = equiposPend.length + (r.sinTermos ? 1 : 0); msg = `${faltan === 1 ? 'Falta 1 dato' : `Faltan ${faltan} datos`} en ${plural(fichas, 'equipo', 'equipos')}.`; tono = 'warn'; icono = 'alert'; }
      else { msg = 'Todo al día: la información de esta unidad está completa.'; tono = 'ok'; icono = 'check'; }
      kids.push(el('div', { class: 'avance' },
        el('div', { class: 'linea' }, el('b', {}, String(r.pct), el('small', { text: ' %' })),
          el('div', { class: 'texto ' + tono, role: 'status' }, ico(icono), msg,
            (editable && faltan) ? el('button', { type: 'button', class: 'link', onclick: () => irAlPendiente(u) }, 'Ir al primero') : null)),
        el('div', { class: 'barra' + (r.pct === 100 ? ' ok' : ''), role: 'img', 'aria-label': `Avance de captura: ${r.pct} por ciento` }, el('i', { style: `width:${st.animar ? 0 : r.pct}%`, 'data-w': r.pct })),
        el('div', { class: 'envio-linea' }, ico(es.k === 'ok' ? 'check' : es.k === 'sin' ? 'send' : 'alert'),
          es.k === 'sin' ? (faltan ? 'Aún no has enviado tu revisión: primero completa los datos que faltan.' : 'Aún no has enviado tu revisión.') : `${es.txt} · ${fmtFechaHora(es.e.enviado_at)}${es.e.enviado_por ? ' · ' + es.e.enviado_por : ''}`)));

      const ts = tiposVisibles(u);
      if (!ts.includes(st.tipo)) st.tipo = ts.includes('TERMOS') ? 'TERMOS' : ts[0];
      const riel = el('div', { class: 'riel', role: 'tablist', 'aria-label': 'Tipo de equipo' });
      ts.forEach((t) => {
        const lista = equiposDe(u.clues, t).filter((e) => !e._nuevo);
        const pend = lista.reduce((s, e) => s + C.avance(e.tipo, e.datos).faltan.length, 0);
        const on = st.tipo === t;
        const total = equiposDe(u.clues, t).length;
        riel.append(el('button', { type: 'button', role: 'tab', id: `tab-${t}`, 'aria-selected': String(on), tabindex: on ? '0' : '-1', class: 'tab' + (on ? ' on' : ''), 'data-tipo': t,
          onclick: () => { st.tipo = t; st.foco = `tab-${t}`; st.animar = true; pintar(); } },
          el('span', { class: 'nodo' }, ico(ICONO_TIPO[t]), el('span', { class: 'n' + (total ? '' : ' cero'), text: String(total) })),
          el('strong', { text: C.TIPOS[t].label }),
          el('em', { class: pend || (t === 'TERMOS' && !lista.length) ? 'pend' : '', text: !lista.length ? (t === 'TERMOS' ? 'Por llenar' : 'Sin registros') : (pend ? `${pend} pendientes` : 'Completo') })));
      });
      riel.addEventListener('keydown', (e) => {
        const i = ts.indexOf(st.tipo); let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % ts.length; else if (e.key === 'ArrowLeft') j = (i - 1 + ts.length) % ts.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = ts.length - 1;
        if (j == null) return; e.preventDefault(); st.tipo = ts[j]; st.foco = `tab-${ts[j]}`; st.animar = true; pintar();
      });
      if (ts.length > 1) kids.push(riel);

      const def = C.TIPOS[st.tipo];
      let lista = equiposDe(u.clues, st.tipo);
      if (!def.multiple && !lista.length && editable) {
        const eq = { id: 'nuevo:' + uid(), clues: u.clues, tipo: st.tipo, datos: C.nuevo(st.tipo, u), _nuevo: true, created_at: new Date().toISOString() };
        cache.equipos.push(eq); st.abiertos.add(eq.id); lista = [eq]; // sin borrador: no es un cambio hasta que la persona escriba algo
      }
      const panel = el('div', { role: ts.length > 1 ? 'tabpanel' : null, 'aria-labelledby': ts.length > 1 ? `tab-${st.tipo}` : null });
      if (!lista.length) panel.append(el('div', { class: 'vacio' }, ico(ICONO_TIPO[st.tipo]), el('h3', { text: `Esta unidad no tiene ${def.label.toLowerCase()} registrados` }),
        el('p', { text: editable ? `Si la unidad sí cuenta con ${def.label.toLowerCase()}, agrégalos con el botón de abajo. Si no los tiene, no tienes que hacer nada.` : 'No hay registros para mostrar.' })));
      // En las oficinas no se mezclan los equipos de vacunas de la Jurisdicción con los de las unidades móviles
      const movil = (eq) => !!datosDe(eq).compartido;
      const separar = u.clues === OFICINAS.clues && lista.some(movil) && !lista.every(movil);
      const grupos = separar
        ? [['De vacunas (Jurisdicción)', lista.filter((e) => !movil(e))], ['De las unidades médicas móviles', lista.filter(movil)]]
        : [['', lista]];
      grupos.forEach(([titulo, eqs]) => {
        if (titulo) panel.append(el('div', { class: 'mun-cab' }, el('h3', { text: titulo }), el('span', { text: plural(eqs.length, 'equipo', 'equipos') })));
        eqs.forEach((eq) => panel.append(tarjeta(eq, editable, lista.length === 1 && def.multiple)));
      });
      if (editable && def.multiple) panel.append(el('button', { type: 'button', class: 'add', onclick: () => agregar(u.clues, st.tipo) },
        el('span', { class: 'plus' }, ico('plus')), `Agregar ${lista.length ? 'otro ' : ''}${def.singular.toLowerCase()}`));
      kids.push(panel);

      if (esCaravana(u)) kids.push(el('div', { class: 'aviso', role: 'note', style: 'margin-top:18px;margin-bottom:0' }, ico('info'),
        el('div', { class: 'grow', text: 'Las UMME y FAM no tienen refrigeradores ni congeladores asignados: los de las unidades médicas móviles están registrados en las oficinas de la Jurisdicción.' })));
      kids.push(el('p', { class: 'pie-pag', text: 'Las cámaras frías y los ultracongeladores no se capturan porque la entidad no cuenta con ellos. El municipio, la institución, la jurisdicción, el nombre y la CLUES de la unidad se agregan solos al descargar el Excel.' }));
      if (editable) kids.push(dock(u));
      setTimeout(acomodarDock, 0); setTimeout(acomodarDock, 400); setTimeout(acomodarDock, 1000); setTimeout(acomodarDock, 2000);
      return kids;
    }

    function conmutador() {
      if (unico() || role() === 'CARAVANAS') return null;
      const b = (k, t, icon) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(st.vista === k), onclick: () => { st.vista = k; st.animar = true; pintar(); } }, ico(icon), t);
      return el('div', { class: 'conm', role: 'tablist', 'aria-label': 'Vista del panel' }, b('unidades', 'Unidades', 'fridge'), b('envios', 'Seguimiento de envíos', 'send'));
    }

    // «Exportar ▾»: una sola píldora con las opciones en una lista desplegable
    function menuExportar(etiqueta, opciones) {
      const menu = el('div', { class: 'mx-menu', role: 'menu', hidden: true },
        opciones.map((o) => el('button', { type: 'button', role: 'menuitem', disabled: o.off ? true : null, onclick: () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); o.fn(); } }, o.ico ? ico(o.ico) : null, o.txt)));
      const btn = el('button', { type: 'button', class: 'btn pri', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => {
        e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden));
        if (!menu.hidden) { const cerrar = (ev) => { if (ev.type === 'keydown' && ev.key !== 'Escape') return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', cerrar); document.removeEventListener('keydown', cerrar); }; setTimeout(() => { document.addEventListener('click', cerrar); document.addEventListener('keydown', cerrar); }, 0); }
      } }, ico('down'), etiqueta, ico('chev'));
      return el('div', { class: 'mx' }, btn, menu);
    }
    function cabLista(titulo, sub, extras) {
      return el('div', { class: 'cab' }, el('div', { class: 'txt' }, el('h2', { text: titulo }), el('p', { class: 'sub', text: sub })),
        el('div', { class: 'tools' }, extras, modal ? el('button', { type: 'button', class: 'ib', 'aria-label': 'Cerrar', onclick: onClose }, ico('x')) : null));
    }
    function filtroMunicipio(municipios) {
      if (municipios.length < 2) return null;
      const s = el('select', { class: 'sel', 'aria-label': 'Filtrar por municipio', onchange: (e) => { st.mun = e.target.value; st.animar = true; pintar(); } },
        el('option', { value: '', text: 'Todos los municipios' }), municipios.map((m) => el('option', { value: m, text: m })));
      s.value = st.mun; return s;
    }

    function pantallaLista() {
      const r = role();
      const kids = [];
      const todas = cache.unidades;
      const municipios = [...new Set(todas.map((u) => u.municipio))];
      const delMun = todas.filter((u) => !st.mun || u.municipio === st.mun);
      const info = (u) => { const rs = resumen(u.clues); return { u, rs, estado: !rs.equipos ? 'sin' : (rs.total - rs.llenos ? 'pend' : 'ok') }; };
      const todasInfo = delMun.map(info);
      const contar = (e) => todasInfo.filter((x) => x.estado === e).length;
      const ids = new Set(delMun.map((u) => u.clues));
      const eqs = cache.equipos.filter((e) => !e._nuevo && ids.has(e.clues));
      const malos = eqs.filter((e) => ['REFRIGERADOR', 'CONGELADOR', 'VEHICULO'].includes(e.tipo) && e.datos && e.datos.funciona === 'NO').length;
      const sinCal = eqs.filter((e) => ['REFRIGERADOR', 'CONGELADOR', 'VEHICULO'].includes(e.tipo) && e.datos && e.datos.calibrados === 'NO').length;
      const global = C.resumenUnidad(eqs);
      const visibles = delMun.filter((u) => !st.q || norm(u.nombre + ' ' + u.clues).includes(norm(st.q)));
      const etiquetaExp = r === 'MUNICIPAL' ? 'Descargar Excel de mi municipio' : (st.mun ? `Descargar Excel de ${st.mun}` : 'Descargar Excel de la jurisdicción');
      const n = (t) => eqs.filter((e) => e.tipo === t).length;

      kids.push(cabLista('Diagnóstico de red de frío',
        r === 'VISUALIZADOR_JURISDICCIONAL' ? 'Consulta de los equipos de la red de frío de la jurisdicción (solo lectura).' : 'Elige una unidad para revisar o completar sus equipos. Lo que captura la unidad es lo que ves aquí.',
        [botonActualizar(), menuExportar(st.ocupado === 'export' ? 'Generando…' : 'Exportar', [
          { txt: etiquetaExp, ico: 'down', off: st.ocupado || !visibles.length, fn: () => accionExportar('lista', null, visibles) },
          { txt: 'Un archivo por unidad (.zip)', ico: 'down', off: st.ocupado || !visibles.length, fn: () => accionExportar('zip', null, visibles) }])]));
      kids.push(conmutador());
      kids.push(el('div', { class: 'cinta' },
        el('div', {}, el('span', { text: 'Equipos registrados' }), el('b', { text: String(n('REFRIGERADOR') + n('CONGELADOR') + n('VEHICULO') + n('DATALOGGER')) }), el('small', { text: `${n('REFRIGERADOR')} refrigeradores · ${n('CONGELADOR')} congeladores` })),
        el('div', { class: malos ? 'bad' : '' }, el('span', { text: 'No funcionan' }), el('b', { text: String(malos) }), el('small', { text: malos ? 'Requieren atención' : 'Todos funcionan' })),
        el('div', { class: sinCal ? 'warn' : '' }, el('span', { text: 'Sin calibración' }), el('b', { text: String(sinCal) }), el('small', { text: sinCal ? 'Instrumentos por calibrar' : 'Todo calibrado' })),
        el('div', {}, el('span', { text: 'Avance de captura' }), el('b', { text: global.pct + ' %' }), el('small', { text: `${contar('ok')} de ${delMun.length} unidades completas` }))));

      kids.push(el('div', { class: 'filtros' }, el('div', { class: 'buscar' }, ico('search'),
        el('input', { class: 'in', type: 'search', placeholder: 'Buscar unidad o CLUES', 'aria-label': 'Buscar unidad o CLUES', value: st.q, oninput: (e) => { st.q = e.target.value; st.llenarLista && st.llenarLista(); } })), filtroMunicipio(municipios)));
      const filtro = el('div', { class: 'filtro', role: 'group', 'aria-label': 'Filtrar por estado de captura' });
      [['todas', 'Todas', todasInfo.length], ['pend', 'Con pendientes', contar('pend')], ['ok', 'Completas', contar('ok')], ['sin', 'Sin captura', contar('sin')]].forEach(([k, t, c]) =>
        filtro.append(el('button', { type: 'button', 'aria-pressed': String(st.estado === k), onclick: () => { st.estado = k; st.animar = true; pintar(); } }, t, el('b', { text: String(c) }))));
      kids.push(filtro);

      const cont = el('div', { class: 'ulist' });
      kids.push(cont);
      st.llenarLista = () => {
        cont.replaceChildren();
        const vis = visibles.filter((u) => !st.q || norm(u.nombre + ' ' + u.clues).includes(norm(st.q)))
          .map(info).filter((x) => st.estado === 'todas' || x.estado === st.estado);
        if (!vis.length) cont.append(el('div', { class: 'vacia', text: 'No hay unidades con ese criterio.' }));
        const fila = ({ u, rs, estado }) => {
          const pend = rs.total - rs.llenos;
          const cuenta = (t, txt) => el('span', {}, el('b', { text: String(rs.porTipo[t].n) }), ' ', txt);
          // Qué hay que atender en sus equipos, dicho con todas sus letras
          const rev = [rs.malos ? `${rs.malos} no ${rs.malos === 1 ? 'funciona' : 'funcionan'}` : '', rs.sinCalibrar ? `${rs.sinCalibrar} sin calibrar` : ''].filter(Boolean).join(' · ');
          return el('button', { type: 'button', class: 'urow', onclick: () => { st.sel = u.clues; st.tipo = 'REFRIGERADOR'; st.animar = true; pintar(); } },
            el('div', { class: 'un' }, el('b', { text: u.nombre }), el('span', { text: `${u.municipio} · ${u.clues}` })),
            el('div', { class: 'cnt' }, cuenta('REFRIGERADOR', 'refri'), cuenta('CONGELADOR', 'cong.'), cuenta('VEHICULO', 'veh.'), el('span', {}, el('b', { text: rs.porTipo.TERMOS.n ? '✓' : '—' }), ' termos'), cuenta('DATALOGGER', 'dataloggers')),
            el('div', { class: 'prog' }, el('div', { class: 'barra' + (estado === 'ok' ? ' ok' : ''), role: 'img', 'aria-label': `Avance ${rs.pct} por ciento` }, el('i', { style: `width:${rs.pct}%` })),
              el('span', { class: 'pct', text: estado === 'sin' ? 'Sin captura' : (estado === 'ok' ? 'Completa' : `${rs.pct} % · faltan ${plural(pend, 'dato', 'datos')}`) })),
            el('span', { class: 'est1 ' + (rs.malos ? 'bad' : rev ? 'warn' : estado === 'ok' ? 'ok' : '') }, el('i', { class: 'pt' }), rev || (estado === 'ok' ? 'Al día' : estado === 'sin' ? '—' : 'En captura')),
            ico('right'));
        };
        porMunicipio(cont, vis, todasInfo, (x) => x.u, fila, (g) => `${g.filter((x) => x.estado === 'ok').length} de ${plural(g.length, 'unidad completa', 'unidades completas')}`);
      };
      st.llenarLista();
      return kids;
    }

    function pantallaEnvios() {
      const kids = [];
      const todas = cache.unidades.filter((u) => !u.almacen);
      const municipios = [...new Set(todas.map((u) => u.municipio))];
      const delMun = todas.filter((u) => !st.mun || u.municipio === st.mun);
      const conEstado = delMun.map((u) => ({ u, es: estadoEnvio(u.clues), rs: resumen(u.clues) }));
      const cnt = (k) => conEstado.filter((x) => x.es.k === k).length;
      const env = cnt('ok');
      const total = delMun.length || 1;
      const visibles = conEstado.filter((x) => (!st.q || norm(x.u.nombre + ' ' + x.u.clues).includes(norm(st.q)))
        && (st.envF === 'todas' || (st.envF === 'enviadas' ? x.es.k === 'ok' : x.es.k === st.envF)));
      kids.push(cabLista('Seguimiento de envíos', 'Qué unidades ya revisaron su información y la enviaron. Si una unidad cambia algo después de enviar, aparece como «con cambios».',
        [botonActualizar(),
          el('button', { type: 'button', class: 'btn pri', disabled: !visibles.length ? true : null, onclick: () => descargarSeguimiento(visibles.map((x) => x.u)) }, ico('down'), 'Descargar seguimiento (.csv)')]));
      kids.push(conmutador());
      kids.push(el('div', { class: 'cinta' },
        el('div', { class: 'ok' }, el('span', { text: 'Enviadas' }), el('b', { text: `${env} de ${delMun.length}` }), el('small', { text: `${Math.round(env / total * 100)} % de las unidades` })),
        el('div', { class: cnt('cambios') ? 'warn' : '' }, el('span', { text: 'Con cambios después de enviar' }), el('b', { text: String(cnt('cambios')) }), el('small', { text: cnt('cambios') ? 'Hay que volver a revisarlas' : 'Ninguna' })),
        el('div', {}, el('span', { text: 'Incompletas' }), el('b', { text: String(cnt('pend')) }), el('small', { text: cnt('pend') ? 'No cuentan: deben enviar de nuevo' : 'Ninguna' })),
        el('div', {}, el('span', { text: 'Sin enviar' }), el('b', { text: String(cnt('sin')) }), el('small', { text: cnt('sin') ? 'Todavía no revisan' : 'Todas enviaron' }))));
      kids.push(el('div', { class: 'pilas', role: 'img', 'aria-label': `${env} de ${delMun.length} unidades enviaron su revisión` },
        el('i', { class: 'a', style: `flex:${cnt('ok')}` }), el('i', { class: 'b', style: `flex:${cnt('pend') + cnt('cambios')}` }), el('i', { class: 'c', style: `flex:${cnt('sin')}` })));
      kids.push(el('div', { class: 'filtros' }, el('div', { class: 'buscar' }, ico('search'),
        el('input', { class: 'in', type: 'search', placeholder: 'Buscar unidad o CLUES', 'aria-label': 'Buscar unidad o CLUES', value: st.q, oninput: (e) => { st.q = e.target.value; st.llenarEnvios && st.llenarEnvios(); } })), filtroMunicipio(municipios)));
      const filtro = el('div', { class: 'filtro', role: 'group', 'aria-label': 'Filtrar por estado del envío' });
      [['todas', 'Todas', conEstado.length], ['enviadas', 'Enviadas', env], ['pend', 'Incompletas', cnt('pend')], ['cambios', 'Con cambios', cnt('cambios')], ['sin', 'Sin enviar', cnt('sin')]].forEach(([k, t, c]) =>
        filtro.append(el('button', { type: 'button', 'aria-pressed': String(st.envF === k), onclick: () => { st.envF = k; st.animar = true; pintar(); } }, t, el('b', { text: String(c) }))));
      kids.push(filtro);
      const cont = el('div', { class: 'ulist' });
      kids.push(cont);
      st.llenarEnvios = () => {
        cont.replaceChildren();
        const vis = visibles.filter((x) => !st.q || norm(x.u.nombre + ' ' + x.u.clues).includes(norm(st.q)));
        if (!vis.length) cont.append(el('div', { class: 'vacia', text: 'No hay unidades con ese criterio.' }));
        const fila = ({ u, es, rs }) => {
          const tono = es.k === 'ok' ? 'ok' : es.k === 'sin' ? '' : 'warn';
          const pend = rs.total - rs.llenos;
          return el('button', { type: 'button', class: 'srow', onclick: () => { st.sel = u.clues; st.tipo = 'REFRIGERADOR'; st.vista = 'unidades'; st.animar = true; pintar(); } },
            el('div', { class: 'un' }, el('b', { text: u.nombre }), el('span', { text: `${u.municipio} · ${u.clues}` })),
            el('span', { class: 'est1 ' + tono }, el('i', { class: 'pt' }), es.txt),
            el('div', { class: 'menor' }, es.e ? el('b', { text: fmtFechaHora(es.e.enviado_at) }) : null, es.e ? (es.e.enviado_por || '') : 'Sin envío registrado'),
            el('div', { class: 'menor' }, el('b', { text: pend ? String(pend) : '0' }), 'pendientes'),
            ico('right'));
        };
        porMunicipio(cont, vis, conEstado, (x) => x.u, fila, (g) => `${g.filter((x) => x.es.k === 'ok').length} de ${g.length} enviadas`);
      };
      st.llenarEnvios();
      return kids;
    }

    function pintar() {
      let kids;
      if (st.cargando && !cache.at) kids = [el('div', { class: 'vacia', role: 'status', text: 'Cargando el diagnóstico…' })];
      else if (st.error) kids = [el('div', { class: 'vacia', role: 'alert', text: 'No se pudo cargar: ' + st.error }), el('button', { type: 'button', class: 'btn pri', onclick: () => recargar(true), text: 'Reintentar' })];
      else if (role() === 'UNIDAD' && esHospital(user().clues)) kids = [el('div', { class: 'vacia', role: 'status', text: 'Los hospitales no participan en el diagnóstico de la red de frío: cada uno administra sus equipos con su propio presupuesto.' }),
        modal ? el('button', { type: 'button', class: 'btn sec', onclick: onClose, text: 'Cerrar' }) : null];
      else kids = st.sel ? pantallaUnidad() : (st.vista === 'envios' ? pantallaEnvios() : pantallaLista());
      const y = host.scrollTop;
      host.replaceChildren(...kids.flat().filter(Boolean));
      host.scrollTop = y;
      const barra = host.querySelector('.avance .barra i');
      if (barra) requestAnimationFrame(() => requestAnimationFrame(() => { barra.style.width = barra.dataset.w + '%'; }));
      if (st.animar && !st.cargando) {
        host.querySelectorAll('.cab,.avance,.conm,.cinta,.pilas,.filtros,.filtro,.tab,.eq,.vacio,.add,.ulist,.dock').forEach((n, i) => { n.style.setProperty('--i', Math.min(i, 14)); n.classList.add('in-anim'); });
        st.animar = false;
      }
      st.flash = null;
      if (st.foco) {
        const f = host.querySelector(`[id="${st.foco}"]`);
        if (f) f.focus({ preventScroll: false });
        st.foco = null;
      }
    }

    pintar();
    recargar(false);
    return { recargar, pintar };
  }

  // ── API pública ───────────────────────────────────────────────────────────
  function init(config) { cfg = config; }

  function mount(host) {
    if (!host || !C || !X) return;
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    host.style.display = '';
    host.classList.remove('hidden');
    crearVista(root, { modal: false });
  }

  function openModal() {
    if (!C || !X) return;
    const previo = document.getElementById('redFrioModalHost');
    if (previo) previo.remove();
    const h = el('div', { id: 'redFrioModalHost' });
    document.body.appendChild(h);
    const root = h.attachShadow({ mode: 'open' });
    const cerrar = () => { document.removeEventListener('keydown', onKey); h.remove(); };
    const onKey = (e) => { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', onKey);
    crearVista(root, { modal: true, onClose: cerrar });
  }

  window.RedFrio = { init, mount, openModal, _cargar: cargar, _cache: () => cache, EDIT_ROLES };
})();
