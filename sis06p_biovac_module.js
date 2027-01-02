/**
 * SIS / SINBA -- Captura mensual del concentrado SIS-06-P, portada a la
 * ventana de BioVac (Fase 3), con motor de envío/validación (Fase 4). NO
 * depende de `AppService`/`window.USER` -- usa el cliente Supabase
 * (`estado.db`) y la sesión (`estado.perfil`) de `biovac_ui.js`, y
 * `toast()`/`mostrarCargando()`/`ocultarCargando()` de ese mismo archivo.
 *
 * La unidad captura su concentrado MENSUAL completo (104 variables), NO por
 * día. Afromexicano/Indígena/Migrante son subconteos ilustrativos, subconjunto
 * del total, nunca se suman aparte.
 *
 * Flujo de estatus (motor en supabase/sis06p_estado_engine.sql):
 * BORRADOR (unidad edita libre) -> ENVIADO (unidad ya no edita; municipal/
 * jurisdiccional/admin sí, cada edición se audita automáticamente por
 * trigger) -> VALIDADO (municipal marcó validado; unidad ve "cambios
 * pendientes de aceptar" si hubo correcciones, y la exportación del Excel oficial).
 * Este módulo también sirve como "modo revisión" para roles MUNICIPAL/
 * JURISDICCIONAL/ADMIN: `claveActiva()` resuelve la CLUES objetivo según
 * quién mira, no siempre `estado.perfil.clues`.
 */
