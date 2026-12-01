/**
 * red_frio_campos.js — Definición del "Diagnóstico de la red de frío" (formato oficial CeNSIA
 * "Entidad_Dx Red de Frío", versión mes-2026).
 *
 * Es la única fuente de verdad de los campos: la usan el panel de captura (red_frio.js), la
 * exportación a Excel (red_frio_export.js), el script que precarga lo capturado en junio y las pruebas.
 * Módulo puro (sin DOM ni red): funciona en el navegador (window.RedFrioCampos) y en Node.
 *
 * Alcance acordado: refrigeradores, congeladores, vehículos refrigerados, termos y termómetros y
 * dataloggers. NO se capturan cámaras frías ni ultracongeladores (la entidad no tiene).
 *
 * Los datos de cada equipo viven en public.red_frio_equipos.datos (jsonb) con las claves `k` de abajo.
 * Los datos de identidad del establecimiento (entidad, municipio, institución, jurisdicción, nombre,
 * CLUES) NO se capturan: salen de la unidad (tabla `unidades`) y se anteponen al exportar (claves "_…").
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RedFrioCampos = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  const ENTIDAD = 'QUERETARO';
  const JURISDICCION = 'JURISDICCION SANITARIA 1';
  const INSTITUCION = 'SSA';

  // ── Catálogos (hoja "Variables" del formato oficial) ───────────────────────
  const SINO = ['SI', 'NO'];
  const ALARMAS = ['AMBAS', 'SOLO VISUAL', 'SOLO AUDITIVA', 'NINGUNA'];
  const ENERGIA = ['ELÉCTRICA', 'SOLAR', 'GAS', 'OTRA'];
  const REGULADOR = ['REGULADOR DE VOLTAJE', 'NO-BREAK (UPS)', 'NINGUNO'];
  const MARCAS = ['OJEDA', 'METALFRIO', 'NIETO', 'AIRHO', 'CRIOTEC', 'GEMETEC', 'FEHLMEX', 'SOBRINOX', 'REFRIMED', 'DELCA',
    'EPROHLAB', 'FRIOCIMA', 'STECA', 'VICTER', 'NORLAKE', 'B-MEDICAL SYSTEMS', 'DOMÉSTICO (NO NORMADO)', 'OTRO'];
  const CONDICIONES = [
    'BUENA, EL EQUIPO FUNCIONA ADECUADAMENTE ',
    'REGULAR, (FUNCIONA PERO PRESENTA FALLAS OCASIONALES)',
    'MALA. (FUNCIONA, SIN EMBARGO PRESENTA FALLAS MUY FRECUENTES A PESAR DE LOS MANTENIMIENTOS PREVENTIVOS Y/O CORRECTIVOS',
    'NO FUNCIONA, PRESENTA  FALLA QUE ES REPARABLE, SIN EMBARGO SE HAN PRESENTADO DIFICULTADES PARA REPARARLO'];
  const COND_ELEC = [
    'Buena (sin interrupciones frecuentes en el suministro eléctrico)',
    'Regular (con variaciones de voltaje frecuentes e interrupciones esporádicas del suministro eléctrico que duran menos de 48 horas)',
    'Mala (variaciones de voltaje frecuentes e interrupciones de suministro eléctrico más de 3 veces al mes o que duran más de 48 horas)'];
  const INSTITUCIONES = ['SSA', 'IMSS-BIENESTAR SERVICIOS DE SALUD', 'IMSS-BIENESTAR PROGRAMA', 'IMSS-ORDINARIO', 'ISSSTE', 'PEMEX',
    'SEMAR', 'SEDENA', 'OTRA'];
  const NIVELES = ['ESTATAL, DELEGACIONAL U HOMÓLOGO', 'JURISDICCIONAL, REGIONAL, DISTRITAL', 'NA', 'NACIONAL', 'OTRO'];

  // Texto corto de cada condición para chips/resúmenes.
  const condCorta = (v) => {
    const s = String(v || '').trim().toUpperCase();
    if (s.startsWith('BUENA')) return 'Buena';
    if (s.startsWith('REGULAR')) return 'Regular';
    if (s.startsWith('MALA')) return 'Mala';
    if (s.startsWith('NO FUNCIONA')) return 'No funciona';
    return '';
  };

  // ── Campos por tipo de equipo ──────────────────────────────────────────────
  // t: sino | sel | txt | num | int | fecha | area | calc.   sec: sección de la ficha.   opt: no cuenta para "completo".
  const F = (k, l, t, extra) => Object.assign({ k, l, t }, extra || {});
  const esOjedaRvbm500 = (d) => /OJEDA/i.test(String((d && d.marca) || '')) && /RVBM[\s-]*500/i.test(String((d && d.modelo) || ''));

  const REFRIGERADOR = [
    F('domicilio', 'Domicilio del establecimiento', 'txt', { sec: 'Ubicación', ancho: 2 }),
    F('funciona', '¿Funciona actualmente?', 'sino', { sec: 'Estado' }),
    F('cumple', '¿Cumple las características normativas vigentes?', 'sino', { sec: 'Estado' }),
    F('condiciones', 'Condiciones del equipo', 'sel', { sec: 'Estado', lista: CONDICIONES, ancho: 2 }),
    F('cond_elec', 'Condiciones de la instalación y suministro eléctrico', 'sel', { sec: 'Estado', lista: COND_ELEC, ancho: 2 }),
    F('compartido', 'Equipo compartido por todas las unidades de', 'sel', { sec: 'Identificación', lista: ['FAM', 'UMME'], opt: true }),
    F('fecha_adq', 'Fecha de adquisición', 'fecha', { sec: 'Identificación', opt: true, req: esOjedaRvbm500 }),
    F('fecha_desc', 'No se conoce la fecha', 'sino', { sec: 'Identificación', opt: true, oculto: true }),
    F('marca', 'Marca', 'sel', { sec: 'Identificación', lista: MARCAS }),
    F('modelo', 'Modelo', 'txt', { sec: 'Identificación' }),
    F('serie', 'No. de serie', 'txt', { sec: 'Identificación' }),
    F('pies3', 'Volumen total en pies cúbicos', 'num', { sec: 'Capacidad', opt: true }),
    F('vol_l', 'Volumen total en litros (alto × ancho × fondo en m × 1000)', 'num', { sec: 'Capacidad' }),
    F('cap_util', 'Capacidad útil en litros (volumen × 0.50)', 'calc', { sec: 'Capacidad', calc: (d) => capUtil(d.vol_l) }),
    F('congelador', '¿Cuenta con congelador?', 'sino', { sec: 'Capacidad' }),
    F('alimentacion', 'Tipo de alimentación', 'sel', { sec: 'Energía', lista: ENERGIA }),
    F('proteccion', 'Sistema de protección eléctrica', 'sel', { sec: 'Energía', lista: REGULADOR }),
    F('t_vastago', '¿Termómetro de vástago?', 'sino', { sec: 'Medición de temperatura' }),
    F('t_lineal', '¿Termómetro lineal?', 'sino', { sec: 'Medición de temperatura' }),
    F('t_digital', '¿Termómetro digital?', 'sino', { sec: 'Medición de temperatura' }),
    F('termografo', '¿Termo graficador funcional instalado?', 'sino', { sec: 'Medición de temperatura' }),
    F('datalogger', '¿Cuenta con data logger?', 'sino', { sec: 'Medición de temperatura' }),
    F('calibrados', '¿Instrumentos de medición calibrados?', 'sino', { sec: 'Medición de temperatura' }),
    F('alarma', 'Alarma visual y auditiva funcionales', 'sel', { sec: 'Medición de temperatura', lista: ALARMAS }),
    F('mantenimiento', '¿Mantenimientos vigentes (anexos del Manual de Vacunación)?', 'sino', { sec: 'Mantenimiento' }),
    F('comentarios', 'Comentarios', 'area', { sec: 'Mantenimiento', opt: true, ancho: 2 }),
  ];
  const REFRIGERADOR_COLS = ['_ent', '_mun', '_inst', '_jur', '_nombre', '_clues', 'domicilio', 'funciona', 'cumple', 'cond_elec', 'fecha_adq', 'marca',
    'modelo', 'serie', 'pies3', 'vol_l', 'cap_util', 'congelador', 'alimentacion', 'proteccion', 't_vastago', 't_lineal', 't_digital', 'termografo',
    'datalogger', 'calibrados', 'alarma', 'mantenimiento', 'condiciones', 'comentarios'];

  const CONGELADOR = [
    F('domicilio', 'Domicilio del establecimiento', 'txt', { sec: 'Ubicación', ancho: 2 }),
    F('funciona', '¿Funciona actualmente?', 'sino', { sec: 'Estado' }),
    F('almacena', '¿Almacena vacunas?', 'sino', { sec: 'Estado' }),
    F('condiciones', 'Condiciones del equipo', 'sel', { sec: 'Estado', lista: CONDICIONES, ancho: 2 }),
    F('cond_elec', 'Condiciones de la instalación eléctrica', 'sel', { sec: 'Estado', lista: COND_ELEC, ancho: 2 }),
    F('compartido', 'Equipo compartido por todas las unidades de', 'sel', { sec: 'Identificación', lista: ['FAM', 'UMME'], opt: true }),
    F('fecha_adq', 'Fecha de adquisición', 'fecha', { sec: 'Identificación', opt: true }),
    F('fecha_desc', 'No se conoce la fecha', 'sino', { sec: 'Identificación', opt: true, oculto: true }),
    F('marca', 'Marca', 'txt', { sec: 'Identificación' }),
    F('modelo', 'Modelo', 'txt', { sec: 'Identificación' }),
    F('serie', 'No. de serie', 'txt', { sec: 'Identificación' }),
    F('vol_l', 'Volumen total en litros (alto × ancho × fondo en m × 1000)', 'num', { sec: 'Capacidad' }),
    F('cap_util', 'Capacidad útil en litros (volumen × 0.50)', 'calc', { sec: 'Capacidad', calc: (d) => capUtil(d.vol_l) }),
    F('tmin', 'Temperatura mínima de operación (°C, según fabricante)', 'num', { sec: 'Capacidad' }),
    F('tmax', 'Temperatura máxima de operación (°C, según fabricante)', 'num', { sec: 'Capacidad' }),
    F('alimentacion', 'Tipo de alimentación', 'sel', { sec: 'Energía', lista: ENERGIA }),
    F('proteccion', 'Sistema de protección eléctrica', 'sel', { sec: 'Energía', lista: REGULADOR }),
    F('instrumentos', '¿Instrumentos de medición de temperatura interna?', 'sino', { sec: 'Medición de temperatura' }),
    F('calibrados', '¿Instrumentos calibrados?', 'sino', { sec: 'Medición de temperatura' }),
    F('alarma', 'Alarma visual y auditiva funcionales', 'sel', { sec: 'Medición de temperatura', lista: ALARMAS }),
    F('mantenimiento', '¿Mantenimientos vigentes (anexos del Manual de Vacunación)?', 'sino', { sec: 'Mantenimiento' }),
    F('comentarios', 'Comentarios', 'area', { sec: 'Mantenimiento', opt: true, ancho: 2 }),
  ];
  const CONGELADOR_COLS = ['_ent', '_mun', '_inst', '_jur', '_nombre', '_clues', 'domicilio', 'funciona', 'almacena', 'fecha_adq', 'marca', 'modelo', 'serie',
    'vol_l', 'cap_util', 'tmin', 'tmax', 'alimentacion', 'cond_elec', 'proteccion', 'instrumentos', 'calibrados', 'alarma', 'mantenimiento', 'condiciones',
    'comentarios'];

  const VEHICULO = [
    F('nivel', 'Nivel al que corresponde', 'sel', { sec: 'Ubicación', lista: NIVELES, ancho: 2 }),
    F('institucion', 'Institución a la que pertenece', 'sel', { sec: 'Ubicación', lista: INSTITUCIONES }),
    F('domicilio', 'Domicilio del establecimiento', 'txt', { sec: 'Ubicación', ancho: 2 }),
    F('funciona', '¿Funciona actualmente?', 'sino', { sec: 'Estado' }),
    F('condiciones', 'Condiciones del vehículo con caja refrigerante', 'sel', { sec: 'Estado', lista: CONDICIONES, ancho: 2 }),
    F('marca', 'Marca / fabricante', 'txt', { sec: 'Identificación' }),
    F('modelo', 'Modelo', 'txt', { sec: 'Identificación' }),
    F('cap_l', 'Capacidad total de la unidad refrigerante (litros)', 'num', { sec: 'Capacidad' }),
    F('congelacion', '¿Alcanza temperaturas de congelación (−20 °C o menor)?', 'sino', { sec: 'Capacidad' }),
    F('respaldo', '¿Sistema de respaldo de energía de emergencia?', 'sino', { sec: 'Energía' }),
    F('visualizador', '¿Visualizador de temperatura de la caja en la cabina?', 'sino', { sec: 'Medición de temperatura' }),
    F('instrumentos', '¿Instrumentos de medición de temperatura interna?', 'sino', { sec: 'Medición de temperatura' }),
    F('calibrados', '¿Instrumentos calibrados?', 'sino', { sec: 'Medición de temperatura' }),
    F('alarma', 'Alarma visual y auditiva funcional', 'sel', { sec: 'Medición de temperatura', lista: ALARMAS }),
    F('mantenimiento', '¿Mantenimientos vigentes (Manual de Vacunación)?', 'sino', { sec: 'Mantenimiento' }),
    F('comentarios', 'Comentarios', 'area', { sec: 'Mantenimiento', opt: true, ancho: 2 }),
  ];
  const VEHICULO_COLS = ['_ent', 'nivel', 'institucion', '_nombre', '_clues', 'domicilio', 'funciona', 'marca', 'modelo', 'cap_l', 'congelacion', 'respaldo',
    'visualizador', 'instrumentos', 'calibrados', 'alarma', 'mantenimiento', 'condiciones', 'comentarios'];

  const TERMOS = [
    F('domicilio', 'Domicilio del establecimiento', 'txt', { sec: 'Ubicación', ancho: 2 }),
    F('t9', 'Termos normados de ≈ 9 litros', 'int', { sec: 'Termos', par: 't9_mal' }),
    F('t9_mal', '…de ellos, en mal estado', 'int', { sec: 'Termos', mal: 't9' }),
    F('t45', 'Termos normados de 45 litros', 'int', { sec: 'Termos', par: 't45_mal' }),
    F('t45_mal', '…de ellos, en mal estado', 'int', { sec: 'Termos', mal: 't45' }),
    F('t90', 'Termos normados de 90 o más litros', 'int', { sec: 'Termos', par: 't90_mal' }),
    F('t90_mal', '…de ellos, en mal estado', 'int', { sec: 'Termos', mal: 't90' }),
    F('t_vastago', 'Termómetros de vástago', 'int', { sec: 'Termómetros' }),
    F('t_laser', 'Termómetros láser', 'int', { sec: 'Termómetros' }),
    F('t_lineal', 'Termómetros lineales (mercurio o alcohol)', 'int', { sec: 'Termómetros' }),
    F('comentarios', 'Comentarios', 'area', { sec: 'Comentarios', opt: true, ancho: 2 }),
  ];
  const TERMOS_COLS = ['_ent', '_mun', '_inst', '_jur', '_nombre', '_clues', 'domicilio', 't9', 't9_mal', 't45', 't45_mal', 't90', 't90_mal', 't_vastago',
    't_laser', 't_lineal', 'comentarios'];

  const DATALOGGER = [
    F('domicilio', 'Domicilio del establecimiento', 'txt', { sec: 'Ubicación', ancho: 2 }),
    F('marca_modelo', 'Marca y modelo', 'txt', { sec: 'Identificación' }),
    F('serie', 'No. de serie', 'txt', { sec: 'Identificación' }),
    F('funciona', '¿Funciona actualmente?', 'sino', { sec: 'Estado' }),
    F('calibracion', '¿Cuenta con calibración vigente?', 'sino', { sec: 'Estado' }),
    F('comentarios', 'Comentarios', 'area', { sec: 'Estado', opt: true, ancho: 2 }),
  ];
  const DATALOGGER_COLS = ['_ent', '_mun', '_jur', '_nombre', '_clues', 'domicilio', 'marca_modelo', 'serie', 'funciona', 'calibracion', 'comentarios'];

  // `multiple`: una unidad puede tener varios equipos (uno por fila). Termos: una sola ficha por unidad.
  const TIPOS = {
    REFRIGERADOR: { clave: 'REFRIGERADOR', label: 'Refrigeradores', singular: 'Refrigerador', icono: 'kitchen', hoja: '4.REFRIGERADORES', campos: REFRIGERADOR, cols: REFRIGERADOR_COLS, multiple: true,
      titulo: (d) => [d.marca, d.modelo].filter(Boolean).join(' ') || 'Refrigerador sin datos' },
    CONGELADOR: { clave: 'CONGELADOR', label: 'Congeladores', singular: 'Congelador', icono: 'ac_unit', hoja: '5. CONGELADORES', campos: CONGELADOR, cols: CONGELADOR_COLS, multiple: true,
      titulo: (d) => [d.marca, d.modelo].filter(Boolean).join(' ') || 'Congelador sin datos' },
    VEHICULO: { clave: 'VEHICULO', label: 'Vehículos refrigerados', singular: 'Vehículo', icono: 'local_shipping', hoja: '6. VEHÍCULOS REFRIGERANTES', campos: VEHICULO, cols: VEHICULO_COLS, multiple: true,
      titulo: (d) => [d.marca, d.modelo].filter(Boolean).join(' ') || 'Vehículo sin datos' },
    TERMOS: { clave: 'TERMOS', label: 'Termos y termómetros', singular: 'Termos y termómetros', icono: 'thermometer', hoja: '7.TERMOS Y OTROS', campos: TERMOS, cols: TERMOS_COLS, multiple: false,
      titulo: () => 'Termos y termómetros de la unidad' },
    DATALOGGER: { clave: 'DATALOGGER', label: 'Dataloggers', singular: 'Datalogger', icono: 'monitoring', hoja: '8.DATALOGGERS', campos: DATALOGGER, cols: DATALOGGER_COLS, multiple: true,
      titulo: (d) => d.marca_modelo || 'Datalogger sin datos' },
  };
  const ORDEN_TIPOS = ['REFRIGERADOR', 'CONGELADOR', 'VEHICULO', 'TERMOS', 'DATALOGGER'];

  // ── Utilidades puras ───────────────────────────────────────────────────────
  function capUtil(vol) {
    const n = toNum(vol);
    return n == null ? null : Math.round(n * 0.5 * 100) / 100;
  }
  function toNum(v) {
    if (v == null || v === '') return null;
    const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.').trim());
    return Number.isFinite(n) ? n : null;
  }
  const lleno = (v) => v != null && String(v).trim() !== '';

  // Primera coincidencia de una lista cerrada (sin acentos ni mayúsculas ni espacios sobrantes); si no hay, el texto limpio.
  const sinAcentos = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  function aLista(valor, lista) {
    if (!lleno(valor)) return '';
    const n = sinAcentos(valor);
    const exacta = lista.find((x) => sinAcentos(x) === n);
    if (exacta) return exacta;
    const pref = lista.find((x) => sinAcentos(x).split(/[ ,.(]/)[0] === n.split(/[ ,.(]/)[0] && /^(BUENA|REGULAR|MALA|NO FUNCIONA)/.test(n));
    return pref || String(valor).trim();
  }
  function aSiNo(v) {
    const n = sinAcentos(v);
    if (n === 'SI' || n === 'S' || n === '1' || n === 'TRUE') return 'SI';
    if (n === 'NO' || n === 'N' || n === '0' || n === 'FALSE') return 'NO';
    return '';
  }
  function aFechaISO(v) {
    if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);
    const s = String(v == null ? '' : v).trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const d = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (d) return `${d[3]}-${String(d[2]).padStart(2, '0')}-${String(d[1]).padStart(2, '0')}`;
    return '';
  }

  // Limpia/normaliza los datos de un equipo según su tipo (quita claves ajenas, deja listas canónicas, números reales).
  function normalizar(tipo, datos) {
    const def = TIPOS[tipo];
    const d = datos || {};
    const out = {};
    for (const c of def.campos) {
      if (c.t === 'calc') continue;
      const v = d[c.k];
      if (c.t === 'sino') { const x = aSiNo(v); if (x) out[c.k] = x; }
      else if (c.t === 'sel') { const x = aLista(v, c.lista); if (x) out[c.k] = x; }
      else if (c.t === 'num') { const x = toNum(v); if (x != null) out[c.k] = x; }
      else if (c.t === 'int') { const x = toNum(v); if (x != null && x >= 0) out[c.k] = Math.round(x); }
      else if (c.t === 'fecha') { const x = aFechaISO(v); if (x) out[c.k] = x; }
      else if (lleno(v)) out[c.k] = String(v).replace(/\s+/g, ' ').trim();
    }
    return out;
  }

  // Valores iniciales de un equipo nuevo.
  function nuevo(tipo, unidad) {
    const d = {};
    if (tipo === 'VEHICULO') { d.institucion = INSTITUCION; }
    if (unidad && unidad.domicilio) d.domicilio = unidad.domicilio;
    return d;
  }

  // Errores de consistencia (bloquean guardar) y avisos (no bloquean).
  function validar(tipo, datos) {
    const def = TIPOS[tipo];
    const d = normalizar(tipo, datos);
    const errores = [];
    const avisos = [];
    for (const c of def.campos) {
      if (c.mal && d[c.mal] != null && d[c.k] != null && d[c.k] > d[c.mal]) errores.push(`${c.l}: no puede ser mayor que el total de termos.`);
      if (c.mal && d[c.k] != null && d[c.mal] == null) errores.push(`${c.l}: indica primero cuántos termos hay.`);
    }
    if (tipo === 'CONGELADOR' && d.tmin != null && d.tmax != null && d.tmin > d.tmax) errores.push('La temperatura mínima no puede ser mayor que la máxima.');
    if (d.vol_l != null && d.vol_l <= 0) errores.push('El volumen debe ser mayor que cero.');
    if (d.fecha_adq && d.fecha_adq > new Date().toISOString().slice(0, 10)) avisos.push('La fecha de adquisición está en el futuro.');
    if (d.fecha_adq && d.fecha_adq < '1990-01-01') avisos.push('La fecha de adquisición parece incorrecta.');
    if (d.funciona === 'NO' && d.condiciones && /^BUENA/i.test(d.condiciones)) avisos.push('Dice que no funciona pero sus condiciones son "Buena".');
    if (d.calibrados === 'SI' && d.instrumentos === 'NO') avisos.push('Dice que los instrumentos están calibrados pero que no cuenta con instrumentos.');
    return { errores, avisos, datos: d };
  }

  // Avance de captura de un equipo: { total, llenos, faltan:[etiquetas] }. Opcionales y calculados no cuentan.
  function avance(tipo, datos) {
    const def = TIPOS[tipo];
    const d = datos || {};
    const req = def.campos.filter((c) => c.t !== 'calc' && (c.req ? c.req(d) : !c.opt));
    const vacio = (c) => !lleno(d[c.k]) && !(c.k === 'fecha_adq' && d.fecha_desc === 'SI');
    const faltan = req.filter(vacio).map((c) => c.l);
    return { total: req.length, llenos: req.length - faltan.length, faltan };
  }

  // Resumen de una unidad: por tipo, cuántos equipos y qué tan completa va su captura.
  function resumenUnidad(filas) {
    const r = { equipos: 0, total: 0, llenos: 0, porTipo: {}, malos: 0, sinCalibrar: 0 };
    for (const t of ORDEN_TIPOS) r.porTipo[t] = { n: 0, total: 0, llenos: 0 };
    for (const f of filas || []) {
      const p = r.porTipo[f.tipo];
      if (!p) continue;
      const a = avance(f.tipo, f.datos);
      p.n += 1; p.total += a.total; p.llenos += a.llenos;
      r.equipos += 1; r.total += a.total; r.llenos += a.llenos;
      if (f.tipo !== 'TERMOS' && f.tipo !== 'DATALOGGER') {
        if (f.datos && f.datos.funciona === 'NO') r.malos += 1;
        if (f.datos && f.datos.calibrados === 'NO') r.sinCalibrar += 1;
      }
    }
    r.pct = r.total ? Math.round((r.llenos / r.total) * 100) : 0;
    return r;
  }

  // Valores de una fila para exportar, en el orden de columnas del formato oficial.
  function filaExport(tipo, datos, unidad) {
    const def = TIPOS[tipo];
    const d = datos || {};
    const u = unidad || {};
    return def.cols.map((k) => {
      switch (k) {
        case '_ent': return ENTIDAD;
        case '_mun': return u.municipio || '';
        case '_inst': return u.institucion || INSTITUCION;
        case '_jur': return u.jurisdiccion || JURISDICCION;
        case '_nombre': return u.nombre || '';
        case '_clues': return u.clues || '';
        default: {
          const c = def.campos.find((x) => x.k === k);
          if (c && c.t === 'calc') return c.calc(d);
          if (k === 'fecha_adq' && !d.fecha_adq && d.fecha_desc === 'SI') return 'DESCONOCIDA';
          if (k === 'comentarios' && d.compartido) return [d.comentarios, `Equipo compartido por todas las ${d.compartido}`].filter(Boolean).join(' · ');
          const v = d[k];
          if (v == null || v === '') return null;
          if (c && c.t === 'fecha') { const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : v; }
          return v;
        }
      }
    });
  }

  return {
    ENTIDAD, JURISDICCION, INSTITUCION, TIPOS, ORDEN_TIPOS,
    LISTAS: { SINO, ALARMAS, ENERGIA, REGULADOR, MARCAS, CONDICIONES, COND_ELEC, INSTITUCIONES, NIVELES },
    esOjedaRvbm500, condCorta, capUtil, toNum, aLista, aSiNo, aFechaISO, normalizar, nuevo, validar, avance, resumenUnidad, filaExport,
  };
});