(function () {
  let _sisVariablesCache = [];
  let _sis06pCapturasCache = [];
  let _influenzaCapturasCache = [];
  let _covidCapturasOk = false;   // false si la consulta de covid_capturas falló: entonces no se fijan las casillas (el servidor igual aplica la regla)
  let _covidCapturasCache = [];   // capturas semanales de COVID-19 de la unidad (prellenado del SIS-06-P)
  let _ventanaCache = null;
  let _correccionesPendientesCache = [];
  // Filas de sis06p_comparativo (RPC) de la CLUES/mes/año en pantalla: una
  // por biológico con algo que comparar. `null` = todavía no se pudo cargar
  // (en ese caso NO se bloquea el botón Enviar desde aquí -- el servidor
  // igual revisa la conciliación y rechaza el envío con el detalle).
  let _conciliacionCache = null;

  // "Hay captura tecleada que todavía no se guarda". El paloteo SIS-06-P se
  // guarda con su propio botón (a diferencia de Movimiento, que guarda por
  // celda): en una prueba real, una unidad tecleó todo el paloteo, se pasó a
  // la pestaña Movimiento y guardó SOLO esa -- el paloteo nunca llegó al
  // servidor (ni una petición) y no hubo ningún aviso. Ahora se rastrea, se
  // muestra un chip visible y biovac_ui.js pide guardar antes de cambiar de
  // pestaña / mes / unidad; el navegador avisa antes de cerrar la página.
  let _sinGuardar = false;
  function marcarSinGuardar(valor) {
    _sinGuardar = valor;
    const chip = document.getElementById('sis06pChipSinGuardar');
    if (chip) chip.style.display = valor ? 'inline-block' : 'none';
    actualizarDock();
    renderRutaMes();
  }
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    const id = el && el.id;
    if (ev.sisInterno) return;   // casillas fijadas por el sistema (p. ej. COVID-19 desde los reportes semanales): no son cambios de la persona
    if (id && id.indexOf('sisb_') === 0) {
      // Sin ceros a la izquierda: un "5" tecleado sobre un 0 no debe quedar como "05".
      if (el.type === 'number' && /^0\d/.test(el.value)) el.value = el.value.replace(/^0+(?=\d)/, '');
      marcarSinGuardar(true); draftProgramar();
    }
  });
  // Al entrar a una casilla se selecciona lo que tiene (y un 0 suelto se vacía): lo que se teclea reemplaza, no se pega al 0.
  document.addEventListener('focusin', (ev) => {
    const el = ev.target;
    if (!el || !el.id || el.id.indexOf('sisb_') !== 0 || el.type !== 'number' || el.disabled || el.readOnly) return;
    if (el.value === '0') el.value = '';
    else if (typeof el.select === 'function') { try { el.select(); } catch (e) { /* algunos navegadores no seleccionan number */ } }
  });
  window.addEventListener('beforeunload', (ev) => {
    if (_sinGuardar) { draftEscribirYa(); ev.preventDefault(); ev.returnValue = ''; }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && _sinGuardar) draftEscribirYa(); });

  // ---------------------------------------------------------------------------
  // Respaldo local del paloteo. Lo que se teclea se copia al navegador (por
  // persona, CLUES y mes) y solo se borra cuando el servidor confirma el
  // guardado: si se cae el internet, falla el guardado, se cierra la pestaña o
  // se recarga, al volver a abrir el mes se repone lo tecleado y se avisa.
  // ---------------------------------------------------------------------------
  const DRAFT_PREFIJO = 'sis06p_draft_v1:';
  let _draftTimer = null;
  let _ultimoGuardadoFallo = false;

  function esErrorDeRedSIS(err) {
    if (typeof esErrorDeRed === 'function') return esErrorDeRed(err);
    return (typeof navigator !== 'undefined' && navigator.onLine === false)
      || /failed to fetch|networkerror|network request failed|load failed|timeout/i.test(String((err && err.message) || err || ''));
  }

  function draftClave() {
    const activa = datosUnidadActiva();
    const selMes = document.getElementById('selMes');
    const selAnio = document.getElementById('selAnio');
    if (!activa || !estado.perfil || !selMes || !selAnio) return null;
    return DRAFT_PREFIJO + (estado.perfil.id || estado.perfil.usuario || 'anon') + ':' + activa.clues + ':' + selAnio.value + ':' + selMes.value;
  }
  function draftLeer() {
    const k = draftClave();
    if (!k) return null;
    try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; }
  }
  function draftBorrar() {
    clearTimeout(_draftTimer);
    const k = draftClave();
    if (!k) return;
    try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ }
  }
  function draftCapturarDelDom() {
    const valores = {};
    _sisVariablesCache.forEach((v) => {
      const g = (kind) => { const el = document.getElementById('sisb_' + v.fila_excel + '_' + kind); return el ? el.value : ''; };
      valores[v.fila_excel] = [g('total'), g('afro'), g('indigena'), g('migrante')];
    });
    const ajustes = {};
    AJUSTE_KEYS.forEach((k) => { const el = document.getElementById('sisb_ajuste_' + k); if (el && el.value !== '') ajustes[k] = el.value; });
    return { valores, ajustes };
  }
  function draftEscribirYa() {
    clearTimeout(_draftTimer);
    const k = draftClave();
    if (!k || !_sinGuardar || !document.getElementById('sisb_' + ((_sisVariablesCache[0] || {}).fila_excel) + '_total')) return;
    const cap = capturaDelMesActual();
    try {
      localStorage.setItem(k, JSON.stringify(Object.assign(draftCapturarDelDom(), { base: cap ? cap.updated_at || null : null, ts: Date.now() })));
    } catch (e) { /* sin almacenamiento: se sigue sin respaldo */ }
  }
  function draftProgramar() {
    clearTimeout(_draftTimer);
    _draftTimer = setTimeout(draftEscribirYa, 350);
  }

  // Repone en las casillas lo respaldado que difiere de lo guardado en el servidor.
  function draftAplicar(currentReport, soloLectura) {
    const banner = document.getElementById('sis06pBannerBorrador');
    if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
    const d = draftLeer();
    if (!d) return;
    if (soloLectura) { draftBorrar(); return; } // este mes ya no admite captura: nada viejo se aplica
    const base = currentReport ? (currentReport.valores || {}) : {};
    const kinds = ['total', 'afro', 'indigena', 'migrante'];
    let cambios = 0;
    const tocados = [];
    _sisVariablesCache.forEach((v) => {
      const arr = d.valores && d.valores[v.fila_excel];
      if (!arr) return;
      const guardado = base[String(v.fila_excel)] || {};
      kinds.forEach((kind, idx) => {
        const el = document.getElementById('sisb_' + v.fila_excel + '_' + kind);
        if (!el) return;
        if ((Number(arr[idx]) || 0) === (Number(guardado[kind]) || 0)) return;
        el.value = arr[idx];
        tocados.push(el);
        cambios++;
      });
    });
    const ajGuardados = (currentReport && currentReport.ajustes) || {};
    AJUSTE_KEYS.forEach((k) => {
      const el = document.getElementById('sisb_ajuste_' + k);
      if (!el) return;
      const nuevo = d.ajustes && d.ajustes[k] !== undefined ? d.ajustes[k] : '';
      if ((parseFloat(nuevo) || 0) === (parseFloat(ajGuardados[k]) || 0)) return;
      el.value = nuevo;
      tocados.push(el);
      cambios++;
    });
    if (!cambios) { draftBorrar(); return; }
    tocados.forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
    marcarSinGuardar(true);
    const hora = d.ts ? new Date(d.ts).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : '';
    const viejo = (d.base || null) !== ((currentReport && currentReport.updated_at) || null);
    if (banner) {
      banner.setAttribute('role', 'status');
      banner.style.cssText = 'display:block; margin-bottom:14px; padding:11px 14px; border-radius:12px; font-size:12px; font-weight:700; background:var(--warning-bg); color:var(--warning); border:1px solid var(--warning-border);';
      banner.innerHTML = `<span class="material-symbols-rounded" style="font-size:15px; vertical-align:middle;">restore</span>
        Recuperamos tu avance sin guardar${hora ? ' (' + hora + ')' : ''}: son ${cambios} casilla${cambios === 1 ? '' : 's'} distinta${cambios === 1 ? '' : 's'} de lo guardado. Revísalas y toca <b>Guardar</b>.
        ${viejo ? '<br><span style="font-weight:600;">Ojo: este concentrado cambió en el servidor después de tu borrador. Revisa los números antes de guardar.</span>' : ''}
        <button type="button" class="btn-mini btn-secundario" id="btnDescartarBorrador" style="margin-left:8px;"><span class="material-symbols-rounded">undo</span> Descartar y volver a lo guardado</button>`;
      const btn = document.getElementById('btnDescartarBorrador');
      if (btn) btn.addEventListener('click', () => { draftBorrar(); _sinGuardar = false; render(); });
    }
  }

  window.addEventListener('online', () => {
    if (_sinGuardar && _ultimoGuardadoFallo) {
      toast('Regresó la conexión: guardando tu avance…', 'ok');
      save();
    }
  });

  // Catálogo de Influenza (hoja SIS-SS-IE): rubro (r1..r46, el mismo id que
  // guarda el panel Meta-Logro en influenza_capturas.valores) -> categoría/
  // grupo/edad + clave SIS. Copia de INFLUENZA_RUBROS + INFLUENZA_SIS_MAPPING
  // (fuente única real: influenza_module.js:2-72) -- biovac.html no carga
  // influenza_module.js (es de otra página/bundle), así que se duplica aquí.
  // Si cambia allá, hay que reflejarlo aquí. Los ids se asignan en orden
  // (r1, r2, ...), igual que allá.
  const _INF_5_9_19_59 = ['5 a 9 años', '10 a 19 años', '20 a 59 años'];
  const _INF_GRUPOS_DEF = [
    ['Población blanco', 'Primera dosis', ['6 a 11 meses', '12 a 23 meses', '24 a 35 meses', '36 a 47 meses', '48 a 59 meses'], ['BIE01', 'BIE28', 'BIE29', 'BIE30', 'BIE31']],
    ['Población blanco', 'Segunda dosis', ['7 a 11 meses', '12 a 23 meses', '24 a 35 meses', '36 a 47 meses', '48 a 59 meses'], ['BIE04', 'BIE32', 'BIE33', 'BIE34', 'BIE35']],
    ['Población blanco', 'Revacunación', ['18 a 23 meses', '24 a 35 meses', '36 a 47 meses', '48 a 59 meses', '60 años y más'], ['BIE36', 'BIE37', 'BIE38', 'BIE39', 'BIE40']],
    ['Población de riesgo de 5 a 59 años', 'Grupos de riesgo', ['Embarazadas', 'Personal de salud en unidades médicas'], ['BIO96', 'BIO97']],
    ['Población de riesgo de 5 a 59 años', 'Personas que viven con VIH/SIDA', _INF_5_9_19_59, ['BIE09', 'BIE10', 'BIE41']],
    ['Población de riesgo de 5 a 59 años', 'Diabetes mellitus', _INF_5_9_19_59, ['BIE12', 'BIE13', 'BIE42']],
    ['Población de riesgo de 5 a 59 años', 'Obesidad mórbida', _INF_5_9_19_59, ['BIE15', 'BIE16', 'BIE43']],
    ['Población de riesgo de 5 a 59 años', 'Personas con cardiopatías agudas o crónicas', _INF_5_9_19_59, ['BIE18', 'BIE19', 'BIE44']],
    ['Población de riesgo de 5 a 59 años', 'Personas con enfermedad pulmonar crónica, incluye EPOC y asma', _INF_5_9_19_59, ['BIE48', 'BIE49', 'BIE50']],
    ['Población de riesgo de 5 a 59 años', 'Personas con cáncer', _INF_5_9_19_59, ['BIE24', 'BIE25', 'BIE46']],
    ['Población de riesgo de 5 a 59 años', 'Enfermedades cardiacas o pulmonares congénitas, u otros padecimientos crónicos que requieran consumo prolongado de salicilatos', ['5 a 9 años', '10 a 19 años'], ['BIE51', 'BIE52']],
    ['Población de riesgo de 5 a 59 años', 'Personas con insuficiencia renal', _INF_5_9_19_59, ['BIE53', 'BIE54', 'BIE55']],
    ['Población de riesgo de 5 a 59 años', 'Personas con inmunosupresión adquirida por enfermedad o tratamiento, excepto VIH /SIDA', _INF_5_9_19_59, ['BIE56', 'BIE57', 'BIE58']],
    ['Población de riesgo de 5 a 59 años', 'Otros grupos', _INF_5_9_19_59, ['BIE59', 'BIE60', 'BIE61']]
  ];
  const INFLUENZA_FILAS = [];
  _INF_GRUPOS_DEF.forEach(([categoria, grupo, edades, claves]) => {
    edades.forEach((edad, i) => INFLUENZA_FILAS.push({ id: 'r' + (INFLUENZA_FILAS.length + 1), categoria, grupo, edad, clave: claves[i] }));
  });
  const INFLUENZA_SIS_MAPPING = {};
  INFLUENZA_FILAS.forEach((f) => { INFLUENZA_SIS_MAPPING[f.id] = f.clave; });

  // Mismos colores oficiales por biológico que ya usa el resto de SIREVAQ
  // en RDA (window.BIOLOGICO_COLORS en main.js / CLAVE_COLORES en
  // biovac_ui.js) -- aquí mapeados directo por el nombre `biologico` de
  // sis_variables, que no comparte llave con esos otros catálogos. Los
  // pocos biológicos que solo existen en sis_variables (sueros,
  // antitoxinas, "Otros biológicos") no tienen color oficial en RDA -- se
  // quedan con el acento de respaldo en vez de inventarles uno.
  const _SIS_COLOR_POR_BIOLOGICO = {
    'BCG': '#3A86B7',
    'HEPATITIS B': '#C43D3D',
    'HEXAVALENTE ACELULAR DPaT + IPV + Hib + HB': '#9ACD32',
    'DPT': '#E9C46A',
    'ROTAVIRUS RV1': '#264653',
    'NEUMOCÓCICA CONJUGADA (13 VALENTE)': '#3D405B',
    'NEUMOCÓCICA CONJUGADA (20 VALENTE)': '#3D405B',
    'S R P  TRIPLE VIRAL': '#B23A48',
    'SR DOBLE VIRAL': '#7B5EA7',
    'VARICELA*': '#059669',
    'HEPATITIS A': '#4b5563',
    'VPH': '#2A9D8F',
    'Td TETÁNICO DIFTÉRICO': '#5C5C5C',
    'Tdpa': '#E76F51',
    'COVID-19': '#4A4A4A',
    'VSR': '#A66B50'
  };
  function _normBio(str) {
    return String(str || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  }
  const _SIS_COLOR_LOOKUP = Object.fromEntries(
    Object.entries(_SIS_COLOR_POR_BIOLOGICO).map(([k, v]) => [_normBio(k), v])
  );
  const _RESPALDO_HEX = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#14b8a6', '#6366f1'];
  function _hexDeRespaldo(biologico) {
    let hash = 0;
    const str = String(biologico || '');
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    return _RESPALDO_HEX[hash % _RESPALDO_HEX.length];
  }
  // Mezcla un hex con blanco (pct 0-1) -- para el tono claro del degradado
  // del ícono, sin recurrir a un segundo color inventado por biológico.
  function _mezclarConBlanco(hex, pct) {
    const [r, g, b] = hexToRgb(hex).split(',').map((n) => parseInt(n.trim(), 10));
    const mix = (c) => Math.round(c + (255 - c) * pct);
    return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
  }
  // `hexToRgb` es global de biovac_ui.js (cargado antes que este archivo,
  // mismo criterio que MESES/mesNombre).
  function accentDeBiologico(biologico) {
    const hex = _SIS_COLOR_LOOKUP[_normBio(biologico)] || _hexDeRespaldo(biologico);
    return {
      hex,
      light: _mezclarConBlanco(hex, .32),
      glow: `rgba(${hexToRgb(hex)}, .45)`,
      tint: `rgba(${hexToRgb(hex)}, .14)`,
      tintSoft: `rgba(${hexToRgb(hex)}, .07)`,
      wash: `rgba(${hexToRgb(hex)}, .06)`
    };
  }

  // Reutiliza el catálogo global `MESES` ya definido en biovac_ui.js
  // ({v,l}[], cargado antes que este archivo).
  function mesNombre(m) {
    const found = (typeof MESES !== 'undefined' ? MESES : []).find((x) => x.v === Number(m));
    return found ? found.l : String(m);
  }

  // "YYYY-MM-DD" (lo que regresa sis06p_ventana_envio, un `date` de
  // Postgres) -> "30 de septiembre de 2026" -- formato largo en español de
  // México, para que la fecha se lea de corrido en vez de como ISO crudo.
  function fechaLargaMX(fechaIso) {
    if (!fechaIso) return '';
    const [anio, mes, dia] = String(fechaIso).split('-').map(Number);
    if (!anio || !mes || !dia) return String(fechaIso);
    return `${dia} de ${mesNombre(mes).toLowerCase()} de ${anio}`;
  }

  // ---------------------------------------------------------------------------
  // Resolución de la CLUES/unidad "activa": UNIDAD siempre ve la suya propia
  // (selector bloqueado); MUNICIPAL/JURISDICCIONAL/ADMIN ven la que hayan
  // elegido en el selector compartido del encabezado (modo revisión). El
  // valor especial "Jurisdicción (suma)" no es una CLUES real -- SIS-06-P no
  // tiene sentido ahí, se resuelve a null y las pantallas muestran un aviso.
  // ---------------------------------------------------------------------------

  function esRolRevisor() {
    const rol = estado.perfil && estado.perfil.rol;
    return rol === 'MUNICIPAL' || rol === 'JURISDICCIONAL' || rol === 'ADMIN';
  }

  // En el paso Entrega el municipal ve el municipio completo: la unidad fijada ahí solo sirve para la vista previa del CSV,
  // así que sus avisos y su estado («Borrador», «por cuadrar») no deben aparecer en esa pantalla.
  function enEntregaMunicipal() {
    const mg = window.MunicipalGuiado;
    return Boolean(mg && mg.activo && mg.activo() && mg.paso && mg.paso() === 4);
  }
  function datosUnidadActiva() {
    if (!estado.perfil) return null;
    if (estado.perfil.rol === 'UNIDAD') {
      return { clues: estado.perfil.clues, unidad: estado.perfil.unidad, municipio: estado.perfil.municipio };
    }
    // Roles revisores: la CLUES a revisar sale de #selUnidadRevision, NUNCA
    // de #selUnidad -- ese sigue siendo el municipio/hospital de Movimiento
    // (dos vistas separadas a propósito, ver biovac_ui.js).
    const selVal = document.getElementById('selUnidadRevision')?.value;
    if (!selVal) return null;
    const u = (estado.unidadesClues || estado.unidades || []).find((x) => x.id === selVal);
    if (!u) return null;
    return { clues: u.clues, unidad: u.nombre, municipio: u.municipio };
  }

  // Cada init() lee los datos de UNA unidad con varias consultas seguidas. Si el municipal cambia de unidad (o de mes) mientras
  // una lectura sigue en curso, la lectura vieja NO debe pisar la caché ni repintar la pantalla de la unidad nueva: terminaba
  // al último y dejaba a una unidad por validar con el estado «Validado» (y sin botón Validar) de la anterior.
  let _initSeq = 0;

  // opts.soloEstado: relee los datos de la unidad pero NO repinta el paloteo (lo usa el revisor que cambia de unidad o de
  // mes estando en la hoja Movimiento): la barra de acciones sigue a la unidad sin el costo de dibujar 104 filas ocultas.
  async function init(opts) {
    const seq = ++_initSeq;
    const activa = datosUnidadActiva();
    // Mientras se leen los datos de la unidad nueva, el revisor no debe ver (ni pulsar) Validar con el estado de la anterior.
    if (!esUnidadSesion()) { const bv = document.getElementById('btnMarcarValidado'); if (bv) bv.style.display = 'none'; }
    const container = document.getElementById('sis06pCaptureGroupsContainer');
    if (!activa) {
      if (container) container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--muted); font-style:italic;">Selecciona una unidad (CLUES) específica arriba — "Jurisdicción (suma)" no aplica a SIS-06-P.</div>';
      renderCEH();
      renderInfluenza();
      sincronizarBotonesAccion();
      actualizarDock();
      return;
    }
    try {
      if (_sisVariablesCache.length === 0) {
        const { data: vars, error: e1 } = await estado.db.from('sis_variables').select('*').eq('activo', true).order('orden');
        if (e1) throw e1;
        _sisVariablesCache = vars || [];
      }

      const { data: capturas, error: e2 } = await estado.db.from('sis06p_capturas').select('*').eq('clues', activa.clues);
      if (e2) throw e2;
      if (seq !== _initSeq) return;
      _sis06pCapturasCache = capturas || [];

      const { data: capturasInf, error: e3 } = await estado.db.from('influenza_capturas').select('id, fecha, valores, sin_movimiento, capturado_por, anio_campana, municipio, unidad').eq('clues', activa.clues);
      if (e3) throw e3;
      if (seq !== _initSeq) return;
      _influenzaCapturasCache = capturasInf || [];

      // COVID-19 (captura semanal con marca): solo prellena; si la tabla no responde, el SIS se captura a mano como siempre.
      try {
        const { data: capturasCov, error: eCov } = await estado.db.from('covid_capturas').select('id, fecha, valores, anio_campana').eq('clues', activa.clues);
        if (seq !== _initSeq) return;
        _covidCapturasCache = eCov ? [] : (capturasCov || []);
        _covidCapturasOk = !eCov;
      } catch (eCovx) { _covidCapturasCache = []; _covidCapturasOk = false; }

      const mes = Number(document.getElementById('selMes').value);
      const anio = Number(document.getElementById('selAnio').value);
      const { data: ventana, error: e4 } = await estado.db.rpc('sis06p_ventana_envio', { p_anio: anio, p_mes: mes });
      if (seq !== _initSeq) return;
      if (e4) { console.warn('[SIS-06-P] Error cargando ventana:', e4); _ventanaCache = null; }
      else _ventanaCache = (ventana && ventana[0]) || null;
      if (window.__biovacRefrescarPorVentana) window.__biovacRefrescarPorVentana();

      await cargarCorreccionesPendientes(activa.clues);
      await cargarConciliacion(activa.clues);
      if (seq !== _initSeq) return;

      if (opts && opts.soloEstado) { sincronizarBotonesAccion(); renderRutaMes(); actualizarDock(); }
      else render();
    } catch (err) {
      console.error('[SIS-06-P] Error al cargar:', err);
      toast(esErrorDeRedSIS(err)
        ? 'No se pudo cargar tu SIS: sin conexión o conexión inestable. Revisa tu internet y vuelve a intentar (lo que tengas respaldado en este dispositivo no se pierde).'
        : 'Error al cargar SIS-06-P: ' + err.message, 'error');
    }
  }

  async function cargarCorreccionesPendientes(clues) {
    const { data, error } = await estado.db.from('sis06p_correcciones')
      .select('*').eq('clues', clues).eq('tipo', 'EDICION_MUNICIPAL').eq('reconocido_por_unidad', false)
      .order('creado_en', { ascending: false });
    if (error) { console.warn('[SIS-06-P] Error cargando correcciones pendientes:', error); _correccionesPendientesCache = []; return; }
    _correccionesPendientesCache = data || [];
  }

  const SUBCONTEO_LABEL = { total: 'Total', afro: 'Afromexicano', indigena: 'Indígena', migrante: 'Migrante' };

  function labelDeFila(filaExcel) {
    const v = _sisVariablesCache.find((x) => Number(x.fila_excel) === Number(filaExcel));
    if (!v) return `Fila ${filaExcel}`;
    // Mismo criterio de deduplicación que la tabla de captura: no repetir
    // dosis si es idéntica al grupo poblacional (así vienen varias filas en
    // la hoja real), y sumar la edad cuando la fila la trae, para que dos
    // filas que solo se distinguen por edad (Td, VPH) no se vean iguales
    // en este panel tampoco.
    const descripcion = (v.dosis && v.dosis !== v.grupo_poblacional)
      ? `${v.grupo_poblacional || ''} · ${v.dosis}`
      : (v.grupo_poblacional || v.dosis || '');
    return `${v.biologico} — ${descripcion}${v.edad ? ' (' + v.edad + ')' : ''}`;
  }

  // Las correcciones del mes se juntan por celda: si el municipal cambió una cifra de 4 a 5 y luego de 5 a 4, la celda quedó igual y
  // no hay nada que revisar (antes salían como 6 «correcciones» que al abrir la unidad no se veían por ningún lado).
  // Cada grupo conserva todos los ids para aceptarlos juntos.
  function correccionesNetasDelMes() {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const grupos = new Map();
    _correccionesPendientesCache
      .filter((c) => Number(c.mes) === mes && Number(c.anio) === anio)
      .slice().sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)))
      .forEach((c) => {
        const k = `${c.fila_excel}|${c.subconteo}|${c.detalle}`;
        const g = grupos.get(k);
        if (!g) grupos.set(k, { ...c, ids: [c.id], valor_inicial: c.valor_anterior });
        else { g.ids.push(c.id); g.valor_nuevo = c.valor_nuevo; g.usuario = c.usuario; g.creado_en = c.creado_en; }
      });
    return Array.from(grupos.values()).filter((g) => String(g.valor_inicial) !== String(g.valor_nuevo));
  }

  // La unidad NO acepta nada: lo que el municipal acomoda al revisar es lo definitivo (la unidad no está todo el tiempo en su
  // computadora y un «no acepto» dejaría el mes sin cuadrar). Por eso aquí solo se le INFORMA lo que se cambió, una vez, y al
  // mostrarlo queda visto de forma automática. El revisor no ve este panel.
  const _vistasAuto = new Set();
  function renderPanelCambiosPendientes() {
    const panel = document.getElementById('sis06pPanelCambiosPendientes');
    const lista = document.getElementById('sis06pListaCambiosPendientes');
    if (!panel || !lista) return;

    const esUnidad = estado.perfil.rol === 'UNIDAD';
    const netas = esUnidad ? correccionesNetasDelMes() : [];
    if (netas.length === 0) {
      panel.style.display = 'none';
      return;
    }
    panel.style.display = 'block';
    const titulo = panel.querySelector('strong');
    const ayuda = panel.querySelector('p');
    const btnTodos = document.getElementById('btnAceptarTodosCambios');
    if (titulo) titulo.textContent = 'Tu municipal ajustó información de tu SIS';
    if (ayuda) ayuda.textContent = 'Solo para que lo sepas: lo que quedó ya es lo definitivo y no tienes que aceptar nada. Las cifras que quedaron igual que al inicio no se cuentan.';
    if (btnTodos) btnTodos.style.display = 'none';
    lista.innerHTML = netas.map((c) => `
      <div style="background:#fff; border:1px solid var(--warning-border); border-radius:10px; padding:8px 12px;">
        <div style="font-size:11.5px;">
          <strong>${c.fila_excel != null ? labelDeFila(c.fila_excel) : escHtmlBV(c.detalle || 'Ajuste')}</strong>${c.subconteo ? ' — ' + (SUBCONTEO_LABEL[c.subconteo] || c.subconteo) : ''}:
          <span style="color:var(--muted); text-decoration:line-through;">${escHtmlBV(c.valor_inicial)}</span>
          <span class="material-symbols-rounded" style="font-size:12px; vertical-align:middle;">arrow_forward</span>
          <strong style="color:var(--warning);">${escHtmlBV(c.valor_nuevo)}</strong>
          <span style="color:var(--muted);"> — ${escHtmlBV(c.usuario)}, ${new Date(c.creado_en).toLocaleDateString('es-MX')}</span>
        </div>
      </div>
    `).join('');

    // Visto automático (una sola vez por captura): la próxima vez que abra su SIS ya no aparece
    const captura = _sis06pCapturasCache.find((r) => Number(r.mes) === Number(document.getElementById('selMes').value) && Number(r.anio) === Number(document.getElementById('selAnio').value));
    if (captura && !_vistasAuto.has(captura.id)) {
      _vistasAuto.add(captura.id);
      estado.db.rpc('sis06p_reconocer_todas', { p_captura_id: captura.id, p_usuario: nombreCompletoDePerfil(estado.perfil) })
        .then((r) => { if (r && r.error) console.warn('[SIS-06-P] No se pudo marcar como vistos los ajustes del municipal:', r.error); }, () => {});
    }
  }


  async function aceptarTodosCambios() {
    const activa = datosUnidadActiva();
    const currentReport = _sis06pCapturasCache.find((r) => Number(r.mes) === Number(document.getElementById('selMes').value) && Number(r.anio) === Number(document.getElementById('selAnio').value));
    if (!currentReport) return;
    try {
      const { error } = await estado.db.rpc('sis06p_reconocer_todas', { p_captura_id: currentReport.id, p_usuario: nombreCompletoDePerfil(estado.perfil) });
      if (error) throw error;
      await cargarCorreccionesPendientes(activa.clues);
      renderPanelCambiosPendientes();
      toast('Todos los cambios fueron aceptados.', 'ok');
    } catch (err) {
      toast('Error al aceptar los cambios: ' + err.message, 'error');
    }
  }

  async function cargarConciliacion(clues) {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const [{ data, error }, porVacuna] = await Promise.all([
      estado.db.rpc('sis06p_comparativo', { p_mes: mes, p_anio: anio, p_clues: clues }),
      filasCovidPorVacuna(clues, mes, anio)
    ]);
    // Respuesta tardía de otra unidad/mes: no debe pisar la conciliación de la que se está viendo ahora.
    { const act = datosUnidadActiva(); if (!act || act.clues !== clues || Number(document.getElementById('selMes').value) !== mes || Number(document.getElementById('selAnio').value) !== anio) return; }
    if (error) {
      console.warn('[SIS-06-P] Error cargando conciliación con Movimiento:', error);
      _conciliacionCache = null;
      actualizarBotonEnviar();
      return;
    }
    _conciliacionCache = (data || []).concat(porVacuna);
    actualizarBotonEnviar();
  }

  // COVID-19 por vacuna: el comparativo suma Moderna y Pfizer, así que desde dic-2026 también deben coincidir los reportes
  // semanales con cada columna del Movimiento (el servidor aplica el mismo candado: _sis06p_diferencias_texto).
  async function filasCovidPorVacuna(clues, mes, anio) {
    if (anio * 12 + mes < 2026 * 12 + 12) return [];
    try {
      const { data, error } = await estado.db.rpc('covid_cuadre_marcas', { p_mes: mes, p_anio: anio, p_clues: clues });
      if (error) return [];
      return (data || []).filter((f) => f.exige && !f.con_excepcion).map((f) => ({
        clues: f.clues, grupo: 'COVID-VACUNA-' + f.columna, claves: [], coincide: false,
        etiqueta: `COVID-19 ${f.etiqueta}: reportes semanales contra Movimiento`,
        paloteo: Number(f.semanal), aplicado: Number(f.movimiento), ajuste_paloteo: 0, ajuste_aplicado: 0
      }));
    } catch (_) { return []; }
  }

  // Estado del botón Enviar (habilitado, color rojo con «≠» y su explicación) según la conciliación ACTUAL. Se llama desde
  // todos los lugares que la releen, para que el botón, el aviso y el globito nunca digan cosas distintas.
  function actualizarBotonEnviar() {
    // Revisores: «Marcar como Validado» muestra en rojo con «≠» cuando paloteo y Movimiento no coinciden (el servidor
    // también lo rechaza). Sigue pulsable para ver en qué difiere y, ADMIN/JURISDICCIONAL, autorizar excepción.
    const bv = document.getElementById('btnMarcarValidado');
    if (bv && !esUnidadSesion()) {
      const noCuadra = hayDiferenciasConciliacion();
      bv.classList.toggle('con-diferencias', noCuadra);
      bv.title = noCuadra ? 'El paloteo SIS-06-P y el Movimiento de Biológico no coinciden — no se puede validar hasta corregirlo' : 'Marcar como validado';
    }
    const b = document.getElementById('btnEnviarSIS06P');
    if (!b || b.style.display === 'none') return;
    if (esAdminSesion()) {
      // ADMIN envía en cualquier fecha; solo la conciliación paloteo = Movimiento se mantiene.
      b.disabled = false;
      const noC = hayDiferenciasConciliacion();
      b.classList.toggle('con-diferencias', noC);
      b.title = noC ? 'El paloteo SIS-06-P y el Movimiento de Biológico no coinciden — púlsalo para ver en qué' : 'Enviar el SINBA-SIS de esta unidad (sin límite de fechas)';
      return;
    }
    if (!esUnidadSesion()) return;
    const fuera = !(_ventanaCache && _ventanaCache.dentro_envio);
    const noConcilia = hayDiferenciasConciliacion();
    b.disabled = fuera;
    b.classList.toggle('con-diferencias', !fuera && noConcilia);
    b.title = fuera
      ? 'Fuera de la ventana de envío'
      : noConcilia ? 'El paloteo SIS-06-P y el Movimiento de Biológico no coinciden — púlsalo para ver en qué' : 'Enviar el SINBA-SIS para validación';
  }

  function hayDiferenciasConciliacion() {
    return Array.isArray(_conciliacionCache) && _conciliacionCache.some((f) => !f.coincide);
  }

  // Tarjeta "Conciliación con Movimiento de Biológico": el paloteo y el
  // Movimiento son un solo documento (el SIS) y sus dosis aplicadas tienen
  // que ser iguales, biológico por biológico. Mismo cálculo que hace el
  // servidor para bloquear Enviar/Validar (RPC sis06p_comparativo).
  // Comodín de sustitución (regla federal): si se aplicó SRP en lugar de SR
  // (o TdPa en lugar de DPT), el paloteo lo reporta como SR/DPT pero el
  // Movimiento lo da de baja como SRP/TdPa. La unidad declara aquí cuántas
  // dosis fueron; sin ese dato la diferencia bloquea el envío como cualquier
  // otra. Se guarda con el botón Guardar del paloteo (columna `ajustes`).
  const AJUSTES_DEF = [
    { idx: 0, a: 'SR', b: 'SRP', claves: ['SR', 'SRP'], sisA: 'SR DOBLE VIRAL', sisB: 'S R P  TRIPLE VIRAL', keyFwd: 'SRP_COMO_SR', keyRev: 'SR_COMO_SRP' },
    { idx: 1, a: 'DPT', b: 'TdPa', claves: ['DPT', 'TDPA'], sisA: 'DPT', sisB: 'Tdpa', keyFwd: 'TDPA_COMO_DPT', keyRev: 'DPT_COMO_TDPA' }
  ];
  const AJUSTE_KEYS = AJUSTES_DEF.reduce((acc, d) => acc.concat([d.keyFwd, d.keyRev]), []);

  const _num2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

  // COVID-19: las dosis del mes salen de los reportes semanales de la unidad (Moderna + Pfizer sumadas; el SIS-06-P no
  // distingue marca) y NO se capturan ni se corrigen en esta hoja: si se pudieran teclear aquí, el SIS dejaría de coincidir
  // con los reportes semanales y con el Movimiento. Para cambiar una cifra se corrige el reporte semanal de COVID-19.
  // El servidor aplica la misma regla (trigger trg_sis06p_06_covid), esto solo la hace visible. Los subconteos
  // (afromexicano/indígena/migrante) sí se siguen capturando aquí.
  function covidDelMesPorClave() {
    const C = window.CovidCaptura;
    if (!C || !_covidCapturasOk) return null;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    if (anio * 12 + mes < 2026 * 12 + 10) return null;   // antes de la campaña 2026-27 no hay reportes semanales: se queda como estaba
    const semanas = C.delMes(_covidCapturasCache, mes, anio);
    return { semanas, porClave: C.sisPorClave(semanas) };
  }

  // Dosis del mes por marca según los reportes semanales: es lo que va en cada columna del Movimiento (lo usa sis_mov_guia.js).
  function covidMovimiento() {
    const datos = covidDelMesPorClave();
    if (!datos) return null;
    const t = { semanas: datos.semanas.length, modNino: 0, modAdulto: 0, pfizer: 0 };
    datos.semanas.forEach((w) => {
      const v = w.valores || {};
      ['c1', 'c2'].forEach((r) => { t.modNino += Number(v.MODERNA && v.MODERNA[r]) || 0; });
      ['c3', 'c4', 'c5', 'c6'].forEach((r) => { t.modAdulto += Number(v.MODERNA && v.MODERNA[r]) || 0; t.pfizer += Number(v.PFIZER && v.PFIZER[r]) || 0; });
    });
    return t;
  }

  // Devuelve la función que fija las casillas (se llama DESPUÉS de restaurar el borrador local, para que no la pise).
  function bloquearCovidSis06p(body, vars) {
    const datos = covidDelMesPorClave();
    if (!datos) return null;
    const claves = new Set(Object.keys(datos.porClave).concat(['VCV40']));
    const filas = vars.filter((v) => v.clave_general && claves.has(v.clave_general));
    const aviso = document.createElement('div');
    aviso.setAttribute('role', 'note');
    aviso.style.cssText = 'margin:8px 10px; padding:8px 12px; border:1px solid #cbd5e1; border-radius:10px; background:#f8fafc; color:#334155; font-size:12px; display:flex; gap:8px; align-items:center; flex-wrap:wrap;';
    // Con el SINBA-SIS ya enviado se muestra LO QUE SE ENVIÓ (guardado en el servidor), no la suma de las semanas: en
    // octubre-2026 hay hojas tecleadas a mano sin reporte semanal y se veían en 0 aunque sí tenían dosis.
    const captura = capturaDelMesActual();
    const enviado = Boolean(captura && captura.estado !== 'BORRADOR');
    const guardado = (v) => {
      const c = captura && captura.valores && captura.valores[String(v.fila_excel)];
      return Number(c && c.total) || 0;
    };
    const sumaGuardada = enviado ? filas.reduce((a, v) => a + guardado(v), 0) : 0;
    const sumaSemanas = filas.reduce((a, v) => a + (datos.porClave[v.clave_general] || 0), 0);
    const distinto = enviado && filas.some((v) => guardado(v) !== (datos.porClave[v.clave_general] || 0));
    aviso.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:16px;">lock</span><span>' + (distinto
      ? 'Se muestra lo que se envió en este SINBA-SIS (' + sumaGuardada + ' dosis). No coincide con los reportes semanales de COVID-19 del mes (' + (datos.semanas.length ? sumaSemanas + ' dosis' : 'no hay ninguno') + '). Al corregir o agregar una semana, esta hoja se actualiza con las semanas.'
      : datos.semanas.length
        ? 'Los totales vienen de tus reportes semanales de COVID-19 (' + datos.semanas.length + ' de este mes; Moderna y Pfizer sumadas) y no se editan aquí. Si una cifra está mal, corrige el reporte semanal.'
        : 'Aún no hay reportes semanales de COVID-19 en este mes, por eso los totales están en 0. Captura tus reportes semanales y aparecerán aquí.') + '</span>';
    if (!esUnidadSesion() && enviado) {
      const editar = document.createElement('button');
      editar.type = 'button';
      editar.className = 'btn-mini btn-secundario';
      editar.setAttribute('data-corregir-covid', '');
      editar.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:16px;">edit_note</span> Editar semanas de COVID-19';
      editar.addEventListener('click', abrirEditorCovid);
      aviso.appendChild(editar);
    }
    if (esUnidadSesion()) {
      const ir = document.createElement('button');
      ir.type = 'button';
      ir.className = 'btn-mini btn-secundario';
      ir.setAttribute('data-ir-covid', '');
      ir.title = 'Edita aquí las semanas de COVID-19 de este mes o agrega la que falte (se sincroniza con tu panel de COVID-19)';
      ir.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:16px;">edit_note</span> Editar mis semanas de COVID-19';
      ir.addEventListener('click', irAReportesCovid);
      aviso.appendChild(ir);
    }
    body.insertBefore(aviso, body.firstChild);
    return () => {
      filas.forEach((v) => {
        const el = document.getElementById('sisb_' + v.fila_excel + '_total');
        if (!el) return;
        const total = enviado ? guardado(v) : (datos.porClave[v.clave_general] || 0);
        el.value = total > 0 ? total : '';
        el.readOnly = true;
        el.setAttribute('aria-readonly', 'true');
        el.tabIndex = -1;
        el.title = 'Viene de tus reportes semanales de COVID-19: corrígelo allá, no aquí';
        el.style.background = '#f1f5f9';
        const evento = new Event('input', { bubbles: true });
        evento.sisInterno = true;   // revalida los subconteos sin marcar el SIS como «cambios sin guardar»
        el.dispatchEvent(evento);
      });
    };
  }

  // Paloteo de un biológico SIS tal como está EN PANTALLA (lo que se está
  // tecleando, sin guardar): suma de los totales de sus variables, con la
  // media dosis contando ½ igual que el servidor. null si esas celdas no
  // están pintadas (se usa entonces lo guardado).
  function paloteoVivo(sisBio) {
    const vars = _sisVariablesCache.filter((v) => v.biologico === sisBio);
    let total = 0; let hay = false;
    vars.forEach((v) => {
      const el = document.getElementById(`sisb_${v.fila_excel}_total`);
      if (!el) return;
      hay = true;
      total += (parseFloat(el.value) || 0) * (v.media_dosis ? 0.5 : 1);
    });
    return hay ? _num2(total) : null;
  }

  function ajusteVivo(key, currentReport) {
    const el = document.getElementById(`sisb_ajuste_${key}`);
    if (el) return _num2(parseFloat(el.value));
    return _num2(((currentReport && currentReport.ajustes) || {})[key]);
  }

  // Radiografía de un par (A = SR/DPT, B = SRP/TdPa) SIN comodín: el servidor
  // devuelve las filas con el comodín ya sumado, aquí se le resta para ver
  // las cifras crudas. El paloteo es el de la pantalla (en vivo); el aplicado
  // es el último guardado en Movimiento. Una sustitución solo MUEVE dosis de
  // un lado a otro y nunca cambia el total del par.
  function analisisPar(d) {
    const filas = _conciliacionCache || [];
    const buscar = (clave) => filas.find((f) => (f.claves || []).length === 1 && f.claves[0] === clave);
    const fa = buscar(d.claves[0]);
    const fb = buscar(d.claves[1]);
    const vivoA = paloteoVivo(d.sisA);
    const vivoB = paloteoVivo(d.sisB);
    const pA = vivoA !== null ? vivoA : _num2(fa ? Number(fa.paloteo) - Number(fa.ajuste_paloteo || 0) : 0);
    const pB = vivoB !== null ? vivoB : _num2(fb ? Number(fb.paloteo) - Number(fb.ajuste_paloteo || 0) : 0);
    const aA = _num2(fa ? Number(fa.aplicado) - Number(fa.ajuste_aplicado || 0) : 0);
    const aB = _num2(fb ? Number(fb.aplicado) - Number(fb.ajuste_aplicado || 0) : 0);
    return {
      pA, aA, pB, aB,
      exceso: _num2(pA - aA),     // paloteo de A de más (negativo: de menos)
      faltante: _num2(aB - pB),   // paloteo de B de menos (negativo: de más)
      difTotal: _num2((pA + pB) - (aA + aB)),
      limiteFwd: Math.max(0, Math.min(pA, aB)),  // B aplicada y reportada como A
      limiteRev: Math.max(0, Math.min(pB, aA))   // A aplicada y reportada como B
    };
  }

  // Diagnóstico en palabras de un par, a partir de las cifras crudas y del
  // comodín tecleado/guardado aj = { fwd, rev }. Lo usan el panel del paloteo
  // y el aviso por biológico en Movimiento (mismo texto en los dos). Las
  // dosis DESECHADAS no cuentan como aplicadas, así que un caso híbrido --
  // 8 SR reales + 10 SRP reportadas como SR: paloteo SR 18 / SRP 10;
  // Movimiento SR 8 (+2 desechadas) / SRP 20 -- da exceso 10 = faltante 10 y
  // el comodín correcto es 10 (SRP reportadas como SR). Sentido contrario
  // (SR aplicada y reportada como SRP): exceso y faltante salen NEGATIVOS e
  // iguales.
  // Devuelve { texto, color, sug: {dir:'fwd'|'rev', n, parcial} | null, cuadra }.
  function diagnosticoPar(d, x, aj) {
    const fwd = _num2(aj && aj.fwd); const rev = _num2(aj && aj.rev);
    const par = `${d.a} + ${d.b}`;
    const nombre = (dir) => (dir === 'fwd' ? `${d.b} aplicadas y reportadas como ${d.a}` : `${d.a} aplicadas y reportadas como ${d.b}`);
    const resA = _num2((x.pA + rev) - (x.aA + fwd));
    const resB = _num2((x.pB + fwd) - (x.aB + rev));
    const hayTeclado = fwd > 0 || rev > 0;

    let sug = null;
    if (x.exceso !== 0 && x.exceso === x.faltante) sug = { dir: x.exceso > 0 ? 'fwd' : 'rev', n: Math.abs(x.exceso), parcial: false };
    else if (x.exceso > 0 && x.faltante > 0) sug = { dir: 'fwd', n: Math.min(x.exceso, x.faltante), parcial: true };
    else if (x.exceso < 0 && x.faltante < 0) sug = { dir: 'rev', n: Math.min(-x.exceso, -x.faltante), parcial: true };

    const nota = ' (las desechadas no cuentan como aplicadas)';
    const noEsSustitucion = `${par} sumados difieren en ${Math.abs(x.difTotal)} dosis (paloteo ${_num2(x.pA + x.pB)} vs Movimiento ${_num2(x.aA + x.aB)}). Una sustitución solo pasa dosis de una vacuna a la otra y no cambia el total: eso es un error de captura, corrige el paloteo o las "aplicadas" del Movimiento${nota}.`;
    let texto = ''; let color = 'var(--warning)'; let cuadra = false;
    if (fwd > x.limiteFwd) {
      color = 'var(--error, #b3261e)';
      texto = `El comodín de ${nombre('fwd')} (${fwd}) NO se aplicaría: es mayor a lo capturado (máximo ${x.limiteFwd}).`;
    } else if (rev > x.limiteRev) {
      color = 'var(--error, #b3261e)';
      texto = `El comodín de ${nombre('rev')} (${rev}) NO se aplicaría: es mayor a lo capturado (máximo ${x.limiteRev}).`;
    } else if (fwd > 0 && rev > 0) {
      texto = 'Capturaste comodín en los dos sentidos. Normalmente solo aplica uno: revisa cuál de las dos sustituciones fue la real.';
    } else if (hayTeclado && resA === 0 && resB === 0) {
      color = 'var(--success)'; cuadra = true;
      texto = `Cuadra: ${fwd > 0 ? `${fwd} dosis de ${nombre('fwd')}` : `${rev} dosis de ${nombre('rev')}`}.`;
    } else if (hayTeclado) {
      texto = `Con ese comodín todavía quedan diferencias (${d.a}: ${resA > 0 ? '+' : ''}${resA}, ${d.b}: ${resB > 0 ? '+' : ''}${resB}). ${x.difTotal !== 0 ? noEsSustitucion : (sug ? `La cantidad que sí lo explica es ${sug.n}.` : '')}`;
    } else if (sug && !sug.parcial) {
      texto = `La diferencia se explica por sustitución: ${sug.n} dosis de ${nombre(sug.dir)}.`;
    } else if (sug) {
      texto = `Solo una parte es sustitución (hasta ${sug.n} dosis de ${nombre(sug.dir)}). ${noEsSustitucion}`;
    } else if (x.difTotal !== 0) {
      texto = noEsSustitucion;
    }
    return { texto, color, sug, cuadra };
  }

  let _comodinSoloLectura = false;
  let _comodinReport = null;

  function htmlAjustes(soloLectura, currentReport) {
    _comodinSoloLectura = soloLectura;
    _comodinReport = currentReport || null;
    const ajustes = (currentReport && currentReport.ajustes) || {};
    const campo = (key, etiqueta) => `
      <label style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; font-size:11.5px; font-weight:600; padding:3px 0;">
        <span>${etiqueta}</span>
        <input type="number" min="0" step="1" inputmode="numeric" id="sisb_ajuste_${key}" aria-label="${etiqueta.replace(/"/g, '&quot;')}" ${soloLectura ? 'disabled' : ''}
          value="${_num2(ajustes[key]) > 0 ? _num2(ajustes[key]) : ''}" placeholder="0"
          style="width:88px; text-align:center; font-weight:800; font-size:13px; border:1.5px solid #cbd5e1; border-radius:9px; padding:6px 8px; ${soloLectura ? 'background:#f1f5f9;' : ''}">
      </label>`;
    const bloques = AJUSTES_DEF.map((d) => `
      <div data-comodin-par="${d.idx}" style="padding:10px 0; border-top:1px solid rgba(0,0,0,.08);">
        <div style="font-size:12.5px; font-weight:900;">${d.a} y ${d.b}</div>
        <div data-comodin-diag="${d.idx}" role="status" aria-live="polite" style="margin:3px 0 8px;"></div>
        <div style="font-size:11px; font-weight:800; color:#475569; margin-bottom:2px;">¿Cuál fue tu caso? Escribe la cantidad solo en UNA de las dos casillas:</div>
        ${campo(d.keyFwd, `Apliqué ${d.b}, pero en el paloteo la anoté como ${d.a}`)}
        ${campo(d.keyRev, `Apliqué ${d.a}, pero en el paloteo la anoté como ${d.b}`)}
      </div>`).join('');
    const paso = (n, t) => `<li style="display:flex; gap:8px; align-items:flex-start; margin:3px 0;"><span aria-hidden="true" style="flex:none; width:18px; height:18px; border-radius:50%; background:#d97706; color:#fff; font-size:11px; font-weight:900; display:flex; align-items:center; justify-content:center;">${n}</span><span>${t}</span></li>`;
    return `
      <details id="sisbComodin" open style="margin-top:10px; background:#fffbeb; border:2px solid #f59e0b; border-radius:12px;">
        <summary style="cursor:pointer; padding:10px 14px; font-size:13px; font-weight:900; color:#92400e; display:flex; align-items:center; gap:8px; flex-wrap:wrap;" title="Úsalo solo si aplicaste una vacuna y en el paloteo la reportaste como otra">
          <span class="material-symbols-rounded comodin-ico" data-comodin-ico aria-hidden="true" style="font-size:20px;">swap_horiz</span>
          <span data-comodin-titulo>Comodín: ¿aplicaste una vacuna y la anotaste como otra?</span>
          <span data-comodin-badge style="font-size:10.5px; font-weight:800; background:#f59e0b; color:#fff; border-radius:999px; padding:2px 8px;">Por corregir</span>
        </summary>
        <div style="padding:2px 14px 10px;">
          <div data-comodin-ayuda><details class="comodin-explica"><summary>¿Qué es el comodín? Ver explicación y ejemplo</summary>
          <div style="font-size:12px; font-weight:600; color:#78350f; margin-bottom:6px;">Pasa cuando se acaba una vacuna y se usa su equivalente (SRP en lugar de SR, o TdPa en lugar de DPT). En el paloteo se anota como la que indica la norma, pero el Movimiento descuenta la que de verdad se usó. Por eso no cuadran, y el comodín le dice al sistema cuántas dosis fueron.</div>
          <ol style="list-style:none; margin:0 0 8px; padding:0; font-size:12px; font-weight:700; color:#78350f;">
            ${paso(1, 'Mira abajo el aviso de cada par: te dice si la diferencia se explica por una sustitución y de cuántas dosis.')}
            ${paso(2, 'Presiona el botón <b>Aplicar N dosis</b> (o escribe tú la cantidad en la casilla que describe tu caso). Se guarda solo.')}
          </ol>
          <div style="font-size:11.5px; font-weight:600; background:#fff; border:1px dashed #f59e0b; border-radius:10px; padding:7px 10px; color:#475569;"><b>Ejemplo:</b> aplicaste 10 SRP porque no había SR, pero las anotaste como SR. Escribe 10 en la casilla <i>«Apliqué SRP, pero en el paloteo la anoté como SR»</i> y listo. Si no hubo sustitución, deja todo en blanco.</div>
          </details></div>
          ${bloques}
        </div>
      </details>`;
  }

  // Repinta los avisos del comodín con el estado VIVO (paloteo tecleado +
  // comodín tecleado + aplicado guardado). No toca los inputs, así no se
  // pierde el foco mientras se escribe.
  function actualizarComodin() {
    const cont = document.getElementById('sisbComodin');
    if (!cont) return;
    let algunoVisible = false;
    let pendiente = false;
    AJUSTES_DEF.forEach((d) => {
      const bloque = cont.querySelector(`[data-comodin-par="${d.idx}"]`);
      const diag = cont.querySelector(`[data-comodin-diag="${d.idx}"]`);
      if (!bloque || !diag) return;
      const x = analisisPar(d);
      const aj = { fwd: ajusteVivo(d.keyFwd, _comodinReport), rev: ajusteVivo(d.keyRev, _comodinReport) };
      const hayDif = x.exceso !== 0 || x.faltante !== 0;
      const visible = hayDif || aj.fwd > 0 || aj.rev > 0;
      bloque.style.display = visible ? '' : 'none';
      if (!visible) { diag.innerHTML = ''; return; }
      algunoVisible = true;
      const dg = diagnosticoPar(d, x, aj);
      if (!dg.cuadra) pendiente = true;
      const tecleado = dg.sug && (dg.sug.dir === 'fwd' ? aj.fwd : aj.rev) === dg.sug.n;
      const btn = (!_comodinSoloLectura && dg.sug && !tecleado)
        ? ` <button type="button" class="btn-mini comodin-usar" style="margin-left:6px; background:#d97706; color:#fff; border:0; font-weight:800;" data-comodin-usar="${dg.sug.dir === 'fwd' ? d.keyFwd : d.keyRev}" data-opuesto="${dg.sug.dir === 'fwd' ? d.keyRev : d.keyFwd}" data-valor="${dg.sug.n}" title="Escribe ${dg.sug.n} en la casilla correcta; tú decides cuándo guardar" aria-label="Aplicar el ajuste sugerido de ${dg.sug.n} dosis"><span class="material-symbols-rounded" aria-hidden="true">auto_fix_high</span> Aplicar ${dg.sug.n} dosis</button>` : '';
      // Icono además del color: el estado no depende solo de distinguir rojo/verde/ámbar.
      const ico = dg.cuadra ? 'check_circle' : (dg.color.indexOf('error') >= 0 ? 'error' : 'lightbulb');
      const huella = dg.cuadra + '|' + dg.texto;
      diag.innerHTML = `
        <div style="font-size:10.5px; font-weight:500; color:#475569;">${d.a}: paloteo ${x.pA} / Movimiento ${x.aA} · ${d.b}: paloteo ${x.pB} / Movimiento ${x.aB}</div>
        <div class="comodin-msg${dg.cuadra ? ' cuadra' : ''}" style="font-size:11px; font-weight:700; color:${dg.color}; margin-top:2px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size:14px; vertical-align:-3px;">${ico}</span> ${dg.texto}${btn}</div>`;
      // el aviso solo se anima/anuncia cuando cambia su contenido, no en cada tecla
      if (diag.dataset.huella !== huella) { diag.dataset.huella = huella; diag.classList.remove('comodin-cambio'); void diag.offsetWidth; diag.classList.add('comodin-cambio'); }
    });
    cont.style.display = algunoVisible ? '' : 'none';
    aplicarEstiloComodin(cont, pendiente);
  }

  // Mientras hay algo por corregir el comodín es un panel ámbar y abierto; cuando todo ya cuadra se vuelve una línea verde,
  // cerrada, que solo confirma qué se aplicó (antes seguía en amarillo y parecía que aún había errores).
  function aplicarEstiloComodin(cont, pendiente) {
    const nuevo = pendiente ? 'pendiente' : 'ok';
    const sum = cont.querySelector('summary');
    const titulo = cont.querySelector('[data-comodin-titulo]');
    const badge = cont.querySelector('[data-comodin-badge]');
    const ico = cont.querySelector('[data-comodin-ico]');
    const ayuda = cont.querySelector('[data-comodin-ayuda]');
    cont.style.background = pendiente ? '#fffbeb' : '#f0fdf4';
    cont.style.border = pendiente ? '2px solid #f59e0b' : '1px solid #86efac';
    if (sum) sum.style.color = pendiente ? '#92400e' : '#166534';
    if (titulo) titulo.textContent = pendiente ? 'Comodín: ¿aplicaste una vacuna y la anotaste como otra?' : 'Comodín aplicado: la sustitución ya cuadra';
    if (badge) { badge.textContent = pendiente ? 'Por corregir' : 'Listo'; badge.style.background = pendiente ? '#f59e0b' : '#16a34a'; }
    if (ico) { ico.textContent = pendiente ? 'swap_horiz' : 'check_circle'; ico.classList.toggle('comodin-ico', pendiente); }
    if (ayuda) ayuda.style.display = pendiente ? '' : 'none';
    if (cont.dataset.estado !== nuevo) { cont.dataset.estado = nuevo; cont.open = pendiente; }
  }

  // Registra el comodín de inmediato (sin pasar por «Guardar»): solo toca la columna `ajustes` del mes, no el paloteo que se
  // esté tecleando. Lo usan el botón «Aplicar N dosis» de la hoja SIS-06-P y el de Movimiento.
  async function guardarComodin(key, opuesto, n) {
    const activa = datosUnidadActiva();
    if (!activa) return false;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const rep = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio && r.clues === activa.clues);
    if (!rep) { toast('Primero guarda el SIS-06-P de este mes: ahí queda el paloteo que se compara.', 'error'); return false; }
    if (soloLecturaPara(rep)) { toast('Este SIS ya no se puede modificar.', 'error'); return false; }
    const aj = Object.assign({}, rep.ajustes || {});
    if (opuesto) delete aj[opuesto];
    if (n > 0) aj[key] = n; else delete aj[key];
    const { error } = await estado.db.from('sis06p_capturas').update({ ajustes: aj }).eq('id', rep.id);
    if (error) { toast('No se pudo registrar la sustitución: ' + (error.message || error), 'error'); return false; }
    rep.ajustes = aj;
    try { await cargarConciliacion(activa.clues); } catch (_) { /* se queda lo que había */ }
    if (!_sinGuardar) renderConciliacion(soloLecturaPara(rep), rep); else actualizarComodin();
    actualizarBotonEnviar(); renderRutaMes(); actualizarDock();
    document.dispatchEvent(new CustomEvent('sis06p:comodin', { detail: { clues: activa.clues, mes, anio } }));
    return true;
  }

  let _comodinRaf = 0;
  function programarComodin() {
    if (_comodinRaf) return;
    _comodinRaf = requestAnimationFrame(() => { _comodinRaf = 0; actualizarComodin(); });
  }

  document.addEventListener('click', (ev) => {
    const ir = ev.target && ev.target.closest ? ev.target.closest('[data-comodin-ir]') : null;
    if (ir) {
      ev.preventDefault();
      const c = document.getElementById('sisbComodin');
      if (c) { c.open = true; c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.remove('comodin-resalta'); void c.offsetWidth; c.classList.add('comodin-resalta'); }
      return;
    }
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-comodin-usar]') : null;
    if (!btn) return;
    const input = document.getElementById(`sisb_ajuste_${btn.getAttribute('data-comodin-usar')}`);
    if (!input) return;
    const opuesto = document.getElementById(`sisb_ajuste_${btn.getAttribute('data-opuesto')}`);
    if (opuesto) opuesto.value = '';
    input.value = btn.getAttribute('data-valor');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    guardarComodin(btn.getAttribute('data-comodin-usar'), btn.getAttribute('data-opuesto'), Number(btn.getAttribute('data-valor')))
      .then((ok) => { if (ok) toast('Sustitución registrada.', 'ok'); });
  });
  // Escribir la cantidad a mano también se registra al salir de la casilla.
  document.addEventListener('change', (ev) => {
    const id = ev.target && ev.target.id;
    if (!id || id.indexOf('sisb_ajuste_') !== 0) return;
    const key = id.slice('sisb_ajuste_'.length);
    const d = AJUSTES_DEF.find((x) => x.keyFwd === key || x.keyRev === key);
    if (!d) return;
    const opuestoKey = d.keyFwd === key ? d.keyRev : d.keyFwd;
    const n = _num2(parseFloat(ev.target.value));
    const op = document.getElementById('sisb_ajuste_' + opuestoKey);
    if (n > 0 && op) op.value = '';
    guardarComodin(key, n > 0 ? opuestoKey : null, n);
  });
  // Cualquier cambio del paloteo o del comodín repinta el aviso en vivo.
  document.addEventListener('input', (ev) => {
    const id = ev.target && ev.target.id;
    if (id && id.indexOf('sisb_') === 0) programarComodin();
  });

  function renderConciliacion(soloLectura, currentReport) {
    renderConciliacionBase(soloLectura, currentReport);
    actualizarComodin();
  }

  function renderConciliacionBase(soloLectura, currentReport) {
    renderConciliacionBase0(soloLectura, currentReport);
    const cont = document.getElementById('sis06pConciliacion');
    if (cont && currentReport && currentReport.excepcion_conciliacion) {
      cont.style.display = 'block';
      cont.insertAdjacentHTML('afterbegin', `<div style="margin-bottom:8px; padding:8px 12px; border-radius:10px; background:#eef2ff; color:#3730a3; font-size:11.5px; font-weight:700;">
        <span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">gavel</span>
        Validado con excepción de conciliación${currentReport.excepcion_por ? ' (' + _esc(currentReport.excepcion_por) + ')' : ''}: ${_esc(currentReport.excepcion_conciliacion)}</div>`);
    }
  }

  function renderConciliacionBase0(soloLectura, currentReport) {
    const cont = document.getElementById('sis06pConciliacion');
    if (!cont) return;
    if (_conciliacionCache === null) { cont.style.display = 'none'; return; }

    const filas = _conciliacionCache;
    const dif = filas.filter((f) => !f.coincide);
    cont.style.display = 'block';

    if (filas.length === 0) {
      cont.style.cssText = 'display:block; margin-bottom:14px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; background:#f1f5f9; color:#64748b;';
      cont.innerHTML = '<span class="material-symbols-rounded" style="font-size:18px; vertical-align:middle; margin-right:4px;">compare_arrows</span> Conciliación con Movimiento de Biológico: todavía no hay dosis aplicadas ni en el paloteo ni en el Movimiento de este mes.' + htmlAjustes(soloLectura, currentReport);
      return;
    }

    const ok = dif.length === 0;
    const fila = (f) => `
      <tr style="border-bottom:1px solid rgba(0,0,0,.06);">
        <td style="padding:5px 8px;">${f.etiqueta}${!f.coincide && (f.claves || []).indexOf('COVID_MODERNA') >= 0 && window.SISMovGuia ? window.SISMovGuia.detalleCovidHtml() : ''}${f.coincide ? '' : `<div style="font-size:10.5px; font-weight:600; opacity:.85; margin-top:1px;">${Number(f.paloteo) > Number(f.aplicado) ? `Faltan ${_num2(Number(f.paloteo) - Number(f.aplicado))} dosis por anotar en el Movimiento` : `El Movimiento tiene ${_num2(Number(f.aplicado) - Number(f.paloteo))} dosis de más`}${(f.claves || []).some((c) => c === 'COVID_MODERNA') ? ' · las de 0.25 mL cuentan como media' : ''}</div>${(f.claves || []).length ? `<button type="button" class="tut-enlace" data-mg-clave="${_esc(f.claves[0])}">Ir a su casilla</button> ` : ''}${(f.claves || []).length === 1 && AJUSTES_DEF.some((d) => d.claves.indexOf(f.claves[0]) >= 0) ? '<a href="#sisbComodin" data-comodin-ir style="display:inline-block; margin-top:3px; font-size:10.5px; font-weight:800; color:#b45309;">¿Aplicaste otra vacuna en su lugar? Usa el comodín ↓</a>' : ''}`}</td>
        <td style="padding:5px 8px; text-align:center; font-weight:800;">${Number(f.paloteo)}</td>
        <td style="padding:5px 8px; text-align:center; font-weight:800;">${Number(f.aplicado)}</td>
        <td style="padding:5px 8px; text-align:center; font-weight:800;">${f.coincide ? '✓' : _num2(Number(f.paloteo) - Number(f.aplicado)) > 0 ? `+${_num2(Number(f.paloteo) - Number(f.aplicado))}` : _num2(Number(f.paloteo) - Number(f.aplicado))}</td>
      </tr>`;
    const tabla = (lista) => `
      <div style="overflow-x:auto; margin-top:8px;">
        <table style="width:100%; border-collapse:collapse; font-size:11.5px; font-weight:600;">
          <thead><tr style="text-align:center; font-size:10px; text-transform:uppercase; opacity:.75;">
            <th scope="col" style="padding:4px 8px; text-align:left;">Biológico</th><th scope="col" style="padding:4px 8px;">Paloteo SIS-06-P</th><th scope="col" style="padding:4px 8px;">Aplicado (Movimiento)</th><th scope="col" style="padding:4px 8px;">Diferencia</th>
          </tr></thead>
          <tbody>${lista.map(fila).join('')}</tbody>
        </table>
      </div>`;

    if (ok) {
      cont.style.cssText = 'display:block; margin-bottom:14px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; background:var(--success-bg); color:var(--success);';
      cont.innerHTML = `<span class="material-symbols-rounded" style="font-size:18px; vertical-align:middle; margin-right:4px;">check_circle</span> Conciliación con Movimiento de Biológico: las dosis aplicadas coinciden en ${filas.length === 1 ? 'el único biológico con captura' : 'los ' + filas.length + ' biológicos con captura'}.` + htmlAjustes(soloLectura, currentReport);
      return;
    }
    const esUnidad = estado.perfil && estado.perfil.rol === 'UNIDAD';
    // Igual que el aviso de arriba: mientras el envío no abre, lo que falta por cuadrar es parte normal de la captura (tono
    // tranquilo, sin alarma). Con el envío abierto (o ya enviado) vuelve a ser alerta roja.
    const sinEnviarC = !currentReport || currentReport.estado === 'BORRADOR';
    const preliminar = sinEnviarC && Boolean(_ventanaCache) && !_ventanaCache.dentro_envio;
    cont.setAttribute('role', preliminar ? 'status' : 'alert');
    cont.style.cssText = preliminar
      ? 'display:block; margin-bottom:14px; padding:14px 16px; border-radius:12px; font-size:13px; font-weight:700; background:#f8fafc; color:#334155; border:1px solid #cbd5e1;'
      : 'display:block; margin-bottom:14px; padding:14px 16px; border-radius:12px; font-size:13px; font-weight:700; background:#fef2f2; color:#991b1b; border:2px solid #f87171; box-shadow:0 2px 10px rgba(220,38,38,.15);';
    cont.innerHTML = `
      <div style="display:flex; align-items:flex-start; gap:10px; flex-wrap:wrap; justify-content:space-between;">
        <div style="flex:1; min-width:240px; font-size:14px; font-weight:800;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size:20px; vertical-align:middle;">${preliminar ? 'pending_actions' : 'error'}</span>
          ${preliminar ? (dif.length === 1 ? '1 biológico por cuadrar con el Movimiento' : dif.length + ' biológicos por cuadrar con el Movimiento') : (dif.length === 1 ? '1 biológico NO coincide con el Movimiento.' : dif.length + ' biológicos NO coinciden con el Movimiento.')}
          <div style="font-size:12px; font-weight:600; margin-top:3px;">${preliminar ? 'Es normal mientras capturas. Antes de enviar, deja las dosis aplicadas iguales: corrige el paloteo aquí o las «aplicadas» por lote en el Movimiento.' : esUnidad ? 'No podrás enviar hasta que las dosis aplicadas sean iguales: corrige el paloteo aquí o las «aplicadas» por lote en el Movimiento.' : 'No se puede validar hasta que coincidan: corrige el lado que esté mal (modo revisión).'}</div>
        </div>
        <button type="button" class="btn-secundario btn-mini" data-dif-ir="mov"><span class="material-symbols-rounded" aria-hidden="true">inventory_2</span> Ir al Movimiento</button>
      </div>
      ${tabla(dif)}
      ${esUnidad ? '<div style="margin-top:8px;"><button type="button" class="tut-enlace" data-tutorial="cuadrar"><span class="material-symbols-rounded" aria-hidden="true">play_circle</span><span class="tut-txt">Ver cómo se corrige (tutorial corto)</span></button></div>' : ''}
      ${htmlAjustes(soloLectura, currentReport)}`;
  }

  // Solo lectura según quién mira y en qué momento: la unidad solo captura
  // mientras el mes está en borrador Y dentro de la ventana de prellenado/envío
  // (el servidor lo exige igual); los revisores solo editan un SIS ya enviado.
  function fueraDeVentanaDeCaptura(captura) {
    const est = captura ? captura.estado : 'BORRADOR';
    return Boolean(esUnidadSesion() && est === 'BORRADOR' && _ventanaCache && _ventanaCache.dentro_prellenado === false);
  }
  // «Cerrar y programar envío»: la captura quedó congelada y el sistema la enviará solo (el servidor también lo exige).
  function estaProgramada(captura) {
    return Boolean(captura && captura.estado === 'BORRADOR' && captura.envio_programado_en);
  }
  // La programación solo se envía cuando el municipal la autoriza; mientras tanto está PENDIENTE (la unidad sigue congelada).
  function programacionAutorizada(captura) {
    return Boolean(estaProgramada(captura) && captura.programacion_autorizada_en);
  }
  function soloLecturaPara(captura) {
    const est = captura ? captura.estado : 'BORRADOR';
    if (esUnidadSesion()) return est !== 'BORRADOR' || fueraDeVentanaDeCaptura(captura) || estaProgramada(captura);
    if (esAdminSesion()) return false;
    return !captura || est === 'BORRADOR';
  }
  function fechaHoyIso() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function renderBannerVentana(estadoActual) {
    const banner = document.getElementById('sis06pBannerVentana');
    if (!banner) return;
    if (!_ventanaCache || estado.perfil.rol !== 'UNIDAD' || estadoActual !== 'BORRADOR') {
      banner.style.display = 'none';
      return;
    }
    banner.style.display = 'block';
    if (_ventanaCache.dentro_prellenado === false) {
      const aun = fechaHoyIso() < String(_ventanaCache.inicio_prellenado).slice(0, 10);
      banner.style.cssText += 'background:#f1f5f9; color:#475569;';
      banner.innerHTML = aun
        ? `<span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">lock_clock</span> Este mes todavía no se abre para captura: podrás llenarlo desde el <strong>${fechaLargaMX(_ventanaCache.inicio_prellenado)}</strong> y enviarlo del ${fechaLargaMX(_ventanaCache.inicio_envio)} al ${fechaLargaMX(_ventanaCache.fin_envio)}.`
        : `<span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">lock_clock</span> La captura de este mes cerró el <strong>${fechaLargaMX(_ventanaCache.fin_envio)}</strong>. Si no alcanzaste a enviarlo, pide al administrador que habilite el mes.`;
      return;
    }
    // Las fechas son el dato que de verdad importa en este aviso -- se
    // resaltan más grandes/oscuras que el resto del texto para que salten a
    // la vista sin tener que leer la frase completa.
    const destacada = (fecha) => `<strong style="font-size:13.5px; font-weight:900; letter-spacing:.01em;">${fecha}</strong>`;
    if (_ventanaCache.dentro_envio && hayDiferenciasConciliacion()) {
      banner.style.cssText += 'background:var(--warning-bg); color:var(--warning);';
      banner.innerHTML = `<span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">schedule</span> El envío está abierto hasta el ${destacada(fechaLargaMX(_ventanaCache.fin_envio))}, pero antes deben coincidir las dosis aplicadas del paloteo y del Movimiento.`;
    } else if (_ventanaCache.dentro_envio) {
      // Caso feliz: la ruta del mes (paso 3) y la barra de abajo ya dicen "puedes enviar hasta el ..."; un tercer
      // recuadro verde con lo mismo solo estorba, así que aquí no se repite.
      banner.style.display = 'none';
    } else {
      banner.style.cssText += 'background:var(--warning-bg); color:var(--warning);';
      banner.innerHTML = `<span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">schedule</span> Todavía puedes ir prellenando tu concentrado — el envío se habilita del ${destacada(fechaLargaMX(_ventanaCache.inicio_envio))} al ${destacada(fechaLargaMX(_ventanaCache.fin_envio))}.`;
    }
  }

  // Botones de acción de la barra (Guardar / Enviar / Validar / Exportar) según rol, estatus y ventana de ESTE
  // mes y ESTA unidad. Vive fuera de render() para poder llamarse sola: el revisor que cambia de unidad estando en otra
  // hoja (p. ej. Movimiento) no repinta el paloteo, pero la barra tiene que seguir a la unidad nueva; si no, Validar se
  // quedaba con el estado de la unidad anterior (faltaba en una por validar, o aparecía en una ya validada).
  // El Excel/PDF/impresión de la UNIDAD se libera cuando el municipio CIERRA el mes (liberado_en), no al validar: si después el
  // concentrado municipal no cuadra y hay que reabrir el SIS, la unidad no pudo haberlo impreso todavía. Los revisores ven su
  // vista previa desde que está validado.
  function sisLiberada(cap) {
    return Boolean(cap && cap.estado === 'VALIDADO' && (!esUnidadSesion() || cap.liberado_en));
  }

  function sincronizarBotonesAccion() {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const activa = datosUnidadActiva();
    // La caché solo cuenta si es de la unidad que está a la vista: una lectura de otra unidad nunca decide los botones.
    const currentReport = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio && (!activa || r.clues === activa.clues));
    const estadoActual = currentReport ? currentReport.estado : 'BORRADOR';
    const esUnidad = estado.perfil.rol === 'UNIDAD';
    const fueraDeVentana = fueraDeVentanaDeCaptura(currentReport);

    const btnGuardar = document.getElementById('btnGuardarSIS06P');
    const btnEnviar = document.getElementById('btnEnviarSIS06P');
    const btnValidar = document.getElementById('btnMarcarValidado');

    // El Excel oficial es el documento final: se habilita cuando ESTE concentrado quedó VALIDADO (hasta entonces aún se corrige).
    const btnExportar = document.getElementById('btnExportarSISCompleto');
    if (btnExportar) {
      const puedeExportar = sisLiberada(currentReport);
      btnExportar.disabled = !puedeExportar;
      btnExportar.title = puedeExportar
        ? 'Exportar el SINBA-SIS: Excel oficial (las 4 hojas) o PDF del Movimiento'
        : (estadoActual === 'VALIDADO' ? 'Se habilita cuando tu municipio cierre el mes' : 'Disponible hasta que el municipal valide el SINBA-SIS de este mes');
    }

    const btnProgramar = document.getElementById('btnProgramarSIS06P');
    const btnCancelarProg = document.getElementById('btnCancelarProgSIS06P');
    if (esUnidad) {
      const prog = estaProgramada(currentReport);
      const dentroEnvio = Boolean(_ventanaCache && _ventanaCache.dentro_envio);
      if (btnGuardar) btnGuardar.style.display = (estadoActual === 'BORRADOR' && !fueraDeVentana && !prog) ? 'inline-flex' : 'none';
      if (btnEnviar) btnEnviar.style.display = (estadoActual === 'BORRADOR' && !prog) ? 'inline-flex' : 'none';
      // Programar: antes de que abra la ventana de envío (después se usa «Enviar»). Cancelar: mientras siga programado.
      if (btnProgramar) btnProgramar.style.display = (estadoActual === 'BORRADOR' && !prog && !fueraDeVentana && !dentroEnvio && !(currentReport && currentReport.programacion_revocada_en)) ? 'inline-flex' : 'none';
      if (btnCancelarProg) btnCancelarProg.style.display = prog ? 'inline-flex' : 'none';
      if (btnValidar) btnValidar.style.display = 'none';
    } else {
      if (btnProgramar) btnProgramar.style.display = 'none';
      if (btnCancelarProg) btnCancelarProg.style.display = 'none';
      const admin = esAdminSesion();
      if (btnGuardar) btnGuardar.style.display = ((admin && activa) || (currentReport && estadoActual !== 'BORRADOR')) ? 'inline-flex' : 'none';
      if (btnEnviar) btnEnviar.style.display = (admin && activa && estadoActual === 'BORRADOR') ? 'inline-flex' : 'none';
      if (btnValidar) btnValidar.style.display = (activa && currentReport && estadoActual === 'ENVIADO') ? 'inline-flex' : 'none';
    }
    actualizarBotonEnviar();
  }

  function render() {
    const activa = datosUnidadActiva();
    const container = document.getElementById('sis06pCaptureGroupsContainer');
    if (!container) return;
    if (!activa) {
      container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--muted); font-style:italic;">Selecciona una unidad (CLUES) específica arriba — "Jurisdicción (suma)" no aplica a SIS-06-P.</div>';
      return;
    }
    container.innerHTML = '';
    marcarSinGuardar(false); // los inputs se reconstruyen desde lo guardado
    // Las otras dos hojas del SINBA-SIS (solo lectura) y el responsable se
    // derivan de las mismas cachés -- se refrescan siempre que esta se repinta.
    renderCEH();
    renderInfluenza();
    aplicarResponsable();
    renderRutaMes();
    actualizarDock();

    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const currentReport = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    const currentValores = currentReport ? (currentReport.valores || {}) : {};
    const estadoActual = currentReport ? currentReport.estado : 'BORRADOR';

    const esUnidad = estado.perfil.rol === 'UNIDAD';
    const fueraDeVentana = fueraDeVentanaDeCaptura(currentReport);
    const soloLectura = soloLecturaPara(currentReport);
    const fijarCovid = [];

    // Badges y botones de acción
    const badge = document.getElementById('sis06pBadgeEstado');
    if (badge) {
      badge.className = 'estado-badge estado-' + estadoActual;
      badge.textContent = estadoActual === 'BORRADOR' ? (esUnidad && estaProgramada(currentReport) ? (programacionAutorizada(currentReport) ? 'Cerrado — envío autorizado' : 'Cerrado — por autorizar') : 'Borrador') : estadoActual === 'ENVIADO' ? 'Enviado — pendiente de validación' : 'Información validada';
    }
    _sinMov = Boolean(currentReport && currentReport.sin_movimiento);
    renderSinMovimiento(currentReport, estadoActual, fueraDeVentana);
    renderBannerVentana(estadoActual);
    renderConciliacion(soloLectura, currentReport);
    renderPanelCambiosPendientes();

    sincronizarBotonesAccion();
    if (!esUnidad && !esAdminSesion() && (!currentReport || estadoActual === 'BORRADOR')) {
      container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--muted); font-style:italic;">Esta unidad todavía no envía su concentrado de este mes — nada que revisar todavía.</div>';
      return;
    }

    const groups = new Map();
    _sisVariablesCache.forEach((v) => {
      if (!groups.has(v.biologico)) groups.set(v.biologico, []);
      groups.get(v.biologico).push(v);
    });

    groups.forEach((vars, biologico) => {
      // "Capturada" = la fila YA se guardó como parte del concentrado (existe
      // en `valores`), no "quedó en algo distinto de cero" -- muchas filas
      // (antitoxinas, sueros, rezagos) legítimamente no tienen aplicaciones
      // la mayoría de los meses, y contarlas como "pendientes" para siempre
      // desinforma tanto el badge X/Y como la barra de avance. Reportes
      // guardados ANTES de este cambio seguirán mostrando huecos en sus
      // filas que de verdad eran cero (esos meses nunca guardaron esa fila),
      // hasta que se vuelvan a guardar.
      const capturadas = vars.filter((v) => currentValores[String(v.fila_excel)] !== undefined).length;
      const accent = accentDeBiologico(biologico);

      const card = document.createElement('div');
      card.className = 'sis-card';

      const pct = vars.length ? Math.round((capturadas / vars.length) * 100) : 0;

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'sis-card-header';
      const idCuerpo = 'sisCuerpo_' + _normBio(biologico).replace(/[^A-Z0-9]+/gi, '_');
      header.setAttribute('aria-expanded', 'false');
      header.setAttribute('aria-controls', idCuerpo);
      header.setAttribute('aria-label', biologico + ' ' + capturadas + '/' + vars.length + ' variables capturadas');
      // El degradado de fondo es la "personalidad" de cada tarjeta -- muy
      // sutil (6% de opacidad) y en `background-image`, aparte de
      // `background-color`, para que el :hover (definido en CSS) se pueda
      // seguir viendo encima sin pelearse con un estilo inline.
      header.style.backgroundImage = `linear-gradient(120deg, ${accent.wash}, rgba(255,255,255,0) 65%)`;
      header.innerHTML = `
        <div class="sis-card-row">
          <span style="display:flex; align-items:center; gap:12px; min-width:0;">
            <span class="sis-icon-chip" style="background-image:linear-gradient(135deg, ${accent.light}, ${accent.hex}); box-shadow:0 3px 10px -3px ${accent.glow};">
              <svg class="icono-frasco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path stroke-width="1.1" d="M9.2 3.2v-.6a.6.6 0 0 1 .6-.6h4.4a.6.6 0 0 1 .6.6v.6"/><path d="M7.8 3.2h8.4v3.2l-.6.7H8.4l-.6-.7z"/><path d="M9.4 7.1v1c0 1.3-2.6 1.5-2.6 3.5v7.5a2.4 2.4 0 0 0 2.4 2.4h5.6a2.4 2.4 0 0 0 2.4-2.4v-7.5c0-2-2.6-2.2-2.6-3.5v-1"/><g stroke-width="0.9"><path d="M7.6 12.3c1 .7 2.1.7 3.2 0s2.2-.7 3.2 0 1.6.5 2.4.2"/><path d="M6.8 14.2h10.4M6.8 19h10.4"/><path d="M9.6 16h4.8M9.6 17.6h3"/></g></svg>
            </span>
            <span class="sis-card-title">${biologico}</span>
          </span>
          <span style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
            <span class="sis-card-count" title="${capturadas} de ${vars.length} variables capturadas (un 0 guardado también cuenta)" style="background:${capturadas > 0 ? accent.tint : '#f1f5f9'}; color:${capturadas > 0 ? accent.hex : '#526071'};">${capturadas}/${vars.length}</span>
            <span class="material-symbols-rounded sis-chevron" style="font-size:18px; color:#94a3b8; transition:transform .32s cubic-bezier(.4,0,.2,1);">expand_more</span>
          </span>
        </div>
        <div class="sis-progress-track" aria-hidden="true">
          <div class="sis-progress-fill" style="width:${pct}%; background-image:linear-gradient(90deg, ${accent.light}, ${accent.hex});"></div>
        </div>
      `;

      const body = document.createElement('div');
      body.className = 'sis-card-body';
      body.id = idCuerpo;
      body.setAttribute('role', 'region');
      body.setAttribute('aria-label', biologico);
      body.innerHTML = `
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; table-layout:fixed; font-size:12px;">
            <thead>
              <tr style="background:#f8fafc; border-bottom:1px solid var(--outline-variant);">
                <th scope="col" style="padding:10px; text-align:left; font-weight:600; color:#475569;">Grupo poblacional</th>
                <th scope="col" style="padding:10px; text-align:center; width:140px; font-weight:600; font-size:10px; color:#526071; text-transform:uppercase; letter-spacing:.03em;">Dosis</th>
                <th scope="col" style="padding:10px; text-align:center; width:90px; font-weight:600; font-size:10px; color:#526071; text-transform:uppercase; letter-spacing:.03em;">Clave</th>
                <th scope="col" style="padding:10px; text-align:center; width:110px; font-weight:800; font-size:11px; color:#334155;">TOTAL</th>
                <th scope="col" style="padding:10px; text-align:center; width:88px; font-weight:600; font-size:10px; color:#526071;">Afromex.</th>
                <th scope="col" style="padding:10px; text-align:center; width:88px; font-weight:600; font-size:10px; color:#526071;">Indígena</th>
                <th scope="col" style="padding:10px; text-align:center; width:88px; font-weight:600; font-size:10px; color:#526071;">Migrante</th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      `;

      const tbody = body.querySelector('tbody');
      vars.forEach((v) => {
        const rowVal = currentValores[String(v.fila_excel)] || {};
        const row = document.createElement('tr');
        // Nombre accesible de cada casilla: biológico + grupo/dosis/edad + columna
        // (sin esto un lector de pantalla solo oye "campo numérico" 140 veces).
        const nombreFila = (biologico + ', ' + [v.grupo_poblacional, (v.dosis && v.dosis !== v.grupo_poblacional) ? v.dosis : '', v.edad].filter(Boolean).join(', ')).replace(/"/g, '&quot;');
        row.style.cssText = 'border-bottom:1px solid #f1f5f9;';

        const dis = soloLectura ? 'disabled' : '';
        const mkTotal = (val) => `
          <input type="number" min="0" step="1" inputmode="numeric" id="sisb_${v.fila_excel}_total" data-fila="${v.fila_excel}" data-kind="total" ${dis} aria-label="${nombreFila}: total"
            style="width:88px; max-width:100%; text-align:center; font-weight:800; font-size:13px; color:${accent.hex};
              background:${soloLectura ? '#f1f5f9' : accent.tintSoft}; border:1.5px solid ${accent.hex}; border-radius:9px; padding:6px 8px;"
            value="${val !== undefined && val !== null && Number(val) !== 0 ? val : ''}" placeholder="0">`;
        const mkSub = (kind, val) => `
          <input type="number" min="0" step="1" inputmode="numeric" id="sisb_${v.fila_excel}_${kind}" data-fila="${v.fila_excel}" data-kind="${kind}" ${dis} aria-label="${nombreFila}: ${SUBCONTEO_LABEL[kind] || kind}"
            style="width:66px; max-width:100%; text-align:center; font-weight:500; font-size:11px; color:#526071;
              background:#f8fafc; border:1px solid #94a3b8; border-radius:8px; padding:5px 6px;"
            value="${val !== undefined && val !== null && Number(val) !== 0 ? val : ''}" placeholder="0">`;

        // Clave vive en su propia columna, no ya metida dentro del texto de
        // la descripción -- antes el badge quedaba "esclavo" de qué tan
        // largo saliera ese texto (se encimaba o se iba a una línea rara
        // cuando la descripción era larga, ver VPH).
        const claveBadge = v.clave_general
          ? `<span style="display:inline-block;font-size:9px;font-weight:700;font-family:var(--sq-fuente-codigo,monospace);background:#f1f5f9;color:#475569;padding:2px 7px;border-radius:6px;white-space:nowrap;">${v.clave_general}</span>`
          : `<span style="display:inline-block;font-size:9px;font-weight:700;text-transform:uppercase;background:#e2e8f0;color:#475569;padding:2px 7px;border-radius:20px;" title="Esta fila no tiene clave en RDA: se captura pero no se sube">No RDA</span>`;

        // Grupo poblacional y Dosis son columnas reales en la hoja
        // (BIOLÓGICO | DOSIS/GRUPO POBLACIONAL, con "dosis" -- ÚNICA,
        // PRIMERA, SEGUNDA... y a veces la franja de edad debajo, apilada
        // en la misma celda -- como su propia sub-columna, ver imagen del
        // formato real). Cuando la fila viene de una celda fusionada en el
        // Excel (mismo texto en ambas: "PRIMERA 2 A 11 MESES" en Hexavalente,
        // p.ej.), se muestra UNA sola vez con colspan en vez de repetirlo en
        // las dos columnas.
        const mismaCelda = v.dosis && v.dosis === v.grupo_poblacional;
        const edadHtml = v.edad ? `<br><span style="font-size:10px; color:#526071; font-weight:600;">${v.edad}</span>` : '';
        const celdaDosis = `${v.dosis || '—'}${edadHtml}`;
        const celdasGrupoDosis = mismaCelda
          ? `<td colspan="2" style="padding:10px;"><span style="font-size:12px; font-weight:600; color:#334155;">${v.grupo_poblacional || v.dosis}${edadHtml}</span></td>`
          : `<td style="padding:10px;"><span style="font-size:12px; font-weight:600; color:#334155;">${v.grupo_poblacional || ''}</span></td>
             <td style="padding:10px; text-align:center; font-size:11px; font-weight:700; color:#475569; line-height:1.5;">${celdaDosis}</td>`;

        row.innerHTML = `
          ${celdasGrupoDosis}
          <td style="padding:10px; text-align:center;">${claveBadge}</td>
          <td style="padding:10px; text-align:center;">${mkTotal(rowVal.total)}</td>
          <td style="padding:10px; text-align:center;">${mkSub('afro', rowVal.afro)}</td>
          <td style="padding:10px; text-align:center;">${mkSub('indigena', rowVal.indigena)}</td>
          <td style="padding:10px; text-align:center;">${mkSub('migrante', rowVal.migrante)}</td>
        `;
        tbody.appendChild(row);

        if (!soloLectura) {
          const totalInput = row.querySelector(`#sisb_${v.fila_excel}_total`);
          ['afro', 'indigena', 'migrante'].forEach((kind) => {
            const subInput = row.querySelector(`#sisb_${v.fila_excel}_${kind}`);
            const validate = () => {
              const total = parseInt(totalInput.value) || 0;
              const sub = parseInt(subInput.value) || 0;
              if (sub > total) {
                subInput.style.borderColor = '#ef4444'; subInput.style.background = '#fee2e2'; subInput.style.color = '#991b1b';
                subInput.setAttribute('aria-invalid', 'true');
                subInput.title = 'Supera el Total de esta fila: corrígelo para poder guardar';
              } else {
                subInput.style.borderColor = '#94a3b8'; subInput.style.background = '#f8fafc'; subInput.style.color = '#526071';
                subInput.removeAttribute('aria-invalid');
                subInput.removeAttribute('title');
              }
            };
            subInput.addEventListener('input', validate);
            totalInput.addEventListener('input', validate);
          });
        }
      });

      // Despliegue animado por altura (max-height), no un salto de
      // display:none/block -- ese no se puede animar. Se anima hacia un
      // valor numérico (scrollHeight) y, ya abierto, se suelta a "none" para
      // que el contenido pueda crecer/encogerse libre (p.ej. al reacomodarse
      // el layout) sin quedar recortado por una altura vieja congelada.
      header.addEventListener('click', () => {
        const abriendo = !body.classList.contains('abierto');
        header.setAttribute('aria-expanded', abriendo ? 'true' : 'false');
        header.querySelector('.sis-chevron').style.transform = abriendo ? 'rotate(180deg)' : 'rotate(0deg)';
        if (abriendo) {
          body.classList.add('abierto');
          body.style.maxHeight = body.scrollHeight + 'px';
          body.addEventListener('transitionend', function alTerminar(ev) {
            if (ev.propertyName !== 'max-height') return;
            body.removeEventListener('transitionend', alTerminar);
            if (body.classList.contains('abierto')) body.style.maxHeight = 'none';
          });
        } else {
          // Si venía de "none" (ya asentado, totalmente abierto), primero
          // hay que fijarlo a un número -- de "none" a "0" no anima, salta.
          body.style.maxHeight = body.scrollHeight + 'px';
          void body.offsetHeight; // fuerza reflow para que el navegador registre ese valor antes de cambiarlo
          body.classList.remove('abierto');
          body.style.maxHeight = '0px';
        }
      });

      card.appendChild(header);
      card.appendChild(body);
      container.appendChild(card);
      if (biologico === 'COVID-19' && !soloLectura) { const f = bloquearCovidSis06p(body, vars); if (f) fijarCovid.push(f); }
    });

    draftAplicar(currentReport, soloLectura);
    fijarCovid.forEach((f) => f());
  }

  // Nivel UNIDAD, guardar el paloteo SIS-06-P con dosis reales ES la señal
  // de que este mes ya se está capturando -- no tiene sentido además
  // pedirle un clic aparte en "Iniciar movimiento de este mes" (ese botón
  // sigue teniendo sentido para MUNICIPAL, que arranca desde un Excel
  // importado, no desde el paloteo de una unidad). Se crea el movimiento
  // en silencio la primera vez que hay algo que reportar; si ya existe, no
  // se toca -- nunca se pisa lo que la unidad ya esté capturando ahí.
  async function autoCrearMovimientoSiFalta(clues, mes, anio, totalReportado, sinMovimiento) {
    // Una unidad «Sin movimiento» (sin lotes ni dosis) también necesita su Movimiento del mes, aunque quede vacío:
    // el servidor lo exige para poder enviar el SINBA-SIS.
    if (totalReportado <= 0 && !sinMovimiento) return;
    try {
      const unidadBiovac = (estado.unidades || []).find((u) => u.clues === clues);
      if (!unidadBiovac) return;
      const { data: existente } = await estado.db.from('biovac_movimientos')
        .select('id').eq('unidad_id', unidadBiovac.id).eq('anio', anio).eq('mes', mes).maybeSingle();
      if (existente) return;
      await estado.db.from('biovac_movimientos').insert({
        unidad_id: unidadBiovac.id, anio, mes,
        responsable_elaboracion: responsableElaboracion() || '',
        fecha_corte: ultimoDiaMes(anio, mes)
      });
    } catch (err) {
      console.warn('[SIS-06-P] No se pudo auto-crear el movimiento de este mes:', err);
    }
  }

  async function save() {
    const activa = datosUnidadActiva();
    if (!activa) { toast('Selecciona una unidad (CLUES) específica.', 'error'); return false; }

    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const clues = activa.clues;
    const esUnidad = estado.perfil.rol === 'UNIDAD';

    const currentReport = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    // ADMIN capturando un SIS aún en borrador actúa como la unidad (declara «sin movimiento», crea el Movimiento)
    const enBorradorAdmin = esAdminSesion() && (!currentReport || currentReport.estado === 'BORRADOR');
    if (esUnidad && currentReport && currentReport.estado !== 'BORRADOR') {
      toast('Este concentrado ya fue enviado — no puedes editarlo directamente.', 'error');
      return false;
    }
    if (fueraDeVentanaDeCaptura(currentReport)) {
      toast('Este mes está fuera de su ventana de captura: ya no se puede guardar. Pide al administrador que lo habilite.', 'error');
      return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      draftEscribirYa();
      _ultimoGuardadoFallo = true;
      toast('Sin conexión: tu avance quedó protegido en este dispositivo y se guardará solo cuando regrese el internet.', 'error');
      return false;
    }
    if (!esUnidad && !esAdminSesion() && (!currentReport || currentReport.estado === 'BORRADOR')) {
      toast('Esta unidad todavía no envía su concentrado — nada que corregir.', 'error');
      return false;
    }

    let hasSubconteoError = false;
    const valores = {};
    _sisVariablesCache.forEach((v) => {
      const total = parseInt(document.getElementById(`sisb_${v.fila_excel}_total`)?.value) || 0;
      const afro = parseInt(document.getElementById(`sisb_${v.fila_excel}_afro`)?.value) || 0;
      const indigena = parseInt(document.getElementById(`sisb_${v.fila_excel}_indigena`)?.value) || 0;
      const migrante = parseInt(document.getElementById(`sisb_${v.fila_excel}_migrante`)?.value) || 0;
      if (afro > total || indigena > total || migrante > total) hasSubconteoError = true;
      // Se guarda la fila SIEMPRE, aunque quede en cero -- si no, un renglón
      // que la unidad sí revisó y de verdad no tuvo aplicaciones este mes
      // (frecuente en antitoxinas/sueros/rezagos) queda indistinguible de
      // uno que nunca se tocó, y el conteo de "capturadas" (barra de avance,
      // badge X/Y) lo cuenta como pendiente para siempre. No afecta CSV/
      // Excel/comparativo con Movimiento -- esos ya trataban "falta la
      // fila" y "fila en cero" exactamente igual (default a 0).
      valores[v.fila_excel] = { total, afro, indigena, migrante };
    });

    if (hasSubconteoError) {
      toast('No se puede guardar: hay subconteos (Afromexicano/Indígena/Migrante) que superan el Total de su misma fila.', 'error');
      return false;
    }

    mostrarCargando(esUnidad ? 'Guardando concentrado SIS-06-P...' : 'Guardando corrección...');
    try {
      const nombreActor = nombreCompletoDePerfil(estado.perfil) || String(estado.perfil.usuario || '');
      let hist = [];
      if (currentReport && currentReport.historial_ediciones) {
        hist = typeof currentReport.historial_ediciones === 'string' ? JSON.parse(currentReport.historial_ediciones) : currentReport.historial_ediciones;
      }
      hist.push({
        fecha_edicion: new Date().toISOString(),
        editado_por: estado.perfil.rol,
        usuario: nombreActor,
        valores_anteriores: currentReport ? currentReport.valores : null
      });

      // Comodín de sustitución: solo se guardan los ajustes > 0.
      const ajustes = {};
      AJUSTE_KEYS.forEach((k) => {
        const v = parseFloat(document.getElementById(`sisb_ajuste_${k}`)?.value);
        if (Number.isFinite(v) && v > 0) ajustes[k] = v;
      });

      const record = {
        clues,
        unidad: activa.unidad,
        municipio: activa.municipio,
        mes, anio, valores, ajustes,
        // "Responsable de la información": la unidad lo elige en el
        // encabezado (puede no ser quien tiene la sesión); un revisor que
        // corrige no lo cambia. La auditoría real va en ultimo_editor_usuario
        // + historial_ediciones (siempre la sesión).
        capturado_por: esUnidad ? responsableElaboracion() : (currentReport ? currentReport.capturado_por : nombreActor),
        historial_ediciones: hist,
        ultimo_editor_usuario: nombreActor,
        updated_at: new Date().toISOString(),
        // «Sin movimiento» solo lo declara la unidad y solo vale con el mes realmente en ceros (paloteo + Influenza)
        ...(esUnidad || enBorradorAdmin ? { sin_movimiento: _sinMov && sumaTotales(valores) === 0 && dosisInfluenzaMes(mes, anio) === 0 } : {})
      };

      const { error } = await estado.db.from('sis06p_capturas').upsert(record, { onConflict: 'clues,mes,anio' });
      if (error) throw error;

      // Ya está en el servidor: el respaldo local deja de hacer falta.
      draftBorrar();
      _ultimoGuardadoFallo = false;

      const totalReportado = Object.values(valores).reduce((s, v) => s + Number(v.total || 0), 0);
      try {
        const { data: capturas, error: errRel } = await estado.db.from('sis06p_capturas').select('*').eq('clues', clues);
        if (errRel) throw errRel;
        _sis06pCapturasCache = capturas || [];
        await cargarConciliacion(clues);
        render();
        if (esUnidad || enBorradorAdmin) await autoCrearMovimientoSiFalta(clues, mes, anio, totalReportado, Boolean(record.sin_movimiento));
      } catch (errRefresco) {
        console.warn('[SIS-06-P] Se guardó, pero no se pudo refrescar la pantalla:', errRefresco);
        marcarSinGuardar(false);
        toast('Se guardó, pero no se pudo actualizar la pantalla. Recarga la página para verlo.', 'ok');
        return true;
      }
      toast(`✅ ${esUnidad ? 'Concentrado' : 'Corrección'} guardado · ${totalReportado} dosis en ${Object.keys(valores).length} variables.`, 'ok');
      if (!esUnidad) document.dispatchEvent(new CustomEvent('sis06p:corregido', { detail: { clues, mes, anio, origen: 'sis06p' } }));
      return true;
    } catch (err) {
      console.error('[SIS-06-P] Error al guardar:', err);
      draftEscribirYa();
      _ultimoGuardadoFallo = esErrorDeRedSIS(err);
      toast(_ultimoGuardadoFallo
        ? 'No se pudo guardar por la conexión. Tu avance quedó protegido en este dispositivo: se reintentará solo al volver el internet, o toca Guardar.'
        : 'Error al guardar: ' + err.message + ' (tu avance sigue protegido en este dispositivo).', 'error');
      return false;
    } finally {
      ocultarCargando();
    }
  }

  // Frascos a medias en el Movimiento guardado de ese mes (si no se puede leer, el servidor igual lo rechaza al enviar).
  async function frascosAbiertosDelMes(clues, mes, anio) {
    const unidad = (estado.unidades || []).find((u) => u.clues === clues);
    if (!unidad || !window.SISMovGuia) return [];
    try {
      const { data: mov } = await estado.db.from('biovac_movimientos').select('id').eq('unidad_id', unidad.id).eq('anio', anio).eq('mes', mes).maybeSingle();
      if (!mov) return [];
      const { data } = await estado.db.from('biovac_renglones')
        .select('id, categoria, existencia_final_frascos, biovac_lotes ( numero_lote, biologico_id, dosis_por_frasco_override )').eq('movimiento_id', mov.id);
      return window.SISMovGuia.frascosAbiertosEn(data, estado.biologicos);
    } catch (_) { return []; }
  }

  // Para rol UNIDAD, paloteo (SIS-06-P) y Movimiento de Biológico NO son dos
  // cosas separadas -- son un solo archivo, "el SIS" -- así que "Enviar" es
  // UN solo botón que bloquea las dos mitades. TODA la lógica vive en el RPC
  // sis06p_enviar_para_validacion, en UNA sola transacción del servidor:
  // ventana de fechas, que exista el Movimiento del mes, conciliación de
  // dosis aplicadas (paloteo = Movimiento, biológico por biológico), cierre
  // del Movimiento y cambio de estado. Si cualquiera falla no queda nada a
  // medias -- antes el cierre del Movimiento se hacía desde aquí ANTES del
  // envío, y un rechazo posterior dejaba el Movimiento bloqueado.
  // Al enviar solo se pide la semana que se está capturando hoy (jueves, viernes o corte); al programar, todas las del mes.
  // Lo decide el servidor (también lo exige). Si la consulta falla, decide él.
  async function faltanSemanasDelMes(clues, anio, mes, programar) {
    if (esAdminSesion()) return false;
    let filas = [];
    try {
      const { data, error } = await estado.db.rpc('sis06p_semanas_sin_reporte', { p_clues: clues, p_anio: anio, p_mes: mes, p_programar: !!programar });
      if (error || !Array.isArray(data)) return false;
      filas = data;
    } catch (_) { return false; }
    if (!filas.length) return false;
    await mostrarModal({
      titulo: 'Te faltan reportes semanales',
      mensaje: `Antes de ${programar ? 'programar' : 'enviar'}, captura en Temporada invernal (o marca «Sin movimiento») ${programar ? 'estas semanas' : 'la semana en curso'}: `
        + filas.map((f) => `${f.vacuna === 'COVID-19' ? 'COVID-19' : 'Influenza'} ${fechaMesCorta(f.fecha)}`).join(', ') + '.',
      textoAceptar: 'Entendido', sinCancelar: true
    });
    return true;
  }

  async function enviarParaValidacion() {
    const activa = datosUnidadActiva();
    if (!activa) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const buscar = () => _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    let currentReport = buscar();
    // Sin guardar todavía: se guarda aquí mismo, sin mandar a la unidad a buscar otro botón
    if (!currentReport || _sinGuardar) {
      if (!(await save())) return;
      currentReport = buscar();
      if (!currentReport) { toast('No se pudo guardar tu concentrado. Vuelve a intentarlo.', 'error'); return; }
    }
    const admin = esAdminSesion();
    if (!admin && !responsableElaboracion()) {
      const campo = document.getElementById('selUsuario');
      await mostrarModal({
        titulo: 'Falta el nombre de quien elabora',
        mensaje: 'El SINBA-SIS sale con el nombre completo (nombre y apellido) de la persona que lo elaboró en todas sus hojas. Escríbelo en «Responsable de la información» (arriba) y vuelve a enviar.',
        textoAceptar: 'Entendido', sinCancelar: true
      });
      if (campo) { campo.scrollIntoView({ block: 'center' }); campo.focus(); }
      return;
    }

    if (!admin && !movimientoDeclarado(currentReport)) {
      await mostrarModal({
        titulo: 'Tu SINBA-SIS está en ceros',
        mensaje: 'No hay dosis capturadas este mes. Si no recibiste ni aplicaste biológico, activa el interruptor «¿Este mes no hubo movimiento?» (arriba) y vuelve a pulsar Enviar. Si sí hubo aplicaciones, captúralas en el paloteo SIS-06-P.',
        textoAceptar: 'Entendido', sinCancelar: true
      });
      const el = document.getElementById('sisSinMovimiento');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
      return;
    }

    if (await faltanSemanasDelMes(activa.clues, anio, mes, false)) return;

    // Con diferencias el servidor no deja enviar: se explica aquí, con la lista, en vez de un aviso que se pierde.
    try { await cargarConciliacion(activa.clues); } catch (_) { _conciliacionCache = null; }
    if (_conciliacionCache === null) {
      // Sin la conciliación no se sabe si cuadra: no se pide confirmar un envío que el servidor podría rechazar.
      toast('No se pudo verificar que el paloteo y el Movimiento cuadren. Revisa tu conexión e intenta de nuevo.', 'error');
      return;
    }
    const abiertos = await frascosAbiertosDelMes(activa.clues, mes, anio);
    if (hayDiferenciasConciliacion() || abiertos.length) {
      const dif = (_conciliacionCache || []).filter((f) => !f.coincide);
      renderAlertaDiferencias();
      const motivos = [];
      if (dif.length) motivos.push('El paloteo SIS-06-P y el Movimiento de Biológico no coinciden, y mientras no cuadren el sistema no lo envía: el municipal no recibe nada. Corrige el lado que esté mal (el paloteo o las "aplicadas" del Movimiento) y vuelve a enviar.');
      if (dif.some(esFilaCovidVacuna)) motivos.push('En COVID-19 cada vacuna y dosis (Moderna 0.25 mL, Moderna 0.5 mL y Pfizer) debe ser igual a tus reportes semanales.');
      if (abiertos.length) motivos.push('Quedan frascos abiertos de vacunas que se desechan al abrirlas (COVID-19, SR, BCG): anota las dosis sobrantes como desechadas.');
      await mostrarModal({
        titulo: 'Tu SINBA-SIS NO se envió',
        mensaje: motivos.join(' '),
        detalleHtml: `<div class="sis-dif-lista" style="flex-direction:column; align-items:stretch;">${listaDiferenciasHtml(dif)}${abiertos.map((a) => filaDif(`${_esc(a.biologico)} · lote ${_esc(a.lote)}`, `Frasco abierto: sobran ${_esc(a.sobran)}`, '', 'falta')).join('')}</div>`,
        textoAceptar: 'Entendido, voy a corregir', sinCancelar: true
      });
      return;
    }

    const unidadBiovac = (estado.unidades || []).find((u) => u.clues === activa.clues);

    // Enviar es definitivo para la unidad: congela el paloteo y cierra el Movimiento.
    // Se confirma explícitamente (antes un clic accidental lo mandaba directo).
    const confirmaEnvio = await mostrarModal({
      titulo: 'Enviar el SINBA-SIS para validación',
      mensaje: 'Vas a enviar el SINBA-SIS de ' + activa.unidad + ' (' + mesNombre(mes) + ' ' + anio + ')' + (currentReport.sin_movimiento ? ' SIN MOVIMIENTO (no recibiste ni aplicaste biológico este mes)' : '') + '. Al enviarlo, el paloteo SIS-06-P y el Movimiento de Biológico quedan bloqueados: ya no podrás editarlos, solo el municipal podrá corregirlos. ¿Confirmas que todo está completo y revisado?',
      textoAceptar: 'Sí, enviar'
    });
    if (!confirmaEnvio) return;

    mostrarCargando('Enviando el SIS para validación...');
    try {
      const { error } = await estado.db.rpc('sis06p_enviar_para_validacion', {
        p_captura_id: currentReport.id, p_usuario: nombreCompletoDePerfil(estado.perfil)
      });
      if (error) throw error;
      const { data: capturas } = await estado.db.from('sis06p_capturas').select('*').eq('clues', activa.clues);
      _sis06pCapturasCache = capturas || [];
      await cargarConciliacion(activa.clues);
      render();
      toast('✅ SIS enviado para validación (SIS-06-P + Movimiento de Biológico, ya bloqueados para edición).', 'ok');

      // Si la pestaña Movimiento ya tenía cargado este mismo movimiento,
      // se refresca para que su badge de estado (BORRADOR->CERRADO) y el
      // bloqueo de edición se reflejen sin tener que recargar la página --
      // best-effort: si esta función no existe o falla, el envío YA quedó
      // aplicado en base de datos de todas formas.
      try {
        if (unidadBiovac && typeof cargarMovimiento === 'function' && estado.movimiento
          && estado.movimiento.unidad_id === unidadBiovac.id
          && Number(estado.movimiento.anio) === anio && Number(estado.movimiento.mes) === mes) {
          await cargarMovimiento();
        }
      } catch (errRefresh) {
        console.warn('[SIS-06-P] No se pudo refrescar la pestaña Movimiento (el envío ya quedó aplicado):', errRefresh);
      }
    } catch (err) {
      console.error('[SIS-06-P] Error al enviar:', err);
      // Se refresca la conciliación por si el rechazo fue por diferencias --
      // así la tarjeta muestra exactamente qué biológicos no coinciden.
      try { await cargarConciliacion(activa.clues); render(); } catch (_) { /* no-op */ }
      toast('No se pudo enviar: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }

  // El aviso a la unidad (notificación en la app + correo) lo crea el SERVIDOR dentro de sis06p_marcar_validado
  // (supabase/sis06p_aviso_validacion.sql): ya no depende de que este navegador siga abierto.

  // Parte común de una validación exitosa (normal o con excepción).
  async function finalizarValidacion(activa, mes, anio) {
    const { data: capturas } = await estado.db.from('sis06p_capturas').select('*').eq('clues', activa.clues);
    _sis06pCapturasCache = capturas || [];
    await cargarConciliacion(activa.clues);
    render();
    toast('✅ SINBA-SIS validado. La unidad recibió el aviso en la app y por correo.', 'ok');
    document.dispatchEvent(new CustomEvent('sis06p:validado', { detail: { clues: activa.clues, mes, anio } }));
  }

  async function marcarValidado() {
    const activa = datosUnidadActiva();
    if (!activa) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const currentReport = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio && r.clues === activa.clues);
    if (!currentReport) { toast('Espera a que termine de cargar esta unidad y vuelve a pulsar Validar.', 'error'); return; }

    const confirmado = await mostrarModal({
      titulo: 'Marcar como Validado',
      mensaje: `Vas a validar el SINBA-SIS completo de ${activa.unidad} (${mesNombre(mes)} ${anio}): SIS-06-P, Movimiento, SIS-SS-CE-H e Influenza. El sistema ya comprobó que el paloteo y el Movimiento cuadran. Al confirmar: (1) la unidad ya no podrá editar ese mes; (2) recibe el aviso en la app y por correo, y verá cada corrección tuya para aceptarla; (3) podrá exportar el Excel oficial e imprimir; (4) cuenta para el CSV y los indicadores del municipio. ¿Confirmas?`,
      textoAceptar: 'Marcar como Validado'
    });
    if (!confirmado) return;

    mostrarCargando('Marcando como validado...');
    try {
      const { error } = await estado.db.rpc('sis06p_marcar_validado', {
        p_captura_id: currentReport.id, p_usuario: nombreCompletoDePerfil(estado.perfil)
      });
      if (error) throw error;
      await finalizarValidacion(activa, mes, anio);
    } catch (err) {
      console.error('[SIS-06-P] Error al validar:', err);
      try { await cargarConciliacion(activa.clues); render(); } catch (_) { /* no-op */ }
      const rolExcepcion = estado.perfil.rol === 'ADMIN' || estado.perfil.rol === 'JURISDICCIONAL';
      if (rolExcepcion && /no coinciden/i.test(err.message || '')) {
        // La diferencia entre paloteo y Movimiento bloquea la validación. La
        // jurisdicción / administración puede autorizar una excepción, con motivo
        // y auditada, para el caso legítimo en que no tienen por qué cuadrar.
        ocultarCargando();
        const resumen = String(err.message || '').replace(/^No se puede validar:\s*/i, '').slice(0, 320);
        const motivo = await mostrarModal({
          titulo: 'Validar con excepción',
          mensaje: 'El paloteo y el Movimiento no coinciden (' + resumen + '). Si la diferencia es legítima, escribe el motivo: queda en la auditoría, la unidad lo verá y se podrá validar y publicar.',
          pedirMotivo: true, placeholderMotivo: 'Ej. Se aplicó SRP por falta de SR; autorizado por la jurisdicción', textoAceptar: 'Validar con excepción', peligro: true
        });
        if (motivo) {
          mostrarCargando('Validando con excepción...');
          try {
            const { error: errEx } = await estado.db.rpc('sis06p_validar_con_excepcion', {
              p_captura_id: currentReport.id, p_usuario: nombreCompletoDePerfil(estado.perfil), p_justificacion: motivo
            });
            if (errEx) throw errEx;
            await finalizarValidacion(activa, mes, anio);
          } catch (errEx2) {
            console.error('[SIS-06-P] Error al validar con excepción:', errEx2);
            toast('No se pudo validar con excepción: ' + (errEx2.message || errEx2), 'error');
          }
        }
        return;
      }
      toast('No se pudo validar: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }

  // ---------------------------------------------------------------------------
  // ---------------------------------------------------------------------------
  // Pestaña CSV (SOLO MUNICIPAL -- la unidad no tiene CSV: su entregable es
  // el SINBA-SIS completo, y el CSV solo existe concentrado a nivel municipal):
  // mismas filas (CLUES, MUNICIPIO, VARIABLE_SIS, MES, ANIO, VALOR) que ya
  // acepta el panel RDA. El listado es el municipio COMPLETO -- todas sus
  // CLUES reales, una fila por variable por cada una, con VALOR=0 para las
  // que todavía no capturan nada -- y se va "llenando sola" porque se
  // consulta en vivo cada vez que se abre esta pestaña o cambia mes/año,
  // nunca desde una caché de una sola unidad: el municipio necesita ver el
  // concentrado completo para poder armar lo que se sube al departamento de
  // estadística.
  // ---------------------------------------------------------------------------

  // Municipio completo: todas las CLUES reales activas de ese municipio
  // (excluye la pseudo-unidad 'JS1-...', que no tiene paloteo SIS-06-P
  // propio), consultado fresco cada vez -- nunca desde _sis06pCapturasCache
  // (esa caché es y sigue siendo de una sola CLUES a la vez, la usan además
  // la captura/impresión/Excel oficial de este mismo módulo, no se toca).
  async function buildCSVRowsMunicipioCompleto(municipio, mes, anio) {
    const { data: unidadesReales, error: eU } = await estado.db.from('biovac_unidades')
      .select('clues, nombre').eq('municipio', municipio).eq('activo', true).not('clues', 'like', 'JS1-%').order('clues');
    if (eU) throw eU;
    const listaUnidades = unidadesReales || [];
    if (listaUnidades.length === 0) return [];
    const cluesList = listaUnidades.map((u) => u.clues);

    if (_sisVariablesCache.length === 0) {
      const { data: vars, error: e1 } = await estado.db.from('sis_variables').select('*').eq('activo', true).order('orden');
      if (e1) throw e1;
      _sisVariablesCache = vars || [];
    }

    // Influenza se pide SOLO del mes (por rango de fecha en el servidor): traer toda la campaña de todas las
    // unidades rebasa el tope de 1000 filas de PostgREST y recortaba datos en silencio.
    const iniMes = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const sigAnio = Number(mes) === 12 ? Number(anio) + 1 : Number(anio);
    const sigMes = Number(mes) === 12 ? 1 : Number(mes) + 1;
    const finMes = `${sigAnio}-${String(sigMes).padStart(2, '0')}-01`;
    const [{ data: capturas, error: eC }, { data: capturasInf, error: eI }] = await Promise.all([
      estado.db.from('sis06p_capturas').select('clues, valores').in('clues', cluesList).eq('mes', mes).eq('anio', anio),
      estado.db.from('influenza_capturas').select('clues, fecha, valores').in('clues', cluesList).gte('fecha', iniMes).lt('fecha', finMes)
    ]);
    if (eC) throw eC;
    if (eI) console.error('[SIS-06-P] Error cargando influenza para CSV municipal:', eI);

    const capturaPorClues = new Map((capturas || []).map((c) => [c.clues, c]));
    const infPorClues = new Map();
    (capturasInf || []).forEach((c) => {
      if (!infPorClues.has(c.clues)) infPorClues.set(c.clues, []);
      infPorClues.get(c.clues).push(c);
    });

    const rows = [];
    listaUnidades.forEach((u) => {
      // Sin captura todavía -> valores vacíos, así que cada variable con
      // clave sale con VALOR=0 (misma regla que una unidad que sí capturó
      // pero puso 0): la fila existe siempre, para que el listado completo
      // se vea desde el día 1 y solo se vaya "llenando" con números reales.
      const captura = capturaPorClues.get(u.clues);
      const valores = captura ? (captura.valores || {}) : {};
      _sisVariablesCache.forEach((v) => {
        const val = valores[String(v.fila_excel)] || {};
        const total = Math.round(Number(val.total || 0));   // redondeo igual que el servidor (_sis_filas_publicables)
        if (v.clave_general) rows.push({ CLUES: u.clues, MUNICIPIO: municipio, VARIABLE_SIS: v.clave_general, MES: mes, ANIO: anio, VALOR: total });
        // Mismas filas que sis_filas_csv / la publicación a registros_sis: las claves de afro/indígena/migrante
        // salen siempre (aun en 0), igual que la rejilla histórica.
        const afro = Math.round(Number(val.afro || 0));
        if (v.clave_afro) rows.push({ CLUES: u.clues, MUNICIPIO: municipio, VARIABLE_SIS: v.clave_afro, MES: mes, ANIO: anio, VALOR: afro });
        const indigena = Math.round(Number(val.indigena || 0));
        if (v.clave_indigena) rows.push({ CLUES: u.clues, MUNICIPIO: municipio, VARIABLE_SIS: v.clave_indigena, MES: mes, ANIO: anio, VALOR: indigena });
        const migrante = Math.round(Number(val.migrante || 0));
        if (v.clave_migrante) rows.push({ CLUES: u.clues, MUNICIPIO: municipio, VARIABLE_SIS: v.clave_migrante, MES: mes, ANIO: anio, VALOR: migrante });
      });

      // La consulta ya trae solo las semanas cuyo viernes cae en este mes.
      const infEnMes = infPorClues.get(u.clues) || [];
      const sumas = {};
      infEnMes.forEach((c) => {
        Object.entries(c.valores || {}).forEach(([rubro, val]) => { sumas[rubro] = (sumas[rubro] || 0) + Number(val || 0); });
      });
      Object.entries(INFLUENZA_SIS_MAPPING).forEach(([rubro, clave]) => {
        rows.push({ CLUES: u.clues, MUNICIPIO: municipio, VARIABLE_SIS: clave, MES: mes, ANIO: anio, VALOR: Math.round(sumas[rubro] || 0) });
      });
    });

    // Ordenado por CLUES ascendente -- sort de JS es estable, así que dentro
    // de cada CLUES las filas conservan el orden del catálogo.
    rows.sort((a, b) => String(a.CLUES).localeCompare(String(b.CLUES)));
    return rows;
  }

  async function filasCSVSegunRol() {
    const activa = datosUnidadActiva();
    if (!activa) return [];
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    return buildCSVRowsMunicipioCompleto(municipioCSV(activa), mes, anio);
  }

  // Quien lleva varios municipios (p. ej. Corregidora + Huimilpan) elige cuál ver y exportar: cada municipio se
  // valida y se exporta por separado. Con uno solo no se muestra el selector.
  function municipiosParaCSV() {
    const lista = (estado.unidadesClues || estado.unidades || []).map((u) => u.municipio).filter(Boolean);
    return [...new Set(lista)].sort((a, b) => String(a).localeCompare(String(b)));
  }
  function municipioCSV(activa) {
    const sel = document.getElementById('selMunicipioCSV');
    return (sel && sel.value && sel.style.display !== 'none') ? sel.value : activa.municipio;
  }
  function prepararSelectorMunicipioCSV(activa) {
    const sel = document.getElementById('selMunicipioCSV');
    const lbl = document.getElementById('lblMunicipioCSV');
    if (!sel) return;
    const ms = municipiosParaCSV();
    const visible = estado.perfil && estado.perfil.rol !== 'UNIDAD' && ms.length > 1;
    sel.style.display = lbl.style.display = visible ? '' : 'none';
    if (!visible) return;
    const previo = sel.value;
    sel.innerHTML = ms.map((m) => `<option value="${m}">${(window.SIS06PDashboard && window.SIS06PDashboard.MUNICIPIO_LABEL && window.SIS06PDashboard.MUNICIPIO_LABEL[m]) || m}</option>`).join('');
    sel.value = ms.includes(previo) ? previo : (ms.includes(activa.municipio) ? activa.municipio : ms[0]);
    if (!sel.dataset.listo) { sel.dataset.listo = '1'; sel.addEventListener('change', () => renderCSVPreview()); }
  }

  async function renderCSVPreview() {
    const tbody = document.getElementById('csvUnidadTbody');
    if (!tbody) return;
    const activaSel = datosUnidadActiva();
    if (activaSel) prepararSelectorMunicipioCSV(activaSel);

    const titulo = document.getElementById('csvPanelTitulo');
    const subtitulo = document.getElementById('csvPanelSubtitulo');
    if (titulo && subtitulo) {
      titulo.textContent = 'CSV — concentrado completo del municipio';
      subtitulo.textContent = 'Vista previa con todas las CLUES del municipio, una fila por clave SIS: incluye borradores y se va llenando (0 mientras no capturan). El archivo que se descarga solo sale cuando TODAS las unidades están validadas.';
    }

    tbody.innerHTML = '<tr><td colspan="5" style="padding:14px; text-align:center; color:var(--muted);">Cargando…</td></tr>';
    let rows;
    try {
      rows = await filasCSVSegunRol();
    } catch (err) {
      console.error('[SIS-06-P] Error cargando vista previa CSV:', err);
      tbody.innerHTML = `<tr><td colspan="5" style="padding:14px; text-align:center; color:var(--error);">Error: ${err.message || err}</td></tr>`;
      return;
    }
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="padding:14px; text-align:center; color:var(--muted); font-style:italic;">No hay unidades activas en este municipio.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((r) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:8px 9px; font-family:var(--sq-fuente-codigo,monospace); color:var(--muted);">${r.CLUES}</td>
        <td style="padding:8px 9px; font-family:var(--sq-fuente-codigo,monospace); font-weight:700; color:var(--primary);">${r.VARIABLE_SIS}</td>
        <td style="padding:8px 9px;">${mesNombre(r.MES)}</td>
        <td style="padding:8px 9px;">${r.ANIO}</td>
        <td style="padding:8px 9px; text-align:center; font-weight:800;">${r.VALOR}</td>
      </tr>
    `).join('');
  }

  // La vista previa de arriba incluye borradores (se va llenando); la DESCARGA sale del servidor y solo
  // cuando TODAS las unidades del municipio están validadas -- el mismo origen que la publicación a
  // registros_sis, para que un CSV a medias nunca se suba por error.
  async function downloadCSV() {
    const activa = datosUnidadActiva();
    if (!activa) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    // Mismo CSV, mismo formato y mismo origen que "Descargar CSV oficial" de Seguimiento (sis_csv.js)
    if (window.SIS06PDashboard && window.SIS06PDashboard.exportarCSVOficialMunicipio) {
      await window.SIS06PDashboard.exportarCSVOficialMunicipio(municipioCSV(activa), mes, anio);
    }
  }

  // ---------------------------------------------------------------------------
  // Exportar a la plantilla oficial (.xlsx) -- confirmado contra
  // SINBA-VER_26_2026.xlsx, hoja "SINBA-SIS-06-P": la columna Y es el TOTAL
  // (dedicada, no hace falta desglosar por edad), V/W/X son Afromexicano/
  // Indígena/Migrante, y `sis_variables.fila_excel` ya es el número de
  // renglón real de esa hoja (se verificó al construir el catálogo en
  // Fase 1). Los encabezados A6/B6/H6/L6/W3/V3 en el original son fórmulas
  // que dependen de un selector en la hoja ÍNDICE -- en vez de arriesgar un
  // desajuste de texto contra ese catálogo, aquí se sobrescriben directo con
  // los valores ya conocidos (mismo criterio que ya usaba el prototipo
  // sinba_dev/main.js con syncMetadataHeaders).
  // ---------------------------------------------------------------------------

  const COL_TOTAL = 25, COL_AFRO = 22, COL_INDIGENA = 23, COL_MIGRANTE = 24;

  // Llena la hoja real "MOV-DE-BIOLÓGICO" de la plantilla con el mismo motor
  // que ya usan las exportaciones municipal/jurisdiccional de Movimiento de
  // Biológico (construirWorkbookDesdeDatos, en biovac_export_excel.js) --
  // ese motor NO depende del layout fijo de la plantilla: limpia todo bajo
  // el encabezado y reconstruye bloque por bloque (tantos renglones de lote/
  // A.R.F./Canje como haga falta ese mes), tomando el estilo real de la
  // propia hoja (fila 13=normal, 16=A.R.F., 18=Total, verificado contra
  // SINBA-VER_26_2026.xlsx) -- por eso es adaptativo de verdad, no limitado
  // a 3 renglones normales + 2 de A.R.F./Canje. El morado de Canje (vs. rojo
  // de A.R.F.) ya lo resuelve ese mismo motor por categoría, sin nada extra
  // aquí.
  async function llenarMovimientoOficial(wb, unidadBiovac, movimiento, responsableSis) {
    const wsMov = wb.getWorksheet('MOV-DE-BIOLÓGICO');
    if (!wsMov) throw new Error('La plantilla no tiene la hoja "MOV-DE-BIOLÓGICO".');

    const [{ data: bloques }, { data: biologicos }] = await Promise.all([
      estado.db.from('biovac_bloques_catalogo').select('*').order('pagina').order('orden'),
      estado.db.from('biovac_catalogo_biologicos').select('*').order('orden_en_bloque')
    ]);
    const { data: renglonesDb } = await estado.db.from('biovac_renglones')
      .select(`categoria, existencia_anterior_frascos, recibido_frascos, aplicadas_a, aplicadas_b, desechadas_a, desechadas_b, observaciones,
        biovac_lotes ( numero_lote, caducidad, dosis_por_frasco_override, biologico_id )`)
      .eq('movimiento_id', movimiento.id);

    const diaCorte = movimiento.fecha_corte ? Number(movimiento.fecha_corte.slice(8, 10)) : new Date(movimiento.anio, movimiento.mes, 0).getDate();
    const datosHeader = {
      mesNombre: MESES_NOMBRE_MAYUS[movimiento.mes - 1], dia: diaCorte, anio: movimiento.anio,
      municipio: unidadBiovac.nombre, responsable: responsableSis || movimiento.responsable_elaboracion || ''
    };
    await window.BiovacExportExcel.construirWorkbookDesdeDatos({
      ws: wsMov, bloques: bloques || [], biologicos: biologicos || [],
      renglonesDb: window.BiovacEngine.ordenarPorRecepcion(renglonesDb, await window.BiovacEngine.cargarFechasRecepcion(estado.db, { unidadId: movimiento.unidad_id })),
      anio: movimiento.anio, mes: movimiento.mes, datosHeader
    });

    // El override genérico del motor (pensado para biovac_plantilla.xlsx,
    // donde esa posición es un número plano) escribe el año como NÚMERO en
    // I7 -- pero en esta plantilla esa celda es la que originalmente traía
    // ÍNDICE!U3 (una FECHA completa, con formato que solo muestra el año).
    // Escribir 2026 como número ahí lo vuelve un serial de fecha absurdo
    // (Excel lo lee como 18-jul-1905). Se corrige con la fecha real.
    const fechaCorte = new Date(Date.UTC(movimiento.anio, movimiento.mes - 1, diaCorte));
    wsMov.getCell('I7').value = fechaCorte;
    wsMov.getCell('J7').value = fechaCorte;
    // Lo mismo en el encabezado del Reverso (misma posición relativa: fila
    // "Reverso" + 6), que si no se imprime como "1905".
    let filaReverso = 0;
    wsMov.eachRow({ includeEmpty: false }, (row, n) => {
      if (!filaReverso && String(wsMov.getCell(n, 1).value || '').trim() === 'Reverso') filaReverso = n;
    });
    if (filaReverso) {
      wsMov.getCell(filaReverso + 6, 9).value = fechaCorte;
      wsMov.getCell(filaReverso + 6, 10).value = fechaCorte;
    }
  }

  const MESES_NOMBRE_MAYUS = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

  // ---------------------------------------------------------------------------
  // La hoja ÍNDICE del workbook original solo existía para que alguien
  // eligiera a mano (desde un selector) la unidad/mes/responsable que
  // alimentaba, por fórmula, TODAS las demás hojas (SINBA-SIS-06-P,
  // MOV-DE-BIOLÓGICO, SIS-SS-CE-H-2026 y SIS-SS-IE Mensual -- verificado
  // celda por celda con un script contra el archivo real). Como esos datos
  // ya los conocemos directo de la app, no hace falta el selector: se
  // sustituye cada fórmula conocida por su valor ya resuelto, en TODO el
  // libro, y solo entonces se puede quitar la hoja ÍNDICE sin dejar ningún
  // #REF! colgado en ninguna de las otras 4 hojas (incluidas las que este
  // módulo no llena todavía, como SIS-SS-CE-H-2026).
  // ---------------------------------------------------------------------------

  function mapaReemplazosIndice(ctx) {
    return {
      'IF(ÍNDICE!C4=0," ",ÍNDICE!C4)': ctx.unidad,
      'IF(ÍNDICE!G4=0," ",ÍNDICE!G4)': ctx.clues,
      'IF(ÍNDICE!J4=0," ",ÍNDICE!J4)': ctx.responsable,
      'IF(ÍNDICE!O4=0," ",ÍNDICE!O4)': ctx.mesNombre,
      'IF(ÍNDICE!S3=0," ",ÍNDICE!S3)': ctx.dia,
      'IF(ÍNDICE!U3=0," ",ÍNDICE!U3)': ctx.fechaCorte,
      'IFERROR(VLOOKUP(ÍNDICE!O4,DATOS!J81:K92,2,0)," ")': ctx.mesCodigo,
      // Localidad (vía VLOOKUP contra DATOS!E94:F168) -- no se captura en
      // ningún lado del sistema, se deja en blanco a propósito (mismo
      // criterio ya usado para H6 desde Fase 3b).
      'IFERROR(VLOOKUP(ÍNDICE!C4,DATOS!E94:F168,2,0)," ")': '',
      'TEXT(IF(ÍNDICE!$U$3=0," ",ÍNDICE!$U$3),"AAAA")': String(ctx.anio),
      'TEXT(ÍNDICE!$U$3,"aaaa")': String(ctx.anio),
      '"Del 1ro al "&IF(SUM(ÍNDICE!S3)=0," ",SUM(ÍNDICE!S3)&" de")': `Del 1ro al ${ctx.dia} de`,
      '"del "&TEXT(ÍNDICE!$U$3,"aaaa")': `del ${ctx.anio}`
    };
  }

  function resolverReferenciasIndiceYQuitarHoja(wb, ctx) {
    const mapa = mapaReemplazosIndice(ctx);
    wb.eachSheet((ws) => {
      if (ws.name === 'ÍNDICE') return;
      ws.eachRow({ includeEmpty: false }, (row) => {
        row.eachCell({ includeEmpty: false }, (cell) => {
          const v = cell.value;
          if (v && typeof v === 'object' && typeof v.formula === 'string') {
            if (Object.prototype.hasOwnProperty.call(mapa, v.formula)) {
              cell.value = mapa[v.formula];
            } else if (/ÍNDICE/i.test(v.formula)) {
              console.warn('[SIS-06-P] Fórmula sin mapear referenciando ÍNDICE, se deja en blanco:', ws.name, cell.address, v.formula);
              cell.value = '';
            }
          }
        });
      });
    });
    const wsIndice = wb.getWorksheet('ÍNDICE');
    if (wsIndice) wb.removeWorksheet(wsIndice.id);
  }

  // Fila 11 = r1/BIE01 ... fila 56 = r46/BIE61, en el MISMO orden que
  // INFLUENZA_SIS_MAPPING (verificado celda por celda contra la plantilla
  // real) -- columnas H..L son "SEMANA 1".."SEMANA 5" del mes reportado, NO
  // una semana de campaña fija. El panel de Influenza no numera sus
  // capturas por semana-del-mes, solo trae una `fecha` por captura, así que
  // aquí se ordenan cronológicamente las capturas de ese mes calendario y
  // se reparten en orden a las 5 columnas -- si por algún motivo hubiera
  // más de 5 en un mismo mes (no debería, un mes tiene cuando mucho 5
  // viernes), la(s) sobrante(s) se suman dentro de la 5ta en vez de
  // perderse, para que el TOTAL (columna G, fórmula de la propia plantilla)
  // siga siendo exacto.
  // La plantilla oficial trae escrita la temporada 2025-2026 (A4 y A8 de
  // SIS-SS-IE Mensual). La temporada arranca en septiembre: de septiembre en
  // adelante es año-año+1; de enero a agosto, año-1-año.
  function actualizarTemporadaInfluenza(wb, mes, anio) {
    const ws = wb.getWorksheet('SIS-SS-IE Mensual');
    if (!ws) return;
    const ini = mes >= 9 ? anio : anio - 1;
    ['A4', 'A8'].forEach((dir) => {
      const cell = ws.getCell(dir);
      if (typeof cell.value !== 'string') return;
      cell.value = cell.value
        .replace(/2025-2026/g, `${ini}-${ini + 1}`)
        .replace(/2025 - 2026/g, `${ini} - ${ini + 1}`);
    });
  }

  const FILA_INFLUENZA_INICIO = 11;
  const COL_SEMANA_INICIO = 8; // H

  function llenarInfluenzaOficial(wb, mes, anio, capturasInfluenza) {
    const ws = wb.getWorksheet('SIS-SS-IE Mensual');
    if (!ws) return false;

    const enMes = (capturasInfluenza || _influenzaCapturasCache || [])
      .filter((c) => {
        if (!c.fecha) return false;
        const d = new Date(c.fecha + 'T12:00:00');
        return (d.getMonth() + 1) === mes && d.getFullYear() === anio;
      })
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (enMes.length === 0) return false;

    const rubros = Object.keys(INFLUENZA_SIS_MAPPING);
    enMes.forEach((captura, idx) => {
      const col = COL_SEMANA_INICIO + Math.min(idx, 4);
      rubros.forEach((rubro, i) => {
        const val = Number((captura.valores || {})[rubro] || 0);
        if (!val) return;
        const cell = ws.getCell(FILA_INFLUENZA_INICIO + i, col);
        cell.value = Number(cell.value || 0) + val;
      });
    });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Exportación oficial UNIFICADA: un solo .xlsx con SIS-06-P, Influenza
  // (SIS-SS-IE Mensual, tomada del panel semanal), SIS-SS-CE-H-2026 y, si la
  // unidad ya inició su Movimiento de Biológico de este mes, también esa
  // hoja -- para la unidad su "SIS" es un solo documento, no un archivo por
  // pestaña (el CSV sigue siendo la única excepción real, con su propio
  // botón en la pestaña CSV, porque alimenta un pipeline distinto -- carga
  // a RDA).
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Configuración de impresión del libro oficial. La plantilla no fijaba el
  // tamaño de papel de SINBA-SIS-06-P ni de MOV-DE-BIOLÓGICO (caían en el
  // predeterminado de cada impresora) y las centraba verticalmente: como el
  // anverso y el reverso tienen distinta altura de contenido, el encabezado
  // del reverso se imprimía más abajo que el del anverso y a doble cara no
  // coincidían. Aquí se fija:
  //   - SINBA-SIS-06-P y MOV-DE-BIOLÓGICO: CARTA, SIN centrado vertical (cada
  //     cara arranca arriba, con el mismo margen y la misma escala, así los
  //     dos encabezados caen en la misma posición adelante y atrás) y un solo
  //     salto manual entre anverso y reverso. La escala es fija y calculada
  //     con la cara más alta (el ajuste "a 1 página" de Excel ignora los
  //     saltos manuales, por eso no se usa aquí).
  //   - SIS-SS-CE-H-2026 y SIS-SS-IE Mensual: OFICIO (Folio 8.5x13 in, código
  //     estándar 14), horizontal, ajustadas a 1 página. La plantilla traía
  //     paperSize=4636, un código propio del controlador de la impresora que
  //     no es un tamaño estándar y que se pierde al guardar (ExcelJS descarta
  //     el printerSettings .bin) -- en otra PC Excel no lo reconoce.
  // La impresión a doble cara no se guarda en el .xlsx: es un ajuste de la
  // impresora (SIS-06-P vertical: voltear por el borde largo; Movimiento
  // horizontal: voltear por el borde corto).
  // ---------------------------------------------------------------------------

  const PAPEL_CARTA = 1;
  const PAPEL_OFICIO = 14;

  function calcularEscalaDosCaras(ws, orientation, colFin, filaCorte, ultimaFila) {
    const m = ws.pageSetup.margins || { left: 0.2, right: 0.2, top: 0.2, bottom: 0.2 };
    const [anchoPag, altoPag] = orientation === 'landscape' ? [792, 612] : [612, 792];
    const dispAncho = anchoPag - (m.left + m.right) * 72;
    const dispAlto = altoPag - (m.top + m.bottom) * 72;
    let ancho = 0;
    // Ancho real de columna en Excel: caracteres*7 px + 5 px de relleno por columna.
    // Sin esos 5 px la escala salía demasiado grande y la última columna
    // (Observaciones, en Movimiento) se pasaba a otra hoja al imprimir.
    for (let c = 1; c <= colFin; c++) ancho += ((ws.getColumn(c).width || 8.43) * 7 + 5) * 0.75;
    const alturaFilas = (desde, hasta) => {
      let h = 0;
      for (let r = desde; r <= hasta; r++) h += ws.getRow(r).height || ws.properties.defaultRowHeight || 15;
      return h;
    };
    const mayorCara = Math.max(alturaFilas(1, filaCorte), alturaFilas(filaCorte + 1, ultimaFila));
    // 3 % de holgura: el ancho real de columna en Excel/impresora varía un poco
    return Math.max(10, Math.floor(Math.min(dispAncho / ancho, dispAlto / mayorCara) * 100 * 0.97));
  }

  function configurarHojaDosCaras(ws, { orientation, colFin, filaCorte, ultimaFila }) {
    ws.rowBreaks.length = 0;
    ws.getRow(filaCorte).addPageBreak();
    Object.assign(ws.pageSetup, {
      paperSize: PAPEL_CARTA,
      orientation,
      fitToPage: false,
      scale: calcularEscalaDosCaras(ws, orientation, colFin, filaCorte, ultimaFila),
      horizontalCentered: true,
      verticalCentered: false,
      printArea: `A1:${ws.getColumn(colFin).letter}${ultimaFila}`
    });
  }

  function configurarImpresionOficial(wb) {
    const wsPaloteo = wb.getWorksheet('SINBA-SIS-06-P');
    if (wsPaloteo) {
      // Anverso = filas 1-67, reverso = 68-124 (con su propio encabezado)
      configurarHojaDosCaras(wsPaloteo, { orientation: 'portrait', colFin: 25, filaCorte: 67, ultimaFila: 124 });
    }

    const wsMov = wb.getWorksheet('MOV-DE-BIOLÓGICO');
    if (wsMov) {
      // El motor de Movimiento reconstruye los bloques: el reverso empieza
      // donde dice "Reverso" (columna A), no en una fila fija de la plantilla.
      let filaReverso = 0;
      let ultimaFila = 0;
      wsMov.eachRow({ includeEmpty: false }, (row, n) => {
        if (!row.hasValues) return;
        if (!filaReverso && String(wsMov.getCell(n, 1).value || '').trim() === 'Reverso') filaReverso = n;
        ultimaFila = n;
      });
      if (filaReverso > 1 && ultimaFila >= filaReverso) {
        configurarHojaDosCaras(wsMov, { orientation: 'landscape', colFin: 17, filaCorte: filaReverso - 1, ultimaFila });
      } else {
        Object.assign(wsMov.pageSetup, { paperSize: PAPEL_CARTA, orientation: 'landscape', verticalCentered: false });
      }
    }

    ['SIS-SS-CE-H-2026', 'SIS-SS-IE Mensual'].forEach((nombre) => {
      const ws = wb.getWorksheet(nombre);
      if (!ws) return;
      Object.assign(ws.pageSetup, { paperSize: PAPEL_OFICIO, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 });
    });
  }

  async function asegurarVariablesSIS() {
    if (_sisVariablesCache.length > 0) return;
    const { data: vars, error } = await estado.db.from('sis_variables').select('*').eq('activo', true).order('orden');
    if (error) throw error;
    _sisVariablesCache = vars || [];
  }

  // Arma el libro oficial de UNA unidad a partir de datos ya leídos (no toca
  // la pantalla): lo usan tanto la descarga individual como el ZIP municipal.
  async function construirWorkbookSISOficial({ plantillaBuffer, activa, captura, unidadBiovac, movimiento, mes, anio, capturasInfluenza }) {
    await window.ensureLibsLoaded('exceljs');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(plantillaBuffer);

    // Las 4 tablas de Excel en DATOS (QUERÉTARO/MARQUÉS/CORREGIDORA/
    // HUIMILPAN -- listas de unidades por municipio) solo alimentaban el
    // selector desplegable de la hoja ÍNDICE (data validation
    // INDIRECT($B$4)), que ya no existe -- aquí la unidad/CLUES se
    // conocen directo de la app. Se quitan aquí (no se usan para nada
    // más) porque ExcelJS reescribe mal su <autoFilter>/totalsRowShown al
    // guardar (agrega un filterColumn que no traía la plantilla e invierte
    // headerRowCount/totalsRowShown) -- verificado contra Excel real: el
    // archivo generado quedaba "dañado" y Excel lo reparaba solo, quitando
    // ese autoFilter de todas formas. Mejor quitar las tablas por
    // completo que dejar que ExcelJS las corrompa.
    const wsDatos = wb.getWorksheet('DATOS');
    if (wsDatos && wsDatos.tables) {
      Object.keys(wsDatos.tables).forEach((nombreTabla) => {
        try { wsDatos.removeTable(nombreTabla); } catch (errTabla) { console.warn('[SIS-06-P] No se pudo quitar tabla', nombreTabla, errTabla); }
      });
    }

    const ws = wb.getWorksheet('SINBA-SIS-06-P');
    if (!ws) throw new Error('La plantilla no tiene la hoja "SINBA-SIS-06-P".');

    const diaCorte = new Date(anio, mes, 0).getDate();
    const responsableGeneral = captura.capturado_por || (movimiento && movimiento.responsable_elaboracion) || '';

    // H6 (localidad, via VLOOKUP contra DATOS!E94:F168) se deja intacta --
    // esa columna es la LOCALIDAD de la unidad (ej. "JURICA PUEBLO"), no
    // el municipio, y no la capturamos en ningún lado -- verificado contra
    // un ejemplo real (LOMAS.xlsx) antes de escribir esto, mejor dejarla
    // en blanco (fórmula sin resolver) que meter un dato equivocado en un
    // reporte oficial.
    ws.getCell('A6').value = captura.unidad || activa.unidad || '';
    ws.getCell('B6').value = captura.clues || activa.clues;
    ws.getCell('L6').value = responsableGeneral;
    // W3 = código de mes de 2 dígitos ("08" para agosto, NO el nombre) y
    // V3 = días del mes (NO el año) -- también verificado contra
    // LOMAS.xlsx: W3="08", V3=31 para un reporte de agosto.
    ws.getCell('W3').value = String(mes).padStart(2, '0');
    ws.getCell('V3').value = diaCorte;

    // El encabezado del reverso (fila 74) viene en la plantilla solo con "MIGRANTES" en la
    // primera de las tres columnas, aunque los datos van en afro/indígena/migrante igual que
    // en el anverso: se rotulan las tres con el estilo de la celda original.
    const base74 = ws.getCell(74, COL_AFRO);
    [[COL_AFRO, 'AFRO\nAMERICANOS'], [COL_INDIGENA, 'INDÍGENAS'], [COL_MIGRANTE, 'MIGRANTES']].forEach(([col, texto]) => {
      const c = ws.getCell(74, col);
      if (col !== COL_AFRO) c.style = JSON.parse(JSON.stringify(base74.style));
      c.value = texto;
      c.alignment = Object.assign({}, c.alignment, { horizontal: 'center', vertical: 'middle', wrapText: true });
    });
    if ((ws.getRow(74).height || 0) < 24) ws.getRow(74).height = 24;

    const valores = captura.valores || {};
    _sisVariablesCache.forEach((v) => {
      const val = valores[String(v.fila_excel)];
      if (!val) return;
      const row = Number(v.fila_excel);
      const total = Number(val.total || 0);
      const afro = Number(val.afro || 0);
      const indigena = Number(val.indigena || 0);
      const migrante = Number(val.migrante || 0);
      if (total > 0) ws.getCell(row, COL_TOTAL).value = total;
      if (afro > 0) ws.getCell(row, COL_AFRO).value = afro;
      if (indigena > 0) ws.getCell(row, COL_INDIGENA).value = indigena;
      if (migrante > 0) ws.getCell(row, COL_MIGRANTE).value = migrante;
    });

    let movimientoIncluido = false;
    let movimientoErrorMsg = null;
    if (movimiento && unidadBiovac && window.BiovacExportExcel) {
      try {
        await llenarMovimientoOficial(wb, unidadBiovac, movimiento, responsableGeneral);
        movimientoIncluido = true;
      } catch (errMov) {
        console.error('[SIS-06-P] No se pudo llenar Movimiento de Biológico en el Excel:', errMov);
        movimientoErrorMsg = errMov.message;
      }
    }

    // Ya se conocen unidad/clues/mes/año/responsable/fecha de corte --
    // sustituye toda referencia restante a ÍNDICE (en las 4 hojas, no solo
    // en las que este módulo llena) por su valor resuelto y quita la hoja,
    // que ya quedó obsoleta. ANTES de llenar Influenza a propósito --
    // probado contra Excel real (no solo openpyxl/XML): escribir en
    // SIS-SS-IE Mensual ANTES de recorrer+quitar ÍNDICE deja el .xlsx
    // marcado como dañado al abrirlo (Excel lo repara solo, pero igual
    // asusta al usuario) -- invertido el orden, abre limpio. No se
    // encontró la causa exacta dentro de ExcelJS, pero el orden importa.
    resolverReferenciasIndiceYQuitarHoja(wb, {
      unidad: captura.unidad || activa.unidad || (unidadBiovac && unidadBiovac.nombre) || '',
      clues: captura.clues || activa.clues,
      responsable: responsableGeneral,
      mesNombre: MESES_NOMBRE_MAYUS[mes - 1],
      mesCodigo: String(mes).padStart(2, '0'),
      dia: diaCorte,
      anio,
      fechaCorte: new Date(Date.UTC(anio, mes - 1, diaCorte))
    });

    let influenzaIncluida = false;
    try {
      influenzaIncluida = llenarInfluenzaOficial(wb, mes, anio, capturasInfluenza);
    } catch (errInf) {
      console.error('[SIS-06-P] No se pudo llenar SIS-SS-IE Mensual (Influenza) en el Excel:', errInf);
    }

    actualizarTemporadaInfluenza(wb, mes, anio);
    configurarImpresionOficial(wb);

    // SIS-SS-CE-H-2026 trae fórmulas propias de la plantilla que leen en
    // vivo de SINBA-SIS-06-P / MOV-DE-BIOLÓGICO (verificado celda por
    // celda, ver sinba_dev/dependencies.js) -- nunca se tocan aquí, solo
    // se le escriben valores a esas 2 hojas fuente. SIS-SS-IE Mensual, en
    // cambio, SÍ se llena directo arriba (llenarInfluenzaOficial) -- sus
    // fórmulas propias (G11:G56, fila 57-58) solo sirven para sumar lo que
    // ya se escribió, no para traerlo de otra hoja. En ambos casos, Excel
    // normalmente muestra el valor CACHEADO que traía la plantilla (casi
    // siempre vacío/0) hasta que alguien presiona F9, porque no sabe que
    // esas celdas cambiaron por fuera de sus propias fórmulas --
    // fullCalcOnLoad fuerza el recálculo completo al abrir el archivo.
    wb.calcProperties = wb.calcProperties || {};
    wb.calcProperties.fullCalcOnLoad = true;

    const buffer = await wb.xlsx.writeBuffer();
    return { buffer, movimientoIncluido, movimientoErrorMsg, influenzaIncluida };
  }

  function descargarBlob(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nombre;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function cargarPlantillaOficial() {
    const resp = await fetch('./Formatos/SINBA-VER_26_2026.xlsx');
    if (!resp.ok) throw new Error('No se pudo cargar la plantilla oficial (SINBA-VER_26_2026.xlsx).');
    return resp.arrayBuffer();
  }

  async function exportarSISOficialCompleto() {
    const activa = datosUnidadActiva();
    if (!activa) { toast('Selecciona una unidad (CLUES) específica.', 'error'); return; }

    await init();

    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    const unidadBiovac = (estado.unidades || []).find((u) => u.clues === activa.clues);

    // Misma regla que deshabilita el botón en render() -- se repite aquí
    // porque esta función es la fuente de verdad real (el botón deshabilitado
    // ya debería impedir el clic, pero no hay que confiar solo en eso).
    if (!sisLiberada(captura)) {
      toast(captura && captura.estado === 'VALIDADO'
        ? 'Tu SINBA-SIS ya está validado: podrás exportarlo cuando tu municipio cierre el mes.'
        : 'El concentrado SIS-06-P debe estar Validado por el municipal antes de poder exportarlo.', 'error');
      return;
    }

    mostrarCargando('Generando Excel oficial...');
    try {
      let movimiento = null;
      if (unidadBiovac) {
        const { data: mov } = await estado.db.from('biovac_movimientos')
          .select('*').eq('unidad_id', unidadBiovac.id).eq('anio', anio).eq('mes', mes).maybeSingle();
        movimiento = mov || null;
      }

      const plantillaBuffer = await cargarPlantillaOficial();
      const { buffer, movimientoIncluido, movimientoErrorMsg, influenzaIncluida } = await construirWorkbookSISOficial({
        plantillaBuffer, activa, captura, unidadBiovac, movimiento, mes, anio, capturasInfluenza: _influenzaCapturasCache
      });

      descargarBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `SIS_${activa.clues}_${mes}_${anio}.xlsx`);

      const hojasExtra = 'SIS-SS-CE-H-2026' + (influenzaIncluida ? ' + SIS-SS-IE Mensual (Influenza)' : '');
      if (movimientoErrorMsg) {
        toast('Excel generado solo con SIS-06-P — no se pudo incluir Movimiento de Biológico: ' + movimientoErrorMsg, 'error');
      } else if (movimientoIncluido) {
        toast(`✅ Excel generado: SIS-06-P + Movimiento de Biológico + ${hojasExtra}.`, 'ok');
      } else {
        toast(`✅ Excel generado con SIS-06-P + ${hojasExtra} (aún no inicias el Movimiento de Biológico de este mes).`, 'ok');
      }
    } catch (err) {
      console.error('[SIS-06-P] Error al exportar Excel oficial:', err);
      toast('Error al exportar: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }

  // ---------------------------------------------------------------------------
  // ZIP masivo del municipio: un .xlsx oficial por unidad (el mismo libro que
  // descarga la propia unidad). Solo cuando TODAS las unidades del municipio
  // ya están Validadas -- igual que el CSV oficial y la publicación. `filas` =
  // renglones de Seguimiento (clues, unidad, estado) de ese municipio/mes.
  // ---------------------------------------------------------------------------

  async function exportarZipMunicipio(filas, municipio, mes, anio) {
    try { await window.ensureLibsLoaded('jszip'); }
    catch (e) { toast('No se cargó la librería de ZIP. Revisa tu conexión e intenta de nuevo.', 'error'); return; }
    const unidades = (filas || []).slice().sort((a, b) => String(a.clues).localeCompare(String(b.clues)));
    if (unidades.length === 0) { toast('Este municipio no tiene unidades para exportar.', 'error'); return; }
    if (!unidades.every((f) => f.estado === 'VALIDADO')) {
      toast('Faltan unidades por validar: el ZIP solo se puede generar con todas validadas.', 'error');
      return;
    }

    // Pantalla de progreso con barra: el ZIP es pesado (un libro oficial por unidad) y sin avance parecería trabado.
    const NOTA_ZIP = 'Es un archivo pesado: puede tardar unos minutos. No cierres ni recargues esta ventana.';
    const progreso = (pct, texto) => mostrarCargando(texto, { pct, nota: NOTA_ZIP });
    const respirar = () => new Promise((r) => setTimeout(r, 0));   // deja que el navegador repinte la barra
    progreso(2, 'Preparando la exportación de ' + unidades.length + ' unidades…');
    try {
      await asegurarVariablesSIS();
      const lista = unidades.map((f) => f.clues);
      // PostgREST corta en 1000 filas: Influenza (unidades x semanas) se pide por bloques para no perder semanas.
      const pedirInfluenza = async () => {
        const todo = [];
        for (let desde = 0; ; desde += 1000) {
          const { data, error } = await estado.db.from('influenza_capturas')
            .select('clues, fecha, valores, sin_movimiento, capturado_por').in('clues', lista)
            .order('fecha', { ascending: true }).order('clues', { ascending: true }).range(desde, desde + 999);
          if (error) return { data: null, error };
          todo.push(...(data || []));
          if ((data || []).length < 1000) break;
        }
        return { data: todo, error: null };
      };
      const [{ data: capturas, error: e1 }, { data: influenza, error: e2 }] = await Promise.all([
        estado.db.from('sis06p_capturas').select('*').in('clues', lista).eq('mes', mes).eq('anio', anio),
        pedirInfluenza()
      ]);
      if (e1) throw e1;
      if (e2) throw e2;

      const catalogoUnidades = (estado.unidadesClues || []).concat(estado.unidades || []);
      const unidadBiovacDe = (clues) => catalogoUnidades.find((u) => u.clues === clues) || null;
      const idsBiovac = unidades.map((f) => unidadBiovacDe(f.clues)).filter(Boolean).map((u) => u.id);
      let movimientos = [];
      if (idsBiovac.length) {
        const { data: movs, error: e3 } = await estado.db.from('biovac_movimientos')
          .select('*').in('unidad_id', idsBiovac).eq('anio', anio).eq('mes', mes);
        if (e3) throw e3;
        movimientos = movs || [];
      }

      progreso(6, 'Cargando la plantilla oficial…');
      const plantillaBuffer = await cargarPlantillaOficial();
      const zip = new JSZip();
      const mm = String(mes).padStart(2, '0');
      const fallos = [];
      let sinMovimiento = 0;

      for (let i = 0; i < unidades.length; i++) {
        const f = unidades[i];
        progreso(8 + (i / unidades.length) * 82, `Generando Excel ${i + 1} de ${unidades.length}: ${f.unidad || f.clues}`);
        await respirar();
        const captura = (capturas || []).find((c) => c.clues === f.clues);
        if (!captura || captura.estado !== 'VALIDADO') { fallos.push(`${f.clues} (sin captura validada)`); continue; }
        try {
          const unidadBiovac = unidadBiovacDe(f.clues);
          const movimiento = unidadBiovac ? (movimientos.find((m) => m.unidad_id === unidadBiovac.id) || null) : null;
          const res = await construirWorkbookSISOficial({
            plantillaBuffer,
            activa: { clues: f.clues, unidad: f.unidad, municipio: f.municipio || municipio },
            captura, unidadBiovac, movimiento, mes, anio,
            capturasInfluenza: (influenza || []).filter((c) => c.clues === f.clues)
          });
          if (!res.movimientoIncluido) sinMovimiento++;
          const nombreSeguro = String(f.unidad || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
          zip.file(`SIS_${f.clues}${nombreSeguro ? '_' + nombreSeguro : ''}_${mm}_${anio}.xlsx`, res.buffer);
        } catch (errUnidad) {
          console.error('[SIS-06-P] Error generando el Excel de', f.clues, errUnidad);
          fallos.push(`${f.clues} (${errUnidad.message})`);
        }
      }

      const hechos = unidades.length - fallos.length;
      if (hechos === 0) throw new Error('No se pudo generar ningún Excel.');

      progreso(90, 'Comprimiendo el ZIP…');
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        (meta) => progreso(90 + meta.percent * 0.09, 'Comprimiendo el ZIP…'));
      progreso(100, 'Listo: descargando el archivo…');
      descargarBlob(blob, `SIS_${municipio}_${mm}_${anio}.zip`);

      if (fallos.length) {
        toast(`ZIP generado con ${hechos} de ${unidades.length} unidades. No se incluyeron: ${fallos.join('; ')}`, 'error');
      } else if (sinMovimiento) {
        toast(`✅ ZIP generado con ${hechos} unidades (${sinMovimiento} sin Movimiento de Biológico capturado).`, 'ok');
      } else {
        toast(`✅ ZIP generado con los ${hechos} Excel de las unidades.`, 'ok');
      }
    } catch (err) {
      console.error('[SIS-06-P] Error al generar el ZIP municipal:', err);
      toast('Error al generar el ZIP: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }

  // ---------------------------------------------------------------------------
  // Responsable de la información (solo rol UNIDAD). Un solo nombre para las 4
  // hojas del SINBA-SIS; se puede editar en el encabezado. Se guarda en
  // sis06p_capturas.capturado_por y biovac_movimientos.responsable_elaboracion
  // (de ahí lo leen el Excel oficial y las cabeceras). No toca la auditoría:
  // quién guardó/envió/corrigió sigue saliendo de la sesión real.
  // ---------------------------------------------------------------------------

  let _responsableManual = false;
  function marcarResponsableManual() { _responsableManual = true; }

  function esUnidadSesion() { return Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD'); }
  // ADMIN no tiene candados en SIS: captura, guarda y envía por cualquier unidad en cualquier estado/ventana
  // (la jurisdicción sigue como siempre: solo revisa/corrige lo ya enviado).
  function esAdminSesion() { return Boolean(estado.perfil && estado.perfil.rol === 'ADMIN'); }

  function capturaDelMesActual() {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const a = datosUnidadActiva();
    return _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio && (!a || !r.clues || r.clues === a.clues)) || null;
  }

  // Refleja en el campo lo YA guardado del mes elegido (SIS-06-P primero, luego
  // Movimiento); si todavía no hay nada guardado conserva lo que la persona
  // haya tecleado o, si no, el último nombre usado en esta unidad / la sesión.
  // Después del envío el nombre queda fijo (solo lectura), igual que el resto.
  function aplicarResponsable() {
    if (!esUnidadSesion()) return;
    const inp = document.getElementById('selUsuario');
    if (!inp) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = capturaDelMesActual();
    const mov = (estado.movimiento && Number(estado.movimiento.mes) === mes && Number(estado.movimiento.anio) === anio)
      ? estado.movimiento.responsable_elaboracion : null;
    // un responsable guardado con el usuario técnico (CLUES_NOMBRE) no cuenta: se pide el nombre de una persona
    const candidato = (captura && captura.capturado_por) || mov || null;
    const guardado = (candidato && !esNombreTecnico(candidato)) ? candidato : null;

    // El responsable se puede cambiar siempre que el SINBA-SIS no se haya enviado (aunque el mes todavía no abra su captura:
    // se recuerda en este dispositivo y viaja con el SIS cuando se guarda). Solo queda fijo tras el envío.
    const bloqueado = Boolean(captura && (captura.estado !== 'BORRADOR' || estaProgramada(captura)));
    inp.readOnly = bloqueado;
    inp.title = bloqueado
      ? 'El SINBA-SIS ya fue enviado: el responsable quedó fijo. Si hay que cambiarlo, pídelo al municipal.'
      : 'Nombre de quien elabora la información: sale como responsable en todas las hojas del SINBA-SIS. Puedes cambiarlo.';

    if (document.activeElement === inp && !bloqueado) return; // no pisar lo que se está tecleando
    if (guardado) { inp.value = guardado; return; }
    if (_responsableManual) return;
    let recordado = null;
    try { recordado = localStorage.getItem('sis_responsable_' + estado.perfil.clues); } catch (e) { /* sin storage */ }
    if (recordado && !esNombreTecnico(recordado)) { inp.value = recordado; return; }
    // Otro dispositivo o navegador: el nombre del último SINBA-SIS guardado de esta unidad
    const previa = _sis06pCapturasCache
      .filter((r) => r.capturado_por && !esNombreTecnico(r.capturado_por))
      .sort((a, b) => (Number(b.anio) * 12 + Number(b.mes)) - (Number(a.anio) * 12 + Number(a.mes)))[0];
    inp.value = previa ? previa.capturado_por : (nombrePersonaDe(estado.perfil) || '');
  }

  async function guardarResponsable() {
    if (!esUnidadSesion()) return;
    const inp = document.getElementById('selUsuario');
    let nombre = inp.value.trim();
    if (!nombre || esNombreTecnico(nombre)) { nombre = nombrePersonaDe(estado.perfil) || ''; inp.value = nombre; } // vacío o usuario técnico no se guardan
    if (!nombre) { toast('Escribe el nombre de quien elabora este SINBA-SIS.', 'error'); return; }
    if (!esNombreCompleto(nombre)) { toast('Escribe el nombre completo (nombre y apellido) de quien elabora este SINBA-SIS.', 'error'); return; }
    _responsableManual = true;
    try { localStorage.setItem('sis_responsable_' + estado.perfil.clues, nombre); } catch (e) { /* sin storage */ }

    const clues = estado.perfil.clues;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = capturaDelMesActual();
    if (captura && captura.estado !== 'BORRADOR') { aplicarResponsable(); return; }
    if (fueraDeVentanaDeCaptura(captura)) {
      // todavía no abre (o ya cerró) la captura de este mes: queda recordado en el dispositivo y se aplica al guardar el SIS
      toast('Responsable guardado en este dispositivo: saldrá en tu SINBA-SIS cuando guardes el mes.', 'ok');
      return;
    }

    let guardadoAlgo = false;
    try {
      if (captura && captura.capturado_por !== nombre) {
        const { error } = await estado.db.from('sis06p_capturas').update({ capturado_por: nombre })
          .eq('id', captura.id).eq('estado', 'BORRADOR');
        if (error) throw error;
        captura.capturado_por = nombre;
        guardadoAlgo = true;
      }
      const unidadBiovac = (estado.unidades || []).find((u) => u.clues === clues);
      if (unidadBiovac) {
        const { data: filas, error } = await estado.db.from('biovac_movimientos').update({ responsable_elaboracion: nombre })
          .eq('unidad_id', unidadBiovac.id).eq('anio', anio).eq('mes', mes).eq('estado', 'BORRADOR').select('id');
        if (error) throw error;
        if (filas && filas.length) {
          guardadoAlgo = true;
          if (estado.movimiento && estado.movimiento.id === filas[0].id) estado.movimiento.responsable_elaboracion = nombre;
        }
      }
      if (guardadoAlgo) toast('Responsable actualizado en el SINBA-SIS de este mes.', 'ok');
    } catch (err) {
      console.error('[SINBA-SIS] No se pudo guardar el responsable:', err);
      toast('No se pudo guardar el responsable: ' + (err.message || err), 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // Hojas derivadas del SINBA-SIS (solo lectura): SIS-SS-CE-H e Influenza.
  // ---------------------------------------------------------------------------

  const _esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const _vacioSiCero = (n) => (Number(n) > 0 ? Number(n) : '');
  const MSG_SIN_UNIDAD = '<div style="padding:20px; text-align:center; color:var(--muted); font-style:italic;">Selecciona una unidad (CLUES) específica arriba para ver esta hoja.</div>';

  function etiquetaEstadoSIS(e) {
    return e === 'VALIDADO' ? 'Información validada' : e === 'ENVIADO' ? 'Enviado — pendiente de validación' : 'Borrador';
  }

  function tarjetaDato(titulo, valor) {
    return `<div style="background:var(--surface-container); border-radius:12px; padding:9px 13px;">
      <div style="font-size:9.5px; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:var(--muted);">${titulo}</div>
      <div style="font-size:13px; font-weight:700; color:var(--primary); margin-top:2px; word-break:break-word;">${valor ? _esc(valor) : '—'}</div>
    </div>`;
  }

  // Responsable que se muestra en las hojas: para la unidad, lo del campo
  // del encabezado (así se ve al instante lo que se acaba de teclear).
  function responsableParaMostrar(captura) {
    let r;
    if (esUnidadSesion()) {
      const v = (document.getElementById('selUsuario') || {}).value;
      r = (v && v.trim()) || (captura && captura.capturado_por) || '';
    } else {
      r = (captura && captura.capturado_por) || '';
    }
    // El usuario técnico (CLUES_NOMBRE) no es una persona: se avisa en vez de mostrarlo como responsable.
    return (typeof esNombreTecnico === 'function' && esNombreTecnico(r)) ? 'Sin nombre capturado' : r;
  }

  // Corte mensual de Influenza: suma, por rubro y por semana, los reportes de
  // Meta-Logro (influenza_capturas, un renglón por semana con fecha = viernes)
  // que caen en el mes calendario elegido. Se lee EN VIVO -- el SIS no guarda
  // una copia, así que no puede duplicar ni quedar desfasado. Mismo criterio
  // (orden por fecha, semanas 1-5 en columnas) que llenarInfluenzaOficial.
  function influenzaCorteDelMes(mes, anio) {
    const semanas = (_influenzaCapturasCache || [])
      .filter((c) => {
        if (!c.fecha) return false;
        const d = new Date(c.fecha + 'T12:00:00');
        return (d.getMonth() + 1) === mes && d.getFullYear() === anio;
      })
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    const porRubro = {};
    INFLUENZA_FILAS.forEach((f) => { porRubro[f.id] = [0, 0, 0, 0, 0]; });
    semanas.forEach((c, idx) => {
      const col = Math.min(idx, 4);
      INFLUENZA_FILAS.forEach((f) => { porRubro[f.id][col] += Number((c.valores || {})[f.id] || 0); });
    });
    return { semanas, porRubro };
  }

  const _sumaFila = (arr) => arr.reduce((s, n) => s + n, 0);

  function fechaCortaMX(fechaIso) {
    const d = new Date(fechaIso + 'T12:00:00');
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  // La unidad de reporte de Influenza es la SEMANA (lunes a domingo); `fecha` es solo la clave con que se guarda.
  // Texto del rango que cubre: «12–18 oct». Si el mes terminó a media semana hay un reporte de corte (lunes a ese
  // día) y otro con el resto de la semana (desde el día siguiente al corte hasta el domingo).
  const _MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function rangoSemanaTexto(fechaIso, otras) {
    const f = new Date(fechaIso + 'T12:00:00');
    const dow = f.getDay();                                  // 0 = domingo
    const sumar = (d, n) => { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const lunes = sumar(f, -((dow + 6) % 7));
    let desde = lunes, hasta = sumar(lunes, 6);
    if (dow >= 1 && dow <= 4) {
      hasta = f;                                             // corte de fin de mes: del lunes a ese día
    } else {
      const lun = iso(lunes), fi = iso(f);
      const previo = (otras || []).filter((c) => c >= lun && c < fi).map((c) => new Date(c + 'T12:00:00'))
        .filter((c) => c.getDay() >= 1 && c.getDay() <= 4).sort((a, b) => a - b).pop();
      if (previo) desde = sumar(previo, 1);
    }
    if (desde.getTime() === hasta.getTime()) return desde.getDate() + ' ' + _MES_CORTO[desde.getMonth()];
    if (desde.getMonth() === hasta.getMonth()) return desde.getDate() + '–' + hasta.getDate() + ' ' + _MES_CORTO[hasta.getMonth()];
    return desde.getDate() + ' ' + _MES_CORTO[desde.getMonth()] + '–' + hasta.getDate() + ' ' + _MES_CORTO[hasta.getMonth()];
  }
  function _fechasInfluenzaConocidas() {
    return (_influenzaCapturasCache || []).map((c) => String(c.fecha).slice(0, 10));
  }

  // Filas Categoría > Grupo > edad de Influenza, con `celdas(f)` aportando las
  // columnas de valores. Comparte estructura entre CE-H (una columna) y la
  // hoja Influenza (TOTAL + 5 semanas). Con `soloCategoria` solo emite esa
  // categoría y sin su renglón de encabezado (la tarjeta ya lo lleva).
  function filasInfluenzaHtml(colSpanTotal, celdas, soloCategoria, colsOcultables) {
    // Las filas de encabezado (categoría/grupo) abarcan todas las columnas; las
    // que se ocultan en pantalla angosta (.inf-sem) van en una celda aparte,
    // para que al ocultarlas no queden columnas fantasma quitándole ancho a
    // "Variable".
    const extra = Number(colsOcultables) || 0;
    const spanVisible = colSpanTotal - extra;
    const relleno = extra ? `<td class="inf-sem" colspan="${extra}"></td>` : '';
    let html = '';
    let cat = null;
    let grp = null;
    INFLUENZA_FILAS.forEach((f) => {
      if (soloCategoria && f.categoria !== soloCategoria) return;
      if (f.categoria !== cat) {
        cat = f.categoria; grp = null;
        if (!soloCategoria) {
          html += `<tr><td colspan="${spanVisible}" style="padding:5px 10px; background:#fdf2ee; color:#C26750; font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:.04em;">${_esc(cat)}</td>${relleno}</tr>`;
        }
      }
      if (f.grupo !== grp) {
        grp = f.grupo;
        html += `<tr><td colspan="${spanVisible}" style="padding:4px 8px 1px; font-size:11px; font-weight:700; color:#334155; line-height:1.25;">${_esc(grp)}</td>${relleno}</tr>`;
      }
      html += `<tr class="fila-tocable" data-inf="${f.id}" tabindex="0" style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:4px 8px 4px 18px; font-size:11.5px; color:#475569;">${_esc(f.edad)}</td>
        <td style="padding:2px 4px; text-align:center;"><span style="display:inline-block;font-size:8.5px;font-weight:700;font-family:var(--sq-fuente-codigo,monospace);background:#f1f5f9;color:#64748b;padding:1px 5px;border-radius:5px;">${f.clave}</span></td>
        ${celdas(f)}
      </tr>`;
    });
    return html;
  }

  const _TH = 'padding:8px 8px; text-align:center; font-size:10px; text-transform:uppercase; color:var(--muted); font-weight:700;';
  const _TD_NUM = 'padding:3px 6px; text-align:center; font-weight:800; font-size:12px; color:var(--primary);';

  // Réplica de la hoja SIS-SS-CE-H-2026 (Sección III, Aplicación de
  // biológicos): Variable | Clave + Total de dosis | Clave + A Afromexicanos |
  // Clave + A Indígenas | Clave + A Migrantes. En el Excel oficial sus totales
  // son fórmulas sobre SIS-06-P (vacío si es 0) -- aquí igual, nada se captura.
  // Después de las claves de esa hoja van las de Influenza (SIS-SS-IE).
  // Estado de la vista SIS-SS-CE-H que sobrevive a los repintados: contenedores
  // abiertos (por llave) y el filtro "solo con captura".
  const _cehAbiertos = new Set();
  let _cehSoloConDatos = false;

  function renderCEH() {
    const cont = document.getElementById('cehContenido');
    if (!cont) return;
    const enc = document.getElementById('cehEncabezado');
    const aviso = document.getElementById('cehAviso');
    const badge = document.getElementById('cehBadgeEstado');
    const activa = datosUnidadActiva();
    if (!activa) {
      if (enc) enc.innerHTML = '';
      if (aviso) aviso.style.display = 'none';
      if (badge) badge.textContent = '';
      cont.innerHTML = MSG_SIN_UNIDAD;
      return;
    }
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = capturaDelMesActual();
    const valores = captura ? (captura.valores || {}) : {};

    if (badge) {
      const e = captura ? captura.estado : 'BORRADOR';
      badge.className = 'estado-badge estado-' + e;
      badge.textContent = etiquetaEstadoSIS(e);
    }
    if (enc) {
      enc.innerHTML = tarjetaDato('Nombre de la unidad', (captura && captura.unidad) || activa.unidad)
        + tarjetaDato('CLUES', activa.clues)
        + tarjetaDato('Responsable de la información', responsableParaMostrar(captura))
        + tarjetaDato('Mes', mesNombre(mes))
        + tarjetaDato('Año', String(anio));
    }
    if (aviso) {
      let msg = '';
      if (_sinGuardar) msg = 'Tienes cambios sin guardar en SIS-06-P: esta hoja muestra solo lo ya guardado.';
      else if (!captura) msg = 'Todavía no hay SIS-06-P guardado de este mes: los totales aparecen vacíos hasta que lo captures y guardes.';
      aviso.textContent = msg;
      aviso.style.display = msg ? 'block' : 'none';
    }

    // ---- Sección III: aplicación de biológicos (solo variables con clave) ----
    // Igual que la hoja real (bloques lado a lado, no una tira larga): cada
    // biológico es un contenedor desplegable con su tabla compacta (una línea
    // por variable), y los contenedores se acomodan en columnas (CSS columns,
    // ancho mínimo por columna) -- en pantalla ancha 2-3 columnas, en angosta
    // una. Todos nacen contraídos, con un resumen de lo capturado en la
    // cabecera, para no obligar a recorrer 20 tablas; el estado abierto/
    // cerrado se recuerda al repintar.
    // Adaptativo: en pantalla angosta (CSS, .ceh-sub) solo quedan Variable |
    // Clave | Total y cada fila se toca para abrir su detalle (Afromexicanos,
    // Indígenas, Migrantes) en el modal -- sin desplazamiento horizontal.
    const grupos = new Map();
    _sisVariablesCache.forEach((v) => {
      if (!(v.clave_general || v.clave_afro || v.clave_indigena || v.clave_migrante)) return;
      if (!grupos.has(v.biologico)) grupos.set(v.biologico, []);
      grupos.get(v.biologico).push(v);
    });
    const chip = (c) => `<span style="display:inline-block;font-size:8.5px;font-weight:700;font-family:var(--sq-fuente-codigo,monospace);background:#f1f5f9;color:#64748b;padding:1px 4px;border-radius:5px;">${c}</span>`;
    const claveTd = (c, sub) => `<td class="${sub ? 'ceh-sub' : ''}" style="padding:3px 2px; text-align:center;">${c ? chip(c) : '<span style="color:#e2e8f0;">·</span>'}</td>`;
    const _TH_C = 'padding:5px 2px; text-align:center; font-size:8.5px; text-transform:uppercase; color:var(--muted); font-weight:700; letter-spacing:.02em;';

    let totalDosisCEH = 0;
    let biologicosConDatos = 0;
    let tarjetasBio = '';
    grupos.forEach((vars, biologico) => {
      const accent = accentDeBiologico(biologico);
      let dosisBio = 0;
      let conDatos = 0;
      const celdaVal = (clave, n, sub) => {
        const con = clave && Number(n) > 0;
        return `<td class="${sub ? 'ceh-sub' : ''}" style="padding:3px 2px; text-align:center; font-weight:800; font-size:12px; color:${con ? accent.hex : 'var(--primary)'}; ${con ? `background:${accent.tintSoft};` : ''}">${clave ? _vacioSiCero(n) : ''}</td>`;
      };
      const filas = vars.map((v) => {
        const val = valores[String(v.fila_excel)] || {};
        if (v.clave_general && Number(val.total) > 0) { dosisBio += Number(val.total); conDatos += 1; }
        const partes = [v.dosis && v.dosis !== v.grupo_poblacional ? v.dosis : '', v.edad || ''].filter(Boolean).join(' · ');
        const completo = [v.grupo_poblacional || v.dosis || '', partes].filter(Boolean).join(' · ');
        return `<tr class="fila-tocable" data-fila="${v.fila_excel}" tabindex="0" style="border-top:1px solid #f1f5f9;">
          <td title="${_esc(completo)}" style="padding:4px 8px; font-size:11.5px; line-height:1.25; color:#334155;"><span style="font-weight:600;">${_esc(v.grupo_poblacional || v.dosis || '')}</span>${partes ? ` <span style="color:#94a3b8; font-weight:600; font-size:10.5px;">· ${_esc(partes)}</span>` : ''}</td>
          ${claveTd(v.clave_general)}${celdaVal(v.clave_general, val.total)}
          ${claveTd(v.clave_afro, true)}${celdaVal(v.clave_afro, val.afro, true)}
          ${claveTd(v.clave_indigena, true)}${celdaVal(v.clave_indigena, val.indigena, true)}
          ${claveTd(v.clave_migrante, true)}${celdaVal(v.clave_migrante, val.migrante, true)}
        </tr>`;
      }).join('');
      totalDosisCEH += dosisBio;
      if (dosisBio > 0) biologicosConDatos += 1;
      if (_cehSoloConDatos && dosisBio === 0) return;
      const cuerpo = `
        <div style="overflow-x:auto;"><table class="ceh-tabla">
          <colgroup><col><col style="width:46px"><col style="width:34px">${'<col class="ceh-sub" style="width:46px"><col class="ceh-sub" style="width:34px">'.repeat(3)}</colgroup>
          <thead><tr style="background:#f8fafc;">
            <th style="${_TH_C} text-align:left; padding-left:8px;">Variable</th>
            <th style="${_TH_C}">Clave</th><th style="${_TH_C}">Total</th>
            <th class="ceh-sub" style="${_TH_C}">Clave</th><th class="ceh-sub" style="${_TH_C}" title="A Afromexicanos">Afro</th>
            <th class="ceh-sub" style="${_TH_C}">Clave</th><th class="ceh-sub" style="${_TH_C}" title="A Indígenas">Indíg.</th>
            <th class="ceh-sub" style="${_TH_C}">Clave</th><th class="ceh-sub" style="${_TH_C}" title="A Migrantes">Migr.</th>
          </tr></thead>
          <tbody>${filas}</tbody>
        </table></div>`;
      tarjetasBio += acordeonSIS('bio:' + biologico, biologico, accent.tint, accent.hex, resumenChipSIS(dosisBio, conDatos, vars.length), cuerpo, _cehAbiertos);
    });

    const corteInfCEH = influenzaCorteDelMes(mes, anio);
    const dosisInfluenzaCEH = INFLUENZA_FILAS.reduce((t, f) => t + _sumaFila(corteInfCEH.porRubro[f.id]), 0);
    const barra = `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
        <button type="button" class="btn-secundario btn-mini" id="cehExpandirTodo"><span class="material-symbols-rounded">unfold_more</span> Expandir todo</button>
        <button type="button" class="btn-secundario btn-mini" id="cehContraerTodo"><span class="material-symbols-rounded">unfold_less</span> Contraer todo</button>
        <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; color:var(--primary); cursor:pointer; margin-left:4px;">
          <input type="checkbox" id="cehSoloConDatos" ${_cehSoloConDatos ? 'checked' : ''}> Solo biológicos con captura
        </label>
        <span style="margin-left:auto; font-size:12px; font-weight:700; color:var(--muted);">${totalDosisCEH + dosisInfluenzaCEH} dosis en ${biologicosConDatos + (dosisInfluenzaCEH > 0 ? 1 : 0)} de ${grupos.size + 1} biológicos (con Influenza)</span>
        <span class="solo-angosta" style="flex-basis:100%; font-size:11.5px; font-weight:600; color:var(--muted);">Toca una fila para ver el detalle (Afromexicanos, Indígenas, Migrantes).</span>
      </div>`;

    const tablaBiologicos = grupos.size === 0
      ? '<div style="padding:14px; text-align:center; color:var(--muted); font-style:italic;">Catálogo de variables no disponible.</div>'
      : (tarjetasBio
        ? `<div style="column-width:540px; column-gap:14px;">${tarjetasBio}</div>`
        : '<div style="padding:14px; text-align:center; color:var(--muted); font-style:italic;">Ningún biológico tiene captura este mes.</div>');

    // ---- Influenza (SIS-SS-IE), a continuación de las claves de CE-H ----
    const corte = influenzaCorteDelMes(mes, anio);
    const totales = (f) => _sumaFila(corte.porRubro[f.id]);
    const categoriasInf = [...new Set(INFLUENZA_FILAS.map((f) => f.categoria))];
    const tarjetasInf = categoriasInf.map((cat) => {
      const filasCat = INFLUENZA_FILAS.filter((f) => f.categoria === cat);
      const dosisCat = filasCat.reduce((s, f) => s + totales(f), 0);
      const conDatosCat = filasCat.filter((f) => totales(f) > 0).length;
      const cuerpo = `
        <div style="overflow-x:auto;"><table class="inf-tabla-simple">
          <colgroup><col><col style="width:64px"><col style="width:52px"></colgroup>
          <thead><tr style="background:#f8fafc;">
            <th style="${_TH_C} text-align:left; padding-left:8px;">Variable</th><th style="${_TH_C}">Clave</th><th style="${_TH_C}">Total</th>
          </tr></thead>
          <tbody>${filasInfluenzaHtml(3, (f) => `<td style="${_TD_NUM}">${_vacioSiCero(totales(f))}</td>`, cat)}</tbody>
        </table></div>`;
      return acordeonSIS('inf:' + cat, cat, '#fdf2ee', '#C26750', resumenChipSIS(dosisCat, conDatosCat, filasCat.length), cuerpo, _cehAbiertos);
    }).join('');
    const tablaInfluenza = `
      <div style="display:flex; align-items:center; gap:10px; margin:14px 0 10px; flex-wrap:wrap;">
        <span class="material-symbols-rounded" style="color:#C26750;">vaccines</span>
        <h2 style="font-size:14.5px;">Influenza · claves de la hoja SIS-SS-IE</h2>
        <span style="font-size:11.5px; color:var(--muted); font-weight:600;">${corte.semanas.length ? `${corte.semanas.length} reporte(s) semanal(es) de Meta-Logro en ${mesNombre(mes)}` : 'Sin reportes semanales de Meta-Logro este mes'}</span>
      </div>
      <div style="column-width:420px; column-gap:14px;">${tarjetasInf}</div>`;

    cont.innerHTML = barra + tablaBiologicos + tablaInfluenza;

    // Recordar qué contenedores están abiertos (renderCEH se repite al guardar,
    // cambiar de mes, etc.) y cablear la barra de herramientas.
    cablearAcordeones(cont, _cehAbiertos);
    const btnExp = document.getElementById('cehExpandirTodo');
    const btnCon = document.getElementById('cehContraerTodo');
    if (btnExp) btnExp.addEventListener('click', () => cont.querySelectorAll('details.ceh-acc').forEach((d) => { d.open = true; }));
    if (btnCon) btnCon.addEventListener('click', () => cont.querySelectorAll('details.ceh-acc').forEach((d) => { d.open = false; }));
    const chk = document.getElementById('cehSoloConDatos');
    if (chk) chk.addEventListener('change', () => { _cehSoloConDatos = chk.checked; renderCEH(); });
    cablearFilasTocables(cont);
  }

  // Hoja Influenza (SIS-SS-IE Mensual): TOTAL + semanas 1-5, con TOTAL DE DOSIS
  // APLICADAS y TOTAL EN FRASCOS (10 dosis por frasco), como la hoja oficial.
  // SOLO LECTURA: la captura y la validación contra la meta viven en el panel
  // Meta-Logro Influenza; desde aquí solo se navega a él.
  // Vista de columnas de Influenza en pantalla angosta: 'total', 's1'..'s5' o
  // 'todas' (ver el selector de chips). Se recuerda por mes/año.
  let _infVista = null;
  let _infVistaClave = '';

  function renderInfluenza() {
    const cont = document.getElementById('infContenido');
    if (!cont) return;
    const aviso = document.getElementById('infAviso');
    const conc = document.getElementById('infConciliacion');
    const badge = document.getElementById('infBadgeEstado');
    const cta = document.getElementById('infCta');
    const btnEditar = document.getElementById('btnEditarEnMetaLogro');
    const activa = datosUnidadActiva();
    if (!activa) {
      if (aviso) aviso.style.display = 'none';
      if (conc) conc.style.display = 'none';
      if (badge) badge.textContent = '';
      if (cta) cta.style.display = 'none';
      cont.innerHTML = MSG_SIN_UNIDAD;
      return;
    }
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = capturaDelMesActual();
    const estadoSIS = captura ? captura.estado : 'BORRADOR';
    const corte = influenzaCorteDelMes(mes, anio);
    const n = corte.semanas.length;

    if (badge) {
      badge.className = 'estado-badge estado-' + estadoSIS;
      badge.textContent = etiquetaEstadoSIS(estadoSIS);
    }

    // Botón protagonista hacia Meta-Logro: solo la unidad edita Influenza, y
    // solo mientras el SINBA-SIS del mes siga en borrador (el servidor
    // también lo exige). Cuando está congelada la tarjeta lo explica.
    if (cta) {
      const bloqueada = estadoSIS !== 'BORRADOR';
      cta.style.display = esUnidadSesion() ? 'flex' : 'none';
      cta.classList.toggle('bloqueada', bloqueada);
      document.getElementById('infCtaTitulo').textContent = bloqueada
        ? 'Influenza de este mes está congelada'
        : (n === 0 ? 'Todavía no hay semanas reportadas' : '¿Te faltó una semana o algo no cuadra?');
      document.getElementById('infCtaTexto').textContent = bloqueada
        ? 'Ya enviaste el SINBA-SIS, así que el corte no cambia desde la unidad. Si hay que corregirlo, pídelo al municipal.'
        : (n === 0
          ? 'Aquí aparece cada semana que reportes en tu panel de Influenza. Si te faltó una de este mes, agrégala con el botón y queda en el mes correcto.'
          : `Hay ${n} reporte${n === 1 ? '' : 's'} semanal${n === 1 ? '' : 'es'} de ${mesNombre(mes)}. Cambia sus dosis o agrega la semana que falte, solo de este mes: se sincroniza con tu panel de Influenza y se valida contra tu meta.`);
      if (btnEditar) {
        btnEditar.disabled = bloqueada;
        btnEditar.title = bloqueada
          ? 'El SINBA-SIS de este mes ya fue enviado: Influenza quedó congelada.'
          : 'Abre las semanas de este mes para editarlas o agregar la que falte (se sincroniza con tu panel de Influenza).';
      }
    }

    const subInf = document.getElementById('infSubtitulo');
    if (subInf) {
      subInf.textContent = esRolRevisor()
        ? 'Dosis de antiinfluenza del mes por semana, las mismas del panel de Influenza de la unidad.'
        : 'Dosis de antiinfluenza del mes por semana, las mismas de tu panel de Influenza.';
    }
    const btnCovid = document.getElementById('btnEditarCovid');
    if (btnCovid) btnCovid.style.display = 'none';
    if (cta && esRolRevisor()) {
      const puede = Boolean(captura) && estadoSIS !== 'BORRADOR';
      cta.style.display = puede ? 'flex' : 'none';
      cta.classList.remove('bloqueada');
      if (btnCovid) btnCovid.style.display = puede && (anio * 12 + mes >= 2026 * 12 + 10) ? '' : 'none';
      document.getElementById('infCtaTitulo').textContent = 'Corregir Influenza y COVID-19 de esta unidad';
      document.getElementById('infCtaTexto').textContent = 'Puedes cambiar las dosis de cada semana o agregar una semana que falte, de Influenza o de COVID-19. Cada cambio queda registrado y la unidad lo verá para aceptarlo.';
      if (btnEditar) {
        btnEditar.disabled = false;
        btnEditar.title = 'Abrir el editor de semanas de Influenza de este mes';
        btnEditar.innerHTML = '<span class="material-symbols-rounded">edit_note</span> Corregir Influenza';
      }
    }

    // La tarjeta de arriba ya explica qué se puede corregir y quién lo ve: sin aviso adicional.
    if (aviso) {
      aviso.style.display = 'none';
      aviso.textContent = '';
    }

    // Conciliación con la baja en Movimiento de Biológico (biológico
    // Antiinfluenza): mismo cálculo del servidor que bloquea Enviar/Validar.
    if (conc) {
      const fila = Array.isArray(_conciliacionCache) ? _conciliacionCache.find((f) => f.grupo === 'INFLUENZA') : null;
      // Si no cuadra, el recuadro «Por cuadrar antes de enviar» de arriba ya lo dice y trae la acción: aquí solo se confirma lo que sí coincide.
      if (!fila || (Number(fila.paloteo) === 0 && Number(fila.aplicado) === 0) || !fila.coincide) {
        conc.style.display = 'none';
      } else {
        const ok = Boolean(fila.coincide);
        conc.style.cssText = `display:block; margin-bottom:14px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; ${ok
          ? 'background:var(--success-bg); color:var(--success);'
          : 'background:var(--warning-bg); color:var(--warning); border:1px solid var(--warning-border);'}`;
        conc.innerHTML = `<span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">${ok ? 'check_circle' : 'compare_arrows'}</span>
          ${ok
            ? `Las ${Number(fila.paloteo)} dosis de Influenza de este mes coinciden con lo dado de baja en Movimiento de Biológico.`
            : `Influenza reporta ${Number(fila.paloteo)} dosis y en Movimiento de Biológico hay ${Number(fila.aplicado)} aplicadas: deben ser iguales para poder enviar el SINBA-SIS.`}
          ${ok ? '' : '<button type="button" class="btn-mini btn-secundario" id="btnIrAMovimientoDesdeInfluenza" style="margin-left:8px;"><span class="material-symbols-rounded">inventory_2</span> Ir a Movimiento de Biológico</button>'}`;
        const irMov = document.getElementById('btnIrAMovimientoDesdeInfluenza');
        if (irMov) irMov.addEventListener('click', () => document.getElementById('btnSeccionMovimiento').click());
      }
    }

    // ---- Resumen del mes + contenedores por categoría ----
    // Pantalla ancha: cada categoría muestra TOTAL + semanas 1-5. Pantalla
    // angosta: un selector de chips (Total / Sem 1..5 / Todas) elige QUÉ
    // columna se ve a lo ancho -- ocultar las semanas hacía impráctico
    // validarlas; "Todas" deja la tabla completa con la columna Variable fija.
    // En ambos casos, al tocar una fila el modal muestra su desglose semanal.
    // Los totales del mes (dosis, frascos de 10 dosis, semanas) van arriba en
    // tarjetas -- lo que en la hoja oficial son las dos filas de pie.
    const totalColumna = [0, 1, 2, 3, 4].map((c) => INFLUENZA_FILAS.reduce((s, f) => s + corte.porRubro[f.id][c], 0));
    const totalGeneral = _sumaFila(totalColumna);
    const kpi = (t, v, extra) => `<div class="detalle-kpi"><div class="t">${t}</div><div class="v">${v}</div>${extra || ''}</div>`;
    const resumen = `
      <div class="detalle-kpis" style="margin-bottom:12px;">
        ${kpi('Dosis aplicadas', totalGeneral)}
        ${kpi('Total en frascos', frascosDe(totalGeneral), '<div class="c" style="font-size:10.5px; color:var(--muted); font-weight:600;">10 dosis por frasco</div>')}
        ${kpi('Semanas reportadas', `${n} <span style="font-size:12px; color:var(--muted); font-weight:700;">de 5</span>`)}
        <button type="button" id="infVerSemanas" class="btn-secundario" style="justify-content:center; align-self:stretch;"><span class="material-symbols-rounded">calendar_view_week</span> Detalle por semana</button>
      </div>`;

    const claveVista = `${mes}-${anio}`;
    if (_infVistaClave !== claveVista || !['total', 'todas', 's1', 's2', 's3', 's4', 's5'].includes(_infVista)) {
      _infVistaClave = claveVista;
      _infVista = n > 0 ? 's' + Math.min(n, 5) : 'total'; // por omisión, la semana más reciente reportada
    }
    const chip = (vista, texto, sub, extraCls) => `<button type="button" class="inf-chip ${_infVista === vista ? 'activo' : ''} ${extraCls || ''}" data-inf-vista="${vista}">${texto}${sub ? `<small>${sub}</small>` : ''}</button>`;
    const chips = `
      <div class="inf-chips" role="group" aria-label="Columna a mostrar">
        ${chip('total', 'Total', '')}
        ${[0, 1, 2, 3, 4].map((c) => chip('s' + (c + 1), 'Sem ' + (c + 1), corte.semanas[c] ? fechaCortaMX(corte.semanas[c].fecha) : 'sin reporte', corte.semanas[c] ? '' : 'sin-reporte')).join('')}
        ${chip('todas', 'Todas', 'desliza →')}
      </div>
      <div class="solo-angosta-inf" style="margin-bottom:10px; font-size:11.5px; font-weight:600; color:var(--muted);">Elige una semana arriba para verla completa; toca una fila para su detalle.</div>`;

    const thSemana = (c) => {
      const cap = corte.semanas[c];
      return `<th class="inf-sem inf-w${c + 1}" style="${_TH}">Sem ${c + 1}<br><span style="font-weight:600; font-size:9px; text-transform:none;">${cap ? rangoSemanaTexto(cap.fecha, _fechasInfluenzaConocidas()) : '—'}</span></th>`;
    };
    const categorias = [...new Set(INFLUENZA_FILAS.map((f) => f.categoria))];
    const contenedores = categorias.map((cat) => {
      const filasCat = INFLUENZA_FILAS.filter((f) => f.categoria === cat);
      const dosisCat = filasCat.reduce((s, f) => s + _sumaFila(corte.porRubro[f.id]), 0);
      const conDatosCat = filasCat.filter((f) => _sumaFila(corte.porRubro[f.id]) > 0).length;
      const cuerpo = `
        <div style="overflow-x:auto;"><table class="inf-tabla">
          <colgroup><col><col style="width:64px"><col style="width:52px">${[1, 2, 3, 4, 5].map((k) => `<col class="inf-sem inf-w${k}" style="width:54px">`).join('')}</colgroup>
          <thead><tr style="background:#f8fafc; border-bottom:1px solid var(--outline-variant);">
            <th style="${_TH} text-align:left; padding-left:8px;">Variable</th><th style="${_TH}">Clave</th><th style="${_TH} color:var(--primary);">Total</th>
            ${[0, 1, 2, 3, 4].map(thSemana).join('')}
          </tr></thead>
          <tbody>${filasInfluenzaHtml(8, (f) => {
            const fila = corte.porRubro[f.id];
            return `<td style="${_TD_NUM} background:#fdf8f6;">${_vacioSiCero(_sumaFila(fila))}</td>`
              + [0, 1, 2, 3, 4].map((c) => `<td class="inf-sem inf-w${c + 1}" style="${_TD_NUM} font-weight:600; color:#64748b;">${_vacioSiCero(fila[c])}</td>`).join('');
          }, cat, 5)}</tbody>
        </table></div>`;
      return acordeonSIS('infhoja:' + cat, cat, '#fdf2ee', '#C26750', resumenChipSIS(dosisCat, conDatosCat, filasCat.length), cuerpo, _cehAbiertos);
    }).join('');

    cont.innerHTML = resumen + `<div class="inf-vista" data-vista="${_infVista}">${chips}<div style="column-width:600px; column-gap:14px;">${contenedores}</div></div>`;
    cablearAcordeones(cont, _cehAbiertos);
    cablearFilasTocables(cont);
    if (cont.dataset.chips !== '1') {
      cont.dataset.chips = '1';
      cont.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-inf-vista]');
        if (!b || !cont.contains(b)) return;
        _infVista = b.dataset.infVista;
        const vista = cont.querySelector('.inf-vista');
        if (vista) vista.dataset.vista = _infVista;
        cont.querySelectorAll('.inf-chip').forEach((c) => c.classList.toggle('activo', c.dataset.infVista === _infVista));
        centrarChipInfluenza(cont);
      });
    }
    const btnSem = document.getElementById('infVerSemanas');
    if (btnSem) btnSem.addEventListener('click', abrirDetalleSemanasInfluenza);
    centrarChipInfluenza(cont);
  }

  // Deja el chip activo a la vista dentro de la tira de chips (sin mover la página).
  function centrarChipInfluenza(cont) {
    const tira = cont.querySelector('.inf-chips');
    const activo = tira && tira.querySelector('.inf-chip.activo');
    if (!tira || !activo || tira.scrollWidth <= tira.clientWidth) return;
    tira.scrollLeft = activo.offsetLeft - (tira.clientWidth - activo.offsetWidth) / 2;
  }

  // ---------------------------------------------------------------------------
  // Piezas compartidas por las hojas derivadas: contenedores desplegables,
  // filas tocables y el modal de detalle (adaptativo, ver CSS .detalle-*).
  // ---------------------------------------------------------------------------

  const frascosDe = (dosis) => Math.round((Number(dosis) / 10) * 100) / 100;
  const _chipClave = (c) => `<span style="display:inline-block;font-size:9px;font-weight:700;font-family:var(--sq-fuente-codigo,monospace);background:#f1f5f9;color:#64748b;padding:2px 7px;border-radius:6px;">${_esc(c)}</span>`;

  // Contenedor desplegable (<details>) con cabecera coloreada + resumen.
  function acordeonSIS(llave, titulo, tint, hex, resumen, cuerpo, abiertos) {
    return `
      <details data-ceh-llave="${_esc(llave)}" ${abiertos.has(llave) ? 'open' : ''} class="ceh-acc" style="break-inside:avoid; margin:0 0 10px; border:1px solid var(--outline-variant); border-radius:12px; overflow:hidden; background:#fff;">
        <summary style="display:flex; align-items:center; gap:8px; padding:8px 10px; background:${tint}; color:#334155; cursor:pointer; font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:.04em;">
          <span class="material-symbols-rounded ceh-chev" style="font-size:17px; color:${hex};">expand_more</span>
          <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${_esc(titulo)}">${_esc(titulo)}</span>
          ${resumen}
        </summary>
        ${cuerpo}
      </details>`;
  }
  function resumenChipSIS(dosis, conDatos, total) {
    return dosis > 0
      ? `<span style="flex:none; background:#fff; color:var(--primary); font-size:10px; font-weight:800; padding:2px 9px; border-radius:20px; text-transform:none; letter-spacing:0;">${dosis} dosis · ${conDatos}/${total}</span>`
      : '<span style="flex:none; font-size:10px; font-weight:700; opacity:.7; text-transform:none; letter-spacing:0;">sin captura</span>';
  }
  // Recuerda qué contenedores están abiertos (las hojas se repintan al guardar,
  // cambiar de mes, etc.).
  function cablearAcordeones(cont, abiertos) {
    cont.querySelectorAll('details.ceh-acc').forEach((d) => d.addEventListener('toggle', () => {
      if (d.open) abiertos.add(d.dataset.cehLlave); else abiertos.delete(d.dataset.cehLlave);
    }));
  }

  // Filas tocables (delegación, una sola vez por contenedor: el contenedor
  // persiste aunque su contenido se repinte).
  function cablearFilasTocables(cont) {
    if (cont.dataset.tocables === '1') return;
    cont.dataset.tocables = '1';
    const abrir = (tr) => {
      if (tr.dataset.fila) abrirDetalleCEHFila(tr.dataset.fila);
      else if (tr.dataset.inf) abrirDetalleInfluenzaFila(tr.dataset.inf);
    };
    cont.addEventListener('click', (ev) => {
      const tr = ev.target.closest('tr[data-fila], tr[data-inf]');
      if (tr && cont.contains(tr)) abrir(tr);
    });
    cont.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const tr = ev.target.closest && ev.target.closest('tr[data-fila], tr[data-inf]');
      if (tr && ev.target === tr) { ev.preventDefault(); abrir(tr); }
    });
  }

  let _detalleSISRetorno = null;
  // Modal de detalle: ventana centrada en escritorio, hoja desde abajo en
  // móvil (CSS). Cierra con la X, tocando el fondo o con Escape, y devuelve el
  // foco a lo que lo abrió. `acciones` = botones extra [{texto, icono, clase,
  // onClick}] antes del "Cerrar".
  function abrirDetalleSIS({ titulo, subtitulo, cuerpo, acciones, amplio }) {
    const ov = document.getElementById('detalleSISOverlay');
    if (!ov) return;
    ov.querySelector('.detalle-hoja').classList.toggle('amplio', Boolean(amplio));
    document.getElementById('detalleSISTitulo').textContent = titulo || '';
    document.getElementById('detalleSISSub').textContent = subtitulo || '';
    document.getElementById('detalleSISCuerpo').innerHTML = cuerpo || '';
    const pie = document.getElementById('detalleSISPie');
    pie.innerHTML = '';
    (acciones || []).forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = a.clase || 'btn-secundario';
      b.innerHTML = (a.icono ? `<span class="material-symbols-rounded">${a.icono}</span> ` : '') + _esc(a.texto);
      b.addEventListener('click', a.onClick);
      pie.appendChild(b);
    });
    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'btn-secundario';
    cerrar.textContent = 'Cerrar';
    cerrar.addEventListener('click', cerrarDetalleSIS);
    pie.appendChild(cerrar);
    _detalleSISRetorno = document.activeElement;
    ov.classList.add('abierto');
    ov.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.getElementById('detalleSISCuerpo').scrollTop = 0;
    // En los editores de semanas el foco va a la ventana, no a la X (parecía un botón marcado)
    const hoja = ov.querySelector('.detalle-hoja');
    if (amplio) { hoja.setAttribute('tabindex', '-1'); hoja.style.outline = 'none'; hoja.focus(); } else document.getElementById('detalleSISCerrar').focus();
  }
  function cerrarDetalleSIS() {
    const ov = document.getElementById('detalleSISOverlay');
    if (!ov || !ov.classList.contains('abierto')) return;
    ov.classList.remove('abierto');
    ov.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (_detalleSISRetorno && typeof _detalleSISRetorno.focus === 'function') _detalleSISRetorno.focus();
    _detalleSISRetorno = null;
  }

  // Detalle de una variable de SIS-SS-CE-H: total + subconteos con su clave.
  function abrirDetalleCEHFila(filaExcel) {
    const v = _sisVariablesCache.find((x) => String(x.fila_excel) === String(filaExcel));
    if (!v) return;
    const captura = capturaDelMesActual();
    const val = ((captura && captura.valores) || {})[String(v.fila_excel)] || {};
    const accent = accentDeBiologico(v.biologico);
    const item = (t, clave, n) => (clave
      ? `<div class="detalle-kpi"><div class="t">${t}</div><div class="v" style="color:${Number(n) > 0 ? accent.hex : 'var(--muted)'};">${Number(n) > 0 ? Number(n) : '—'}</div><div class="c">${_chipClave(clave)}</div></div>`
      : '');
    const partes = [v.dosis && v.dosis !== v.grupo_poblacional ? v.dosis : '', v.edad || ''].filter(Boolean).join(' · ');
    abrirDetalleSIS({
      titulo: v.grupo_poblacional || v.dosis || v.biologico,
      subtitulo: [v.biologico, partes].filter(Boolean).join(' · '),
      cuerpo: `
        <div class="detalle-kpis">
          ${item('Total de dosis', v.clave_general, val.total)}
          ${item('A afromexicanos', v.clave_afro, val.afro)}
          ${item('A indígenas', v.clave_indigena, val.indigena)}
          ${item('A migrantes', v.clave_migrante, val.migrante)}
        </div>
        <p style="font-size:11.5px; color:var(--muted); line-height:1.5; margin:0;">Afromexicanos, indígenas y migrantes son subconjuntos del total: no se suman aparte. Estos valores vienen de SIS-06-P${captura ? '' : ' (todavía sin guardar este mes)'}.</p>`
    });
  }

  // Desglose semanal de un rubro de Influenza (con acceso directo a editar).
  function abrirDetalleInfluenzaFila(id) {
    const f = INFLUENZA_FILAS.find((x) => x.id === id);
    if (!f) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const corte = influenzaCorteDelMes(mes, anio);
    const fila = corte.porRubro[id];
    const total = _sumaFila(fila);
    const captura = capturaDelMesActual();
    const editable = esUnidadSesion() && (!captura || captura.estado === 'BORRADOR');
    const semanas = [0, 1, 2, 3, 4].map((c) => {
      const cap = corte.semanas[c];
      return `<tr><td>Semana ${c + 1}</td>
        <td>${cap ? rangoSemanaTexto(cap.fecha, _fechasInfluenzaConocidas()) + (cap.sin_movimiento ? ' · <span style="color:var(--muted);">sin movimiento</span>' : '') : '<span style="color:var(--muted);">sin reporte</span>'}</td>
        <td class="num">${cap ? fila[c] : '—'}</td></tr>`;
    }).join('');
    abrirDetalleSIS({
      titulo: f.edad,
      subtitulo: `${f.grupo} · ${f.categoria}`,
      cuerpo: `
        <div class="detalle-kpis">
          <div class="detalle-kpi"><div class="t">Clave SIS</div><div class="v" style="font-size:16px;">${_esc(f.clave)}</div></div>
          <div class="detalle-kpi"><div class="t">Dosis del mes</div><div class="v">${total}</div>${total > 0 ? `<div class="c" style="font-size:10.5px; color:var(--muted); font-weight:600;">${frascosDe(total)} ${frascosDe(total) === 1 ? 'frasco' : 'frascos'}</div>` : ''}</div>
        </div>
        <table class="detalle-tabla"><thead><tr><th>Semana</th><th>Fechas</th><th style="text-align:right;">Dosis</th></tr></thead><tbody>${semanas}</tbody></table>
        <p style="font-size:11.5px; color:var(--muted); line-height:1.5; margin:10px 0 0;">Se captura semana a semana en Meta-Logro Influenza (ahí se valida contra la meta); aquí solo se lee el corte del mes.</p>`,
      acciones: editable ? [{ texto: 'Editar en Meta-Logro', icono: 'edit_note', clase: 'btn-primario', onClick: () => { cerrarDetalleSIS(); irAMetaLogroInfluenza(); } }] : []
    });
  }

  // Totales por semana de Influenza (las filas de pie de la hoja SIS-SS-IE).
  function abrirDetalleSemanasInfluenza() {
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const corte = influenzaCorteDelMes(mes, anio);
    const porSemana = [0, 1, 2, 3, 4].map((c) => INFLUENZA_FILAS.reduce((s, f) => s + corte.porRubro[f.id][c], 0));
    const total = _sumaFila(porSemana);
    const filas = [0, 1, 2, 3, 4].map((c) => {
      const cap = corte.semanas[c];
      const quien = cap ? (cap.sin_movimiento ? 'Sin movimiento' : (cap.capturado_por || '')) : '';
      return `<tr>
        <td>Sem ${c + 1}</td>
        <td>${cap ? rangoSemanaTexto(cap.fecha, _fechasInfluenzaConocidas()) : '<span style="color:var(--muted);">—</span>'}</td>
        <td class="num">${cap ? porSemana[c] : '—'}</td>
        <td class="num" style="font-weight:600;">${cap && porSemana[c] > 0 ? frascosDe(porSemana[c]) : '—'}</td>
        <td style="color:var(--muted); font-size:11.5px;">${_esc(quien)}</td></tr>`;
    }).join('');
    abrirDetalleSIS({
      titulo: `Influenza · ${mesNombre(mes)} ${anio}`,
      subtitulo: 'Total de dosis aplicadas y de frascos por semana reportada',
      cuerpo: `
        <div style="overflow-x:auto;">
        <table class="detalle-tabla">
          <thead><tr><th>Semana</th><th>Fechas</th><th style="text-align:right;">Dosis</th><th style="text-align:right;">Frascos</th><th>Reportó</th></tr></thead>
          <tbody>${filas}
            <tr style="background:#f8fafc;"><td colspan="2" style="font-weight:800;">Total del mes</td><td class="num">${total}</td><td class="num">${total > 0 ? frascosDe(total) : '—'}</td><td></td></tr>
          </tbody>
        </table></div>`
    });
  }

  // ---------------------------------------------------------------------------
  // Ruta del mes + barra de hojas (estado en vivo).
  //
  // La "ruta del mes" (encabezado, solo UNIDAD) explica cómo funciona el
  // SINBA-SIS y marca en qué paso va ESTE mes: Captura -> Concilia -> Envía ->
  // Validación. La barra de hojas (abajo, fija) resume el mismo estado en su
  // línea de estatus y pone una píldora viva en cada hoja. Todo se deriva de
  // las cachés que ya existen (captura del mes, ventana de envío, conciliación
  // con Movimiento, Influenza del mes) -- no hay estado propio que se
  // desincronice.
  // ---------------------------------------------------------------------------

  const _MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function fechaMesCorta(iso) {
    if (!iso) return '';
    const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    return isNaN(d.getTime()) ? '' : `${d.getDate()} ${_MES3[d.getMonth()]}`;
  }

  function estadoRuta() {
    const captura = capturaDelMesActual();
    const est = captura ? captura.estado : 'BORRADOR';
    const filas = Array.isArray(_conciliacionCache) ? _conciliacionCache : null;
    const difs = filas ? filas.filter((f) => !f.coincide) : [];
    return { captura, est, filas, difs, v: _ventanaCache };
  }

  function renderRutaMes() {
    const cont = document.getElementById('rutaMes');
    if (!cont || !esUnidadSesion()) return;
    const { captura, est, filas, difs, v } = estadoRuta();
    const enviado = est !== 'BORRADOR';
    const hecho1 = Boolean(captura) || enviado;
    const hecho2 = enviado || (hecho1 && filas !== null && difs.length === 0);
    const hecho4 = est === 'VALIDADO';

    let t3;
    if (enviado) t3 = `Enviado${captura && captura.enviado_en ? ' el ' + fechaMesCorta(captura.enviado_en) : ''}`;
    else if (estaProgramada(captura)) t3 = programacionAutorizada(captura) ? `Autorizado: se envía solo el ${fechaMesCorta(captura.envio_programado_para)}` : `Por autorizar: pediste enviar el ${fechaMesCorta(captura.envio_programado_para)}`;
    else if (v) t3 = v.dentro_envio ? `Ya puedes enviar (hasta el ${fechaMesCorta(v.fin_envio)})` : `Se habilita del ${fechaMesCorta(v.inicio_envio)} al ${fechaMesCorta(v.fin_envio)}`;
    else t3 = 'En la ventana de fin de mes';

    const pasos = [
      { t: 'Captura', x: hecho1 ? (_sinGuardar ? 'Tienes cambios sin guardar' : 'Guardado en SIS-06-P') : 'Paloteo, Movimiento e Influenza', hecho: hecho1 && !(est === 'BORRADOR' && _sinGuardar) },
      { t: 'Concilia', x: hecho2 ? 'Paloteo = Movimiento' : (hecho1 && difs.length ? (v && !v.dentro_envio && !enviado ? `${difs.length} por cuadrar antes de enviar` : `${difs.length} biológico${difs.length === 1 ? '' : 's'} no coincide${difs.length === 1 ? '' : 'n'}`) : 'Las dosis aplicadas deben ser iguales'), hecho: hecho2, alerta: !hecho2 && hecho1 && difs.length > 0 && !(v && !v.dentro_envio && !enviado) },
      { t: 'Envía', x: t3, hecho: enviado },
      { t: 'Validación', x: hecho4 ? `Validado${captura && captura.validado_en ? ' el ' + fechaMesCorta(captura.validado_en) : ''}${captura && !captura.liberado_en ? ' · el archivo se libera al cerrar el mes' : ''}` : (enviado ? 'Esperando al municipal' : 'El municipal revisa y valida'), hecho: hecho4 }
    ];
    const actual = pasos.findIndex((p) => !p.hecho);
    cont.innerHTML = `
      <ol class="ruta-pasos" aria-label="Ruta del mes">
        ${pasos.map((p, i) => `
          <li class="ruta-paso ${p.hecho ? 'hecho' : (i === actual ? (p.alerta ? 'alerta' : 'actual') : '')}"${i === actual ? ' aria-current="step"' : ''}>
            <span class="ruta-num">${p.hecho ? '<span class="material-symbols-rounded">check</span>' : (p.alerta ? '<span class="material-symbols-rounded">priority_high</span>' : i + 1)}</span>
            <span class="ruta-txt"><b>${p.t}</b><small>${_esc(p.x)}</small></span>
          </li>`).join('')}
      </ol>
      <button type="button" class="ayuda-btn ruta-ayuda" data-ayuda="guia_sis" title="Guía del SINBA-SIS" aria-label="Abrir la guía del SINBA-SIS"><span class="material-symbols-rounded">help</span>Guía</button>`;
  }

  // Píldoras vivas de cada hoja (barra de abajo).
  function actualizarPildoras() {
    const poner = (id, texto, cls, titulo) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = texto;
      el.className = 'hoja-pildora' + (cls ? ' ' + cls : '');
      el.title = titulo || '';
      // El aria-label de la pestaña tapa el texto interno: se le agrega el estado de la píldora.
      const tab = el.closest('[role=tab]');
      if (tab) {
        if (!tab.dataset.etiquetaBase) tab.dataset.etiquetaBase = tab.getAttribute('aria-label') || '';
        tab.setAttribute('aria-label', tab.dataset.etiquetaBase + (titulo ? ' — ' + titulo : ''));
      }
    };
    poner('pildoraSIS06P', _sinGuardar ? '​' : '', 'punto', _sinGuardar ? 'Cambios sin guardar' : '');
    const filas = Array.isArray(_conciliacionCache) ? _conciliacionCache : null;
    if (filas && filas.length) {
      const nd = filas.filter((f) => !f.coincide).length;
      // No es una validación: solo dice si las dosis aplicadas del paloteo y del Movimiento son iguales (la validación es del SINBA-SIS completo, con el botón Validar)
      if (nd) poner('pildoraMovimiento', `${nd} no cuadra${nd === 1 ? '' : 'n'}`, 'aviso', `${nd} biológico(s) no coinciden con el paloteo`);
      else poner('pildoraMovimiento', 'Cuadra', 'ok', 'Las dosis aplicadas del paloteo y del Movimiento coinciden (esto no es la validación)');
    } else {
      poner('pildoraMovimiento', '', '');
    }
    poner('pildoraCEH', '', '');
    const selMes = document.getElementById('selMes');
    const selAnio = document.getElementById('selAnio');
    if (selMes && selAnio && datosUnidadActiva()) {
      const nSem = influenzaCorteDelMes(Number(selMes.value), Number(selAnio.value)).semanas.length;
      poner('pildoraInfluenza', nSem ? `${nSem}/5` : '', '', nSem ? `${nSem} semana(s) reportada(s) este mes` : '');
    } else {
      poner('pildoraInfluenza', '', '');
    }
  }

  // Línea de estatus + botón Guardar de la barra de hojas.

  // Aviso permanente (visible en cualquier hoja del SINBA-SIS) cuando el paloteo y el Movimiento no coinciden:
  // el servidor NO deja enviar ni validar así, y antes solo había una tarjeta dentro de la 06-P y un botón apagado.
  document.addEventListener('click', (ev) => {
    const b = ev.target && ev.target.closest ? ev.target.closest('#sis06pConciliacion [data-dif-ir="mov"]') : null;
    if (!b) return;
    const btn = document.getElementById('btnSeccionMovimiento');
    if (btn) btn.click();
  });
  // «¿Qué falta para enviar?»: un botón apagado no explica nada al tocarlo. Esta lista dice, en cristiano, qué está listo y qué no.
  async function explicarEnvio() {
    if (!esUnidadSesion() || !datosUnidadActiva()) return;
    const { captura, est, filas, difs, v } = estadoRuta();
    if (est !== 'BORRADOR') return;
    const fila = (ok, titulo, falta, extra) => `<div class="${ok ? 'fila-lista' : 'fila-falta'}" style="display:flex; gap:10px; align-items:flex-start; padding:9px 0; border-bottom:1px solid #eef2f7; text-align:left;">
      <span class="material-symbols-rounded" aria-hidden="true" style="flex:none; font-size:22px; color:${ok ? '#16a34a' : '#d97706'};">${ok ? 'check_circle' : 'pending'}</span>
      <div style="min-width:0;"><b style="font-size:13.5px; color:#0f172a;">${_esc(titulo)}</b>${ok ? '' : `<div style="font-size:12.5px; color:#475569; line-height:1.45; margin-top:2px;">${_esc(falta)}</div>`}${ok ? '' : (extra || '')}</div></div>`;
    const sinCuadrar = filas !== null && difs.length > 0;
    const caducados = typeof lotesCaducadosConExistencia === 'function' ? lotesCaducadosConExistencia() : [];
    const negativos = window.SISMovGuia ? window.SISMovGuia.lotesNegativos() : [];
    const items = [
      { ok: negativos.length === 0, t: 'Ningún lote en negativo', f: 'Anotaste más dosis de las que había en estos lotes:',
        extra: `<ul style="margin:6px 0 0; padding:0; list-style:none;">${negativos.map((n) => `<li style="display:flex; gap:8px; align-items:center; justify-content:space-between; padding:4px 0; font-size:12.5px; color:#991b1b;"><span><b>${_esc(n.biologico)}</b> · lote ${_esc(n.lote)}: ${n.dosisDeMas} dosis de más</span><button type="button" class="btn-mini btn-secundario" data-mg-renglon="${_esc(n.renglonId)}">Ir</button></li>`).join('')}</ul>` },
      { ok: Boolean(captura) && !_sinGuardar, t: 'Tu concentrado está guardado', f: _sinGuardar ? 'Tienes cambios sin guardar: pulsa «Guardar» en la barra de abajo.' : 'Todavía no guardas nada este mes: captura tu SIS-06-P y pulsa «Guardar» en la barra de abajo.' },
      { ok: Boolean(responsableElaboracion()), t: 'Tu nombre está escrito', f: 'Escribe tu nombre completo en «Responsable de la información», arriba. Sale en las cuatro hojas.' },
      { ok: caducados.length === 0, t: 'Ningún lote caducado con existencia', f: caducados.length === 1 ? 'Este lote caduca este mes y todavía tiene frascos. Da de baja lo que sobre (botón «Dar de baja» de su fila) o pásalo a A.R.F. o canje con «Mover».' : `Estos ${caducados.length} lotes caducan este mes y todavía tienen frascos. Da de baja lo que sobre (botón «Dar de baja» de su fila) o pásalos a A.R.F. o canje con «Mover».`,
        extra: `<ul style="margin:6px 0 0 18px; padding:0; font-size:12.5px; color:#78350f; line-height:1.5; text-align:left;">${caducados.map((x) => `<li><b>${_esc(x.biologico)}</b> · lote ${_esc(x.lote)} (caduca ${_esc(x.caducidad)}): ${_esc(String(x.existencia))} frasco(s)</li>`).join('')}</ul>` },
      { ok: filas !== null && !sinCuadrar, t: 'El paloteo y el Movimiento cuadran', f: filas === null ? 'Estamos revisando tus dosis…' : `En ${difs.length === 1 ? 'este biológico' : 'estos ' + difs.length + ' biológicos'} las dosis aplicadas del paloteo (SIS-06-P) no son iguales a las del Movimiento. Corrige el lado que esté mal.`,
        extra: sinCuadrar ? `<div class="sis-dif-lista" style="flex-direction:column; align-items:stretch; margin-top:6px;">${listaDiferenciasHtml(difs)}</div>` : '' },
      { ok: movimientoDeclarado(captura), t: 'Tu SIS dice qué pasó este mes', f: 'Está en ceros. Si este mes no recibiste ni aplicaste biológico, activa el interruptor «¿Este mes no hubo movimiento?» (arriba) y pulsa Enviar. Si sí aplicaste, captura las dosis en el paloteo.' },
      { ok: Boolean(v && v.dentro_envio), t: 'Ya es fecha de envío', f: v ? `El envío se abre del ${fechaMesCorta(v.inicio_envio)} al ${fechaMesCorta(v.fin_envio)}. Mientras tanto puedes seguir capturando y guardando: no pierdes nada.` : 'El envío se abre en los últimos días del mes.' }
    ];
    const faltan = items.filter((i) => !i.ok).length;
    await mostrarModal({
      titulo: faltan ? 'Qué falta para enviar' : 'Todo listo para enviar',
      mensaje: faltan ? (faltan === 1 ? 'Solo te falta 1 cosa. Mientras tanto, el botón «Enviar» se queda apagado.' : `Te faltan ${faltan} cosas. Mientras tanto, el botón «Enviar» se queda apagado.`) : 'Pulsa «Enviar» en la barra de abajo.',
      detalleHtml: `<div style="display:block; width:100%;">${items.slice().sort((a, b) => Number(a.ok) - Number(b.ok)).map((i) => fila(i.ok, i.t, i.f, i.extra)).join('')}<div style="padding-top:10px;"><button type="button" class="tut-enlace" data-tutorial="enviar"><span class="material-symbols-rounded" aria-hidden="true">play_circle</span><span class="tut-txt">Ver cómo se envía (tutorial corto)</span></button></div></div>`,
      textoAceptar: 'Entendido', sinCancelar: true
    });
  }
  document.addEventListener('click', (ev) => {
    const caja = ev.target && ev.target.closest ? ev.target.closest('#dockEstado.clicable') : null;
    if (caja) { explicarEnvio(); return; }
    const b = document.getElementById('btnEnviarSIS06P');
    if (!b || !b.disabled || !esUnidadSesion() || b.style.display === 'none') return;
    const r = b.getBoundingClientRect();
    if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) explicarEnvio();
  });
  document.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.id === 'dockEstado' && ev.target.classList.contains('clicable')) { ev.preventDefault(); explicarEnvio(); }
  });

  // Una fila por biológico que no cuadra: icono, nombre, qué dice cada lado y, a la derecha, cuánto falta o sobra.
  const _nfDif = (n) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 });
  const _mayus1 = (t) => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);
  function filaDif(nombre, detalle, etiqueta, tono) {
    const icono = tono === 'sobra' ? 'warning' : 'pending_actions';
    return `<span class="sis-dif-chip is-${tono}"><span class="material-symbols-rounded sis-dif-ico" aria-hidden="true">${icono}</span><span class="sis-dif-txt"><b class="sis-dif-nom">${nombre}</b> <span class="sis-dif-det">${detalle}</span></span> ${etiqueta ? `<em class="sis-dif-dif">${etiqueta}</em>` : ''}</span>`;
  }
  const esFilaCovidVacuna = (f) => String(f.grupo || '').indexOf('COVID-VACUNA-') === 0;
  function listaDiferenciasHtml(dif) {
    return dif.map((f) => {
      const d = _num2(Number(f.paloteo) - Number(f.aplicado));
      const tono = d > 0 ? 'falta' : 'sobra';
      const etiqueta = d > 0 ? `Faltan ${_nfDif(d)} por dar de baja` : `${_nfDif(-d)} de más en Movimiento`;
      // por vacuna y dosis: se explica contra los reportes semanales, no contra el paloteo
      if (esFilaCovidVacuna(f)) {
        const vacuna = String(f.etiqueta).replace(/: reportes semanales contra Movimiento$/, '');
        return filaDif(_esc(vacuna), `Los reportes semanales suman ${_nfDif(f.paloteo)} y en el Movimiento se dieron de baja ${_nfDif(f.aplicado)}.`, etiqueta, tono);
      }
      const covid = (f.claves || []).indexOf('COVID_MODERNA') >= 0 && window.SISMovGuia ? window.SISMovGuia.detalleCovidTexto() : '';
      if (covid) return filaDif('COVID-19', `${_esc(_mayus1(covid))}.`, 'La suma de las dos marcas no coincide', 'falta');
      return filaDif(_esc(f.etiqueta), `Paloteo ${_nfDif(f.paloteo)} · Movimiento ${_nfDif(f.aplicado)}`, etiqueta, tono);
    }).join('');
  }
  function renderAlertaDiferencias() {
    let el = document.getElementById('sisAlertaDiferencias');
    const captura = capturaDelMesActual();
    const dif = Array.isArray(_conciliacionCache) ? _conciliacionCache.filter((f) => !f.coincide) : [];
    const sinEnviar = !captura || captura.estado === 'BORRADOR';
    const porValidar = Boolean(captura) && captura.estado === 'ENVIADO';
    const btnHojaSis = document.getElementById('btnSeccionSIS06P');
    const panelSis = document.getElementById('panelSIS06P');
    const enHojaSis = Boolean(btnHojaSis && btnHojaSis.classList.contains('activo') && panelSis && panelSis.style.display !== 'none');
    // En la hoja SIS-06-P la tarjeta de conciliación (con la tabla y el comodín) ya dice lo mismo: no se duplica.
    const mostrar = Boolean(datosUnidadActiva()) && !enEntregaMunicipal() && dif.length > 0 && (sinEnviar || porValidar) && !enHojaSis;
    if (!mostrar) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      const ref = document.getElementById('rutaMes') || document.getElementById('sis06pConciliacion');
      if (!ref) return;
      el = document.createElement('div');
      el.id = 'sisAlertaDiferencias';
      el.setAttribute('role', 'alert');
      ref.insertAdjacentElement('afterend', el);
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-dif-ir]');
        if (!b) return;
        const dest = b.getAttribute('data-dif-ir');
        const btn = document.getElementById(dest === 'mov' ? 'btnSeccionMovimiento' : 'btnSeccionSIS06P');
        if (btn) btn.click();
        if (dest !== 'mov') setTimeout(() => { const c = document.getElementById('sis06pConciliacion'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150);
      });
    }
    const esU = esUnidadSesion();
    // Mientras el envío no abre, lo que falta por cuadrar es parte normal de la captura (Influenza y COVID-19 se traen de los
    // reportes semanales y las dosis aplicadas por lote se registran en Movimiento): se muestra como pendiente, en tono
    // tranquilo y sin anunciarse como alerta. Con el envío abierto (o ya enviado) sube a alerta roja.
    const preliminar = sinEnviar && Boolean(_ventanaCache) && !_ventanaCache.dentro_envio;
    el.classList.toggle('preliminar', preliminar);
    const soloFalta = !preliminar && dif.every((f) => Number(f.paloteo) > Number(f.aplicado));
    el.classList.toggle('solo-falta', soloFalta);
    el.setAttribute('role', preliminar ? 'status' : 'alert');
    const titulo = preliminar
      ? 'Por cuadrar antes de enviar'
      : sinEnviar
        ? (esU ? 'Tu SINBA-SIS NO se puede enviar todavía' : 'Este SINBA-SIS no se puede enviar todavía')
        : 'Este SINBA-SIS no se puede validar todavía';
    const texto = preliminar
      ? `Tu paloteo y tu Movimiento aún no coinciden en ${dif.length} biológico${dif.length === 1 ? '' : 's'}. Es normal mientras capturas: Influenza y COVID-19 se traen de tus reportes semanales, así que registra sus dosis aplicadas por lote en Movimiento. El envío abre el ${fechaMesCorta(_ventanaCache.inicio_envio)}.`
      : sinEnviar
        ? `El paloteo SIS-06-P y el Movimiento de Biológico no coinciden en ${dif.length} biológico${dif.length === 1 ? '' : 's'}. Mientras no cuadren el sistema no lo envía, y el municipal no recibe nada.`
        : 'El paloteo y el Movimiento ya no coinciden. Corrige el lado que esté mal para poder validarlo.';
    el.innerHTML = `
      <div class="sis-dif-cab"><span class="material-symbols-rounded" aria-hidden="true">${preliminar ? 'pending_actions' : 'error'}</span><div><b>${titulo}</b><p>${texto}</p></div></div>
      <div class="sis-dif-lista">${listaDiferenciasHtml(dif)}</div>
      <div class="sis-dif-acciones">
        <button type="button" class="btn-primario btn-mini" data-dif-ir="paloteo"><span class="material-symbols-rounded">fact_check</span> Ver y corregir el paloteo</button>
        <button type="button" class="btn-secundario btn-mini" data-dif-ir="mov"><span class="material-symbols-rounded">inventory_2</span> Ir al Movimiento</button>
      </div>`;
    el.style.display = 'block';
  }

  // ---------------------------------------------------------------------------
  // «Sin movimiento este mes»: la unidad que no recibió ni aplicó biológico (aunque tenga existencia anterior)
  // lo declara con un interruptor; un SIS en ceros SIN esa marca no se envía (lo exige también el servidor).
  // El municipal ve la etiqueta «Sin movimiento» y valida de un vistazo.
  // ---------------------------------------------------------------------------
  let _sinMov = false;
  const sumaTotales = (valores) => Object.values(valores || {}).reduce((t, v) => t + (v && typeof v === 'object' ? Number(v.total || 0) : 0), 0);
  function dosisInfluenzaMes(mes, anio) {
    const ini = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const sig = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`;
    return (_influenzaCapturasCache || []).filter((c) => c.fecha >= ini && c.fecha < sig)
      .reduce((t, c) => t + Object.values(c.valores || {}).reduce((a, n) => a + (Number(n) || 0), 0), 0);
  }
  function dosisEnPantallaPaloteo() {
    let t = 0;
    document.querySelectorAll('input[id^="sisb_"][id$="_total"]').forEach((i) => { t += parseInt(i.value, 10) || 0; });
    return t;
  }
  function mesYAnio() { return [Number(document.getElementById('selMes').value), Number(document.getElementById('selAnio').value)]; }
  /** ¿El SIS guardado de este mes ya dice qué pasó? (con dosis, o declarado «Sin movimiento») */
  function movimientoDeclarado(captura) {
    const [mes, anio] = mesYAnio();
    if (captura && captura.sin_movimiento) return true;
    return sumaTotales(captura && captura.valores) + dosisInfluenzaMes(mes, anio) > 0;
  }
  function refrescarSinMovimiento() {
    const el = document.getElementById('sisSinMovimiento');
    if (!el || el.style.display === 'none') return;
    const [mes, anio] = mesYAnio();
    const hayDosis = dosisEnPantallaPaloteo() > 0 || dosisInfluenzaMes(mes, anio) > 0;
    const chk = el.querySelector('input[type="checkbox"]');
    if (hayDosis && _sinMov) _sinMov = false;
    if (chk) { chk.checked = _sinMov; chk.disabled = hayDosis; }
    el.classList.toggle('on', _sinMov);
    const nota = el.querySelector('[data-sinmov-nota]');
    if (nota) nota.textContent = hayDosis
      ? 'Ya hay dosis este mes (en el paloteo o en tus reportes de Influenza): no aplica «Sin movimiento».'
      : _sinMov
        ? 'Quedará marcado como SIN MOVIMIENTO: pulsa «Guardar» y luego «Enviar». Las «aplicadas» del Movimiento de Biológico deben quedar en 0.'
        : 'Márcalo solo si este mes no recibiste ni aplicaste ninguna vacuna (puedes tener existencia anterior).';
  }
  function renderSinMovimiento(currentReport, estadoActual, fueraDeVentana) {
    let el = document.getElementById('sisSinMovimiento');
    const prog = esUnidadSesion() && estaProgramada(currentReport);
    const unidad = (esUnidadSesion() || esAdminSesion()) && estadoActual === 'BORRADOR' && !fueraDeVentana && !enEntregaMunicipal() && !prog;
    const declarado = (estadoActual !== 'BORRADOR' || prog) && currentReport && currentReport.sin_movimiento;
    if (!unidad && !declarado) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      const ref = document.getElementById('rutaMes');
      if (!ref) return;
      el = document.createElement('div');
      el.id = 'sisSinMovimiento';
      ref.insertAdjacentElement('afterend', el);
      el.addEventListener('change', (ev) => {
        const chk = ev.target.closest('input[type="checkbox"]');
        if (!chk) return;
        _sinMov = chk.checked;
        marcarSinGuardar(true);
        refrescarSinMovimiento();
      });
    }
    el.style.display = 'flex';
    if (declarado) {
      el.className = 'declarado';
      el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">do_not_disturb_on</span><div><b>SINBA-SIS ${prog ? 'programado' : 'enviado'} «Sin movimiento»</b><p>La unidad declaró que este mes no recibió ni aplicó biológico.</p></div>`;
      return;
    }
    el.className = _sinMov ? 'on' : '';
    el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">do_not_disturb_on</span>
      <div><b>¿Este mes no hubo movimiento?</b><p data-sinmov-nota></p></div>
      <label class="sis-switch"><span class="sr-only">Sin movimiento este mes</span><input type="checkbox" role="switch" aria-label="Sin movimiento este mes"${_sinMov ? ' checked' : ''}><i aria-hidden="true"></i></label>`;
    refrescarSinMovimiento();
  }
  document.addEventListener('input', (ev) => { if (ev.target && ev.target.id && ev.target.id.indexOf('sisb_') === 0) refrescarSinMovimiento(); });

  // Aviso para la UNIDAD cuando todo está listo (guardado, paloteo = Movimiento, nombre escrito, sin lotes caducados con existencia)
  // pero NO se ha enviado: guardar no basta, el municipal solo recibe el SINBA-SIS cuando se pulsa «Enviar».
  function estaListoSinEnviar() {
    if (!esUnidadSesion() || !datosUnidadActiva() || enEntregaMunicipal()) return false;
    const { captura, est, filas, difs } = estadoRuta();
    if (est !== 'BORRADOR' || !captura || estaProgramada(captura) || _sinGuardar || filas === null || difs.length > 0) return false;
    if (!responsableElaboracion()) return false;
    if (!movimientoDeclarado(captura)) return false;
    if (window.SISMovGuia && window.SISMovGuia.lotesNegativos().length) return false;
    const caducados = typeof lotesCaducadosConExistencia === 'function' ? lotesCaducadosConExistencia() : [];
    return caducados.length === 0;
  }
  function renderListoParaEnviar() {
    let el = document.getElementById('sisListoEnviar');
    const listo = estaListoSinEnviar();
    if (!listo) { if (el) el.style.display = 'none'; return; }
    const v = _ventanaCache;
    const abierto = Boolean(v && v.dentro_envio);
    if (!el) {
      const ref = document.getElementById('rutaMes');
      if (!ref) return;
      el = document.createElement('div');
      el.id = 'sisListoEnviar';
      ref.insertAdjacentElement('afterend', el);
      el.addEventListener('click', (ev) => {
        if (!ev.target.closest('[data-enviar-ahora]')) return;
        const b = document.getElementById('btnEnviarSIS06P');
        if (b) b.click();
      });
    }
    el.className = abierto ? 'abierto' : 'espera';
    el.setAttribute('role', abierto ? 'alert' : 'status');
    el.innerHTML = abierto
      ? `<span class="material-symbols-rounded" aria-hidden="true">outbox</span>
         <div><b>Tu SINBA-SIS está listo, pero todavía NO lo has enviado</b>
         <p>Guardar no es enviar: tu municipal no ve nada hasta que pulses <b>Enviar</b>. Tienes hasta el ${fechaMesCorta(v.fin_envio)}.</p></div>
         <button type="button" class="btn-primario btn-mini" data-enviar-ahora><span class="material-symbols-rounded">send</span> Enviar ahora</button>`
      : `<span class="material-symbols-rounded" aria-hidden="true">task_alt</span>
         <div><b>Todo cuadra y ya está guardado</b>
         <p>Falta un paso: guardar no es enviar. ${v ? `Cuando se abra el envío (${fechaMesCorta(v.inicio_envio)}) pulsa <b>Enviar</b> para que tu municipal lo reciba.` : 'Cuando se abra el envío, pulsa <b>Enviar</b> para que tu municipal lo reciba.'}</p></div>`;
    el.style.display = 'flex';
  }

  // ---- Cerrar y programar envío -------------------------------------------------------------------------------------
  // Último aviso de la bitácora (revocación del municipal o fallo del envío automático) de la captura a la vista.
  let _progUltima = { id: null, fila: null };
  async function cargarProgUltima(captura) {
    if (!captura || !captura.id || !estado.db) { _progUltima = { id: null, fila: null }; return; }
    if (_progUltima.id === captura.id && _progUltima.cargada) return;
    _progUltima = { id: captura.id, fila: null, cargada: false };
    try {
      const { data } = await estado.db.from('sis06p_programaciones').select('accion, motivo, usuario, rol, created_at')
        .eq('captura_id', captura.id).in('accion', ['REVOCADO', 'FALLIDO', 'PROGRAMADO', 'DESPROGRAMADO', 'VENCIDA']).order('created_at', { ascending: false }).limit(1);
      _progUltima = { id: captura.id, fila: (data && data[0]) || null, cargada: true };
    } catch (e) { _progUltima = { id: captura.id, fila: null, cargada: true }; }
    renderProgramacion();
  }
  function renderProgramacion() {
    let el = document.getElementById('sisProgramacion');
    const captura = capturaDelMesActual();
    if (!esUnidadSesion() || !datosUnidadActiva() || enEntregaMunicipal() || !captura || captura.estado !== 'BORRADOR') {
      if (el) el.style.display = 'none';
      return;
    }
    const prog = estaProgramada(captura);
    if (!prog && (_progUltima.id !== captura.id || !_progUltima.cargada)) cargarProgUltima(captura);
    const u = !prog && _progUltima.id === captura.id ? _progUltima.fila : null;
    const aviso = u && (u.accion === 'REVOCADO' || u.accion === 'FALLIDO' || u.accion === 'VENCIDA') ? u : null;
    if (!prog && !aviso) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      const ref = document.getElementById('rutaMes');
      if (!ref) return;
      el = document.createElement('div');
      el.id = 'sisProgramacion';
      ref.insertAdjacentElement('afterend', el);
      el.addEventListener('click', (ev) => { if (ev.target.closest('[data-cancelar-prog]')) cancelarProgramacion(); });
    }
    if (prog) {
      el.className = 'abierto';
      el.setAttribute('role', 'status');
      const aut = programacionAutorizada(captura);
      el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">${aut ? 'schedule_send' : 'hourglass_top'}</span>
        <div><b>${aut ? `Autorizado por tu municipal: se enviará solo el ${_esc(fechaMesCorta(captura.envio_programado_para))}` : `NO enviado todavía: pendiente de que tu municipal autorice el envío del ${_esc(fechaMesCorta(captura.envio_programado_para))}`}</b>
        <p>Tu SINBA-SIS está bloqueado para edición. ${aut ? 'Tu municipal ya lo autorizó' : 'Tu municipal ve que lo cerraste' + (captura.envio_programado_dias_antes > 0 ? ` ${captura.envio_programado_dias_antes} día${captura.envio_programado_dias_antes === 1 ? '' : 's'} antes del fin de mes` : '') + ' y debe autorizarlo; si no lo autoriza antes de esa fecha, la programación se cancela y lo envías tú dentro de la ventana de envío'}. Si todavía tienes aplicaciones por registrar, cancela la programación.</p></div>
        <button type="button" class="btn-secundario btn-mini" data-cancelar-prog><span class="material-symbols-rounded">event_busy</span> Cancelar programación</button>`;
    } else {
      const revocado = aviso.accion === 'REVOCADO';
      const vencida = aviso.accion === 'VENCIDA';
      el.className = 'espera';
      el.setAttribute('role', 'alert');
      el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">${revocado || vencida ? 'event_repeat' : 'error'}</span>
        <div><b>${revocado ? 'Tu municipal rechazó el envío programado' : vencida ? 'Tu municipal no autorizó el envío programado a tiempo' : 'El envío programado no se pudo hacer'}</b>
        <p>${_esc(aviso.motivo || '')}${/[.!?]$/.test(String(aviso.motivo || '').trim()) ? '' : '.'}${revocado ? ' Tu captura quedó abierta: sigue registrando y envía cuando abra la ventana de envío (no podrás volver a programar este mes antes de esa fecha).' : ' Tu captura quedó abierta: corrígelo y vuelve a cerrarlo o envíalo.'}</p></div>`;
    }
    el.style.display = 'flex';
  }
  async function programarEnvio() {
    const activa = datosUnidadActiva();
    if (!activa) return;
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    if (!captura) { toast('Guarda tu concentrado antes de programar el envío.', 'error'); return; }
    if (_sinGuardar) { toast('Tienes cambios sin guardar en el paloteo: guárdalos antes de programar.', 'error'); return; }
    const v = _ventanaCache;
    const finMes = new Date(anio, mes, 0);
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dias = Math.max(0, Math.round((finMes - hoy) / 86400000));
    if (await faltanSemanasDelMes(activa.clues, anio, mes, true)) return;
    // Doble verificación: programar es la excepción y depende de que el municipal la autorice.
    const ventana = v && v.inicio_envio ? `del ${fechaMesCorta(v.inicio_envio)} al ${fechaMesCorta(v.fin_envio)}` : 'de fin de mes';
    const limite = v && v.inicio_envio ? fechaMesCorta(v.inicio_envio) : 'último día del mes';
    const leido = await mostrarModal({
      titulo: 'Lee antes de programar',
      mensaje: 'Programar NO envía tu SINBA-SIS. Solo es una solicitud: tu municipal la autoriza únicamente en un caso excepcional. Marca cada punto para continuar.',
      casillas: [
        `La persona responsable de esta información no podrá hacer el envío durante la ventana de envío (${ventana}).`,
        'No hay nadie en Medicina Preventiva que pueda quedarse a enviarlo.',
        'Sé que, si no se cumplen las dos cosas, mi municipal NO lo autorizará y tendré que enviarlo yo.'
      ],
      textoAceptar: 'Continuar'
    });
    if (!leido) return;
    const confirma = await mostrarModal({
      titulo: 'Tu SINBA-SIS todavía NO quedará enviado',
      mensaje: `El de ${mesNombre(mes)} ${anio} se cerrará ahora (no podrás editar el paloteo, el Movimiento ni Influenza) y esperará la autorización de tu municipal. Si no lo autoriza antes del ${limite}, se cancela y lo envías tú.` +
        (dias > 0 ? ` Además, faltan ${dias} día${dias === 1 ? '' : 's'} para que termine el mes: lo que apliques de aquí al último día NO entrará.` : ''),
      palabra: 'ENTIENDO',
      textoAceptar: 'Pedir autorización'
    });
    if (!confirma) return;
    mostrarCargando('Programando el envío...');
    try {
      const { error } = await estado.db.rpc('sis06p_programar_envio', { p_captura_id: captura.id, p_usuario: responsableElaboracion() || nombreCompletoDePerfil(estado.perfil) });
      if (error) throw error;
      _progUltima = { id: null, fila: null };
      await recargarTrasProgramacion(activa.clues, mes, anio);
      toast('Solicitud hecha. Tu SINBA-SIS NO está enviado: falta que tu municipal lo autorice.', 'ok');
    } catch (err) {
      console.error('[SIS-06-P] Error al programar el envío:', err);
      toast('No se pudo programar: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }
  async function cancelarProgramacion() {
    const activa = datosUnidadActiva();
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = _sis06pCapturasCache.find((r) => Number(r.mes) === mes && Number(r.anio) === anio);
    if (!activa || !estaProgramada(captura)) return;
    const ok = await mostrarModal({
      titulo: 'Cancelar la programación',
      mensaje: 'Tu SINBA-SIS se reabre para editarlo y ya no se enviará solo: tendrás que enviarlo tú cuando abra la ventana de envío. Tu municipal verá que lo cerraste y lo cancelaste. ¿Cancelar la programación?',
      textoAceptar: 'Sí, cancelar'
    });
    if (!ok) return;
    mostrarCargando('Cancelando la programación...');
    try {
      const { error } = await estado.db.rpc('sis06p_desprogramar_envio', { p_captura_id: captura.id, p_usuario: responsableElaboracion() || nombreCompletoDePerfil(estado.perfil) });
      if (error) throw error;
      _progUltima = { id: null, fila: null };
      await recargarTrasProgramacion(activa.clues, mes, anio);
      toast('Programación cancelada: tu SINBA-SIS está abierto otra vez.', 'ok');
    } catch (err) {
      console.error('[SIS-06-P] Error al cancelar la programación:', err);
      toast('No se pudo cancelar: ' + err.message, 'error');
    } finally {
      ocultarCargando();
    }
  }
  async function recargarTrasProgramacion(clues, mes, anio) {
    const { data: capturas } = await estado.db.from('sis06p_capturas').select('*').eq('clues', clues);
    _sis06pCapturasCache = capturas || [];
    await cargarConciliacion(clues);
    render();
    try {
      if (typeof cargarSIS06PTotalesParaComparar === 'function') await cargarSIS06PTotalesParaComparar(anio, mes);
      if (typeof cargarMovimiento === 'function' && estado.movimiento) await cargarMovimiento();
    } catch (e) { console.warn('[SIS-06-P] No se pudo refrescar Movimiento tras programar:', e); }
  }

  function hayDifRevisor() { return !esUnidadSesion() && hayDiferenciasConciliacion(); }

  function actualizarDock() {
    renderAlertaDiferencias();
    renderListoParaEnviar();
    renderProgramacion();
    actualizarPildoras();
    // En la pestaña Movimiento de un rol revisor, Guardar/Exportar de la barra
    // pertenecen al Movimiento (ver sincronizarDockMovimiento en biovac_ui.js).
    if (typeof dockEnModoMovimiento === 'function' && dockEnModoMovimiento()) return;
    const btnG = document.getElementById('btnGuardarSIS06P');
    const icoG = document.getElementById('iconoGuardarSIS');
    const etqG = document.getElementById('etiquetaGuardarSIS');
    const captura = capturaDelMesActual();
    if (btnG && icoG && etqG) {
      const reposo = !_sinGuardar && Boolean(captura);
      btnG.classList.toggle('en-reposo', reposo);
      icoG.textContent = reposo ? 'check' : 'save';
      etqG.textContent = reposo ? 'Guardado' : 'Guardar';
      btnG.title = reposo ? 'Todo guardado' : 'Guardar concentrado SIS-06-P';
    }

    // Exportar solo aplica con un SINBA-SIS a la vista: la unidad siempre; un
    // revisor cuando eligió una unidad que ya tiene captura. Guardar (y el
    // resto de acciones) los decide render() según rol/estatus.
    const btnExp = document.getElementById('btnExportarSISCompleto');
    const activaDock = datosUnidadActiva();
    if (btnExp) btnExp.style.display = (esUnidadSesion() || (activaDock && captura)) ? 'inline-flex' : 'none';
    if (btnG && !esUnidadSesion()) btnG.style.display = (activaDock && (esAdminSesion() || (captura && captura.estado !== 'BORRADOR'))) ? 'inline-flex' : 'none';

    const caja = document.getElementById('dockEstado');
    if (!caja) return;
    if (!activaDock || enEntregaMunicipal()) { caja.style.display = 'none'; return; }
    const { est, filas, difs, v } = estadoRuta();
    const esU = esUnidadSesion();
    let detalle = '';
    if (est === 'VALIDADO') detalle = esU ? (captura && captura.liberado_en ? 'Ya puedes exportar el Excel oficial' : 'Validado: exportas al cerrar el mes') : `Validado${captura && captura.validado_por ? ' por ' + captura.validado_por : ''}${captura && captura.validado_en ? ' el ' + fechaMesCorta(captura.validado_en) : ''} — la unidad ya fue avisada`;
    else if (est === 'ENVIADO') detalle = esU ? 'Esperando al municipal' : (hayDifRevisor() ? 'No se puede validar: paloteo y Movimiento no coinciden' : 'Cuadra con el Movimiento — pulsa Validar para aprobarlo');
    else if (!esU) detalle = 'La unidad aún no lo envía: no hay nada que validar';
    else if (estaProgramada(captura)) detalle = programacionAutorizada(captura) ? `Cerrado y autorizado: se enviará solo el ${fechaMesCorta(captura.envio_programado_para)}` : `Cerrado: tu municipal debe autorizar el envío del ${fechaMesCorta(captura.envio_programado_para)}`;
    else if (_sinGuardar) detalle = 'Cambios sin guardar';
    else if (fueraDeVentanaDeCaptura(captura)) detalle = 'Este mes está fuera de su ventana de captura';
    else if (!captura) detalle = 'Aún sin guardar este mes';
    else if (filas !== null && difs.length) detalle = (v && !v.dentro_envio) ? `${difs.length} por cuadrar antes de enviar` : `${difs.length} biológico${difs.length === 1 ? '' : 's'} no coincide${difs.length === 1 ? '' : 'n'} — corrige antes de enviar`;
    else if (v && !v.dentro_envio) detalle = `Envío del ${fechaMesCorta(v.inicio_envio)} al ${fechaMesCorta(v.fin_envio)}`;
    else if (v && esU && estaListoSinEnviar()) detalle = `Guardado, pero falta ENVIAR (hasta el ${fechaMesCorta(v.fin_envio)})`;
    else if (v) detalle = `Listo para enviar hasta el ${fechaMesCorta(v.fin_envio)}`;
    caja.style.display = 'flex';
    const clicable = esU && est === 'BORRADOR' && !estaProgramada(captura);
    caja.classList.toggle('clicable', clicable);
    if (clicable) { caja.setAttribute('tabindex', '0'); caja.title = 'Toca para ver qué falta para enviar'; }
    else { caja.removeAttribute('tabindex'); caja.removeAttribute('title'); }
    document.getElementById('dockEstadoTitulo').textContent = est === 'BORRADOR' ? (estaProgramada(captura) ? (programacionAutorizada(captura) ? 'Autorizado' : 'Por autorizar') : 'Borrador') : est === 'ENVIADO' ? 'Enviado' : 'Validado';
    document.getElementById('dockPunto').className = 'dock-punto ' + (est === 'ENVIADO' ? 'enviado' : est === 'VALIDADO' ? 'validado' : '');
    // Rojo solo cuando el envío ya abrió: antes, lo que falta por cuadrar es parte normal de la captura
    const btnEnv = document.getElementById('btnEnviarSIS06P');
    if (btnEnv) btnEnv.classList.toggle('dock-pulso', esU && Boolean(v && v.dentro_envio) && estaListoSinEnviar());
    const hayDif = est === 'BORRADOR' && filas !== null && difs.length > 0 && !(v && !v.dentro_envio);
    document.getElementById('dockPunto').style.background = hayDif ? '#dc2626' : '';
    const detEl = document.getElementById('dockEstadoDetalle');
    detEl.textContent = detalle;
    detEl.title = detalle;
    detEl.style.color = hayDif ? '#dc2626' : '';
    detEl.style.fontWeight = hayDif ? '800' : '';
  }

  // Vuelve a pedir la conciliación al servidor (p. ej. tras guardar una celda
  // de Movimiento) y repinta lo que depende de ella, sin tocar el paloteo que
  // se esté tecleando. Con retraso para agrupar ráfagas de guardados.
  let _refrescoConcTimer = null;
  function refrescarConciliacion() {
    clearTimeout(_refrescoConcTimer);
    _refrescoConcTimer = setTimeout(async () => {
      const activa = datosUnidadActiva();
      if (!activa) return;
      try { await cargarConciliacion(activa.clues); } catch (err) { console.warn('[SINBA-SIS] No se pudo refrescar la conciliación:', err); return; }
      const captura = capturaDelMesActual();
      if (!_sinGuardar) {
        renderConciliacion(soloLecturaPara(captura), captura);
      } else {
        actualizarComodin();
      }
      actualizarBotonEnviar();
      renderInfluenza();
      renderRutaMes();
      actualizarDock();
    }, 350);
  }

  // ---------------------------------------------------------------------------
  // Editor de Influenza para revisores (MUNICIPAL / JURISDICCIONAL / ADMIN):
  // corrige las semanas del mes de la unidad que se está revisando, o agrega una
  // semana que falte. Escribe directo en influenza_capturas (la misma tabla que
  // Meta-Logro); el servidor registra cada rubro cambiado en el control de
  // cambios de la unidad (trigger influenza_trg_auditoria_sis).
  // ---------------------------------------------------------------------------
  let _edInf = null;

  async function recargarInfluenzaCache(clues) {
    const { data, error } = await estado.db.from('influenza_capturas')
      .select('id, fecha, valores, sin_movimiento, capturado_por, anio_campana, municipio, unidad').eq('clues', clues);
    if (error) throw error;
    _influenzaCapturasCache = data || [];
  }

  // Semanas que pertenecen al mes estadístico: los viernes del mes y, si el mes termina de lunes a jueves, ese último
  // día (reporte de corte). La unidad solo ve las que ya abrieron (abren el lunes de su semana); el servidor lo exige igual.
  let _campanasEd = null;   // campañas de Influenza ([{ini, fin}]); las semanas fuera de ellas no se pueden reportar
  async function cargarCampanasEditor() {
    try {
      const { data, error } = await estado.db.from('campanas').select('nombre, fecha_inicio, fecha_fin');
      if (error) throw error;
      _campanasEd = (data || []).filter((c) => c.nombre && c.nombre.indexOf('Campaña Influenza') === 0 && c.fecha_inicio && c.fecha_fin)
        .map((c) => ({ nombre: c.nombre, ini: String(c.fecha_inicio).slice(0, 10), fin: String(c.fecha_fin).slice(0, 10) }));
    } catch (_) { _campanasEd = null; }   // sin campañas conocidas no se filtra: el servidor igual lo valida al guardar
  }

  function viernesDelMes(mes, anio) {
    const out = [];
    const dias = new Date(anio, mes, 0).getDate();
    const iso = (d) => anio + '-' + String(mes).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    for (let d = 1; d <= dias; d++) {
      if (new Date(anio, mes - 1, d).getDay() === 5) out.push(iso(d));
    }
    const dowFin = new Date(anio, mes - 1, dias).getDay();
    if (dowFin >= 1 && dowFin <= 4) out.push(iso(dias));
    out.sort();
    const enCampana = (f) => !_campanasEd || !_campanasEd.length || _campanasEd.some((c) => f >= c.ini && f <= c.fin);
    if (!esUnidadSesion()) return out.filter(enCampana);
    const hoy = fechaHoyIso();
    return out.filter(enCampana).filter((f) => {
      const d = new Date(f + 'T12:00:00');
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));     // lunes de esa semana
      return (d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')) <= hoy;
    });
  }

  // Quién puede abrir los editores de semanas del SIS: la unidad mientras su SINBA-SIS del mes siga en borrador;
  // los revisores cuando la unidad ya lo envió (el servidor aplica la misma regla).
  function motivoSinEdicionSemanas(captura) {
    if (esAdminSesion()) return '';
    if (esUnidadSesion()) {
      return captura && captura.estado !== 'BORRADOR' ? 'Tu SINBA-SIS de este mes ya fue enviado: las semanas quedaron congeladas. Si hay que corregirlas, pídelo al municipal.' : '';
    }
    return !captura || captura.estado === 'BORRADOR' ? 'Esta unidad todavía no envía su SIS: nada que corregir.' : '';
  }

  // ---- Piezas compartidas por los editores de semanas (Influenza y COVID-19) ----
  function semanaIso(fechaIso) {
    const d = new Date(fechaIso + 'T12:00:00');
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const w1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d.getTime() - w1.getTime()) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
  }

  // Totales de dosis por semana y cuántas casillas se han cambiado (lo que se ve en la cabecera y en la barra de arriba).
  function edResumen(tipo) {
    const ed = tipo === 'cov' ? _edCov : _edInf;
    const C = window.CovidCaptura;
    let cambios = 0;
    const totales = {};
    if (!ed) return { cambios, totales };
    ed.semanas.forEach((w) => {
      let tot = 0; let ch = 0;
      if (tipo === 'cov') {
        C.MARCAS.forEach((m) => C.RUBROS_MARCA[m].forEach((r) => {
          const v = Number(w.valores[m][r]) || 0; tot += v;
          if (v !== (Number(w.orig[m][r]) || 0)) ch++;
        }));
      } else {
        INFLUENZA_FILAS.forEach((f) => {
          const v = Number(w.valores[f.id]) || 0; tot += v;
          if (v !== (Number(w.orig[f.id]) || 0)) ch++;
        });
      }
      cambios += ch + (w.nuevo && !w.auto && !ch ? 1 : 0);
      totales[w.fecha] = tot;
    });
    return { cambios, totales, mes: tipo === 'cov' ? edResumenMesCovid() : null };
  }

  // ---------------------------------------------------------------------------
  // Meta y acumulado de la campaña dentro de los editores de semanas.
  // La meta es de TODA la campaña: lo que se pueda aplicar en este mes es la meta menos lo ya reportado en las demás
  // semanas de la campaña. Es la misma cuenta que hace el servidor cuando la UNIDAD guarda (trigger de meta), así que
  // aquí se ve en vivo lo que el servidor va a aceptar o rechazar.
  // ---------------------------------------------------------------------------
  let _edpMasAbierto = false;     // «meta y frascos» se queda como lo dejó la persona
  document.addEventListener('toggle', (ev) => { if (ev.target && ev.target.matches && ev.target.matches('.edp-mas')) _edpMasAbierto = ev.target.open; }, true);
  let _edpAyudaAbierta = false;   // el «¿Cómo se lee esto?» se queda como lo dejó la persona aunque el panel se repinte
  document.addEventListener('toggle', (ev) => { if (ev.target && ev.target.matches && ev.target.matches('.edp-ayuda')) _edpAyudaAbierta = ev.target.open; }, true);
  const DOSIS_POR_FRASCO_INF = 10;
  const DOSIS_POR_FRASCO_COVID = { MODERNA: 5, PFIZER: 6 };   // en dosis de 0.5 mL (igual que covid_frascos.js)
  const _fmtN = (v) => (Number(v) || 0).toLocaleString('es-MX', { maximumFractionDigits: 1 });

  function campanaDeFechaEd(fecha) {
    const c = (_campanasEd || []).find((x) => fecha >= x.ini && fecha <= x.fin);
    return c ? c.nombre : null;
  }

  // Lee la meta de la unidad, lo ya reportado en las demás semanas de la campaña y los frascos repartidos.
  async function edCargarContexto(ed, tipo) {
    const cov = tipo === 'cov';
    const C = window.CovidCaptura;
    const ctx = { campana: null, metas: null, otras: {}, otrasEq: { MODERNA: 0, PFIZER: 0 }, frascos: null, error: false };
    ed.ctx = ctx;
    try {
      const primera = ed.semanas.find((w) => w.anio_campana);
      ctx.campana = primera ? primera.anio_campana
        : campanaDeFechaEd(ed.semanas.length ? ed.semanas[0].fecha : viernesDelMes(ed.mes, ed.anio)[0] || '');
      if (!ctx.campana) return ctx;
      const fechasEd = new Set(ed.semanas.map((w) => w.fecha));
      const cache = cov ? _covidCapturasCache : _influenzaCapturasCache;
      (cache || []).forEach((c) => {
        if (c.anio_campana !== ctx.campana || fechasEd.has(String(c.fecha).slice(0, 10))) return;
        const v = c.valores || {};
        if (cov) {
          C.RUBROS.forEach((r) => { ctx.otras[r] = (ctx.otras[r] || 0) + (Number(v.MODERNA && v.MODERNA[r]) || 0) + (Number(v.PFIZER && v.PFIZER[r]) || 0); });
          C.MARCAS.forEach((m) => { ctx.otrasEq[m] += C.equivalentesMarca(v, m); });
        } else {
          Object.keys(v).forEach((r) => { ctx.otras[r] = (ctx.otras[r] || 0) + (Number(v[r]) || 0); });
        }
      });
      const lecturas = await Promise.all([
        estado.db.from(cov ? 'covid_metas' : 'influenza_metas').select('metas, updated_at').eq('clues', ed.clues).eq('anio_campana', ctx.campana),
        estado.db.from(cov ? 'covid_distribucion_frascos' : 'influenza_distribucion_frascos').select(cov ? 'marca, cantidad_frascos' : 'cantidad_frascos').eq('clues', ed.clues).eq('anio_campana', ctx.campana)
      ]);
      const [rm, rf] = lecturas;
      if (rm.error) throw rm.error;
      const filasMeta = (rm.data || []).slice().sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
      ctx.metas = filasMeta.length ? (filasMeta[0].metas || {}) : null;
      if (!rf.error && rf.data && rf.data.length) {
        if (cov) {
          ctx.frascos = { MODERNA: 0, PFIZER: 0 };
          rf.data.forEach((d) => { if (ctx.frascos[d.marca] != null) ctx.frascos[d.marca] += Number(d.cantidad_frascos) || 0; });
        } else {
          ctx.frascos = rf.data.reduce((t, d) => t + (Number(d.cantidad_frascos) || 0), 0);
        }
      }
    } catch (err) {
      console.warn('[SINBA-SIS] No se pudo leer la meta para el editor:', err);
      ctx.error = true;
    }
    return ctx;
  }

  const _edRubros = (tipo) => (tipo === 'cov' ? window.CovidCaptura.RUBROS : INFLUENZA_FILAS.map((f) => f.id));
  const _edRubroNombre = (tipo, r) => {
    if (tipo === 'cov') return window.CovidCaptura.ETIQUETA[r];
    const f = INFLUENZA_FILAS.find((x) => x.id === r);
    return f ? f.grupo + ' · ' + f.edad : r;
  };

  // Una fila (rubro): meta de la campaña, lo reportado antes, lo que hay ahora en este mes y lo que queda.
  function edMetaFila(tipo, r) {
    const ed = tipo === 'cov' ? _edCov : _edInf;
    const ctx = (ed && ed.ctx) || {};
    const meta = Number((ctx.metas || {})[r]) || 0;
    const antes = Number((ctx.otras || {})[r]) || 0;
    let mes = 0;
    ((ed && ed.semanas) || []).forEach((w) => {
      mes += tipo === 'cov'
        ? (Number(w.valores.MODERNA && w.valores.MODERNA[r]) || 0) + (Number(w.valores.PFIZER && w.valores.PFIZER[r]) || 0)
        : (Number(w.valores[r]) || 0);
    });
    const total = antes + mes;
    const quedan = meta - total;
    const pct = meta > 0 ? total * 100 / meta : 0;
    let est = 'ok';
    if (!ctx.metas) est = 'sin';
    else if (meta <= 0) est = total > 0 ? 'pasa' : 'cero';
    else if (total > meta) est = 'pasa';
    else if (total === meta) est = 'tope';
    else if (pct >= 85) est = 'cerca';
    return { r, meta, antes, mes, total, quedan, pct, est };
  }

  function edCeldaMeta(m) { return m.meta > 0 ? _fmtN(m.meta) : '<span class="ed-nada">—</span>'; }
  function edCeldaAvance(m) {
    if (m.meta <= 0) {
      return m.total > 0
        ? `<div class="ed-av"><div class="ed-av-n"><b>${_fmtN(m.total)}</b><span> sin meta</span></div><div class="ed-av-d">antes ${_fmtN(m.antes)} · mes ${_fmtN(m.mes)}</div></div>`
        : '<span class="ed-nada">—</span>';
    }
    const a = Math.min(100, m.antes * 100 / m.meta);
    const b = Math.max(0, Math.min(100 - a, m.mes * 100 / m.meta));
    return `<div class="ed-av"><div class="ed-av-n"><b>${_fmtN(m.total)}</b><span> de ${_fmtN(m.meta)}</span></div>
      <div class="ed-av-bar" aria-hidden="true"><i class="a" style="width:${a.toFixed(1)}%"></i><i class="b" style="width:${b.toFixed(1)}%"></i></div>
      <div class="ed-av-d">antes ${_fmtN(m.antes)} · mes ${_fmtN(m.mes)}</div></div>`;
  }
  function edCeldaQuedan(m) {
    if (m.est === 'sin') return '<span class="ed-nada">—</span>';
    if (m.est === 'pasa') return m.meta > 0 ? `<b>+${_fmtN(-m.quedan)}</b><small>de más</small>` : '<b>Sin</b><small>meta</small>';
    if (m.est === 'tope') return '<b>0</b><small>completa</small>';
    if (m.est === 'cero') return '<span class="ed-nada">—</span>';
    return `<b>${_fmtN(m.quedan)}</b><small>por aplicar</small>`;
  }
  // Las tres celdas de la derecha de una fila (Meta · Avance · Quedan). rowspan > 1 para que un grupo de COVID-19 las comparta.
  function edCeldasMetaHtml(tipo, r, rowspan) {
    const m = edMetaFila(tipo, r);
    const rs = rowspan > 1 ? ` rowspan="${rowspan}"` : '';
    return `<td${rs} class="ed-mc ed-mc-meta ed-est-${m.est}" id="edmc_${r}" data-rub="${r}">${edCeldaMeta(m)}</td>`
      + `<td${rs} class="ed-mc ed-mc-av ed-est-${m.est}" id="edav_${r}">${edCeldaAvance(m)}</td>`
      + `<td${rs} class="ed-mc ed-mc-q ed-est-${m.est}" id="edq_${r}">${edCeldaQuedan(m)}</td>`;
  }
  const edEncabezadoMetaHtml = () => '<th scope="col" class="ed-mc ed-mc-meta ed-th-m" title="Dosis asignadas a la unidad para toda la campaña">Meta</th>'
    + '<th scope="col" class="ed-mc ed-mc-av ed-th-m" title="Dosis ya reportadas en la campaña: otras semanas + este mes">Avance de la campaña</th>'
    + '<th scope="col" class="ed-mc ed-mc-q ed-th-m" title="Meta menos lo reportado">Quedan</th>';

  // Dosis aplicadas en el mes por marca (para cuadrar con el Movimiento de Biológico).
  function edResumenMesCovid() {
    const t = { modNino: 0, modAdulto: 0, pfizer: 0 };
    if (!_edCov) return t;
    const n = (x) => Number(x) || 0;
    _edCov.semanas.forEach((w) => {
      ['c1', 'c2'].forEach((r) => { t.modNino += n(w.valores.MODERNA && w.valores.MODERNA[r]); });
      ['c3', 'c4', 'c5', 'c6'].forEach((r) => {
        t.modAdulto += n(w.valores.MODERNA && w.valores.MODERNA[r]);
        t.pfizer += n(w.valores.PFIZER && w.valores.PFIZER[r]);
      });
    });
    return t;
  }

  // Barra apilada: lo de antes (oscuro) + lo de este mes (color) sobre la meta; roja si se pasa.
  function edBarraApilada(antes, mes, tope, pasa) {
    if (!(tope > 0)) return '<div class="edp-bar"><i class="a" style="width:0"></i></div>';
    const a = Math.min(100, antes * 100 / tope);
    const b = Math.max(0, Math.min(100 - a, mes * 100 / tope));
    return `<div class="edp-bar${pasa ? ' pasa' : ''}" aria-hidden="true"><i class="a" style="width:${a.toFixed(1)}%"></i><i class="b" style="width:${b.toFixed(1)}%"></i></div>`;
  }

  function edKpi(clase, titulo, valor) {
    return `<div class="edp-k ${clase}"><span class="edp-k-t">${titulo}</span><b>${valor}</b></div>`;
  }

  // Panel de arriba: meta y avance de la campaña, lo que falta, frascos repartidos y (COVID-19) lo aplicado por marca.
  function edPanelHtml(tipo) {
    const cov = tipo === 'cov';
    const ed = cov ? _edCov : _edInf;
    const ctx = ed.ctx || {};
    const nombreVac = cov ? 'COVID-19' : 'Influenza';
    const filas = _edRubros(tipo).map((r) => edMetaFila(tipo, r));
    const metaT = filas.reduce((t, f) => t + f.meta, 0);
    const antesT = filas.reduce((t, f) => t + f.antes, 0);
    const mesT = filas.reduce((t, f) => t + f.mes, 0);
    const totalT = antesT + mesT;
    const pasan = filas.filter((f) => f.est === 'pasa');
    const cerca = filas.filter((f) => f.est === 'cerca' || f.est === 'tope');
    let cuerpo = '';
    let aviso = '';

    if (ctx.error || !ctx.campana || !ctx.metas) {
      const motivo = ctx.error ? 'No se pudo leer la meta de la unidad (revisa la conexión y vuelve a abrir el editor).'
        : !ctx.campana ? 'Este mes no cae dentro de una campaña de ' + nombreVac + ': no hay meta contra la cual comparar.'
          : 'La unidad no tiene meta de ' + nombreVac + ' registrada para la campaña ' + _esc(ctx.campana) + '. Sin meta, la unidad no puede reportar dosis; pídele a su municipio o a la Jurisdicción que la capture.';
      aviso = `<div class="edp-sinmeta"><span class="material-symbols-rounded" aria-hidden="true">flag_circle</span><div><b>Sin meta para comparar.</b> ${motivo}</div></div>`;
    } else {
      const queda = metaT - totalT;
      const pct = metaT > 0 ? totalT * 100 / metaT : 0;
      cuerpo = `<div class="edp-kpis">
          ${edKpi('meta', 'Meta de la campaña', _fmtN(metaT))}
          ${edKpi('antes', 'Antes de este mes', _fmtN(antesT))}
          ${edKpi('mes', 'Este mes', _fmtN(mesT))}
          ${edKpi(queda < 0 ? 'pasa' : 'queda', queda < 0 ? 'Se pasa por' : 'Quedan por aplicar', _fmtN(Math.abs(queda)))}
        </div>
        <div class="edp-prog">${edBarraApilada(antesT, mesT, metaT, queda < 0)}<b title="Avance de la campaña">${pct.toFixed(1)}%</b></div>
        <div class="edp-leyenda"><span><i class="a"></i>antes de este mes</span><span><i class="b"></i>este mes</span></div>`;
      if (pasan.length) {
        aviso += `<div class="edp-alerta pasa" role="alert"><span class="material-symbols-rounded" aria-hidden="true">error</span><div><b>${pasan.length === 1 ? '1 grupo rebasa' : pasan.length + ' grupos rebasan'} su meta:</b> ${pasan.slice(0, 6).map((f) => _esc(_edRubroNombre(tipo, f.r)) + (f.meta > 0 ? ' (+' + _fmtN(-f.quedan) + ')' : ' (sin meta)')).join('; ')}${pasan.length > 6 ? '…' : '.'} ${cov ? 'En COVID-19 la meta por grupo es solo referencia: sí se guarda. Lo que no se permite es aplicar más de lo recibido de cada marca.' : esUnidadSesion() ? 'El servidor no guardará esta semana mientras sigan así.' : 'La unidad no podría reportar esas dosis: confirma el dato con ella antes de guardar.'}</div></div>`;
      } else if (cerca.length) {
        aviso += `<div class="edp-alerta cerca"><span class="material-symbols-rounded" aria-hidden="true">info</span><div><b>${cerca.length === 1 ? '1 grupo está' : cerca.length + ' grupos están'} al límite de su meta:</b> ${cerca.slice(0, 5).map((f) => _esc(_edRubroNombre(tipo, f.r))).join('; ')}${cerca.length > 5 ? '…' : '.'}</div></div>`;
      }
    }

    // Frascos repartidos contra lo aplicado en la campaña
    let abasto = '';
    if (ctx.campana && !ctx.error) {
      if (!cov) {
        if (ctx.frascos) {
          const rep = ctx.frascos * DOSIS_POR_FRASCO_INF;
          const quedan = rep - totalT;
          abasto = `<div class="edp-abasto"><span class="edp-ab-t">Frascos repartidos a la unidad</span>
            <div class="edp-ab-n"><b>${_fmtN(totalT)}</b> dosis aplicadas de <b>${_fmtN(rep)}</b> repartidas (${_fmtN(ctx.frascos)} ${ctx.frascos === 1 ? 'frasco' : 'frascos'} × ${DOSIS_POR_FRASCO_INF})</div>
            ${edBarraApilada(antesT, mesT, rep, quedan < 0)}
            <div class="edp-ab-s${quedan < 0 ? ' pasa' : ''}">${quedan < 0 ? 'Se pasa por ' + _fmtN(-quedan) + ' dosis de lo repartido: la unidad no podría guardar este reporte.' : 'Quedan ' + _fmtN(quedan) + ' dosis por aplicar con lo repartido.'}</div></div>`;
        } else {
          abasto = '<div class="edp-abasto vacio"><span class="material-symbols-rounded" aria-hidden="true">inventory_2</span><div>Aún no hay entrega de frascos registrada para esta unidad: no se compara contra frascos.</div></div>';
        }
      } else {
        const C = window.CovidCaptura;
        const bloques = C.MARCAS.map((m) => {
          const nombre = m === 'PFIZER' ? 'Pfizer' : 'Moderna';
          const fr = ctx.frascos ? ctx.frascos[m] || 0 : null;
          let eqMes = 0;
          _edCov.semanas.forEach((w) => { eqMes += C.equivalentesMarca(w.valores, m); });
          const eqAntes = ctx.otrasEq ? ctx.otrasEq[m] || 0 : 0;
          if (fr == null) return `<div class="edp-marca"><b class="${m.toLowerCase()}">${nombre}</b><span class="edp-ab-s">Sin entrega de frascos registrada.</span></div>`;
          const rep = fr * DOSIS_POR_FRASCO_COVID[m];
          const quedan = rep - (eqAntes + eqMes);
          return `<div class="edp-marca"><b class="${m.toLowerCase()}">${nombre}</b>
            <span class="edp-ab-n"><b>${_fmtN(eqAntes + eqMes)}</b> de <b>${_fmtN(rep)}</b> dosis repartidas (${_fmtN(fr)} ${fr === 1 ? 'frasco' : 'frascos'} × ${DOSIS_POR_FRASCO_COVID[m]})</span>
            ${edBarraApilada(eqAntes, eqMes, rep, quedan < 0)}
            <span class="edp-ab-s${quedan < 0 ? ' pasa' : ''}">${quedan < 0 ? 'Se pasa por ' + _fmtN(-quedan) : 'Quedan ' + _fmtN(quedan)} dosis de 0.5 mL${m === 'MODERNA' ? ' (dos de niña o niño cuentan como una)' : ''}</span></div>`;
        }).join('');
        abasto = `<div class="edp-abasto"><span class="edp-ab-t">Frascos repartidos por marca</span><div class="edp-marcas">${bloques}</div></div>`;
      }
    }

    // Lo primero que necesita la unidad: qué cifra va en cada columna del Movimiento de Biológico
    let mover = '';
    if (cov) {
      const m = edResumenMesCovid();
      const t = (clase, titulo, sub, v) => `<div class="edp-mk ${clase}"><span>${titulo}<small>${sub}</small></span><b>${_fmtN(v)}</b></div>`;
      mover = `<div class="edp-mover"><h5>Esto va al Movimiento de Biológico<small>Anota estas tres cifras en «Dosis aplicadas» de este mes</small></h5>
        ${t('', 'Moderna, columna 0.25 mL', '6 a 59 meses', m.modNino)}${t('', 'Moderna, columna 0.5 mL', '5 años y más', m.modAdulto)}${t('', 'Pfizer', 'solo adultos', m.pfizer)}</div>`;
    } else {
      mover = `<div class="edp-mover edp-mov-inf"><h5>Esto va al Movimiento de Biológico</h5><b>${_fmtN(mesT)}</b><span>dosis aplicadas de Antiinfluenza este mes (equivalen a ${_fmtN(mesT / DOSIS_POR_FRASCO_INF)} frascos). Repártelas entre los lotes que usaste.</span></div>`;
    }

    const ayuda = `<details class="edp-ayuda"${_edpAyudaAbierta ? ' open' : ''}><summary><span class="material-symbols-rounded" aria-hidden="true">help</span>¿Cómo se lee esto?</summary><p>Primero captura las dosis de cada semana en la tabla. El recuadro gris suma el mes: <b>esas mismas cifras</b> son las que anotas en «Dosis aplicadas» del Movimiento, repartidas entre tus lotes. La <b>meta</b> es de toda la campaña (${ctx.campana ? _esc(ctx.campana) : nombreVac}); lo que <b>queda</b> es la meta menos lo reportado antes y este mes.${cov ? ' Moderna y Pfizer suman contra la misma meta, que en COVID-19 es solo referencia: lo que no se permite es aplicar más de lo recibido de cada marca.' : ' Si sale en rojo, esa unidad no podría guardar el reporte.'}</p></details>`;
    return `<section class="edp" id="edPanel" aria-label="Meta y avance de la campaña de ${nombreVac}"><div class="edp-cab"><h4>Resumen de ${nombreVac} del mes</h4>${ctx.campana ? `<span class="edp-camp">${_esc(ctx.campana)}</span>` : ''}</div><div class="edp-cols">${mover}<div>${aviso}<details class="edp-mas"${_edpMasAbierto || abasto.indexOf('edp-ab-s pasa') >= 0 ? ' open' : ''}><summary><span class="material-symbols-rounded" aria-hidden="true">expand_more</span>Ver meta de campaña y frascos repartidos</summary>${cuerpo}${abasto}</details></div></div>${ayuda}</section>`;
  }

  // Repinta el panel y las celdas de meta de cada fila (se llama con cada tecla).
  function edRefrescarMeta(tipo) {
    const ed = tipo === 'cov' ? _edCov : _edInf;
    if (!ed) return;
    const panel = document.getElementById('edPanel');
    if (panel) panel.outerHTML = edPanelHtml(tipo);
    _edRubros(tipo).forEach((r) => {
      const m = edMetaFila(tipo, r);
      const set = (id, html) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = html;
        el.className = el.className.replace(/\bed-est-\w+\b/g, '').trim() + ' ed-est-' + m.est;
      };
      set('edmc_' + r, edCeldaMeta(m)); set('edav_' + r, edCeldaAvance(m)); set('edq_' + r, edCeldaQuedan(m));
      document.querySelectorAll('tr[data-rub="' + r + '"]').forEach((tr) => { tr.classList.toggle('ed-fila-pasa', m.est === 'pasa'); });
    });
  }

  function edTextoEstado(cambios) {
    return cambios ? `${cambios} ${cambios === 1 ? 'casilla cambiada' : 'casillas cambiadas'}` : 'Sin cambios';
  }

  function edActualizar() {
    const tabla = document.querySelector('#detalleSISCuerpo .ed-tabla');
    if (!tabla) return;
    const r = edResumen(tabla.dataset.tipo);
    Object.keys(r.totales).forEach((f) => {
      const t = document.getElementById('edtot_' + f);
      if (t) t.textContent = r.totales[f].toLocaleString('es-MX');
    });
    edRefrescarMeta(tabla.dataset.tipo);
    const e = document.getElementById('edEstado');
    if (e) { e.textContent = edTextoEstado(r.cambios); e.classList.toggle('hay', r.cambios > 0); }
  }

  function edEncabezadoSemana(w, fechas, totales) {
    return `<th scope="col" class="ed-th-sem"><span class="ed-sem-n">Sem ${semanaIso(w.fecha)}</span><span class="ed-sem-r">${rangoSemanaTexto(w.fecha, fechas)}</span>${w.nuevo && !w.auto ? '<span class="ed-nueva">nueva</span>' : ''}<span class="ed-sem-t"><b id="edtot_${w.fecha}">${(totales[w.fecha] || 0).toLocaleString('es-MX')}</b> dosis</span></th>`;
  }

  function edBarra(idSelect, idBoton, faltan, fechas, cambios) {
    const agregar = faltan.length
      ? `<div class="ed-agregar"><label for="${idSelect}">¿Falta una semana?</label>
          <select id="${idSelect}">${faltan.map((f) => `<option value="${f}">Semana del ${rangoSemanaTexto(f, fechas)}</option>`).join('')}</select>
          <button type="button" class="btn-mini btn-secundario" id="${idBoton}"><span class="material-symbols-rounded" aria-hidden="true">add</span> Agregar</button></div>`
      : '<div class="ed-agregar"><span>Todas las semanas del mes ya están.</span></div>';
    return `<div class="ed-barra">${agregar}<span class="ed-estado${cambios ? ' hay' : ''}" id="edEstado" role="status" aria-live="polite">${edTextoEstado(cambios)}</span></div>`;
  }

  function editorInfluenzaHtml() {
    const semanas = _edInf.semanas;
    const fechas = semanas.map((x) => x.fecha);
    const faltan = viernesDelMes(_edInf.mes, _edInf.anio).filter((f) => !semanas.some((w) => w.fecha === f));
    const res = edResumen('inf');
    const encabezado = semanas.map((w) => edEncabezadoSemana(w, fechas, res.totales)).join('');
    let filas = '';
    let cat = null; let grp = null;
    INFLUENZA_FILAS.forEach((f) => {
      if (f.categoria !== cat) {
        cat = f.categoria; grp = null;
        filas += `<tr class="ed-cat"><td colspan="${5 + semanas.length}">${_esc(cat)}</td></tr>`;
      }
      if (f.grupo !== grp) {
        grp = f.grupo;
        filas += `<tr class="ed-grp"><td colspan="${5 + semanas.length}">${_esc(grp)}</td></tr>`;
      }
      const celdas = semanas.map((w) => {
        const v = Number(w.valores[f.id]) || 0;
        const cambiado = v !== (Number(w.orig[f.id]) || 0);
        return `<td><input type="number" min="0" step="1" inputmode="numeric" class="ed-in ed-inf-in${cambiado ? ' cambio' : ''}" data-f="${w.fecha}" data-r="${f.id}" value="${v || ''}" placeholder="0" aria-label="${_esc(f.grupo + ' · ' + f.edad)} · semana del ${rangoSemanaTexto(w.fecha, fechas)}"></td>`;
      }).join('');
      filas += `<tr class="ed-fila${edMetaFila('inf', f.id).est === 'pasa' ? ' ed-fila-pasa' : ''}" data-rub="${f.id}"><th scope="row" class="ed-c1">${_esc(f.edad)}</th><td class="ed-clave">${_chipClave(f.clave)}</td>${celdas}${edCeldasMetaHtml('inf', f.id, 1)}</tr>`;
    });
    return `${edBarra('edInfNueva', 'edInfAgregar', faltan, fechas, res.cambios)}${edPanelHtml('inf')}
      <table class="ed-tabla" data-tipo="inf">
        <thead><tr><th scope="col" class="ed-c1 ed-esq">Variable</th><th scope="col" class="ed-th-clave">Clave</th>${encabezado}${edEncabezadoMetaHtml()}</tr></thead>
        <tbody>${filas}</tbody>
      </table>
      <p class="ed-nota"><span class="material-symbols-rounded" aria-hidden="true">info</span><span>Las casillas que cambies se marcan en ámbar. Guarda para que el cambio llegue al servidor.${esUnidadSesion() ? ' Si te pasas de tu meta o de tus frascos, el servidor te lo dirá y no guardará esa semana.' : ' La unidad verá cada corrección en su panel de cambios.'}</span></p>`;
  }

  // Error del servidor dentro del propio editor (el toast tapaba los botones). El servidor habla de «r12»: se traduce al grupo y edad.
  function mostrarErrorEditor(msg) {
    const cuerpo = document.getElementById('detalleSISCuerpo');
    if (!cuerpo) { toast(msg, 'error'); return; }
    const texto = String(msg).replace(/\brubro (r\d{1,2})\b/g, (m, id) => {
      const f = INFLUENZA_FILAS.find((x) => x.id === id);
      return f ? 'rubro «' + f.grupo + ' · ' + f.edad + '»' : m;
    });
    let box = document.getElementById('edError');
    if (!box) {
      box = document.createElement('div');
      box.id = 'edError';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'margin:0 0 12px; padding:10px 12px; border-radius:10px; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; font-size:12.5px; font-weight:700; line-height:1.45;';
      cuerpo.insertBefore(box, cuerpo.firstChild);
    }
    box.textContent = texto;
    box.scrollIntoView({ block: 'nearest' });
  }

  function pintarEditorInfluenza() {
    const cuerpo = document.getElementById('detalleSISCuerpo');
    if (cuerpo) cuerpo.innerHTML = editorInfluenzaHtml();
  }

  async function abrirEditorInfluenza() {
    const activa = datosUnidadActiva();
    if (!activa) { toast('Selecciona una unidad (CLUES) específica.', 'error'); return; }
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const captura = capturaDelMesActual();
    const sinPermiso = motivoSinEdicionSemanas(captura);
    if (sinPermiso) { toast(sinPermiso, 'error'); return; }
    try {
      await recargarInfluenzaCache(activa.clues); // siempre se parte de lo que hay en el servidor
      await cargarCampanasEditor();
    } catch (err) {
      toast(esErrorDeRedSIS(err) ? 'Sin conexión: no se pudo abrir el editor. Intenta de nuevo cuando regrese el internet.' : 'No se pudo leer Influenza: ' + err.message, 'error');
      return;
    }
    const corte = influenzaCorteDelMes(mes, anio);
    _edInf = {
      clues: activa.clues, unidad: activa.unidad, municipio: activa.municipio, mes, anio,
      semanas: corte.semanas.map((c) => ({
        fecha: c.fecha, nuevo: false, anio_campana: c.anio_campana, municipio: c.municipio, unidad: c.unidad, capturado_por: c.capturado_por,
        sin_movimiento: Boolean(c.sin_movimiento), orig: Object.assign({}, c.valores || {}), valores: Object.assign({}, c.valores || {})
      }))
    };
    await edCargarContexto(_edInf, 'inf');
    abrirDetalleSIS({
      titulo: (esUnidadSesion() ? 'Semanas de Influenza · ' : 'Corregir Influenza · ') + mesNombre(mes) + ' ' + anio,
      subtitulo: (activa.unidad || activa.clues) + ' · solo semanas de ' + mesNombre(mes) + (esUnidadSesion() ? ' · se sincroniza con tu panel de Influenza' : ' · se sincroniza con el panel de Influenza de la unidad'),
      cuerpo: editorInfluenzaHtml(),
      amplio: true,
      acciones: [{ texto: 'Guardar cambios', icono: 'save', clase: 'btn-primario', onClick: guardarEditorInfluenza }]
    });
  }

  async function guardarEditorInfluenza() {
    if (!_edInf) return;
    const cambios = _edInf.semanas.filter((w) => w.nuevo || INFLUENZA_FILAS.some((f) => (Number(w.valores[f.id]) || 0) !== (Number(w.orig[f.id]) || 0)));
    if (!cambios.length) { toast('No hay cambios que guardar.', 'ok'); return; }
    const nombre = nombreCompletoDePerfil(estado.perfil) || String(estado.perfil.usuario || '');
    mostrarCargando('Guardando Influenza...');
    try {
      let campanas = null;
      for (const w of cambios) {
        let anioCampana = w.anio_campana;
        if (w.nuevo) {
          if (!campanas) {
            const { data, error } = await estado.db.from('campanas').select('nombre, fecha_inicio, fecha_fin');
            if (error) throw error;
            campanas = (data || []).filter((c) => c.nombre && c.nombre.indexOf('Campaña Influenza') === 0);
          }
          const camp = campanas.find((c) => w.fecha >= String(c.fecha_inicio).slice(0, 10) && w.fecha <= String(c.fecha_fin).slice(0, 10));
          if (!camp) throw new Error('La semana del ' + rangoSemanaTexto(w.fecha, cambios.map((x) => x.fecha)) + ' queda fuera de una campaña de Influenza: no se puede agregar.');
          anioCampana = camp.nombre;
        }
        const valores = {};
        let suma = 0;
        INFLUENZA_FILAS.forEach((f) => {
          const v = Math.max(0, Math.round(Number(w.valores[f.id]) || 0));
          suma += v;
          if (v > 0 || Object.prototype.hasOwnProperty.call(w.orig, f.id)) valores[f.id] = v;
        });
        const { data: previo, error: errPrevio } = await estado.db.from('influenza_capturas')
          .select('historial_ediciones, valores').eq('clues', _edInf.clues).eq('fecha', w.fecha).maybeSingle();
        if (errPrevio) throw errPrevio;
        let hist = [];
        if (previo && previo.historial_ediciones) {
          hist = typeof previo.historial_ediciones === 'string' ? JSON.parse(previo.historial_ediciones) : previo.historial_ediciones;
        }
        hist.push({ fecha_edicion: new Date().toISOString(), editado_por: estado.perfil.rol, usuario: nombre, valores_anteriores: previo ? previo.valores : null });
        const record = {
          clues: _edInf.clues, unidad: w.unidad || _edInf.unidad, municipio: w.municipio || _edInf.municipio,
          fecha: w.fecha, anio_campana: anioCampana, valores,
          capturado_por: String(w.capturado_por || nombre).toUpperCase(), editado_por: estado.perfil.rol,
          historial_ediciones: hist, sin_movimiento: suma === 0, updated_at: new Date().toISOString()
        };
        const { error } = await estado.db.from('influenza_capturas').upsert(record, { onConflict: 'clues,fecha' });
        if (error) throw error;
      }
      await recargarInfluenzaCache(_edInf.clues);
      const clues = _edInf.clues; const mes = _edInf.mes; const anio = _edInf.anio;
      _edInf = null;
      cerrarDetalleSIS();
      renderInfluenza();
      renderCEH();
      refrescarConciliacion();
      toast(esUnidadSesion() ? '✅ Influenza guardada. Tu panel de Influenza ya la muestra.' : '✅ Influenza corregida. La unidad verá los cambios para aceptarlos.', 'ok');
      document.dispatchEvent(new CustomEvent('sis06p:corregido', { detail: { clues, mes, anio, origen: 'influenza' } }));
    } catch (err) {
      console.error('[SINBA-SIS] Error al guardar Influenza:', err);
      if (esErrorDeRedSIS(err)) toast('Sin conexión: no se guardó. Lo que escribiste sigue en el editor; vuelve a tocar Guardar cuando regrese el internet.', 'error');
      else mostrarErrorEditor('No se guardó Influenza: ' + (err.message || err));
    } finally {
      ocultarCargando();
    }
  }

  // Un solo listener (delegado) para el editor: sigue funcionando aunque el cuerpo del modal se repinte.
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!_edInf || !el || !el.classList || !el.classList.contains('ed-inf-in')) return;
    const w = _edInf.semanas.find((x) => x.fecha === el.dataset.f);
    if (!w) return;
    w.valores[el.dataset.r] = Math.max(0, parseInt(el.value, 10) || 0);
    el.classList.toggle('cambio', (Number(w.valores[el.dataset.r]) || 0) !== (Number(w.orig[el.dataset.r]) || 0));
    edActualizar();
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target && ev.target.closest ? ev.target.closest('#edInfAgregar') : null;
    if (!b || !_edInf) return;
    const sel = document.getElementById('edInfNueva');
    if (!sel || !sel.value) return;
    _edInf.semanas.push({ fecha: sel.value, nuevo: true, anio_campana: null, municipio: _edInf.municipio, unidad: _edInf.unidad, capturado_por: null, sin_movimiento: false, orig: {}, valores: {} });
    _edInf.semanas.sort((a, c) => a.fecha.localeCompare(c.fecha));
    pintarEditorInfluenza();
  });

  // ---------------------------------------------------------------------------
  // Editor de COVID-19 para revisores: igual que el de Influenza, pero cada semana
  // trae dos marcas (Moderna y Pfizer; Pfizer solo adultos). Escribe en covid_capturas.
  // ---------------------------------------------------------------------------
  let _edCov = null;

  async function recargarCovidCache(clues) {
    const { data, error } = await estado.db.from('covid_capturas')
      .select('id, fecha, valores, sin_movimiento, capturado_por, anio_campana, municipio, unidad').eq('clues', clues);
    if (error) throw error;
    _covidCapturasCache = data || [];
    _covidCapturasOk = true;
  }

  function copiaValoresCovid(valores) {
    const C = window.CovidCaptura;
    return C.limpiar(valores);
  }

  function editorCovidHtml() {
    const C = window.CovidCaptura;
    const semanas = _edCov.semanas;
    const fechas = semanas.map((x) => x.fecha);
    const faltan = viernesDelMes(_edCov.mes, _edCov.anio).filter((f) => !semanas.some((w) => w.fecha === f));
    const res = edResumen('cov');
    const encabezado = semanas.map((w) => edEncabezadoSemana(w, fechas, res.totales)).join('');
    let filas = '';
    C.RUBROS.forEach((r) => {
      const marcasR = C.MARCAS.filter((m) => C.RUBROS_MARCA[m].indexOf(r) >= 0);
      filas += `<tr class="ed-grp ed-grp-cov${edMetaFila('cov', r).est === 'pasa' ? ' ed-fila-pasa' : ''}" data-rub="${r}"><td colspan="${(esUnidadSesion() ? 1 : 2) + semanas.length}">${_esc(C.ETIQUETA[r])}</td>${edCeldasMetaHtml('cov', r, 1 + marcasR.length)}</tr>`;
      marcasR.forEach((m) => {
        const celdas = semanas.map((w) => {
          const v = Number(w.valores[m][r]) || 0;
          const cambiado = v !== (Number(w.orig[m][r]) || 0);
          return `<td><input type="number" min="0" step="1" inputmode="numeric" class="ed-in ed-cov-in${cambiado ? ' cambio' : ''}" data-f="${w.fecha}" data-m="${m}" data-r="${r}" value="${v || ''}" placeholder="0" aria-label="${m === 'PFIZER' ? 'Pfizer' : 'Moderna'} · ${_esc(C.ETIQUETA[r])} · semana del ${rangoSemanaTexto(w.fecha, fechas)}"></td>`;
        }).join('');
        filas += `<tr class="ed-fila${edMetaFila('cov', r).est === 'pasa' ? ' ed-fila-pasa' : ''}" data-rub="${r}"><th scope="row" class="ed-c1"><span class="ed-marca ed-marca-${m === 'PFIZER' ? 'pfizer' : 'moderna'}" aria-hidden="true"></span>${m === 'PFIZER' ? 'Pfizer' : 'Moderna'}</th>${esUnidadSesion() ? '' : `<td class="ed-clave">${_chipClave(C.SIS_CLAVE[r])}</td>`}${celdas}</tr>`;
      });
    });
    const entregado = _edCov.entregado ? '<p class="ed-vacio ed-entregado"><b>Este mes ya se entregó:</b> lo que cambies aquí no modifica la hoja SIS-06-P.</p>' : '';
    const vacio = !semanas.length ? '<p class="ed-vacio">Esta unidad no tiene reportes de COVID-19 en este mes. Agrega una semana arriba.</p>'
      : semanas.every((w) => w.auto) ? '<p class="ed-vacio">Esta unidad no capturó ninguna semana de COVID-19 en este mes: se muestran en blanco para que las llenes. Solo se guardan las que tengan dosis' + (_edCov.entregado ? '.</p>' : ', y la hoja SIS-06-P quedará con la suma de ellas.</p>') : '';
    return `${edBarra('edCovNueva', 'edCovAgregar', faltan, fechas, res.cambios)}${edPanelHtml('cov')}${entregado}${vacio}
      <table class="ed-tabla" data-tipo="cov">
        <thead><tr><th scope="col" class="ed-c1 ed-esq">Marca</th>${esUnidadSesion() ? '' : '<th scope="col" class="ed-th-clave">Clave SIS</th>'}${encabezado}${edEncabezadoMetaHtml()}</tr></thead>
        <tbody>${filas}</tbody>
      </table>
      <p class="ed-nota"><span class="material-symbols-rounded" aria-hidden="true">info</span><span>Las casillas que cambies se marcan en ámbar. Las dosis de 6 a 59 meses son de 0.25 mL y Pfizer solo se aplica a adultos. Guarda para que el cambio llegue al servidor.</span></p>`;
  }

  function pintarEditorCovid() {
    const cuerpo = document.getElementById('detalleSISCuerpo');
    if (cuerpo) cuerpo.innerHTML = editorCovidHtml();
  }

  async function abrirEditorCovid() {
    const C = window.CovidCaptura;
    const activa = datosUnidadActiva();
    if (!activa) { toast('Selecciona una unidad (CLUES) específica.', 'error'); return; }
    if (!C) { toast('El módulo de COVID-19 no cargó: recarga la página.', 'error'); return; }
    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    if (anio * 12 + mes < 2026 * 12 + 10) { toast('COVID-19 se reporta por semana desde la campaña 2026-27 (octubre de 2026).', 'error'); return; }
    const captura = capturaDelMesActual();
    const sinPermiso = motivoSinEdicionSemanas(captura);
    if (sinPermiso) { toast(sinPermiso, 'error'); return; }
    try {
      await recargarCovidCache(activa.clues); // siempre se parte de lo que hay en el servidor
      await cargarCampanasEditor();
    } catch (err) {
      toast(esErrorDeRedSIS(err) ? 'Sin conexión: no se pudo abrir el editor. Intenta de nuevo cuando regrese el internet.' : 'No se pudo leer COVID-19: ' + err.message, 'error');
      return;
    }
    _edCov = {
      clues: activa.clues, unidad: activa.unidad, municipio: activa.municipio, mes, anio,
      semanas: C.delMes(_covidCapturasCache, mes, anio).slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))).map((c) => ({
        fecha: String(c.fecha).slice(0, 10), nuevo: false, anio_campana: c.anio_campana, municipio: c.municipio, unidad: c.unidad, capturado_por: c.capturado_por,
        orig: copiaValoresCovid(c.valores), valores: copiaValoresCovid(c.valores)
      }))
    };
    // Revisores: si el mes no tiene ninguna semana, se muestran todas en blanco (sin esto la tabla salía sin columnas).
    // «auto» = solo se guarda la que reciba dosis.
    if (!esUnidadSesion() && !_edCov.semanas.length) {
      _edCov.semanas = viernesDelMes(mes, anio).map((fecha) => ({
        fecha, nuevo: true, auto: true, anio_campana: null, municipio: activa.municipio, unidad: activa.unidad, capturado_por: null,
        orig: copiaValoresCovid({}), valores: copiaValoresCovid({})
      }));
    }
    // Mes ya entregado a estadística (sis_config): el servidor no cambia la hoja SIS-06-P aunque se editen las semanas.
    try {
      const { data: cfg } = await estado.db.from('sis_config').select('clave, valor').eq('clave', 'sis_mes_entregado_hasta');
      const hasta = cfg && cfg[0] ? String(cfg[0].valor).slice(0, 7) : '';
      _edCov.entregado = !!hasta && anio + '-' + String(mes).padStart(2, '0') <= hasta;
    } catch (_) { _edCov.entregado = false; }
    await edCargarContexto(_edCov, 'cov');
    abrirDetalleSIS({
      titulo: (esUnidadSesion() ? 'Semanas de COVID-19 · ' : 'Corregir COVID-19 · ') + mesNombre(mes) + ' ' + anio,
      subtitulo: (activa.unidad || activa.clues) + ' · solo semanas de ' + mesNombre(mes) + ' · Moderna y Pfizer por separado' + (esUnidadSesion() ? '' : ' · se sincroniza con el panel de la unidad'),
      cuerpo: editorCovidHtml(),
      amplio: true,
      acciones: [{ texto: 'Guardar cambios', icono: 'save', clase: 'btn-primario', onClick: guardarEditorCovid }]
    });
  }

  async function guardarEditorCovid() {
    if (!_edCov) return;
    const C = window.CovidCaptura;
    const difiere = (w) => C.MARCAS.some((m) => C.RUBROS_MARCA[m].some((r) => (Number(w.valores[m][r]) || 0) !== (Number(w.orig[m][r]) || 0)));
    const cambios = _edCov.semanas.filter((w) => (w.nuevo && !w.auto) || difiere(w));
    if (!cambios.length) { toast('No hay cambios que guardar.', 'ok'); return; }
    const nombre = nombreCompletoDePerfil(estado.perfil) || String(estado.perfil.usuario || '');
    mostrarCargando('Guardando COVID-19...');
    try {
      let campanas = null;
      for (const w of cambios) {
        let anioCampana = w.anio_campana;
        if (w.nuevo) {
          const hermana = _covidCapturasCache.concat(_influenzaCapturasCache).find((c) => c.anio_campana);
          if (!campanas) {
            const { data, error } = await estado.db.from('campanas').select('nombre, fecha_inicio, fecha_fin');
            if (error) throw error;
            campanas = (data || []).filter((c) => c.nombre && c.nombre.indexOf('Campaña Influenza') === 0);
          }
          const camp = campanas.find((c) => w.fecha >= String(c.fecha_inicio).slice(0, 10) && w.fecha <= String(c.fecha_fin).slice(0, 10));
          if (!camp && !hermana) throw new Error('La semana del ' + rangoSemanaTexto(w.fecha, cambios.map((x) => x.fecha)) + ' queda fuera de una campaña: no se puede agregar.');
          anioCampana = camp ? camp.nombre : hermana.anio_campana;
        }
        const valores = C.limpiar(w.valores);
        const suma = C.totalDosis(valores);
        const { data: previo, error: errPrevio } = await estado.db.from('covid_capturas')
          .select('historial_ediciones, valores').eq('clues', _edCov.clues).eq('fecha', w.fecha).maybeSingle();
        if (errPrevio) throw errPrevio;
        let hist = [];
        if (previo && previo.historial_ediciones) {
          hist = typeof previo.historial_ediciones === 'string' ? JSON.parse(previo.historial_ediciones) : previo.historial_ediciones;
        }
        hist.push({ fecha_edicion: new Date().toISOString(), editado_por: estado.perfil.rol, usuario: nombre, valores_anteriores: previo ? previo.valores : null });
        const record = {
          clues: _edCov.clues, unidad: w.unidad || _edCov.unidad, municipio: w.municipio || _edCov.municipio,
          fecha: w.fecha, anio_campana: anioCampana, valores,
          capturado_por: String(w.capturado_por || nombre).toUpperCase(), editado_por: estado.perfil.rol,
          historial_ediciones: hist, sin_movimiento: suma === 0, updated_at: new Date().toISOString()
        };
        const { error } = await estado.db.from('covid_capturas').upsert(record, { onConflict: 'clues,fecha' });
        if (error) throw error;
      }
      await recargarCovidCache(_edCov.clues);
      const clues = _edCov.clues; const mes = _edCov.mes; const anio = _edCov.anio;
      _edCov = null;
      cerrarDetalleSIS();
      // El servidor recalcula los totales de COVID-19 de la hoja SIS-06-P enviada: se relee y se repinta (salvo que
      // haya cambios sin guardar en la hoja, que no se deben perder).
      try {
        const { data: caps } = await estado.db.from('sis06p_capturas').select('*').eq('clues', clues);
        if (caps) _sis06pCapturasCache = caps;
      } catch (_) { /* se queda con lo que había en pantalla */ }
      if (!_sinGuardar) render();
      renderInfluenza();
      renderCEH();
      refrescarConciliacion();
      toast(esUnidadSesion() ? '✅ COVID-19 guardado. Tu panel de COVID-19 ya lo muestra.' : '✅ COVID-19 corregido. La unidad verá los cambios para aceptarlos.', 'ok');
      document.dispatchEvent(new CustomEvent('sis06p:corregido', { detail: { clues, mes, anio, origen: 'covid' } }));
    } catch (err) {
      console.error('[SINBA-SIS] Error al guardar COVID-19:', err);
      if (esErrorDeRedSIS(err)) toast('Sin conexión: no se guardó. Lo que escribiste sigue en el editor; vuelve a tocar Guardar cuando regrese el internet.', 'error');
      else mostrarErrorEditor('No se guardó COVID-19: ' + (err.message || err));
    } finally {
      ocultarCargando();
    }
  }

  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!_edCov || !el || !el.classList || !el.classList.contains('ed-cov-in')) return;
    const w = _edCov.semanas.find((x) => x.fecha === el.dataset.f);
    if (!w || !w.valores[el.dataset.m]) return;
    const m = el.dataset.m; const r = el.dataset.r;
    w.valores[m][r] = Math.max(0, parseInt(el.value, 10) || 0);
    el.classList.toggle('cambio', (Number(w.valores[m][r]) || 0) !== (Number(w.orig[m][r]) || 0));
    edActualizar();
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target && ev.target.closest ? ev.target.closest('#edCovAgregar') : null;
    if (!b || !_edCov) return;
    const sel = document.getElementById('edCovNueva');
    if (!sel || !sel.value) return;
    const vacio = copiaValoresCovid({});
    _edCov.semanas.push({ fecha: sel.value, nuevo: true, anio_campana: null, municipio: _edCov.municipio, unidad: _edCov.unidad, capturado_por: null, orig: copiaValoresCovid({}), valores: vacio });
    _edCov.semanas.sort((a, c) => a.fecha.localeCompare(c.fecha));
    pintarEditorCovid();
  });

  // ---------------------------------------------------------------------------
  // Historial de meses: lista de todos los SIS de la unidad con su estatus. Es
  // SOLO consulta -- los meses enviados/validados no se pueden editar (el
  // servidor lo exige), aquí se ve, se exporta a Excel o se imprime.
  // ---------------------------------------------------------------------------
  function irAMes(mes, anio) {
    const selMes = document.getElementById('selMes');
    const selAnio = document.getElementById('selAnio');
    if (!Array.from(selAnio.options).some((o) => Number(o.value) === anio)) {
      const o = document.createElement('option');
      o.value = String(anio); o.textContent = String(anio);
      selAnio.appendChild(o);
    }
    selMes.value = String(mes);
    selAnio.value = String(anio);
    selMes.dispatchEvent(new Event('change', { bubbles: true }));
  }

  let _histCablead = false;
  async function abrirHistorial() {
    const activa = datosUnidadActiva();
    if (!activa) { toast('Selecciona una unidad (CLUES) específica.', 'error'); return; }
    let filas = _sis06pCapturasCache.slice();
    try {
      const { data, error } = await estado.db.from('sis06p_capturas')
        .select('id, mes, anio, estado, enviado_en, enviado_por, validado_en, validado_por, excepcion_conciliacion')
        .eq('clues', activa.clues).order('anio', { ascending: false }).order('mes', { ascending: false });
      if (!error && data) filas = data;
    } catch (e) { /* se usa lo que ya hay en pantalla */ }
    filas.sort((a, b) => (b.anio - a.anio) || (b.mes - a.mes));
    const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
    const etiqueta = { BORRADOR: 'Borrador', ENVIADO: 'Enviado', VALIDADO: 'Validado' };
    const cuerpo = filas.length
      ? `<div style="overflow-x:auto;"><table class="detalle-tabla">
          <thead><tr><th>Mes</th><th>Estatus</th><th>Enviado</th><th>Validado</th><th></th></tr></thead>
          <tbody>${filas.map((f) => `<tr>
            <td style="font-weight:700;">${mesNombre(f.mes)} ${f.anio}</td>
            <td><span class="estado-badge estado-${f.estado}">${etiqueta[f.estado] || f.estado}</span></td>
            <td>${fecha(f.enviado_en)}</td>
            <td>${f.estado === 'VALIDADO' ? fecha(f.validado_en) + (f.validado_por ? '<br><span style="color:var(--muted); font-size:11px;">' + _esc(f.validado_por) + '</span>' : '') : '—'}</td>
            <td style="text-align:right;"><div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" class="btn-mini btn-secundario" data-hist-ver="${f.mes}|${f.anio}"><span class="material-symbols-rounded">visibility</span> Ver</button>
              ${sisLiberada(f) ? `<button type="button" class="btn-mini btn-secundario" data-hist-excel="${f.mes}|${f.anio}"><span class="material-symbols-rounded">download</span> Excel</button>` : ''}
            </div></td></tr>`).join('')}</tbody></table></div>`
      : '<p style="color:var(--muted); font-size:13px;">Todavía no hay meses guardados para esta unidad.</p>';
    abrirDetalleSIS({
      titulo: 'Historial de SIS',
      subtitulo: (activa.unidad || activa.clues) + ' · solo consulta: los meses enviados ya no se pueden editar',
      cuerpo: '<p style="font-size:12px; color:var(--muted); line-height:1.5; margin:0 0 12px;"><b>Solo consulta:</b> los meses enviados o validados no se pueden editar desde la unidad.</p>' + cuerpo + '<p style="font-size:11.5px; color:var(--muted); line-height:1.5; margin:12px 0 0;">«Ver» abre ese mes en las hojas del SINBA-SIS. Para imprimir, ábrelo y usa «Imprimir» (solo meses validados).</p>'
    });
    if (!_histCablead) {
      _histCablead = true;
      document.getElementById('detalleSISCuerpo').addEventListener('click', async (ev) => {
        const ver = ev.target.closest('[data-hist-ver]');
        const xls = ev.target.closest('[data-hist-excel]');
        const b = ver || xls;
        if (!b) return;
        const [m, a] = (b.dataset.histVer || b.dataset.histExcel).split('|').map(Number);
        cerrarDetalleSIS();
        irAMes(m, a);
        const btnSis = document.getElementById('btnSeccionSIS06P');
        if (ver && btnSis && !btnSis.classList.contains('activo')) btnSis.click();
        if (xls) await exportarSISOficialCompleto();
      });
    }
  }

  // Guarda lo pendiente del paloteo SIS-06-P y abre el panel de Influenza
  // (Meta-Logro): es ahí donde se captura y se valida contra la meta, así que
  // no hay dos lugares para editar lo mismo. index.html abre directo en esa
  // pestaña con ?captura=INFLUENZA.
  // Igual que Influenza: guarda lo pendiente del paloteo y abre la captura semanal, ahora con COVID-19 elegido.
  // Marca que se llegó desde el SIS para que allá aparezca «Volver a mi SINBA-SIS» (solo en ese caso).
  async function irAReportesCovid() {
    if (!esUnidadSesion()) return;
    await abrirEditorCovid();
  }

  // Unidad y revisores editan las semanas del mes aquí mismo (sin salir del SIS). Se escribe en influenza_capturas, la
  // misma tabla del panel de Influenza, así que ambos lados quedan sincronizados.
  async function irAMetaLogroInfluenza() {
    if (!esRolRevisor() && !esUnidadSesion()) return;
    await abrirEditorInfluenza();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const btnHist = document.getElementById('btnHistorialSIS');
    if (btnHist) btnHist.addEventListener('click', abrirHistorial);
    const btnMeta = document.getElementById('btnEditarEnMetaLogro');
    const ovDetalle = document.getElementById('detalleSISOverlay');
    if (ovDetalle) ovDetalle.addEventListener('click', (ev) => { if (ev.target === ovDetalle) cerrarDetalleSIS(); });
    const btnCerrarDetalle = document.getElementById('detalleSISCerrar');
    if (btnCerrarDetalle) btnCerrarDetalle.addEventListener('click', cerrarDetalleSIS);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarDetalleSIS(); });
    if (btnMeta) btnMeta.addEventListener('click', irAMetaLogroInfluenza);
    const btnCov = document.getElementById('btnEditarCovid');
    if (btnCov) btnCov.addEventListener('click', abrirEditorCovid);
    const btnGuardar = document.getElementById('btnGuardarSIS06P');
    if (btnGuardar) btnGuardar.addEventListener('click', save);
    const btnEnviar = document.getElementById('btnEnviarSIS06P');
    if (btnEnviar) btnEnviar.addEventListener('click', enviarParaValidacion);
    const btnProg = document.getElementById('btnProgramarSIS06P');
    if (btnProg) btnProg.addEventListener('click', programarEnvio);
    const btnCancProg = document.getElementById('btnCancelarProgSIS06P');
    if (btnCancProg) btnCancProg.addEventListener('click', cancelarProgramacion);
    const btnValidar = document.getElementById('btnMarcarValidado');
    if (btnValidar) btnValidar.addEventListener('click', marcarValidado);
    const btnAceptarTodos = document.getElementById('btnAceptarTodosCambios');
    if (btnAceptarTodos) btnAceptarTodos.addEventListener('click', aceptarTodosCambios);
    const btnCSV = document.getElementById('btnDescargarCSVUnidad');
    if (btnCSV) btnCSV.addEventListener('click', downloadCSV);
    const btnExcel = document.getElementById('btnExportarSISCompleto');
    if (btnExcel) btnExcel.addEventListener('click', exportarSISOficialCompleto);
  });

  // INFLUENZA_SIS_MAPPING se expone para que sis06p_dashboard_module.js (el
  // export oficial por municipio, ver renderExportOficial/exportarCSVOficialMunicipio)
  // pueda reutilizar la misma fuente de verdad en vez de duplicarla una
  // tercera vez -- ya se duplicó una vez desde influenza_module.js (Fase 3c)
  // porque biovac.html no carga ese archivo; no hace falta duplicarla otra
  // vez dentro del propio biovac.html, donde ambos módulos sí conviven.
  window.SIS06PComodin = { PARES: AJUSTES_DEF, num2: _num2, diagnosticoPar };
  window.SIS06PBiovac = {
    init, render, save, hayCambiosSinGuardar: () => _sinGuardar, fueraDeVentana: () => fueraDeVentanaDeCaptura(capturaDelMesActual()), renderCSVPreview, exportarSISOficialCompleto, exportarZipMunicipio, configurarImpresionOficial, INFLUENZA_SIS_MAPPING,
    abrirHistorial, abrirEditorInfluenza, abrirEditorCovid, covidMovimiento,
    renderCEH, renderInfluenza, aplicarResponsable, guardarResponsable, marcarResponsableManual, refrescarConciliacion, actualizarDock, guardarComodin
  };
})();
