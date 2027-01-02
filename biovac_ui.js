// ============================================================================
// BioVac — UI de captura mensual
//
// Cliente Supabase propio (mismo proyecto/anon key que ya es público en
// main.js), pero al estar en el mismo origen que la página real, si el
// usuario ya inició sesión ahí, supabase-js recupera esa MISMA sesión
// persistida en localStorage automáticamente -- por eso basta con
// intentar cargar la sesión al arrancar (cargarSesionReal) para saber
// quién es el capturista real, sin pedirle que teclee su nombre. Si no
// hay sesión (uso standalone/pruebas), se cae al campo de texto libre.
// ============================================================================

const SUPABASE_URL = "https://utclfqjietlxzlorxhrs.supabase.co";
const SUPABASE_KEY = "sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH";

const MESES = [
  { v: 1, l: 'Enero' }, { v: 2, l: 'Febrero' }, { v: 3, l: 'Marzo' }, { v: 4, l: 'Abril' },
  { v: 5, l: 'Mayo' }, { v: 6, l: 'Junio' }, { v: 7, l: 'Julio' }, { v: 8, l: 'Agosto' },
  { v: 9, l: 'Septiembre' }, { v: 10, l: 'Octubre' }, { v: 11, l: 'Noviembre' }, { v: 12, l: 'Diciembre' }
];
const MESES_ABREV3 = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

// Mes que corresponde reportar hoy: el mes anterior al actual (el que acaba de cerrar).
function periodoQueSeReporta(hoy) {
  const d = hoy || new Date();
  const m = d.getMonth();          // 0-11: ya es el mes anterior en base 1
  return m === 0 ? { anio: d.getFullYear() - 1, mes: 12 } : { anio: d.getFullYear(), mes: m };
}

// Mes con el que abre la pantalla. Municipal, Jurisdicción y Admin siguen en el mes que se reporta (el anterior: aún
// validan y revisan lo recién cerrado). La UNIDAD, pasada la ventana de envío del mes anterior (los primeros 7 días),
// abre el mes en curso, que es el que prellena; así ya no se le abre un mes que no puede capturar.
function periodoActivo(hoy) {
  const d = hoy || new Date();
  const rol = (typeof estado !== 'undefined' && estado && estado.perfil) ? estado.perfil.rol : null;
  if (rol === 'UNIDAD' && d.getDate() > 7) return { anio: d.getFullYear(), mes: d.getMonth() + 1 };
  return periodoQueSeReporta(d);
}

// Etiqueta junto al selector: deja claro si lo elegido es el mes que se reporta, el mes en curso o uno histórico.
function actualizarChipPeriodo() {
  const chip = document.getElementById('chipPeriodo');
  const selMes = document.getElementById('selMes');
  const selAnio = document.getElementById('selAnio');
  if (!chip || !selMes || !selAnio) return;
  const mes = Number(selMes.value);
  const anio = Number(selAnio.value);
  if (!mes || !anio) { chip.textContent = ''; return; }
  const rep = periodoActivo();
  const hoy = new Date();
  const idx = anio * 12 + mes;
  const idxRep = rep.anio * 12 + rep.mes;
  const idxHoy = hoy.getFullYear() * 12 + hoy.getMonth() + 1;
  const etiqueta = `${MESES_ABREV3[mes - 1]}-${String(anio).slice(2)}`;
  let clase = '';
  let texto;
  if (idx === idxRep) { clase = 'reporta'; texto = `${etiqueta} · mes que se reporta`; }
  else if (idx === idxHoy) { clase = 'curso'; texto = `${etiqueta} · mes en curso (aún no se reporta)`; }
  else if (idx > idxHoy) { clase = 'futuro'; texto = `${etiqueta} · mes futuro`; }
  else texto = `${etiqueta} · mes anterior (consulta / corrección)`;
  chip.className = `periodo-chip ${clase}`.trim();
  chip.textContent = texto;
}


// Mismos colores oficiales por biológico que ya usa el resto de SIREVAQ
// (window.BIOLOGICO_COLORS / getBiologicoColor en main.js) -- aquí mapeados
// por `clave` del catálogo de BioVac, que es la llave estable (nombre_excel
// trae saltos de línea / signos que no calzan con el matching por texto).
const CLAVE_COLORES = {
  BCG: '#3A86B7', HEPB: '#C43D3D', HEXAVALENTE: '#9ACD32', DPT: '#E9C46A',
  ROTAVIRUS: '#264653', NEUMO_13V: '#3D405B', NEUMO_20V: '#3D405B', NEUMO_23V: '#3D405B',
  HEPA: '#4b5563', SRP: '#B23A48', ANTIINFLUENZA: '#C26750', SR: '#7B5EA7',
  VPH: '#2A9D8F', TD: '#5C5C5C', TDPA: '#E76F51', COVID_MODERNA: '#4A4A4A',
  COVID_PFIZER: '#4A4A4A', VARICELA: '#059669', VSR: '#A66B50'
};
function colorDeBiologico(clave) { return CLAVE_COLORES[clave] || '#0f172a'; }
function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}` : '15, 23, 42';
}

// Catálogo central de lotes (tabla "lotes", ya existente en el resto de
// SIREVAQ -- panel "Carga de lotes por municipio") -- desde la fase de
// integración con ARF/Canje, es la ÚNICA fuente de números de lote dentro de
// BioVac: el número de lote se selecciona de una lista desplegable en vez de
// teclearse a mano, así que ya no hace falta ningún mecanismo de detección
// de errores de dedo (el que había aquí antes comparaba contra el propio
// histórico de BioVac vía Levenshtein y generaba falsos positivos entre
// lotes genuinamente distintos que solo comparten un par de caracteres).
// Solo los lotes con tipo NORMAL se ofrecen para resolver un canje (el lote
// nuevo recibido siempre entra como existencia normal); los de tipo ARF o
// CANJE se ofrecen al agregar un lote nuevo cuyo Estatus sea ese mismo.
const CLAVE_A_EXISTENCIA_BIOLOGICO = {
  BCG: ['BCG'], DPT: ['DPT'], HEPA: ['HEPATITIS A'], HEPB: ['HEPATITIS B'],
  HEXAVALENTE: ['HEXAVALENTE'], ANTIINFLUENZA: ['INFLUENZA'],
  NEUMO_13V: ['NEUMOCOCICA 13', 'NEUMOCÓCICA 13'], NEUMO_20V: ['NEUMOCOCICA 20', 'NEUMOCÓCICA 20'],
  ROTAVIRUS: ['ROTAVIRUS'], SR: ['SR'], SRP: ['SRP'], TD: ['TD'], TDPA: ['TDPA'],
  VARICELA: ['VARICELA'], VPH: ['VPH'], VSR: ['VSR']
};

// El catálogo central nombra a los municipios distinto de como los nombra
// BioVac (con/sin acentos, con/sin "EL ") -- mapeo explícito en vez de
// normalización difusa, porque son pocos destinos y así uno nuevo mal
// escrito en cualquiera de los dos lados falla visiblemente (lista vacía)
// en vez de emparejar con el equivocado. HENM y NHG son hospitales, no
// municipios, pero comparten la misma matriz central de lotes (ver
// biovac_agrega_unidades_hospitales.sql) con su propio nombre literal.
const MUNICIPIO_BIOVAC_A_LOTES = {
  QUERETARO: 'QUERÉTARO', CORREGIDORA: 'CORREGIDORA', MARQUES: 'EL MARQUÉS', HUIMILPAN: 'HUIMILPAN',
  HENM: 'HENM', NHG: 'NHG'
};

// perfiles.usuario guarda un nombre corto de login (ej. "CARLOS_BECERRA"),
// no el nombre completo real -- este mapa es solo de despliegue dentro de
// BioVac (no toca la tabla perfiles, compartida con el resto de SIREVAQ),
// para que "responsable de elaboración" muestre el nombre completo.
const PERFIL_ID_A_NOMBRE_COMPLETO = {
  '2db73d2e-4bee-4974-a249-8b827c848922': 'Carlos Becerra Dorantes',
  '68697e4e-4bc3-4c05-b4b6-03fc70a92f01': 'Ana María Ramírez Munguía',
  '948499f8-108a-46b7-b393-d08af025e2f7': 'Stefanía González Rangel',
  '628ba817-95a2-4c88-aaf2-ae6fb1bf2c96': 'Alma Hernández Esquivel',
  '74c6fa10-b106-4209-af61-9d18f7e37f12': 'Ana Julia Mendoza Hernández'
};
function nombreCompletoDePerfil(perfil) {
  return (perfil && PERFIL_ID_A_NOMBRE_COMPLETO[perfil.id]) || (perfil ? perfil.usuario : null);
}

// Las cuentas de las unidades nacieron con el CLUES como usuario (QTSSA012561_UMME_AMBULANCIA_1): sirve para entrar y para la
// auditoría, pero NO es el nombre de quien elabora el SINBA-SIS. Detecta ese formato técnico para no ofrecerlo como "responsable".
function esNombreTecnico(n) {
  const t = String(n == null ? '' : n).trim();
  return Boolean(t) && (/^[A-Za-z]{3,6}\d{4,}(?:[_\s-]|$)/.test(t) || (/^[A-Z0-9_]+$/.test(t) && t.indexOf('_') >= 0));
}
// Nombre de persona sugerido para el responsable ('' si lo único que hay es el usuario técnico).
function nombrePersonaDe(perfil) {
  const n = nombreCompletoDePerfil(perfil);
  return esNombreTecnico(n) ? '' : (n || '');
}

// Valor especial de "Municipio" (no es un id real de biovac_unidades) que
// arma el renglón jurisdiccional: la SUMA de todas las unidades, lote por
// lote y Estatus por Estatus, con la misma tabla de captura de siempre en
// modo solo lectura -- ver cargarMovimientoJurisdiccional(). Solo se ofrece
// a JURISDICCIONAL/ADMIN, que son quienes ya pueden ver todas las unidades.
const UNIDAD_JURISDICCION = '__JURISDICCION__';

const estado = {
  db: null,
  perfil: null,
  bloques: [],
  biologicos: [],
  unidades: [],
  movimiento: null,
  renglones: [],
  correccionBatchId: null,
  // true cuando quien reabrió la corrección actual NO es la propia unidad
  // municipal (JURISDICCIONAL/ADMIN entrando directo a Movimiento de
  // Biológico, en vez de hacerlo desde el drill-down de Concentrado
  // Biológico) -- en ese caso cada campo editado se audita igual que en el
  // drill-down (biovac_guardar_campo_correccion_jurisdiccional), para que
  // el municipio reciba la misma alerta sin importar por cuál pantalla se
  // hizo la corrección.
  correccionEsJurisdiccional: false,
  catalogoLotesCentral: {},
  correccionesPendientes: [],
  ultimasEdicionesJurisdiccion: new Map(),
  // Totales de SIS-06-P por clave de biológico BioVac, para el subtotal
  // comparativo junto al Total café (solo rol UNIDAD, ver Fase 3 del plan).
  sis06pTotales: {}
};

function initDb() {
  estado.db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, window.SirevaqRed && window.SirevaqRed.opciones());
  window.asistenteDb = () => estado.db; // asistente.js: aquí window.supabase es la librería
}

async function cargarSesionReal() {
  const { data: { session } } = await estado.db.auth.getSession();
  if (!session) return;
  const { data: perfil } = await estado.db.from('perfiles').select('id, usuario, rol, municipio_asignado, municipios_allowed, clues, unidad, municipio').eq('id', session.user.id).maybeSingle();
  if (!perfil) return;
  estado.perfil = perfil;
  const nombreCompleto = nombreCompletoDePerfil(perfil);
  const inp = document.getElementById('selUsuario');
  inp.value = perfil.rol === 'UNIDAD' ? nombrePersonaDe(perfil) : nombreCompleto;
  if (perfil.rol === 'UNIDAD') {
    // En la unidad, "quien elabora" el SINBA-SIS no siempre es quien tiene la
    // sesión (varias personas capturan con la misma cuenta): el campo se
    // puede editar y ese nombre es el RESPONSABLE que sale en las 4 hojas del
    // archivo (SIS-06-P, Movimiento, SIS-SS-CE-H e Influenza). La auditoría
    // (quién guardó/envió/corrigió) NO usa este campo: sigue siendo la
    // sesión real, para que el rastro no se pueda cambiar tecleando.
    let recordado = null;
    try { recordado = localStorage.getItem('sis_responsable_' + perfil.clues); } catch (e) { /* sin storage */ }
    if (recordado && !esNombreTecnico(recordado)) inp.value = recordado;
    inp.readOnly = false;
    document.getElementById('labelSelUsuario').textContent = 'Responsable de la información';
    inp.placeholder = 'Tu nombre completo';
    inp.setAttribute('autocomplete', 'name');
    inp.title = 'Nombre de quien elabora la información: sale como responsable en todas las hojas del SINBA-SIS. Puedes cambiarlo.';
  } else {
    inp.readOnly = true;
  }
  // Con sesión real no se muestra ningún chip: el "Sesión real: ..." parecía
  // un aviso de pruebas y no le dice nada a quien opera. Solo se avisa cuando
  // NO hay sesión (ver más abajo, en cargarCatalogo/arranque).
  const aviso = document.getElementById('avisoUsuario');
  aviso.classList.remove('aviso-ok');
  aviso.innerHTML = '';
}

function usuarioActual() {
  if (estado.perfil) return nombreCompletoDePerfil(estado.perfil);
  const v = document.getElementById('selUsuario').value.trim();
  if (!v) {
    toast('Ingresa tu nombre en "Usuario / capturista" antes de continuar.', 'error');
    return null;
  }
  localStorage.setItem('biovac_usuario', v);
  return v;
}

// Nombre que se guarda como "responsable de la información" del SINBA-SIS
// (biovac_movimientos.responsable_elaboracion / sis06p_capturas.capturado_por).
// Para UNIDAD es lo que se teclee en el encabezado (con la sesión como
// respaldo si se deja vacío); para el resto de roles no cambia nada.
// Nombre de persona completo: no es el usuario técnico y trae al menos nombre y apellido (2 palabras de 2+ letras).
function esNombreCompleto(n) {
  const t = String(n == null ? '' : n).trim().replace(/\s+/g, ' ');
  return Boolean(t) && !esNombreTecnico(t) && t.split(' ').filter((w) => w.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '').length >= 2).length >= 2;
}
function responsableElaboracion() {
  if (estado.perfil && estado.perfil.rol === 'UNIDAD') {
    const v = document.getElementById('selUsuario').value.trim();
    if (esNombreCompleto(v)) return v;
    const p = nombrePersonaDe(estado.perfil);
    return esNombreCompleto(p) ? p : '';
  }
  return usuarioActual();
}

// ---------------------------------------------------------------------------
// Candado de la unidad y respaldo local de lo tecleado en Movimiento
// ---------------------------------------------------------------------------

// SIS-06-P + Movimiento + Influenza son UN documento: una vez enviado, la
// unidad ya no escribe nada (solo el municipal). El servidor lo exige con
// triggers; esto solo evita ofrecerle casillas que de todos modos rechazaría.
function movimientoEnviadoParaUnidad() {
  return Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD'
    && estado.sis06pEstadoActual && estado.sis06pEstadoActual !== 'BORRADOR');
}
// Mes fuera de su ventana de captura (ya cerró, o todavía no abre): mismo candado que SIS-06-P, que el servidor también aplica.
function movimientoFueraDeVentanaParaUnidad() {
  return Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD' && window.SIS06PBiovac
    && window.SIS06PBiovac.fueraDeVentana && window.SIS06PBiovac.fueraDeVentana());
}
function movimientoBloqueadoParaUnidad() {
  return movimientoEnviadoParaUnidad() || movimientoFueraDeVentanaParaUnidad();
}

function escHtmlBV(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// Desglose por unidad del Movimiento del municipio: qué aportó cada unidad a cada lote (y, para comparar, lo que dice la requisición).
// estado.aporteUnidades: Map "lote_id|categoria" -> [{ clues, unidad, estado, rec, apl, des }]
async function cargarAporteUnidades(m) {
  const mun = ((estado.unidades || []).find((x) => x.id === m.unidad_id) || {}).municipio;
  const unidades = (estado.unidadesClues || estado.unidades || []).filter((u) => u.municipio === mun && u.clues && !u.clues.startsWith('JS1-') && u.activo !== false);
  const porId = new Map(unidades.map((u) => [u.id, u]));
  const aporte = new Map();
  if (!porId.size) { estado.aporteUnidades = aporte; return; }
  const { data: movs, error: e1 } = await estado.db.from('biovac_movimientos').select('id, unidad_id, estado')
    .in('unidad_id', [...porId.keys()]).eq('anio', m.anio).eq('mes', m.mes);
  if (e1) throw e1;
  const porMov = new Map((movs || []).map((x) => [x.id, x]));
  if (porMov.size) {
    const ids = [...porMov.keys()];
    for (let i = 0; i < ids.length; i += 40) {
      const { data: rens, error: e2 } = await estado.db.from('biovac_renglones')
        .select('lote_id, categoria, movimiento_id, recibido_frascos, aplicadas_a, aplicadas_b, desechadas_a, desechadas_b, existencia_final_frascos')
        .in('movimiento_id', ids.slice(i, i + 40));
      if (e2) throw e2;
      (rens || []).forEach((r) => {
        const mv = porMov.get(r.movimiento_id); const u = porId.get(mv.unidad_id);
        const k = `${r.lote_id}|${r.categoria}`;
        if (!aporte.has(k)) aporte.set(k, []);
        aporte.get(k).push({ clues: u.clues, unidad: u.nombre, estado: mv.estado,
          fin: Number(r.existencia_final_frascos) || 0,
          rec: Number(r.recibido_frascos) || 0, apl: (Number(r.aplicadas_a) || 0) + (Number(r.aplicadas_b) || 0), des: (Number(r.desechadas_a) || 0) + (Number(r.desechadas_b) || 0) });
      });
    }
  }
  estado.aporteUnidades = aporte;
  // Requisición del municipio por número de lote (para comparar con lo recibido por las unidades)
  const { data: rq } = await estado.db.rpc('sis06p_recibido_vs_requisicion', { p_mes: m.mes, p_anio: m.anio, p_municipio: mun });
  estado.requisicionPorLote = new Map((rq || []).map((f) => [String(f.numero_lote || '').toUpperCase(), f]));
}

function esErrorDeRed(err) {
  const msg = String((err && (err.message || err)) || '');
  return (typeof navigator !== 'undefined' && navigator.onLine === false)
    || /failed to fetch|networkerror|network request failed|load failed|timeout|timed out|fetch failed/i.test(msg);
}

// Cada casilla del Movimiento se guarda sola al salir del campo. Si en ese
// momento falla el internet (o el servidor), lo tecleado se perdía al recargar.
// Ahora cada tecla se respalda en este dispositivo (por usuario y movimiento) y
// solo se borra cuando el servidor confirma el guardado: al volver a abrir el
// mes, o al regresar la conexión, se recupera y se reintenta solo.
const PEND_PREFIJO = 'biovac_pend_v1:';
function pendClave() {
  const m = estado.movimiento;
  if (!m || !m.id) return null;
  const quien = (estado.perfil && (estado.perfil.id || estado.perfil.usuario)) || 'anon';
  return PEND_PREFIJO + quien + ':' + m.id;
}
function pendLeer() {
  const k = pendClave();
  if (!k) return {};
  try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; }
}
function pendGuardar(obj) {
  const k = pendClave();
  if (!k) return;
  try {
    if (Object.keys(obj).length) localStorage.setItem(k, JSON.stringify(obj));
    else localStorage.removeItem(k);
  } catch (e) { /* sin almacenamiento: se sigue sin respaldo */ }
}
function pendAnotar(renglonId, campo, valor) {
  if (!pendClave()) return;
  const o = pendLeer();
  o[renglonId + '|' + campo] = { r: renglonId, c: campo, v: String(valor == null ? '' : valor), t: Date.now() };
  pendGuardar(o);
}
function pendQuitar(renglonId, campo) {
  if (!pendClave()) return;
  const o = pendLeer();
  if (o[renglonId + '|' + campo]) { delete o[renglonId + '|' + campo]; pendGuardar(o); }
}
function pendCuantos() { return Object.keys(pendLeer()).length; }

let _pendReintentando = false;

function pendActualizarBanner() {
  const banner = document.getElementById('bannerPendientes');
  if (!banner) return;
  const n = pendCuantos();
  if (!n) { banner.innerHTML = ''; return; }
  const sinRed = typeof navigator !== 'undefined' && navigator.onLine === false;
  banner.innerHTML = `<div class="banner-mov correccion"><span class="material-symbols-rounded">${sinRed ? 'wifi_off' : 'sync_problem'}</span>
    <div class="texto"><b>${n} cambio${n === 1 ? '' : 's'} sin confirmar en el servidor</b>${sinRed
      ? 'No hay conexión. Lo que tecleaste está protegido en este dispositivo y se guardará solo cuando regrese el internet.'
      : 'Lo que tecleaste está protegido en este dispositivo. Reintenta para guardarlo; si lo que ves ya no es lo que querías, descártalo.'}</div>
    <button type="button" class="btn-primario" data-pend="reintentar"><span class="material-symbols-rounded">sync</span> Guardar ahora</button>
    <button type="button" class="btn-secundario" data-pend="descartar">Descartar</button></div>`;
}

// Repone en pantalla lo respaldado que el servidor no llegó a confirmar.
function pendAplicar() {
  const o = pendLeer();
  const llaves = Object.keys(o);
  if (!llaves.length) { pendActualizarBanner(); return; }
  const m = estado.movimiento;
  const editable = m && (m.estado === 'BORRADOR' || m.estado === 'EN_CORRECCION') && !movimientoBloqueadoParaUnidad();
  if (!editable) { pendGuardar({}); pendActualizarBanner(); return; } // el mes ya no admite captura: nada viejo se aplica
  let recuperados = 0;
  llaves.forEach((k) => {
    const p = o[k];
    const r = estado.renglones.find((x) => x.id === p.r);
    const input = document.querySelector(`input[data-renglon="${p.r}"][data-campo="${p.c}"]`);
    if (!r || !input) { delete o[k]; return; }
    const igual = p.c === 'observaciones'
      ? ((String(p.v).trim() || null) === (r[p.c] || null))
      : ((Number(p.v) || 0) === (Number(r[p.c]) || 0));
    if (igual) { delete o[k]; return; }
    input.value = p.v;
    camposSinGuardar.add(input);
    if (p.c !== 'observaciones') recalcularFilaEnVivo(p.r);
    recuperados++;
  });
  pendGuardar(o);
  pendActualizarBanner();
  if (recuperados) {
    toast(`Recuperamos ${recuperados} cambio${recuperados === 1 ? '' : 's'} que no se habían guardado.`, 'ok');
    if (typeof navigator === 'undefined' || navigator.onLine !== false) pendReintentar();
  }
}

async function pendReintentar() {
  if (_pendReintentando) return;
  _pendReintentando = true;
  try {
    const inputs = Array.from(document.querySelectorAll('input[data-renglon][data-campo]')).filter((i) => camposSinGuardar.has(i));
    for (const input of inputs) await guardarCampoRenglon(input);
  } finally {
    _pendReintentando = false;
    pendActualizarBanner();
  }
}

window.addEventListener('online', () => {
  if (pendCuantos() > 0) { toast('Regresó la conexión: guardando tus cambios pendientes…', 'ok'); pendReintentar(); }
  pendActualizarBanner();
});
window.addEventListener('offline', () => { pendActualizarBanner(); });

function toast(msg, tipo) {
  if (tipo === 'error') { if (typeof window.falloSirevaq === 'function') window.falloSirevaq('error'); }
  else if (tipo === 'warn') { if (typeof window.falloSirevaq === 'function') window.falloSirevaq('aviso'); }
  else if (typeof window.exitoSiGuardado === 'function') window.exitoSiGuardado(msg);
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (tipo ? ' ' + tipo : '');
  // Los errores se anuncian de inmediato a lector de pantalla; lo demás, sin interrumpir.
  el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  el.setAttribute('aria-live', tipo === 'error' ? 'assertive' : 'polite');
  el.style.display = 'block';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.style.display = 'none'; }, 4500);
}

// Overlay de carga -- para operaciones con varias escrituras awaited en
// secuencia (ej. cargar recibido desde Requisiciones) donde, sin esto, la
// pantalla no daba ninguna señal de que algo seguía corriendo entre el
// modal de confirmación y el toast final.
// `avance` (opcional) = { pct: 0-100, nota }: pantalla de progreso con barra para procesos pesados (p. ej. el ZIP masivo).
function mostrarCargando(texto, avance) {
  document.getElementById('loadingTexto').textContent = texto || 'Cargando…';
  const prog = document.getElementById('loadingProgreso');
  const nota = document.getElementById('loadingNota');
  if (prog) {
    prog.hidden = !avance;
    if (avance) {
      const pct = Math.max(0, Math.min(100, Math.round(Number(avance.pct) || 0)));
      document.getElementById('loadingBarra').style.width = pct + '%';
      document.getElementById('loadingPct').textContent = pct + ' %';
      document.getElementById('loadingBarraCaja').setAttribute('aria-valuenow', String(pct));
    }
  }
  if (nota) { nota.hidden = !(avance && avance.nota); nota.textContent = (avance && avance.nota) || ''; }
  document.getElementById('loadingOverlay').classList.add('abierto');
}
function ocultarCargando() {
  document.getElementById('loadingOverlay').classList.remove('abierto');
  const prog = document.getElementById('loadingProgreso');
  if (prog) prog.hidden = true;
  const nota = document.getElementById('loadingNota');
  if (nota) nota.hidden = true;
}

// Reemplaza confirm()/prompt() nativos del navegador por un modal propio.
// Sin pedirMotivo: resuelve true (Aceptar) / false (Cancelar o Escape).
// Con pedirMotivo: resuelve el texto escrito (no vacío) / null si se cancela.
// `detalleHtml` es HTML de verdad (a diferencia de `mensaje`, que siempre es
// texto plano vía textContent) -- úsalo solo con contenido que tú mismo
// construyes a partir de datos ya de confianza (catálogos, no texto libre
// de un usuario), como la lista de lotes en ofrecerCargaDesdeRequisiciones.
function mostrarModal({ titulo, mensaje, detalleHtml = '', pedirMotivo = false, placeholderMotivo = '', textoAceptar = 'Aceptar', peligro = false, sinCancelar = false, casillas = [], palabra = '' }) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalMensaje').textContent = mensaje;
    const modalDetalle = document.getElementById('modalDetalle');
    modalDetalle.style.display = detalleHtml ? 'flex' : 'none';
    modalDetalle.innerHTML = detalleHtml;
    // Lectura obligatoria: cada `casillas[]` debe marcarse y/o `palabra` escribirse antes de poder aceptar.
    const exigencias = [];
    if (casillas.length || palabra) {
      modalDetalle.style.display = 'flex';
      casillas.forEach((texto) => {
        const fila = document.createElement('label');
        fila.className = 'modal-casilla';
        const c = document.createElement('input');
        c.type = 'checkbox';
        const t = document.createElement('span');
        t.textContent = texto;
        fila.append(c, t);
        modalDetalle.appendChild(fila);
        exigencias.push(() => c.checked);
      });
      if (palabra) {
        const fila = document.createElement('label');
        fila.className = 'modal-palabra';
        fila.textContent = `Escribe ${palabra} para confirmar que leíste`;
        const i = document.createElement('input');
        i.type = 'text';
        i.id = 'modalInputPalabra';
        i.autocomplete = 'off';
        fila.appendChild(i);
        modalDetalle.appendChild(fila);
        exigencias.push(() => i.value.trim().toUpperCase() === palabra);
      }
    }
    const campoMotivo = document.getElementById('modalCampoMotivo');
    const inputMotivo = document.getElementById('modalInputMotivo');
    campoMotivo.style.display = pedirMotivo ? 'block' : 'none';
    inputMotivo.value = '';
    inputMotivo.placeholder = placeholderMotivo;
    const btnAceptar = document.getElementById('modalBtnAceptar');
    const btnCancelar = document.getElementById('modalBtnCancelar');
    btnAceptar.textContent = textoAceptar;
    btnAceptar.className = peligro ? 'btn-peligro pdb pdb--pel' : 'btn-primario pdb pdb--pri';
    // sinCancelar: aviso informativo (solo "Aceptar", Escape no lo cierra) --
    // p. ej. la precarga de la requisición en una unidad, que no se puede rechazar.
    btnCancelar.style.display = sinCancelar ? 'none' : '';
    const revisar = () => { btnAceptar.disabled = !exigencias.every((ok) => ok()); };
    revisar();
    modalDetalle.addEventListener('input', revisar);
    modalDetalle.addEventListener('change', revisar);

    const retorno = document.activeElement;
    function cerrar(resultado) {
      btnCancelar.style.display = '';
      overlay.classList.remove('abierto');
      document.removeEventListener('keydown', onTecla);
      btnAceptar.disabled = false;
      modalDetalle.removeEventListener('input', revisar);
      modalDetalle.removeEventListener('change', revisar);
      // el foco vuelve a donde estaba (si ese control sigue en pantalla)
      if (retorno && retorno !== document.body && document.contains(retorno) && typeof retorno.focus === 'function') {
        try { retorno.focus(); } catch (_) { /* no-op */ }
      }
      btnAceptar.removeEventListener('click', onAceptar);
      btnCancelar.removeEventListener('click', onCancelar);
      resolve(resultado);
    }
    function onAceptar() {
      if (btnAceptar.disabled) return;
      if (pedirMotivo) {
        const m = inputMotivo.value.trim();
        if (!m) { inputMotivo.focus(); return; }
        cerrar(m);
      } else {
        cerrar(true);
      }
    }
    function onCancelar() { if (sinCancelar) return; cerrar(pedirMotivo ? null : false); }
    function onTecla(ev) {
      if (ev.key === 'Escape') { onCancelar(); return; }
      // Enter solo confirma si el foco NO está en otro botón: con el foco en "Cancelar",
      // Enter debe cancelar (antes confirmaba la acción por la espalda).
      if (ev.key === 'Enter' && !pedirMotivo && !(ev.target && ev.target.closest && ev.target.closest('button'))) { onAceptar(); return; }
      // Tab queda atrapado dentro del cuadro mientras está abierto (modal de verdad).
      if (ev.key === 'Tab') {
        const foco = Array.from(overlay.querySelectorAll('button, input, select, textarea, [href]'))
          .filter((el) => el.offsetParent !== null && !el.disabled);
        if (!foco.length) return;
        const primero = foco[0]; const ultimo = foco[foco.length - 1];
        if (!overlay.contains(document.activeElement)) { ev.preventDefault(); primero.focus(); }
        else if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
        else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
      }
    }

    btnAceptar.addEventListener('click', onAceptar);
    btnCancelar.addEventListener('click', onCancelar);
    document.addEventListener('keydown', onTecla);
    overlay.classList.add('abierto');
    // El foco entra al cuadro: si se queda en el botón que lo abrió, un «Enter» lo vuelve a pulsar y lo abre dos veces.
    if (exigencias.length) modalDetalle.querySelector('input')?.focus();
    // Foco inicial: el motivo si se pide; si no, el botón seguro (Cancelar) cuando
    // la acción es peligrosa y, en el resto, Aceptar.
    if (pedirMotivo) inputMotivo.focus();
    else if (peligro && !sinCancelar) btnCancelar.focus();
    else btnAceptar.focus();
  });
}

function fechaVigenciaRef(anio, mes) {
  return new Date(Date.UTC(anio, mes - 1, 1));
}

function biologicoVigente(b, anio, mes) {
  const ref = fechaVigenciaRef(anio, mes);
  const desde = new Date(b.vigente_desde + 'T00:00:00Z');
  const hasta = b.vigente_hasta ? new Date(b.vigente_hasta + 'T00:00:00Z') : null;
  return ref >= desde && (!hasta || ref <= hasta);
}

// Igual que formatToMmmAa() en main.js -- mismo formato ya usado en el
// resto de SIREVAQ para caducidades ("JUL-29").
function formatMmmAa(fechaIso) {
  if (!fechaIso) return '—';
  const d = new Date(fechaIso + 'T00:00:00');
  if (isNaN(d.getTime())) return fechaIso;
  return `${MESES_ABREV3[d.getMonth()]}-${String(d.getFullYear()).slice(2)}`;
}

function ultimoDiaMes(anio, mes) {
  const dia = new Date(anio, mes, 0).getDate();
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

// En frascos MULTIDOSIS, la existencia (anterior o final) es una división
// entre dosis_por_frasco -- si aplicadas/desechadas no caen en un múltiplo
// exacto, arrastra decimales largos (ej. 74.333333333333336) que no aportan
// nada al usuario (no se puede tener un tercio de frasco físico) y se ven
// mal en pantalla. Se muestra redondeado a 2 decimales; UNIDOSIS siempre da
// enteros, así que no le afecta.
function redondearFrascos(valor) {
  const n = Number(valor);
  if (!isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Carga inicial: catálogo + unidades + selects de año/mes
// ---------------------------------------------------------------------------

async function cargarCatalogo() {
  const [{ data: bloques, error: e1 }, { data: biologicos, error: e2 }, { data: unidades, error: e3 }] = await Promise.all([
    estado.db.from('biovac_bloques_catalogo').select('*').order('pagina').order('orden'),
    estado.db.from('biovac_catalogo_biologicos').select('*').order('orden_en_bloque'),
    estado.db.from('biovac_unidades').select('*').eq('activo', true).order('clues')
  ]);
  if (e1 || e2 || e3) { toast('Error cargando catálogo: ' + (e1 || e2 || e3).message, 'error'); return; }
  estado.bloques = bloques;
  estado.biologicos = biologicos;
  // Primer mes en que TODO se captura por unidad (sis_config) -- desde ahí el
  // Movimiento del municipio/hospital pseudo ya no se captura, se concentra.
  try {
    const { data: cfg } = await estado.db.from('sis_config').select('clave, valor').in('clave', ['inicio_captura_por_unidad', 'inicio_captura_hospitales', 'inicio_unidad_sin_anterior_ni_lotes']);
    (cfg || []).forEach((c) => {
      if (c.clave === 'inicio_captura_por_unidad' && c.valor) estado.inicioPorUnidad = c.valor;
      if (c.clave === 'inicio_captura_hospitales' && c.valor) estado.inicioHospitales = c.valor;
      if (c.clave === 'inicio_unidad_sin_anterior_ni_lotes' && c.valor) estado.inicioUnidadSinLotes = c.valor;
    });
  } catch (e) { /* se queda el valor por omisión */ }
  // RLS ya filtra qué unidades puede ver este perfil (MUNICIPAL solo las
  // suyas); si no hay sesión real (uso standalone), unidades trae las 4.
  estado.unidades = unidades;

  // `biovac_unidades` mezcla dos cosas distintas bajo la misma tabla: filas
  // "pseudo" (municipios/hospitales, clues con prefijo "JS1-", una por
  // municipio + 2 hospitales -- el nivel al que siempre ha operado
  // Movimiento de Biológico) y, desde Fase 3, filas reales por CLUES (~74
  // unidades de salud individuales). Mezclarlas en un solo selector es
  // justo el "relajo" reportado: jurisdiccional viendo 80 opciones cuando
  // solo debía ver 6, y HENM apareciendo dos veces (su fila pseudo Y su
  // CLUES real, QTSSA001740, ambas literalmente llamadas "HENM"). Se
  // separan aquí en dos listas -- cada selector usa solo la que le toca.
  const unidadesPseudo = unidades.filter((u) => u.clues && u.clues.startsWith('JS1-'));
  const unidadesClues = unidades.filter((u) => !(u.clues && u.clues.startsWith('JS1-')));
  estado.unidadesPseudo = unidadesPseudo;
  estado.unidadesClues = unidadesClues;

  const rol = estado.perfil ? estado.perfil.rol : null;

  // Selector del encabezado (Movimiento de Biológico, nivel municipio/
  // hospital) -- SOLO pseudo-unidades para MUNICIPAL/JURISDICCIONAL/ADMIN.
  // UNIDAD sigue viendo su propia fila real (RLS ya la limita a esa sola).
  const selUnidad = document.getElementById('selUnidad');
  const unidadesParaSelUnidad = rol === 'UNIDAD' ? unidadesClues : unidadesPseudo;
  // Municipios y hospitales con su nombre de siempre y en orden fijo (no alfabético por código).
  const ETIQUETA_DESTINO = { CORREGIDORA: 'Corregidora', HUIMILPAN: 'Huimilpan', MARQUES: 'El Marqués', QUERETARO: 'Querétaro', NHG: 'Nuevo Hospital General', HENM: 'Hospital del Niño y la Mujer (HENM)' };
  const ORDEN_DESTINO = ['CORREGIDORA', 'HUIMILPAN', 'MARQUES', 'QUERETARO', 'NHG', 'HENM'];
  const ordenDestino = (u) => { const i = ORDEN_DESTINO.indexOf(u.municipio); return i < 0 ? 99 : i; };
  const listaSelUnidad = rol === 'UNIDAD' ? unidadesParaSelUnidad : [...unidadesParaSelUnidad].sort((a, b) => ordenDestino(a) - ordenDestino(b));
  const opcionesUnidad = listaSelUnidad.map((u) => `<option value="${u.id}">${rol === 'UNIDAD' ? `${u.nombre} (${ETIQUETA_DESTINO[u.municipio] || u.municipio})` : (ETIQUETA_DESTINO[u.municipio] || u.nombre)}</option>`);
  if (rol === 'JURISDICCIONAL' || rol === 'ADMIN') {
    opcionesUnidad.unshift(`<option value="${UNIDAD_JURISDICCION}">Jurisdicción (suma de ${unidadesPseudo.length === 1 ? 'el municipio' : 'los ' + unidadesPseudo.length + ' municipios y hospitales'})</option>`);
  }
  selUnidad.innerHTML = opcionesUnidad.join('');

  // Rol UNIDAD: RLS ya limita `unidadesClues` a su propia fila (por clues)
  // -- no tiene sentido un selector con una sola opción, así que se
  // bloquea preseleccionada, igual que el resto de SIREVAQ trata
  // USER.clues para este rol. También habilita el toggle Movimiento/
  // SIS-06-P (ver §4).
  if (rol === 'UNIDAD') {
    if (unidadesClues.length > 0) selUnidad.value = unidadesClues[0].id;
    selUnidad.disabled = true;
    document.getElementById('labelSelUnidad').textContent = 'Unidad (CLUES)';
  }

  // Selector aparte para "modo revisión" del SIS de cada unidad (paloteo
  // SIS-06-P + Movimiento de Biológico + CSV) -- SOLO MUNICIPAL, sobre SUS
  // propias unidades. JURISDICCIONAL/ADMIN NO baja a nivel unidad para
  // nada de esto: lo único que ve más allá de municipios/hospitales es el
  // seguimiento de estatus (tabla de solo lectura, sin datos capturados) --
  // lo que se concentra hacia jurisdicción es Movimiento de Biológico
  // (municipio/hospital), no el detalle de cada unidad.
  const selUnidadRevision = document.getElementById('selUnidadRevision');
  if (selUnidadRevision) {
    // JURISDICCIONAL es el "municipal" de los hospitales (HENM, NHG): son
    // unidades de Querétaro pero se manejan aparte, como municipios, así que
    // la jurisdicción revisa/valida su SIS (solo esas CLUES). La opción vacía
    // = vista jurisdiccional normal (Movimiento de municipio/hospital).
    const opcionesRevision = (lista) => lista.map((x) => `<option value="${x.id}">${x.clues} — ${x.nombre} (${x.municipio})</option>`).join('');
    if (rol === 'MUNICIPAL') selUnidadRevision.innerHTML = opcionesRevision(unidadesClues);
    else if (rol === 'JURISDICCIONAL') {
      selUnidadRevision.innerHTML = '<option value="">— Vista jurisdiccional (sin revisar una unidad) —</option>'
        + opcionesRevision(unidadesClues.filter((x) => MUNICIPIOS_HOSPITAL.indexOf(x.municipio) >= 0));
    } else if (rol === 'ADMIN') {
      // ADMIN sin restricciones: puede abrir el SIS de cualquier unidad (capturar, corregir, enviar, validar).
      selUnidadRevision.innerHTML = '<option value="">— Elige una unidad (CLUES) —</option>' + opcionesRevision(unidadesClues);
    } else selUnidadRevision.innerHTML = '';
  }

  // #selAnio/#selMes se llenan ANTES de inicializarToggleSIS06P(): esa
  // función, al final, hace click() en la pestaña por defecto (Seguimiento
  // para roles revisores, SIS-06-P para UNIDAD) y eso dispara su render()
  // de forma SÍNCRONA -- si los selects de año/mes todavía no tienen
  // opciones en ese momento, `Number(selMes.value)` da 0, no el mes real.
  // Bug real encontrado por logs de Supabase: llegaban a la API peticiones
  // con "mes=eq.0&anio=eq.0" (sis06p_capturas nunca tiene esos valores, así
  // que la primera pintada de Seguimiento/comparativo salía vacía hasta que
  // el usuario tocaba a mano el selector de mes o año).
  // El SIS se reporta del mes que acaba de cerrar: en octubre se abre Septiembre (en enero, Diciembre del año anterior).
  const { anio: anioReporte, mes: mesReporte } = periodoActivo();
  const selAnio = document.getElementById('selAnio');
  const anioActual = new Date().getFullYear();
  const anios = [];
  for (let a = anioActual - 1; a <= anioActual + 1; a++) anios.push(a);
  selAnio.innerHTML = anios.map((a) => `<option value="${a}" ${a === anioReporte ? 'selected' : ''}>${a}</option>`).join('');

  const selMes = document.getElementById('selMes');
  selMes.innerHTML = MESES.map((m) => `<option value="${m.v}" ${m.v === mesReporte ? 'selected' : ''}>${m.l}</option>`).join('');
  actualizarChipPeriodo();
  // Admin y Jurisdicción tienen más campos en el encabezado: el periodo va compacto para no desentonar.
  const campoPeriodo = document.getElementById('campoPeriodo');
  if (campoPeriodo) campoPeriodo.classList.toggle('compacto', rol === 'ADMIN' || rol === 'JURISDICCIONAL');

  // MUNICIPAL/JURISDICCIONAL/ADMIN también entran al toggle SIS-06-P/CSV/
  // Seguimiento (Fase 4: modo revisión + dashboard) -- a diferencia de
  // UNIDAD, aquí el selector de revisión queda habilitado para poder
  // elegir cualquier unidad de su alcance.
  if (rol === 'UNIDAD' || rol === 'MUNICIPAL' || rol === 'JURISDICCIONAL' || rol === 'ADMIN') {
    inicializarToggleSIS06P();
  }
  if (rol === 'MUNICIPAL' || rol === 'JURISDICCIONAL' || rol === 'ADMIN') {
    const btnSeg = document.getElementById('btnSeccionSeguimiento');
    if (btnSeg) btnSeg.style.display = 'inline-flex';
  }

  if (!estado.perfil) {
    const usuarioGuardado = localStorage.getItem('biovac_usuario');
    if (usuarioGuardado) document.getElementById('selUsuario').value = usuarioGuardado;
    document.getElementById('avisoUsuario').innerHTML =
      '<span class="material-symbols-rounded">info</span> Sin sesión de SIREVAQ detectada: escribe tu nombre arriba para la auditoría.';
  }
}

// ---------------------------------------------------------------------------
// Toggle Movimiento de Biológico / SIS-06-P (Fase 3, solo rol UNIDAD) --
// ambas secciones comparten Usuario/Unidad/Año/Mes del encabezado, así que
// no hace falta duplicar esos selects.
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Guarda de "cambios sin guardar" del paloteo SIS-06-P (ver marcarSinGuardar
// en sis06p_biovac_module.js): antes de cambiar de pestaña, de mes/año o de
// unidad a revisar, si hay captura tecleada sin guardar se pide guardarla. Si
// el usuario cancela se queda donde está (nada se pierde); si acepta, se
// guarda y solo entonces se continúa.
// ---------------------------------------------------------------------------

function hayPaloteoSinGuardar() {
  return Boolean(window.SIS06PBiovac && window.SIS06PBiovac.hayCambiosSinGuardar && window.SIS06PBiovac.hayCambiosSinGuardar());
}

async function confirmarSalidaSIS06P() {
  if (!hayPaloteoSinGuardar()) return true;
  const guardar = await mostrarModal({
    titulo: 'Paloteo SIS-06-P sin guardar',
    mensaje: 'Capturaste datos en el paloteo SIS-06-P que todavía no se guardan — si sales ahora se pierden. ¿Guardar ahora y continuar? (Cancelar = quedarte aquí.)',
    textoAceptar: 'Guardar y continuar'
  });
  if (!guardar) return false;
  return await window.SIS06PBiovac.save();
}

function instalarGuardasSIS06P() {
  const btnSis = document.getElementById('btnSeccionSIS06P');
  ['btnSeccionMovimiento', 'btnSeccionCEH', 'btnSeccionInfluenza', 'btnSeccionCSV', 'btnSeccionSeguimiento'].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    // Captura en el propio botón: corre ANTES que el manejador normal de
    // inicializarToggleSIS06P y puede frenarlo.
    btn.addEventListener('click', async (ev) => {
      if (!btnSis || !btnSis.classList.contains('activo') || !hayPaloteoSinGuardar()) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      if (await confirmarSalidaSIS06P()) btn.click(); // ya guardado: la guarda ya no interviene
    }, true);
  });

  const selectores = ['selMes', 'selAnio', 'selUnidadRevision'];
  document.addEventListener('focusin', (ev) => {
    if (ev.target && selectores.indexOf(ev.target.id) >= 0) ev.target.dataset.prevValue = ev.target.value;
  });
  selectores.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', async (ev) => {
      if (!hayPaloteoSinGuardar() || el.dataset.prevValue === undefined) return;
      ev.stopImmediatePropagation();
      const nuevo = el.value;
      el.value = el.dataset.prevValue; // el guardado debe ir al mes/unidad donde se capturó
      if (await confirmarSalidaSIS06P()) {
        el.value = nuevo;
        el.dataset.prevValue = nuevo;
        el.dispatchEvent(new Event('change'));
      }
    }, true);
  });
}

// Hospitales que se manejan como municipios aparte (no dentro de Querétaro).
const MUNICIPIOS_HOSPITAL = ['HENM', 'NHG'];

let _sis06pInicializado = false;

// ---------------------------------------------------------------------------
// Barra de hojas en la pestaña Movimiento para roles revisores
// (MUNICIPAL/JURISDICCIONAL/ADMIN): ahí no hay un SINBA-SIS que guardar o
// exportar, pero sí un Movimiento -- así que Guardar y Exportar de la barra
// hacen lo mismo que los botones de su cabecera (guardar datos, exportar a
// Excel) y se reflejan su disponibilidad. La unidad usa siempre las acciones
// del SINBA-SIS.
// ---------------------------------------------------------------------------

function dockEnModoMovimiento() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (!rol || rol === 'UNIDAD' || !toggleSeccionesVisible()) return false;
  const btnMov = document.getElementById('btnSeccionMovimiento');
  return Boolean(btnMov && btnMov.classList.contains('activo'));
}

function sincronizarDockMovimiento() {
  if (!dockEnModoMovimiento()) return;
  const g = document.getElementById('btnGuardarSIS06P');
  const x = document.getElementById('btnExportarSISCompleto');
  const hdrG = document.getElementById('btnGuardarCabecera');
  const hdrX = document.getElementById('btnExportarExcel');
  const hayMov = Boolean(estado.movimiento);
  // Un Movimiento cerrado o en corrección (del propio mes, no el jurisdiccional) usa SOLO el botón de corrección
  // («Reabrir y corregir» → «Guardar»): un segundo «Guardar» aparte dejaba la corrección abierta sin aplicar.
  const mc = estado.movimiento;
  const enCorreccion = Boolean(mc && mc.id && (mc.estado === 'CERRADO' || mc.estado === 'EN_CORRECCION'));
  if (g) {
    g.style.display = (hayMov && !enCorreccion) ? 'inline-flex' : 'none';
    g.disabled = Boolean(hdrG && hdrG.disabled);
    g.classList.remove('en-reposo');
    const ico = document.getElementById('iconoGuardarSIS'); if (ico) ico.textContent = 'save';
    const etq = document.getElementById('etiquetaGuardarSIS'); if (etq) etq.textContent = 'Guardar';
    g.title = 'Guardar los datos del Movimiento';
  }
  if (x) {
    x.style.display = (hayMov && hdrX && hdrX.style.display !== 'none') ? 'inline-flex' : 'none';
    x.disabled = Boolean(hdrX && hdrX.disabled);
    x.title = 'Exportar el Movimiento: Excel o PDF';
  }
}

// PDF y Cerrar mes de la hoja Movimiento viven en la barra flotante. Los botones
// de la cabecera siguen existiendo (ocultos): conservan su lógica y su
// visibilidad por rol/estado, y estos botones los espejan y los disparan.
const DOCK_EXTRAS_MOVIMIENTO = [['btnCerrarMesDock', 'btnCerrarMes']];

// Botón de la barra de abajo para corregir un Movimiento cerrado: «Reabrir y corregir» (cerrado) → «Guardar» (en corrección) →
// «Guardado» (unos segundos después de guardar) → vuelve a «Reabrir y corregir». Antes vivía arriba, en el aviso de la tabla.
// ¿Se editó algo desde que se abrió la corrección? Se compara contra lo que había al reabrir (o, si la corrección ya venía abierta
// de antes, contra lo que había al verla por primera vez en esta sesión).
function correccionConCambios() {
  const m = estado.movimiento;
  if (!m || !m.id) return false;
  if (!estado.baseCorreccionUI || estado.baseCorreccionUI.id !== m.id) estado.baseCorreccionUI = { id: m.id, foto: estado.correccionFoto || fotoRenglones() };
  return resumenCambiosCorreccion(estado.baseCorreccionUI.foto, estado.renglones || []).length > 0;
}

function sincronizarDockCorreccion() {
  const btn = document.getElementById('btnCorreccionDock');
  if (!btn) return;
  const m = estado.movimiento;
  const rol = estado.perfil ? estado.perfil.rol : null;
  const btnMov = document.getElementById('btnSeccionMovimiento');
  const enMov = Boolean(m && m.id && rol && rol !== 'UNIDAD' && toggleSeccionesVisible() && btnMov && btnMov.classList.contains('activo'));
  const g = estado.correccionGuardado;
  const recien = Boolean(enMov && g && g.id === m.id && Date.now() - g.t < 4500);
  if (!enMov || !(m.estado === 'CERRADO' || m.estado === 'EN_CORRECCION')) { btn.style.display = 'none'; return; }
  const ico = document.getElementById('iconoCorreccionDock');
  const etq = document.getElementById('etiquetaCorreccionDock');
  btn.style.display = 'inline-flex';
  btn.classList.remove('en-reposo');
  if (m.estado === 'EN_CORRECCION') {
    // Un solo botón adaptable: gris «Guardado» con palomita mientras no se haya cambiado nada; azul «Guardar» en cuanto se edita algo.
    // En ambos casos termina la edición (el Movimiento vuelve a CERRADO y se suma al del municipio).
    const sinCambios = !correccionConCambios();
    btn.disabled = false; btn.dataset.modo = 'guardar'; btn.dataset.sinCambios = sinCambios ? '1' : '0';
    btn.classList.toggle('en-reposo', sinCambios);
    if (ico) ico.textContent = sinCambios ? 'check' : 'save'; if (etq) etq.textContent = sinCambios ? 'Guardado' : 'Guardar';
    btn.title = sinCambios ? 'Sin cambios. Toca para terminar la edición' : 'Guardar la corrección: se recalcula este mes y los siguientes ya cerrados';
  } else if (recien) {
    btn.disabled = true; btn.dataset.modo = 'guardado'; btn.classList.add('en-reposo');
    if (ico) ico.textContent = 'check'; if (etq) etq.textContent = 'Guardado';
    btn.title = 'La corrección ya quedó guardada';
  } else {
    btn.disabled = false; btn.dataset.modo = 'reabrir';
    if (ico) ico.textContent = 'edit_note'; if (etq) etq.textContent = 'Reabrir y corregir';
    btn.title = 'Reabrir este Movimiento para corregirlo (queda registrado y los meses siguientes se recalculan)';
  }
}

function sincronizarDockMovimientoExtras() {
  sincronizarDockCorreccion();
  const btnMov = document.getElementById('btnSeccionMovimiento');
  const fila = document.getElementById('filaBotonesCabecera');
  const enMovimiento = Boolean(btnMov && btnMov.classList.contains('activo') && estado.movimiento
    && fila && fila.style.display !== 'none');
  const esUnidad = Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD');
  DOCK_EXTRAS_MOVIMIENTO.forEach(([dockId, hdrId]) => {
    const d = document.getElementById(dockId);
    const h = document.getElementById(hdrId);
    if (!d || !h) return;
    // La unidad no tiene botón PDF aparte: el PDF va dentro de «Exportar» (que se habilita hasta que el municipal valida)
    d.style.display = (enMovimiento && h.style.display !== 'none' && !(esUnidad && dockId === 'btnVerPdfDock')) ? 'inline-flex' : 'none';
    d.disabled = h.disabled;
  });
}

// «Exportar» de la UNIDAD: un solo botón (bloqueado hasta que el municipal valide) con la opción Excel o PDF.
function cerrarMenuExportar() {
  const m = document.getElementById('menuExportarSIS');
  if (m) m.classList.remove('abierto');
  const b = document.getElementById('btnExportarSISCompleto');
  if (b) b.setAttribute('aria-expanded', 'false');
}
function abrirMenuExportar(btn) {
  let m = document.getElementById('menuExportarSIS');
  if (!m) {
    m = document.createElement('div');
    m.id = 'menuExportarSIS';
    m.className = 'menu-exportar';
    m.setAttribute('role', 'menu');
    document.body.appendChild(m);
    m.addEventListener('click', (ev) => {
      const op = ev.target.closest('[data-exp]');
      if (!op) return;
      cerrarMenuExportar();
      if (op.dataset.exp === 'conciliacion') { if (window.ConciliacionBiologico) window.ConciliacionBiologico.abrirVentana(document.getElementById('btnExportarSISCompleto'), { mes: Number((document.getElementById('selMes') || {}).value) || 0 }); else toast('No se pudo cargar la conciliación de biológico.', 'error'); return; }
      if (op.dataset.exp === 'excel') {
        // La unidad exporta su SINBA-SIS completo; el revisor, en la hoja Movimiento, el Excel del Movimiento que tiene a la vista
        if (estado.perfil && estado.perfil.rol === 'UNIDAD') { if (window.SIS06PBiovac) window.SIS06PBiovac.exportarSISOficialCompleto(); }
        else exportarExcel();
      } else { const h = document.getElementById('btnVerPdf'); if (h) h.click(); }
    });
    document.addEventListener('click', (ev) => { if (!ev.target.closest('#menuExportarSIS, #btnExportarSISCompleto')) cerrarMenuExportar(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { cerrarMenuExportar(); const b = document.getElementById('btnExportarSISCompleto'); if (b) b.focus(); } });
  }
  // Opciones según quién exporta: la unidad, su SINBA-SIS completo; el revisor en Movimiento, ese Movimiento. El PDF va aquí dentro.
  const esU = Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD');
  const hPdf = document.getElementById('btnVerPdf');
  const hayPdf = esU || Boolean(hPdf && hPdf.style.display !== 'none' && !hPdf.disabled);
  m.innerHTML = `
      <button type="button" role="menuitem" data-exp="excel"><span class="material-symbols-rounded" aria-hidden="true">table_view</span><span>Excel${esU ? ' oficial' : ''}<small>${esU ? 'SINBA-SIS completo (4 hojas), listo para imprimir' : 'Movimiento de Biológico de esta unidad'}</small></span></button>
      ${esU ? '<button type="button" role="menuitem" data-exp="conciliacion"><span class="material-symbols-rounded" aria-hidden="true">fact_check</span><span>Conciliación de biológico<small>Formato trimestral por lote (Excel)</small></span></button>' : ''}
      ${hayPdf ? '<button type="button" role="menuitem" data-exp="pdf"><span class="material-symbols-rounded" aria-hidden="true">picture_as_pdf</span><span>PDF<small>Movimiento de Biológico para imprimir</small></span></button>' : ''}`;
  const r = btn.getBoundingClientRect();
  m.classList.add('abierto');
  const alto = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
  m.style.top = Math.max(8, r.top - alto - 10) + 'px';
  btn.setAttribute('aria-expanded', 'true');
  const primero = m.querySelector('button'); if (primero) primero.focus();
}
document.addEventListener('click', (ev) => {
  const btn = ev.target && ev.target.closest ? ev.target.closest('#btnExportarSISCompleto') : null;
  if (!btn || btn.disabled || !estado.perfil) return;
  // Unidad: siempre el menú. Revisor: solo en la hoja Movimiento (en las demás hojas Exportar sigue sacando el SINBA-SIS oficial)
  if (estado.perfil.rol !== 'UNIDAD' && !dockEnModoMovimiento()) return;
  ev.stopImmediatePropagation();
  ev.preventDefault();
  const m = document.getElementById('menuExportarSIS');
  if (m && m.classList.contains('abierto')) cerrarMenuExportar(); else abrirMenuExportar(btn);
}, true);

// La "tinta" de la barra de hojas (resaltado tonal que se desliza a la pestaña
// activa) la maneja dock_glass.js, compartido con requisiciones.html.
function instalarTintaHojas() {
  if (window.DockGlass) window.DockGlass.instalar(document.getElementById('dockHojas'));
}

function inicializarToggleSIS06P() {
  document.getElementById('toggleSeccionUnidad').style.display = 'flex';
  document.body.classList.add('con-dock');
  instalarTintaHojas();
  instalarGuardasSIS06P();
  const btnSis = document.getElementById('btnSeccionSIS06P');
  const btnMov = document.getElementById('btnSeccionMovimiento');
  const btnCeh = document.getElementById('btnSeccionCEH');
  const btnInf = document.getElementById('btnSeccionInfluenza');
  const btnCsv = document.getElementById('btnSeccionCSV');
  const btnSeg = document.getElementById('btnSeccionSeguimiento');
  const botones = [btnSis, btnMov, btnCeh, btnInf, btnCsv, btnSeg];

  // El selector de "unidad a revisar" (CLUES) y las pestañas SIS-06-P/CSV
  // son SOLO para MUNICIPAL (revisa/edita el SIS de SUS propias unidades).
  // JURISDICCIONAL/ADMIN no bajan a nivel unidad para nada de esto -- solo
  // ven Movimiento de Biológico (municipio/hospital, lo único que se
  // concentra hacia arriba) y Seguimiento (estatus, sin datos capturados).
  const rolActual = estado.perfil ? estado.perfil.rol : null;
  const wrapRevision = document.getElementById('wrapUnidadRevision');
  const selUnidadRevision = document.getElementById('selUnidadRevision');
  const esMunicipal = rolActual === 'MUNICIPAL';
  // JURISDICCIONAL también ve el selector de revisión, pero solo con las
  // CLUES de los hospitales (ver cargarCatalogo) -- es su "municipal".
  const veRevision = esMunicipal || rolActual === 'JURISDICCIONAL' || rolActual === 'ADMIN';
  if (wrapRevision) wrapRevision.style.display = veRevision ? 'flex' : 'none';
  // Para la unidad, SIS-06-P + Movimiento de Biológico + SIS-SS-CE-H +
  // Influenza son las 4 hojas de UN solo archivo (el SINBA-SIS) -- no hay
  // CSV: el CSV solo existe concentrado a nivel municipal, nunca por unidad.
  if (rolActual === 'UNIDAD') {
    btnCsv.style.display = 'none';
    document.getElementById('tituloPagina').textContent = 'SINBA-SIS';
    // En lugar de un texto genérico, la "ruta del mes": cómo funciona el
    // SINBA-SIS y en qué paso va este mes (se pinta en sis06p_biovac_module.js).
    document.getElementById('subtituloPagina').style.display = 'none';
    document.getElementById('rutaMes').style.display = 'flex';
    document.title = 'SINBA-SIS — SIREVAQ';
  }
  // Roles revisores: esta pantalla es la REVISIÓN del SINBA-SIS unidad por unidad (no el
  // concentrado). Se dice con todas sus letras y, para admin/jurisdicción, se enlaza al otro
  // panel (Concentrado Biológico) para que no parezcan dos pantallas del mismo asunto.
  if (rolActual && rolActual !== 'UNIDAD') {
    const tit = document.getElementById('tituloPagina');
    if (tit && tit.textContent === 'Movimiento de Biológico') { tit.textContent = 'SINBA-SIS · Revisión por unidad'; document.title = 'SINBA-SIS · Revisión — SIREVAQ'; }
    const sub = document.getElementById('subtituloPagina');
    if (sub) {
      const enlace = (rolActual === 'ADMIN' || rolActual === 'JURISDICCIONAL')
        ? ' Los totales del municipio y de la jurisdicción se arman solos: están en <a href="biovac_jurisdiccion.html" class="enlace-cruzado">Concentrado Biológico</a>.' : '';
      sub.innerHTML = 'Revisa, corrige y valida el SINBA-SIS que envía cada unidad (paloteo SIS-06-P + Movimiento de Biológico).' + enlace;
    }
  }
  if (rolActual === 'JURISDICCIONAL' || rolActual === 'ADMIN') {
    btnCsv.style.display = 'none';
  }
  // La barra se ajusta a lo que cada rol puede hacer: Guardar y Exportar solo
  // tienen sentido con un SINBA-SIS a la vista (la unidad, o un revisor con
  // una unidad elegida -- ver actualizarDock en sis06p_biovac_module.js, que
  // los muestra en ese caso). Sin eso no ocupan lugar en la barra.
  if (rolActual !== 'UNIDAD') {
    ['btnGuardarSIS06P', 'btnExportarSISCompleto', 'btnEnviarSIS06P', 'btnProgramarSIS06P', 'btnCancelarProgSIS06P', 'btnMarcarValidado'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.style.display = 'none';
    });
  }

  // aria-selected sigue a la clase .activo (que cambian varios módulos), y las flechas
  // izquierda/derecha, Inicio y Fin mueven entre las hojas visibles (patrón de pestañas).
  const sincronizarSeleccion = () => botones.forEach((b) => b.setAttribute('aria-selected', b.classList.contains('activo') ? 'true' : 'false'));
  if (typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(sincronizarSeleccion);
    botones.forEach((b) => obs.observe(b, { attributes: true, attributeFilter: ['class'] }));
  }
  sincronizarSeleccion();
  const dockHojas = document.getElementById('dockHojas');
  if (dockHojas) dockHojas.addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
    const visibles = botones.filter((b) => b.offsetParent !== null);
    const i = visibles.indexOf(document.activeElement);
    if (i < 0) return;
    ev.preventDefault();
    const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? visibles.length - 1
      : (i + (ev.key === 'ArrowRight' ? 1 : -1) + visibles.length) % visibles.length;
    visibles[j].focus();
    visibles[j].click();
  });

  function ocultarTodo() {
    botones.forEach((b) => b.classList.remove('activo'));
    if (window.SIS06PBiovac && window.SIS06PBiovac.actualizarDock) window.SIS06PBiovac.actualizarDock();
    document.getElementById('panelSIS06P').style.display = 'none';
    document.getElementById('panelCEH').style.display = 'none';
    document.getElementById('panelInfluenza').style.display = 'none';
    document.getElementById('panelCSV').style.display = 'none';
    document.getElementById('panelSeguimiento').style.display = 'none';
    document.getElementById('panelMovimiento').style.display = 'none';
    document.getElementById('panelSinMovimiento').style.display = 'none';
    document.getElementById('filaCabeceraMovimiento').style.display = 'none';
    document.getElementById('filaBotonesCabecera').style.display = 'none';
    // El estado del Movimiento es de esa hoja: no se queda en el título cuando se cambia a otra (el SIS-06-P tiene el suyo)
    const badgeMov = document.getElementById('badgeEstado');
    if (badgeMov) { badgeMov.textContent = ''; badgeMov.className = 'estado-badge'; }
    document.getElementById('panelImportador').style.display = 'none';
    document.getElementById('btnAbrirImportador').style.display = 'none';
    sincronizarDockMovimientoExtras();
    const avisoDerivado = document.getElementById('avisoMovimientoDerivado');
    if (avisoDerivado) avisoDerivado.style.display = 'none';
  }

  // El cierre guiado del municipal (municipal_guiado.js) necesita ocultar las
  // hojas viejas al pasar a sus propios paneles.
  window.__sisOcultarTodo = ocultarTodo;

  btnSis.addEventListener('click', () => {
    ocultarTodo();
    btnSis.classList.add('activo');
    document.getElementById('panelSIS06P').style.display = 'block';
    if (wrapRevision) wrapRevision.style.display = veRevision ? 'flex' : 'none';
    if (!_sis06pInicializado) {
      _sis06pInicializado = true;
      window.SIS06PBiovac.init();
    } else {
      window.SIS06PBiovac.render();
    }
  });

  btnMov.addEventListener('click', () => {
    ocultarTodo();
    btnMov.classList.add('activo');
    if (wrapRevision) wrapRevision.style.display = veRevision ? 'flex' : 'none';
    // "Importar histórico" espera el Excel oficial de Movimiento de
    // Biológico a nivel MUNICIPIO -- una unidad nunca tiene ese archivo
    // (su fuente es el paloteo SIS-06-P/Influenza capturado aquí mismo),
    // así que el botón no aplica para rol UNIDAD.
    document.getElementById('btnAbrirImportador').style.display = rolActual === 'UNIDAD' ? 'none' : 'inline-flex';
    cargarMovimiento();
    // El estatus del SINBA-SIS (Validar/Enviar de la barra) debe estar cargado aunque se entre directo a Movimiento
    if (!_sis06pInicializado) refrescarHojasSIS();
  });

  // SIS-SS-CE-H e Influenza son hojas derivadas (solo lectura): se pintan
  // desde las cachés de SIS06PBiovac, sin tocar el paloteo que se esté
  // tecleando (por eso llaman renderCEH/renderInfluenza, nunca render()).
  function abrirHojaDerivada(btn, panelId, renderFn) {
    return async () => {
      ocultarTodo();
      btn.classList.add('activo');
      document.getElementById(panelId).style.display = 'block';
      if (wrapRevision) wrapRevision.style.display = veRevision ? 'flex' : 'none';
      if (!_sis06pInicializado) { _sis06pInicializado = true; await window.SIS06PBiovac.init(); }
      window.SIS06PBiovac[renderFn]();
    };
  }
  btnCeh.addEventListener('click', abrirHojaDerivada(btnCeh, 'panelCEH', 'renderCEH'));
  btnInf.addEventListener('click', abrirHojaDerivada(btnInf, 'panelInfluenza', 'renderInfluenza'));

  btnCsv.addEventListener('click', async () => {
    ocultarTodo();
    btnCsv.classList.add('activo');
    document.getElementById('panelCSV').style.display = 'block';
    if (wrapRevision) wrapRevision.style.display = veRevision ? 'flex' : 'none';
    if (!_sis06pInicializado) { _sis06pInicializado = true; await window.SIS06PBiovac.init(); }
    window.SIS06PBiovac.renderCSVPreview();
  });

  if (btnSeg) {
    btnSeg.addEventListener('click', () => {
      ocultarTodo();
      btnSeg.classList.add('activo');
      document.getElementById('panelSeguimiento').style.display = 'block';
      // "Unidad a revisar" filtra Movimiento/SIS-06-P/CSV de UNA CLUES --
      // Seguimiento en cambio muestra el estatus de TODAS a la vez, así que
      // el selector no aplica aquí (reportado: aparecía sin venir a cuento).
      if (wrapRevision) wrapRevision.style.display = 'none';
      if (window.SIS06PDashboard) window.SIS06PDashboard.render();
    });
  }

  // rol UNIDAD: #selUnidad ES su propia CLUES (bloqueado, una sola opción),
  // así que sigue siendo la fuente para SIS-06-P/CSV en ese caso. Roles
  // revisores: #selUnidad ahora es SOLO el municipio/hospital de
  // Movimiento -- cambiar de unidad ahí ya no debe tocar SIS-06-P/CSV, eso
  // lo maneja #selUnidadRevision por separado.
  // Vuelve a leer lo de la unidad/mes/año elegidos y pinta la hoja activa.
  // init() relee TODO (capturas, ventana de envío, conciliación con
  // Movimiento): con solo render() la ventana y la conciliación se quedaban
  // con las del mes anterior al cambiar de mes/año.
  async function refrescarHojasSIS() {
    const hojas = [btnSis, btnCeh, btnInf, btnCsv];
    const enHojaSIS = hojas.some((b) => b && b.classList.contains('activo'));
    // En Movimiento no se dibuja el paloteo, pero el estatus del SINBA-SIS (y con él Validar/Enviar de la barra) es de la
    // unidad y el mes elegidos: se relee igual, en modo ligero. Antes se salía y la barra se quedaba con la unidad anterior.
    if (!enHojaSIS) {
      if (!btnMov.classList.contains('activo')) return;
      _sis06pInicializado = true;
      await window.SIS06PBiovac.init({ soloEstado: true });
      sincronizarDockMovimiento();
      return;
    }
    _sis06pInicializado = true;
    await window.SIS06PBiovac.init();
    if (btnCeh.classList.contains('activo')) window.SIS06PBiovac.renderCEH();
    if (btnInf.classList.contains('activo')) window.SIS06PBiovac.renderInfluenza();
    if (btnCsv.classList.contains('activo')) window.SIS06PBiovac.renderCSVPreview();
  }

  document.getElementById('selUnidad').addEventListener('change', async () => {
    if (rolActual !== 'UNIDAD') return;
    await refrescarHojasSIS();
  });

  // Cambiar la unidad a revisar (roles revisores únicamente) invalida la
  // caché de SIS06PBiovac: hay que releer sis06p_capturas/correcciones de
  // la CLUES recién seleccionada, no solo volver a pintar con datos viejos.
  if (selUnidadRevision) {
    selUnidadRevision.addEventListener('change', async () => {
      if (btnMov.classList.contains('activo')) { recargarMovimientoPorFiltro(); }
      await refrescarHojasSIS();
    });
  }

  // El Movimiento de Biológico se recarga solo al cambiar unidad/mes/año
  // (ver recargarMovimientoPorFiltro, registrado una sola vez al arrancar).
  // Aquí solo se refrescan las hojas del SINBA-SIS y el Seguimiento.
  function alCambiarMesOAnio() {
    actualizarChipPeriodo();
    refrescarHojasSIS();
    if (btnSeg.classList.contains('activo') && window.SIS06PDashboard) window.SIS06PDashboard.render();
  }
  document.getElementById('selMes').addEventListener('change', alCambiarMesOAnio);
  document.getElementById('selAnio').addEventListener('change', alCambiarMesOAnio);

  // SIS-06-P es la sección base para UNIDAD (entra directo a capturar);
  // los roles revisores entran directo a Seguimiento (para qué vinieron).
  // Al refrescar la página se regresa a la hoja que se estaba trabajando (por pestaña del navegador).
  const CLAVE_HOJA = 'sis_hoja_activa';
  botones.forEach((b) => b && b.addEventListener('click', () => { try { sessionStorage.setItem(CLAVE_HOJA, b.id); } catch (e) { /* sin storage */ } }));
  let hojaGuardada = null;
  try { hojaGuardada = sessionStorage.getItem(CLAVE_HOJA); } catch (e) { /* sin storage */ }
  const btnRecordado = botones.find((b) => b && b.id === hojaGuardada && b.style.display !== 'none');
  if (rolActual === 'UNIDAD') {
    (btnRecordado && btnRecordado !== btnCsv ? btnRecordado : btnSis).click();
  } else if (btnRecordado === btnSeg && btnSeg) {
    btnSeg.click();
  } else if ((rolActual === 'MUNICIPAL' || rolActual === 'JURISDICCIONAL') && window.MunicipalGuiado) {
    // El municipal (y la jurisdicción, con sus hospitales) entra al cierre guiado en 4 pasos (ver municipal_guiado.js).
    window.MunicipalGuiado.init();
  } else if (btnSeg) {
    btnSeg.click();
  }
}

// ---------------------------------------------------------------------------
// Alerta de correcciones jurisdiccionales pendientes de revisar -- se
// consulta por unidad (no por el movimiento que esté abierto en pantalla),
// para que se note aunque la corrección haya sido sobre un mes distinto al
// que el usuario está viendo ahora mismo. Queda visible hasta que alguien
// la reconoce a propósito (biovac_reconocer_correccion) -- ver comentario
// en biovac_jurisdiccion.sql sobre por qué "haberla visto" no basta.
// ---------------------------------------------------------------------------

// aplicadas_b/desechadas_b son la dosis "completa" (adulto) en biológicos
// SPLIT_DOSE (Hepatitis B, COVID Moderna) -- el mL exacto varía por
// biológico (ver ML_DOSIS_FRACCIONADA), así que aquí se usa un texto
// genérico en vez de un mL fijo que sería incorrecto para alguno de ellos.
const FIELD_LABEL = {
  recibido_frascos: 'Recibido', aplicadas_a: 'Dosis aplicadas', aplicadas_b: 'Dosis aplicadas (dosis completa)',
  desechadas_a: 'Dosis desechadas', desechadas_b: 'Dosis desechadas (dosis completa)', observaciones: 'Observaciones'
};
const CATEGORIA_LABEL_CORTA = { NORMAL: 'Normal', ARF: 'A.R.F.', CANJE: 'Canje' };

async function cargarCorreccionesPendientes() {
  // Una sola llamada para todas las unidades (antes: una RPC por unidad, 37 mil llamadas en total).
  // Si la función por lote no existiera aún en la BD, se cae al camino anterior para no perder el aviso.
  const nombrePorId = new Map(estado.unidades.map((u) => [u.id, u.nombre]));
  let filas = null;
  if (estado.unidades.length) {
    const { data, error } = await estado.db.rpc('biovac_correcciones_pendientes_lote', { p_unidad_ids: estado.unidades.map((u) => u.id) });
    if (!error) filas = (data || []).map((c) => ({ ...c, unidad_nombre: nombrePorId.get(c.unidad_id) }));
    else console.warn('[BioVac] RPC por lote no disponible, se consulta unidad por unidad:', error);
  } else {
    filas = [];
  }
  if (filas === null) {
    const listas = await Promise.all(estado.unidades.map(async (u) => {
      const { data, error } = await estado.db.rpc('biovac_correcciones_pendientes', { p_unidad_id: u.id });
      if (error) { console.error('[BioVac] Error consultando correcciones pendientes:', error); return []; }
      return (data || []).map((c) => ({ ...c, unidad_nombre: u.nombre }));
    }));
    filas = listas.flat();
  }
  estado.correccionesPendientes = filas.sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en));
  renderCorreccionesPendientes();
}

function renderCorreccionesPendientes() {
  const lista = estado.correccionesPendientes || [];
  const cont = document.getElementById('alertaCorreccionesPendientes');
  if (!lista.length) { cont.style.display = 'none'; return; }
  cont.style.display = 'block';
  // Jurisdicción solo da por revisadas las de sus hospitales (es su «municipal»); las de unidades de un municipio las consulta.
  const esJurisdiccion = estado.perfil?.rol === 'JURISDICCIONAL';
  const municipioDe = new Map((estado.unidades || []).map((u) => [u.id, u.municipio]));
  const leToca = (c) => !esJurisdiccion || MUNICIPIOS_HOSPITAL.indexOf(municipioDe.get(c.unidad_id)) >= 0;
  const soloConsulta = !lista.every(leToca);
  document.getElementById('alertaCorreccionesTitulo').innerHTML = soloConsulta
    ? `<span id="alertaCorreccionesCount">${lista.length}</span> corrección(es) de revisión sin confirmar en las unidades`
    : `Jurisdicción corrigió <span id="alertaCorreccionesCount">${lista.length}</span> dato(s) que debes revisar`;
  document.getElementById('alertaCorreccionesNota').textContent = soloConsulta
    ? 'Es para que les des seguimiento: les toca confirmarlas en cada municipio.'
    : 'Verifica cada cambio contra lo que realmente pasó en tu unidad y márcalo como revisado.';
  document.getElementById('btnReconocerTodasCorrecciones').hidden = soloConsulta;
  pintarPlegadoCorrecciones(lista.length);
  document.getElementById('alertaCorreccionesLista').innerHTML = lista.map((c) => `
    <div class="correccion-pendiente-item">
      <div class="info">
        <b>${(c.biologico || 'Biológico').replace(/\n/g, ' ')}</b> — lote ${escHtmlBV(c.numero_lote || '—')} (${CATEGORIA_LABEL_CORTA[c.categoria] || c.categoria || '—'}) — ${estado.unidades.length > 1 ? escHtmlBV(c.unidad_nombre) + ' — ' : ''}${MESES.find((m) => m.v === c.mes)?.l || c.mes} ${c.anio}
        <span class="detalle">${FIELD_LABEL[c.campo] || c.campo}: <span class="cambio">${escHtmlBV(c.valor_anterior ?? '—')} → ${escHtmlBV(c.valor_nuevo ?? '—')}</span></span>
        <span class="meta">Por ${escHtmlBV(c.usuario)} el ${new Date(c.creado_en).toLocaleString('es-MX')} · Motivo: ${escHtmlBV(c.motivo)}</span>
      </div>
      ${leToca(c) ? `<button class="btn-mini btn-secundario" data-action="reconocer-correccion" data-correccion="${c.correccion_id}"><span class="material-symbols-rounded">check</span> Enterado</button>` : ''}
    </div>`).join('');
}

// Con pocas correcciones se ven de una vez; con muchas quedan plegadas para no tapar el trabajo del mes.
function pintarPlegadoCorrecciones(total) {
  const boton = document.getElementById('btnVerCorrecciones');
  const lista = document.getElementById('alertaCorreccionesLista');
  const muchas = total > 3;
  const abierta = !muchas || boton.getAttribute('aria-expanded') === 'true';
  boton.hidden = !muchas;
  lista.hidden = !abierta;
  boton.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">${abierta ? 'expand_less' : 'expand_more'}</span> ${abierta ? 'Ocultar' : `Ver los ${total} cambios`}`;
}

async function reconocerCorreccion(correccionId) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const { error } = await estado.db.rpc('biovac_reconocer_correccion', { p_correccion_id: correccionId, p_usuario: usuario });
  if (error) { toast('No se pudo marcar como revisado: ' + error.message, 'error'); return; }
  estado.correccionesPendientes = (estado.correccionesPendientes || []).filter((c) => c.correccion_id !== correccionId);
  renderCorreccionesPendientes();
}

async function reconocerTodasCorrecciones() {
  const usuario = usuarioActual();
  if (!usuario) return;
  const movimientos = [...new Set((estado.correccionesPendientes || []).map((c) => c.movimiento_id))];
  if (!movimientos.length) return;
  await Promise.all(movimientos.map((mid) => estado.db.rpc('biovac_reconocer_correcciones_movimiento', { p_movimiento_id: mid, p_usuario: usuario })));
  toast('Correcciones marcadas como revisadas.', 'ok');
  estado.correccionesPendientes = [];
  renderCorreccionesPendientes();
}

// ---------------------------------------------------------------------------
// Cargar / renderizar movimiento
// ---------------------------------------------------------------------------

// "El SIS de una unidad" (paloteo SIS-06-P + Movimiento de Biológico + CSV +
// SIS-SS-CE-H + Influenza) es lo que un revisor (MUNICIPAL/JURISDICCIONAL/
// ADMIN) puede ver Y EDITAR por unidad -- pero solo Movimiento de Biológico
// es lo que además se concentra hacia arriba (unidad -> municipal ->
// jurisdiccional). Por eso Movimiento tiene DOS fuentes posibles: el
// municipio/hospital pseudo de #selUnidad (su propia captura, de siempre) o,
// si el revisor eligió una unidad real en #selUnidadRevision, el Movimiento
// de ESA unidad -- RLS ya le da lectura/escritura ahí (biovac_movimientos_
// write ya cubre MUNICIPAL sobre cualquier unidad de su municipio, y
// JURISDICCIONAL/ADMIN sobre todas), aquí solo falta poder apuntar a ella.
function unidadIdMovimientoActivo() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (rol !== 'UNIDAD') {
    const selRevision = document.getElementById('selUnidadRevision');
    if (selRevision && selRevision.value) return selRevision.value;
  }
  return document.getElementById('selUnidad').value;
}

// Desde el arranque por unidad (octubre 2026) el municipio NUNCA se queda con
// vacuna: lo que llega se reparte por unidad en la misma requisición, así que
// su Movimiento ya no se captura -- es la suma de sus unidades (mismo criterio
// que biovac_cuenta_para_jurisdiccion en la base). Excepción: un municipio/
// hospital que todavía no tiene ninguna unidad con CLUES real conserva su fila.
// ADMIN siempre puede entrar (mantenimiento).
function movimientoEsDerivado(unidadId, anio, mes) {
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (rol === 'ADMIN' || rol === 'UNIDAD') return false;
  const u = (estado.unidades || []).find((x) => x.id === unidadId);
  if (!u || !u.clues || !u.clues.startsWith('JS1-')) return false;
  const primerDiaMes = `${anio}-${String(mes).padStart(2, '0')}-01`;
  // Los hospitales (HENM, NHG) capturan en su propia cuenta desde antes (sis_config.inicio_captura_hospitales): desde
  // ese mes su fila JS1- ya no se captura ni se suma (mismo criterio que biovac_cuenta_para_jurisdiccion).
  const esHospital = MUNICIPIOS_HOSPITAL.indexOf(u.municipio) >= 0;
  // Los municipios (no hospitales) ya NO son derivados: desde octubre su Movimiento se arma con las unidades pero
  // es editable (recibido / aplicadas / desechadas) y lo cierra el municipal. Ver movimientoDelMunicipioPorUnidades().
  if (!esHospital) return false;
  const inicio = estado.inicioHospitales || '2026-09-01';
  if (primerDiaMes < inicio) return false;
  return (estado.unidadesClues || []).some((x) => x.municipio === u.municipio);
}

// ¿El Movimiento a la vista es el del MUNICIPIO (fila JS1-) de un mes con captura por unidad? Ese se arma con las
// unidades: la existencia anterior viene del mes pasado y no se edita; recibido, aplicadas y desechadas sí.
function movimientoDelMunicipioPorUnidades(mv) {
  const m = mv || estado.movimiento;
  if (!m || !m.unidad_id) return false;
  const u = (estado.unidades || []).find((x) => x.id === m.unidad_id);
  if (!u || !u.clues || !u.clues.startsWith('JS1-') || MUNICIPIOS_HOSPITAL.indexOf(u.municipio) >= 0) return false;
  return `${m.anio}-${String(m.mes).padStart(2, '0')}-01` >= (estado.inicioPorUnidad || '2026-10-01');
}

function toggleSeccionesVisible() {
  const toggle = document.getElementById('toggleSeccionUnidad');
  return Boolean(toggle && toggle.style.display !== 'none');
}

// La página muestra el Movimiento cuando su pestaña está activa -- o siempre,
// si no hay pestañas.
function seccionMovimientoActiva() {
  if (!toggleSeccionesVisible()) return true;
  return document.getElementById('btnSeccionMovimiento').classList.contains('activo');
}

// Al cambiar unidad/año/mes con el Movimiento a la vista se vuelve a abrir
// solo. Es el mismo gesto que antes hacía el botón "Cargar movimiento":
// también suelta cualquier corrección abierta del mes anterior.
function recargarMovimientoPorFiltro() {
  if (!seccionMovimientoActiva()) return;
  estado.correccionBatchId = null;
  estado.correccionEsJurisdiccional = false;
  cargarMovimiento();
}

// Mientras se consulta (puede tardar unos segundos) se muestra un aviso en lugar de una pantalla en blanco.
async function cargarMovimiento() {
  const aviso = document.getElementById('panelCargandoMov');
  if (aviso) aviso.style.display = 'flex';
  try { await cargarMovimientoInterno(); } finally { if (aviso) aviso.style.display = 'none'; }
}

async function cargarMovimientoInterno() {
  const unidadId = unidadIdMovimientoActivo();
  const anio = Number(document.getElementById('selAnio').value);
  const mes = Number(document.getElementById('selMes').value);
  if (!unidadId) return;

  const avisoDerivado = document.getElementById('avisoMovimientoDerivado');
  if (avisoDerivado) avisoDerivado.style.display = 'none';
  if (unidadId !== UNIDAD_JURISDICCION && movimientoEsDerivado(unidadId, anio, mes)) {
    estado.movimiento = null;
    ['panelMovimiento', 'panelSinMovimiento', 'filaCabeceraMovimiento', 'filaBotonesCabecera', 'panelImportador']
      .forEach((id) => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    if (avisoDerivado) avisoDerivado.style.display = 'block';
    sincronizarDockMovimiento();
    return;
  }

  if (unidadId === UNIDAD_JURISDICCION) { await cargarMovimientoJurisdiccional(anio, mes); return; }

  const { data: movimiento, error } = await estado.db.from('biovac_movimientos')
    .select('*').eq('unidad_id', unidadId).eq('anio', anio).eq('mes', mes).maybeSingle();
  if (error) { toast('Error: ' + error.message, 'error'); return; }
  // Si mientras llegaba la lectura el usuario cambió de unidad, año o mes, esta respuesta es de otra unidad: no se pinta.
  if (unidadIdMovimientoActivo() !== unidadId || Number(document.getElementById('selAnio').value) !== anio || Number(document.getElementById('selMes').value) !== mes) return;

  // Si el usuario ya cambió a otra pestaña (SIS-06-P/CSV/Seguimiento) mientras
  // esta consulta estaba en vuelo, no hay que pintar nada de Movimiento --
  // de lo contrario el panel reaparece encima de la pestaña que sí está
  // activa ahora, sin importar a cuál se haya cambiado (bug reportado: el
  // panel de Movimiento se despliega solo, sin importar la pestaña).
  const btnMovAlTerminar = document.getElementById('btnSeccionMovimiento');
  if (btnMovAlTerminar && !btnMovAlTerminar.classList.contains('activo')) return;

  if (!movimiento) {
    estado.movimiento = null;
    document.getElementById('panelMovimiento').style.display = 'none';
    document.getElementById('filaCabeceraMovimiento').style.display = 'none';
    document.getElementById('filaBotonesCabecera').style.display = 'none';
    document.getElementById('panelSinMovimiento').style.display = 'block';
    // La unidad no abre el Movimiento de un mes que todavía no está abierto para captura (mismo candado que SIS-06-P)
    const fueraVentana = Boolean(estado.perfil && estado.perfil.rol === 'UNIDAD' && window.SIS06PBiovac
      && window.SIS06PBiovac.fueraDeVentana && window.SIS06PBiovac.fueraDeVentana());
    const btnIni = document.getElementById('btnIniciarMovimiento');
    const notaIni = document.getElementById('notaSinMovimiento');
    if (btnIni) btnIni.disabled = fueraVentana;
    if (notaIni) {
      notaIni.style.display = fueraVentana ? 'block' : 'none';
      notaIni.textContent = fueraVentana ? 'Este mes está fuera de su ventana de captura: el aviso de arriba dice desde cuándo puedes llenarlo. Tu Movimiento se abre junto con tu SIS-06-P.' : '';
    }
    sincronizarDockMovimiento();
    document.getElementById('btnAbrirImportador').style.display = ((estado.perfil && estado.perfil.rol === 'UNIDAD')
      || (movimientoDelMunicipioPorUnidades({ unidad_id: unidadId, anio, mes }) && !(estado.perfil && estado.perfil.rol === 'ADMIN'))) ? 'none' : 'inline-flex';
    return;
  }
  document.getElementById('panelSinMovimiento').style.display = 'none';

  estado.movimiento = movimiento;
  // Si el mes ya estaba EN_CORRECCION desde antes de esta carga (se
  // recargó la página, o lo reabrió otra sesión), se recupera si el batch
  // abierto es jurisdiccional -- si no se detecta aquí, un guardado por
  // celda caería por error en el camino normal (sin auditar por campo).
  if (movimiento.estado === 'EN_CORRECCION' && !estado.correccionBatchId) {
    const { data: marcador } = await estado.db.from('biovac_correcciones')
      .select('cascade_batch_id, tipo').eq('movimiento_id', movimiento.id).eq('tipo', 'CORRECCION_JURISDICCIONAL')
      .is('campo', null).order('creado_en', { ascending: false }).limit(1).maybeSingle();
    estado.correccionBatchId = marcador?.cascade_batch_id || null;
    estado.correccionEsJurisdiccional = Boolean(marcador?.cascade_batch_id);
  }
  await cargarRenglones();
  estado.anteriorEditable = await calcularAnteriorEditable(unidadId, anio, mes);
  estado.aporteUnidades = null;
  estado.requisicionPorLote = null;
  if (movimientoDelMunicipioPorUnidades(movimiento) && estado.perfil && estado.perfil.rol !== 'UNIDAD') {
    try { await cargarAporteUnidades(movimiento); } catch (e) { console.warn('[BioVac] No se pudo cargar el desglose por unidad:', e); estado.aporteUnidades = null; }
  }
  if (estado.perfil && estado.perfil.rol === 'UNIDAD') {
    await cargarSIS06PTotalesParaComparar(anio, mes);
    if (window.SIS06PBiovac) window.SIS06PBiovac.aplicarResponsable();
  }
  render();
  cargarCorreccionesJurisdiccion(false);
  if (movimiento.estado === 'BORRADOR' && !movimientoBloqueadoParaUnidad()) {
    // Pseudo-unidad (municipio/hospital, clues 'JS1-...') -> reparto a nivel
    // municipio (requi_distribucion_municipio); CLUES real -> reparto a
    // nivel unidad de salud (requi_distribucion_unidad). No depende del rol
    // de quien mira: un MUNICIPAL revisando el Movimiento de una unidad real
    // (vía #selUnidadRevision) también debe recibir el reparto por CLUES,
    // nunca el de todo su municipio completo.
    const unidad = estado.unidades.find((u) => u.id === unidadId);
    const esPseudoMunicipio = unidad && unidad.clues && unidad.clues.startsWith('JS1-');
    // Desde octubre el municipio NO recibe su requisición por su cuenta: cada unidad recibe la suya y de ahí se arma el
    // Movimiento del municipio. Precargarlo también aquí contaría dos veces lo mismo.
    if (esPseudoMunicipio) { if (!movimientoDelMunicipioPorUnidades()) await ofrecerCargaDesdeRequisiciones(); }
    else if (unidad) await ofrecerCargaDesdeRequisicionesUnidad(unidad.clues);
  }
}

// ---------------------------------------------------------------------------
// Subtotal comparativo con SIS-06-P (Fase 3): la unidad ahora captura su
// concentrado mensual SIS-06-P en la misma ventana (ver §4/§6 del plan) --
// junto al Total café de cada biológico se muestra cuánto reportó ahí, solo
// informativo, sin bloquear el guardado de ninguno de los dos lados.
// ---------------------------------------------------------------------------

// El cruce entre la `clave` de catálogo de BioVac y el grupo `biologico` de
// sis_variables vive en la tabla sis_biovac_mapa (validada contra ambos
// catálogos al crearla, ver supabase/sis06p_reconciliacion.sql) y el
// paloteo-vs-aplicado lo calcula el RPC sis06p_comparativo -- la MISMA fuente
// que usa el servidor para bloquear el envío/validación. Antes este mapeo
// estaba escrito a mano aquí con nombres que NO existían tal cual en
// sis_variables ('HEXAVALENTE', 'ROTAVIRUS', 'SRP', 'TD'...), así que la
// mitad de los biológicos siempre marcaban paloteo=0.
//
// estado.sis06pTotales[claveBiovac] = { paloteo, claves } -- `paloteo` es el
// total del GRUPO DE CONCILIACIÓN y `claves` todas las claves BioVac que lo
// comparten: COVID Moderna + Pfizer (un solo grupo en SIS-06-P) y, por regla
// federal, SR + SRP y DPT + TdPa (si se aplica SRP en lugar de SR, el paloteo
// lo reporta como SR pero Movimiento lo da de baja como SRP: solo cuadran
// juntos). Todo
// biológico mapeado tiene entrada aunque el paloteo sea 0: capturar dosis
// aplicadas en Movimiento sin paloteo ES una diferencia y debe avisarse.
async function cargarSIS06PTotalesParaComparar(anio, mes) {
  estado.sis06pTotales = {};
  // Se guarda junto a los totales (misma llamada, mismo captura) el estado
  // ENVIADO/VALIDADO del concentrado SIS-06-P de este mes -- lo usa render()
  // para no dejar exportar/imprimir el Excel oficial (SIS-06-P + Movimiento)
  // desde ESTA pestaña hasta que el municipal lo haya validado.
  estado.sis06pEstadoActual = 'BORRADOR';
  const clues = estado.perfil.clues;
  if (!clues) return;
  try {
    const [{ data: captura }, { data: mapa, error: errMapa }, { data: comparativo, error: errComp }] = await Promise.all([
      estado.db.from('sis06p_capturas').select('estado, envio_programado_en, envio_programado_para, programacion_autorizada_en, capturado_por').eq('clues', clues).eq('mes', mes).eq('anio', anio).maybeSingle(),
      estado.db.from('sis_biovac_mapa').select('biovac_clave, grupo_conciliacion, etiqueta'),
      estado.db.rpc('sis06p_comparativo', { p_mes: mes, p_anio: anio, p_clues: clues })
    ]);
    // «PROGRAMADO»: la unidad cerró y programó el envío (BORRADOR congelado hasta que salga solo): para ella es solo lectura.
    estado.sisResponsable = { clave: `${clues}|${anio}|${mes}`, nombre: (captura && captura.capturado_por) || '' };
    estado.sis06pEstadoActual = captura ? ((captura.estado === 'BORRADOR' && captura.envio_programado_en) ? 'PROGRAMADO' : captura.estado) : 'BORRADOR';
    estado.sis06pProgramadoPara = captura && captura.envio_programado_en ? captura.envio_programado_para : null;
    estado.sis06pProgramadoAutorizada = Boolean(captura && captura.envio_programado_en && captura.programacion_autorizada_en);
    if (errMapa) throw errMapa;
    if (errComp) throw errComp;

    const clavesPorGrupo = {};
    const etiquetaPorGrupo = {};
    (mapa || []).forEach((m) => {
      (clavesPorGrupo[m.grupo_conciliacion] = clavesPorGrupo[m.grupo_conciliacion] || []).push(m.biovac_clave);
      etiquetaPorGrupo[m.grupo_conciliacion] = m.etiqueta;
    });
    const paloteoPorGrupo = {};
    const ajusteAplicadoPorGrupo = {};
    const ajustePaloteoPorGrupo = {};
    (comparativo || []).forEach((f) => {
      paloteoPorGrupo[f.grupo] = Number(f.paloteo) || 0;
      ajusteAplicadoPorGrupo[f.grupo] = Number(f.ajuste_aplicado) || 0;
      ajustePaloteoPorGrupo[f.grupo] = Number(f.ajuste_paloteo) || 0;
    });

    Object.entries(clavesPorGrupo).forEach(([grupo, claves]) => {
      claves.forEach((clave) => {
        estado.sis06pTotales[clave] = {
          paloteo: paloteoPorGrupo[grupo] || 0, claves, etiqueta: etiquetaPorGrupo[grupo],
          // Comodín de sustitución (SRP como SR / TdPa como DPT), ya sumado por
          // el servidor al lado que corresponde -- aquí solo se replica al
          // recalcular en vivo lo que se está tecleando.
          ajusteAplicado: ajusteAplicadoPorGrupo[grupo] || 0, ajustePaloteo: ajustePaloteoPorGrupo[grupo] || 0
        };
      });
    });
  } catch (err) {
    console.error('[SIS-06-P] Error al cargar totales para comparar:', err);
  }
}

// ---------------------------------------------------------------------------
// Renglón jurisdiccional: la MISMA tabla de captura, en modo solo lectura,
// armada sumando los renglones de las unidades de la jurisdicción lote por
// lote y Estatus por Estatus -- no es un biovac_movimientos real (no tiene
// id, no se puede cerrar/corregir/exportar desde aquí), así que no se
// guarda en la base ni se le puede editar nada; se recalcula siempre en
// vivo con biovac_concentrado_jurisdiccion (el mismo RPC que ya usa
// Concentrado Biológico, aquí incluyendo también BORRADOR/EN_CORRECCION
// para no quedar vacío a media captura -- cada renglón que dependa de una
// unidad aún no cerrada queda marcado en "Observaciones" como provisional).
// ---------------------------------------------------------------------------

async function cargarMovimientoJurisdiccional(anio, mes) {
  const jurisdiccionId = estado.unidades[0]?.jurisdiccion_id;
  if (!jurisdiccionId) { toast('No se pudo determinar la jurisdicción de tu perfil.', 'error'); return; }

  // Los lotes siguen siendo 100% calculados en vivo sumando las unidades
  // (nunca se duplican/guardan aparte) -- pero el movimiento jurisdiccional
  // en sí es una entidad real de la que jurisdicción es responsable, así
  // que su cabecera (responsable, fecha de corte) sí vive en su propia
  // tabla (biovac_movimientos_jurisdiccionales), editable. Primer paso
  // hacia que, a futuro, la suma de las unidades arme un movimiento
  // jurisdiccional completo y editable por derecho propio.
  const [{ data, error }, { data: cabecera, error: errCabecera }] = await Promise.all([
    window.rpcPorBloques(estado.db, 'biovac_concentrado_jurisdiccion', {
      p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_incluir_borrador: true
    }),
    estado.db.from('biovac_movimientos_jurisdiccionales')
      .select('*').eq('jurisdiccion_id', jurisdiccionId).eq('anio', anio).eq('mes', mes).maybeSingle()
  ]);
  if (error) { toast('Error: ' + error.message, 'error'); return; }
  if (errCabecera) { toast('Error: ' + errCabecera.message, 'error'); return; }

  document.getElementById('panelSinMovimiento').style.display = 'none';
  estado.correccionBatchId = null;
  estado.correccionEsJurisdiccional = false;
  estado.ultimasEdicionesJurisdiccion = new Map();
  estado.movimiento = {
    id: null, jurisdiccionId, anio, mes, estado: 'CONCENTRADO', fue_corregido: false,
    responsable_elaboracion: cabecera?.responsable_elaboracion || null,
    fecha_corte: cabecera?.fecha_corte || ultimoDiaMes(anio, mes)
  };
  estado.renglones = (data || []).map((f) => ({
    id: `${f.lote_id}::${f.categoria}`,
    categoria: f.categoria,
    existencia_anterior_frascos: f.existencia_anterior_frascos,
    recibido_frascos: f.recibido_frascos,
    aplicadas_a: f.aplicadas_a, aplicadas_b: f.aplicadas_b,
    desechadas_a: f.desechadas_a, desechadas_b: f.desechadas_b,
    existencia_final_frascos: f.existencia_final_frascos,
    observaciones: `${f.es_provisional ? 'Provisional — ' : ''}${f.unidades_cerradas}/${f.unidades_reportando} ${f.unidades_reportando === 1 ? 'municipio u hospital cerrado' : 'municipios u hospitales cerrados'}`,
    biovac_lotes: {
      id: f.lote_id, numero_lote: f.numero_lote, caducidad: f.caducidad,
      dosis_por_frasco_override: f.dosis_por_frasco_override, biologico_id: f.biologico_id
    }
  }));
  estado.renglones = BiovacEngine.ordenarPorRecepcion(estado.renglones, await BiovacEngine.cargarFechasRecepcion(estado.db));
  render();
}

// ---------------------------------------------------------------------------
// Puente opcional con Requisiciones (módulo aparte, requi_*.sql): si esa
// jurisdicción ya repartió lotes a este municipio para el mismo año/mes, se
// OFRECE cargarlos aquí como "recibido" -- nunca automático. Requisiciones
// está en fase de pruebas, así que el dato no se asume definitivo: se
// pregunta primero (mostrarModal) y el usuario decide.
//
// Biovac trabaja al nivel de MUNICIPIO (biovac_unidades tiene un renglón por
// municipio, no por unidad de salud), y requi_distribucion_municipio reparte
// exactamente a ese mismo nivel -- por eso el cruce es directo por
// `municipio`, sin necesitar CLUES. Solo se ofrecen biológicos que sí tienen
// equivalente en el catálogo de Biovac (requi_catalogo_biologicos.
// biovac_biologico_id) y que todavía no tengan un renglón NORMAL cargado en
// este movimiento (para no pisar una captura manual ya hecha).
// ---------------------------------------------------------------------------

// Antes se excluía cualquier biológico que ya tuviera UN renglón NORMAL
// para ese lote, sin importar si su "recibido" seguía en 0 -- un lote que
// ya traía existencia arrastrada del mes anterior (o una fila creada a
// mano sin llenar "recibido" todavía) contaba como "ya cargado" y el
// biológico ni siquiera aparecía en el modal, aunque Requisiciones sí
// hubiera repartido cantidad real (reportado por el usuario: BCG no se
// cargaba en el movimiento de Corregidora pese a tener reparto). Ahora
// solo se considera "ya cargado" si ese renglón YA tiene recibido > 0.
// Compartido por ambos niveles (municipio y unidad/CLUES).
function _lotesYaCargadosComoRecibido() {
  // Un lote cuenta como "ya cargado" si tiene recibido > 0 O si su renglón ya
  // nació de la requisición (observaciones "Cargado desde Requisiciones...")
  // aunque la unidad luego haya editado el recibido a 0 -- así una edición de
  // la unidad NUNCA se revierte con una precarga nueva.
  return new Set(
    estado.renglones.filter((r) => r.categoria === 'NORMAL'
      && (Number(r.recibido_frascos) > 0 || String(r.observaciones || '').indexOf('Cargado desde Requisiciones') === 0))
      .map((r) => r.biovac_lotes.biologico_id + '::' + _normLote(r.biovac_lotes.numero_lote))
  );
}

// Mayúsculas/espacios no distinguen lotes ("ab12 " y "AB12" son el mismo): evita duplicarlos.
function _normLote(n) { return String(n || '').trim().toUpperCase(); }

// La precarga hacia las unidades solo se ofrece desde la ÚLTIMA SEMANA del mes del
// Movimiento (y en meses ya pasados): antes de eso nadie captura su SIS y la requisición
// todavía puede cambiar -- lo precargado no se actualiza solo si luego se modifica.
function ventanaPrecargaAbierta(anio, mes, hoy = new Date()) {
  const ultimoDia = new Date(anio, mes, 0).getDate();
  const apertura = new Date(anio, mes - 1, ultimoDia - 6);
  return hoy >= apertura;
}

// Requisiciones captura TODO en frascos (piezas físicas recibidas), igual
// que BioVac -- dosis_por_frasco solo aplica a "aplicadas"/"desechadas"
// (conteo de dosis puestas/tiradas), nunca a "recibido". Antes se dividía
// la cantidad entre dosis_por_frasco como si viniera en dosis, así que un
// multidosis (ej. Hepatitis B, 10 dosis/frasco) con 11 frascos repartidos
// se cargaba como 1.1 -- reportado por el usuario con captura real.
function _candidatosDesdeReparto(reparto, folioOracle) {
  const yaCargados = _lotesYaCargadosComoRecibido();
  // Un mes puede tener varias entregas con el mismo lote: se SUMAN en un solo candidato
  // (si no, el segundo renglón sobrescribiría al primero al guardar).
  const porLote = new Map();
  reparto
    .filter((r) => r.requi_catalogo_biologicos.biovac_biologico_id)
    // "POR DEFINIR" es solo un marcador de cantidad en Requisiciones (aún sin lote real):
    // precargarlo crearía un lote falso en el Movimiento y, al asignar el lote real, el
    // recibido se contaría dos veces. Se espera a que tenga su número de lote.
    .filter((r) => _normLote(r.requi_lotes.numero_lote) !== '' && _normLote(r.requi_lotes.numero_lote) !== 'POR DEFINIR')
    .filter((r) => Number(r.cantidad) > 0)
    .forEach((r) => {
      const clave = r.requi_catalogo_biologicos.biovac_biologico_id + '::' + _normLote(r.requi_lotes.numero_lote);
      if (yaCargados.has(clave)) return;
      const previo = porLote.get(clave);
      if (previo) previo.frascos += Number(r.cantidad);
      else porLote.set(clave, {
        ...r, folioOracle,
        bio: estado.biologicos.find((b) => b.id === r.requi_catalogo_biologicos.biovac_biologico_id),
        frascos: Number(r.cantidad)
      });
    });
  return [...porLote.values()].filter((c) => c.bio);
}

// Con 1 solo lote un párrafo corrido se lee bien, pero con varios
// biológicos/lotes a la vez se volvía una sola oración larguísima sin
// ninguna separación visual -- ahora cada uno es su propia tarjeta, con
// el mismo dato de frascos que de verdad se va a guardar.
function _detalleHtmlCandidatos(candidatos) {
  return candidatos.map((c) => `
    <div class="modal-detalle-item">
      <span class="bio">${c.requi_catalogo_biologicos.nombre}</span>
      <div class="detalle-fila"><span>Lote ${escHtmlBV(c.requi_lotes.numero_lote)}</span><b>${c.frascos} frasco(s)</b></div>
    </div>
  `).join('');
}

async function _confirmarYCargarCandidatos(candidatos, { titulo, mensaje, informativo = false }) {
  // informativo (rol UNIDAD): la jurisdicción ya repartió esos lotes a la
  // unidad -- solo se AVISA que se van a precargar; no se puede rechazar. Ya
  // cargados en el Movimiento, la unidad sí puede editar las cantidades.
  // Nunca dos precargas a la vez (doble carga del Movimiento) ni escribir en un Movimiento
  // distinto al que se mostró si la persona cambió de unidad/mes con el aviso abierto.
  if (estado.precargando) return;
  estado.precargando = true;
  const movimientoId = estado.movimiento.id;
  try {
    const aceptar = await mostrarModal({
      titulo, mensaje, detalleHtml: _detalleHtmlCandidatos(candidatos),
      textoAceptar: informativo ? 'Entendido, precargar' : 'Sí, cargar', sinCancelar: informativo
    });
    if (!aceptar && !informativo) return;
    if (!estado.movimiento || estado.movimiento.id !== movimientoId) return;
    await _precargarCandidatos(candidatos, movimientoId);
  } finally {
    estado.precargando = false;
  }
}

async function _precargarCandidatos(candidatos, movimientoId) {
  let cargados = 0;
  mostrarCargando(`Cargando ${candidatos.length} lote(s) desde Requisiciones…`);
  try {
    for (const c of candidatos) {
      const bio = c.bio;
      if (!bio) continue;
      const frascos = c.frascos;

      const numeroLote = _normLote(c.requi_lotes.numero_lote);
      const { data: delBio, error: errSel } = await estado.db.from('biovac_lotes')
        .select('id, numero_lote').eq('biologico_id', bio.id);
      if (errSel) continue;
      let lote = (delBio || []).find((l) => _normLote(l.numero_lote) === numeroLote);
      if (!lote) {
        const { data: nuevo, error: errIns } = await estado.db.from('biovac_lotes')
          .insert({ biologico_id: bio.id, numero_lote: numeroLote, caducidad: c.requi_lotes.caducidad })
          .select('id').single();
        if (errIns) continue;
        lote = nuevo;
      }

      // upsert (no insert) -- el lote puede ya traer un renglón con recibido
      // en 0 (existencia arrastrada del mes anterior, o una fila creada a
      // mano) que la unicidad (movimiento_id, lote_id, categoria) rechazaría
      // como duplicado; aquí sí se debe completar ese "recibido" en vez de
      // fallar. existencia_anterior_frascos no se toca (no va en el payload),
      // así que un arrastre ya cargado no se pierde -- y existencia_final se
      // recalcula sola vía trigger (biovac_calc_existencia_final).
      const { error: errRenglon } = await estado.db.from('biovac_renglones').upsert({
        movimiento_id: movimientoId, lote_id: lote.id, categoria: 'NORMAL',
        recibido_frascos: frascos,
        observaciones: `Cargado desde Requisiciones (${frascos} frasco(s))`
          + (c.folioOracle ? ` · folio ${c.folioOracle}` : '')
      }, { onConflict: 'movimiento_id,lote_id,categoria' });
      if (!errRenglon) cargados++;
    }
  } finally {
    ocultarCargando();
  }

  if (cargados) {
    toast(`${cargados} lote(s) cargado(s) desde Requisiciones.`, 'ok');
    await cargarRenglones();
    render();
  } else {
    toast('No se pudo cargar ningún lote desde Requisiciones.', 'error');
  }
}

async function ofrecerCargaDesdeRequisiciones() {
  const unidad = estado.unidades.find((u) => u.id === estado.movimiento.unidad_id);
  if (!unidad) return;

  // Un mes puede tener varias entregas (cada una es su propia requisición): se juntan todas.
  const { data: reqsMes } = await estado.db.from('requi_requisiciones')
    .select('id, folio_oracle')
    .eq('anio', estado.movimiento.anio).eq('mes', estado.movimiento.mes).order('entrega');
  if (!reqsMes || !reqsMes.length) return;
  const requisicion = { ids: reqsMes.map((r) => r.id), folio_oracle: reqsMes.map((r) => r.folio_oracle).filter(Boolean).join(', ') || null };

  const { data: reparto, error } = await estado.db.from('requi_distribucion_municipio')
    .select(`cantidad, requi_catalogo_biologicos ( nombre, biovac_biologico_id ), requi_lotes ( numero_lote, caducidad )`)
    .in('requisicion_id', requisicion.ids).eq('municipio', unidad.municipio).gt('cantidad', 0);
  if (error || !reparto || !reparto.length) return;

  const candidatos = _candidatosDesdeReparto(reparto, requisicion.folio_oracle);
  if (!candidatos.length) return;

  await _confirmarYCargarCandidatos(candidatos, {
    titulo: 'Cargar recibido desde Requisiciones',
    mensaje: `Requisiciones ya repartió ${candidatos.length} lote(s) a este municipio para este mes`
      + (requisicion.folio_oracle ? ` (folio ${requisicion.folio_oracle})` : '') + '. '
      + '¿Deseas cargarlos aquí como recibido?'
  });
}

// ---------------------------------------------------------------------------
// Mismo puente con Requisiciones, ahora a nivel UNIDAD DE SALUD (CLUES) --
// requi_distribucion_unidad es el reparto municipio/hospital -> unidad real
// (requi_unidades.clues), un nivel más abajo del que usa
// ofrecerCargaDesdeRequisiciones (ese es municipio/hospital -> pseudo-unidad
// de Movimiento). Se activa para CUALQUIER movimiento de una CLUES real,
// sin importar qué rol lo esté viendo (UNIDAD capturando el suyo, o
// MUNICIPAL/JURISDICCIONAL/ADMIN revisándolo) -- ver cargarMovimiento().
// Si esa CLUES todavía no está dada de alta en requi_unidades (aún no hay
// reparto por unidad capturado en Requisiciones para su municipio), no pasa
// nada: mismo criterio de "silencio" que el nivel municipio.
// ---------------------------------------------------------------------------

// Desde el arranque por unidad (octubre 2026) el recibido de cada unidad es EXACTAMENTE lo que Requisiciones le repartió: lo
// deja igual el servidor (todas las entregas, COVID-19 incluido) y la unidad no lo teclea. Antes lo cargaba el navegador al abrir
// el Movimiento y la unidad podía cambiarlo.
function unidadDelMovimiento(m) {
  const mv = m || estado.movimiento;
  return mv ? (estado.unidades || []).find((x) => x.id === mv.unidad_id) : null;
}
function movimientoRecibeDeRequisicion(m) {
  const mv = m || estado.movimiento;
  if (!mv) return false;
  const u = unidadDelMovimiento(mv);
  if (u && u.clues && u.clues.startsWith('JS1-')) return false;
  // Los hospitales (HENM, NHG) también heredan su recibido de Requisiciones, desde su propio arranque.
  const hospital = Boolean(u && MUNICIPIOS_HOSPITAL.indexOf(u.municipio) >= 0);
  const inicio = hospital ? (estado.inicioHospitales || '2026-09-01') : (estado.inicioPorUnidad || '2026-10-01');
  return `${mv.anio}-${String(mv.mes).padStart(2, '0')}-01` >= inicio;
}
// El recibido es de solo lectura para la UNIDAD y, en los hospitales, también para la Jurisdicción (que los captura por ellos).
function recibidoSoloDeRequisicion() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (!movimientoRecibeDeRequisicion()) return false;
  const u = unidadDelMovimiento();
  const hospital = Boolean(u && MUNICIPIOS_HOSPITAL.indexOf(u.municipio) >= 0);
  return rol === 'UNIDAD' || (hospital && rol === 'JURISDICCIONAL');
}
async function sincronizarRecibidoDesdeRequisicion(unidadClues) {
  const m = estado.movimiento;
  const { data, error } = await estado.db.rpc('biovac_sincronizar_recibido_unidad', { p_clues: unidadClues, p_anio: m.anio, p_mes: m.mes });
  if (error) { console.warn('[BioVac] No se pudo sincronizar el recibido con Requisiciones:', error); return; }
  if (data && ((data.renglones_actualizados || 0) > 0 || (data.lotes_nuevos || 0) > 0 || (data.recibido_sin_respaldo_en_cero || 0) > 0)) {
    await cargarRenglones();
    render();
    toast('El recibido se actualizó con lo que Requisiciones asignó.', 'ok');
  }
}

async function ofrecerCargaDesdeRequisicionesUnidad(unidadClues) {
  if (!unidadClues) return;
  if (!ventanaPrecargaAbierta(estado.movimiento.anio, estado.movimiento.mes)) return;
  if (movimientoRecibeDeRequisicion()) { await sincronizarRecibidoDesdeRequisicion(unidadClues); return; }

  // Un mes puede tener varias entregas (cada una es su propia requisición): se juntan todas.
  const { data: reqsMes } = await estado.db.from('requi_requisiciones')
    .select('id, folio_oracle')
    .eq('anio', estado.movimiento.anio).eq('mes', estado.movimiento.mes).order('entrega');
  if (!reqsMes || !reqsMes.length) return;
  const requisicion = { ids: reqsMes.map((r) => r.id), folio_oracle: reqsMes.map((r) => r.folio_oracle).filter(Boolean).join(', ') || null };

  const { data: requiUnidad } = await estado.db.from('requi_unidades')
    .select('id').eq('clues', unidadClues).maybeSingle();

  const seleccion = `cantidad, requi_catalogo_biologicos ( nombre, biovac_biologico_id ), requi_lotes ( numero_lote, caducidad )`;
  let reparto = null;
  let error = null;
  if (requiUnidad) {
    ({ data: reparto, error } = await estado.db.from('requi_distribucion_unidad')
      .select(seleccion)
      .in('requisicion_id', requisicion.ids).eq('unidad_id', requiUnidad.id).gt('cantidad', 0));
  } else {
    // Hospitales (HENM, NHG): se manejan como municipios aparte y la requisición
    // les reparte a nivel DESTINO (requi_distribucion_municipio), no por unidad
    // -- su unidad recibe el reparto completo de su propio destino. Cualquier
    // otra unidad sin reparto por unidad simplemente no precarga nada.
    const unidadBiovac = (estado.unidades || []).find((u) => u.clues === unidadClues);
    if (!unidadBiovac || MUNICIPIOS_HOSPITAL.indexOf(unidadBiovac.municipio) < 0) return;
    ({ data: reparto, error } = await estado.db.from('requi_distribucion_municipio')
      .select(seleccion)
      .in('requisicion_id', requisicion.ids).eq('municipio', unidadBiovac.municipio).gt('cantidad', 0));
  }
  if (error || !reparto || !reparto.length) return;

  const candidatos = _candidatosDesdeReparto(reparto, requisicion.folio_oracle);
  if (!candidatos.length) return;

  const esUnidad = estado.perfil && estado.perfil.rol === 'UNIDAD';
  // Rol UNIDAD: aviso muy descriptivo (a petición explícita) de qué es un
  // "lote" -- con una analogía de manzanas, para quien nunca haya manejado
  // el concepto en otro sistema. Roles revisores (MUNICIPAL/JURISDICCIONAL/
  // ADMIN) ya conocen el término -- mismo aviso corto que a nivel municipio.
  const mensaje = esUnidad
    ? `Tu jurisdicción ya te asignó ${candidatos.length} lote(s) de biológico este mes y se van a precargar ahora en tu Movimiento como "recibido" — no se puede rechazar. `
      + '¿Qué es un "lote"? Imagina que en vez de vacunas fueran manzanas: un lote es como una '
      + 'caja concreta de manzanas que llegó en un solo embarque, con su propio número de lote '
      + '(la etiqueta de esa caja) y su propia fecha de caducidad. Cada lote que recibes se registra '
      + 'por separado en tu Movimiento de este mes (cuántos frascos llegaron, cuántos aplicaste, '
      + 'cuántos te sobraron). Una vez precargado, si algo no coincide con lo que de verdad recibiste, '
      + 'puedes editar la cantidad (mejor edítala en vez de borrar el renglón).'
    : `Requisiciones ya repartió ${candidatos.length} lote(s) a esta unidad para este mes`
      + (requisicion.folio_oracle ? ` (folio ${requisicion.folio_oracle})` : '') + '. '
      + '¿Deseas cargarlos aquí como recibido?';

  await _confirmarYCargarCandidatos(candidatos, {
    titulo: esUnidad ? 'Se precargará tu requisición' : 'Cargar recibido desde Requisiciones',
    mensaje, informativo: esUnidad
  });
}

// Las fechas de recepción se consultan una vez por Movimiento; se repiten solo si aparece un lote que no estaba.
async function fechasRecepcionDelMovimiento(renglones) {
  const m = estado.movimiento;
  const cache = estado.recepcionLotes;
  const claves = (renglones || []).filter((r) => r.biovac_lotes).map((r) => BiovacEngine.claveLote(r.biovac_lotes.biologico_id, r.biovac_lotes.numero_lote));
  if (cache && cache.movimientoId === m.id && claves.every((c) => cache.vistas.has(c))) return cache.fechas;
  const fechas = await BiovacEngine.cargarFechasRecepcion(estado.db, { unidadId: m.unidad_id });
  estado.recepcionLotes = { movimientoId: m.id, fechas, vistas: new Set(claves) };
  return fechas;
}

// Al tocar el número de un lote se muestra cuándo llegó (misma fecha con la que se ordenan los lotes).
function textoFechaRecepcion(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mes = meses[Number(m[2]) - 1];
  return m[3] === '01' ? `${mes} de ${m[1]}` : `${Number(m[3])} de ${mes} de ${m[1]}`;
}
function alternarFechaRecepcion(el) {
  const previo = el.parentElement.querySelector(':scope > .lote-recep');
  if (previo) { previo.remove(); el.setAttribute('aria-expanded', 'false'); return; }
  const fecha = estado.recepcionLotes && estado.recepcionLotes.fechas && estado.recepcionLotes.fechas.get(el.dataset.loteRecep);
  const texto = textoFechaRecepcion(fecha);
  const tip = document.createElement('span');
  tip.className = 'lote-recep';
  tip.setAttribute('role', 'status');
  tip.textContent = texto ? `Recibido: ${texto}` : 'Sin fecha de recepción registrada';
  el.after(tip);
  el.setAttribute('aria-expanded', 'true');
}
document.addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('.lote-num[data-lote-recep]'); if (el) alternarFechaRecepcion(el); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.lote-num[data-lote-recep]')) { e.preventDefault(); alternarFechaRecepcion(e.target); } });

async function cargarRenglones() {
  const [{ data, error }, { data: ediciones }] = await Promise.all([
    estado.db.from('biovac_renglones')
      .select(`id, lote_id, categoria, existencia_anterior_frascos, ajuste_anterior_frascos, recibido_frascos, aplicadas_a, aplicadas_b, desechadas_a, desechadas_b, existencia_final_frascos, observaciones,
        biovac_lotes ( id, numero_lote, caducidad, dosis_por_frasco_override, biologico_id,
          biovac_catalogo_biologicos ( id, clave, nombre_excel, bloque_id, presentacion, dosis_por_frasco, regla_especial ) )`)
      .eq('movimiento_id', estado.movimiento.id),
    // Quién tocó por última vez cada renglón desde jurisdicción -- se pinta
    // como etiqueta "Editado por <usuario>" directo en la fila (ver
    // renderRenglonFila), sin importar si esa alerta ya se reconoció: es un
    // rastro permanente, no una notificación que deba desaparecer.
    estado.db.rpc('biovac_ultimas_ediciones_jurisdiccionales', { p_movimiento_id: estado.movimiento.id })
  ]);
  if (error) { toast('Error cargando renglones: ' + error.message, 'error'); return; }
  estado.renglones = BiovacEngine.ordenarPorRecepcion(data, await fechasRecepcionDelMovimiento(data));
  estado.ultimasEdicionesJurisdiccion = new Map((ediciones || []).map((e) => [e.renglon_id, e]));
  await cargarHistorialArf();
}

// Accidentes de A.R.F. (con su fecha) y lo que ha salido de ellos, de esta unidad. Si no se puede leer, la pantalla sigue
// funcionando: todo se muestra como «sin fecha».
async function cargarHistorialArf() {
  const m = estado.movimiento;
  const vacio = { eventos: [], salidas: [] };
  estado.arf = vacio;
  if (!m || !m.id || !m.unidad_id) return;
  try {
    const leer = (tabla, campos) => estado.db.from(tabla).select(campos + ', biovac_movimientos ( anio, mes )').eq('unidad_id', m.unidad_id);
    const [ev, sal] = await Promise.all([
      leer('biovac_arf_eventos', 'id, movimiento_id, lote_id, fecha, motivo, frascos'),
      leer('biovac_arf_salidas', 'id, movimiento_id, lote_id, evento_id, resultado, frascos')
    ]);
    // Solo lo ocurrido hasta el mes que se está viendo
    const hasta = (x) => { const mv = x.biovac_movimientos; return !mv || mv.anio * 12 + mv.mes <= m.anio * 12 + m.mes; };
    estado.arf = { eventos: (ev.data || []).filter(hasta), salidas: (sal.data || []).filter(hasta) };
  } catch (e) { estado.arf = vacio; }
}

// Cómo se reparte lo que queda en A.R.F. de un lote entre sus accidentes (y lo que no tiene fecha).
function accidentesDelRenglon(r, existencia) {
  const h = estado.arf || { eventos: [], salidas: [] };
  const pendientes = h.eventos.filter((e) => e.lote_id === r.lote_id).map((e) => ({
    id: e.id, fecha: e.fecha, motivo: e.motivo,
    frascos: redondear4(Number(e.frascos) - h.salidas.filter((x) => x.evento_id === e.id).reduce((t, x) => t + Number(x.frascos), 0))
  })).filter((e) => e.frascos > 0.0001).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  // Si el renglón trae menos de lo que suman (una corrección posterior), manda el renglón: se recortan los más antiguos
  let queda = Number(existencia) || 0;
  const lista = [];
  for (let i = pendientes.length - 1; i >= 0 && queda > 0.0001; i--) {
    const toma = Math.min(queda, pendientes[i].frascos);
    lista.unshift({ ...pendientes[i], frascos: redondear4(toma) });
    queda -= toma;
  }
  return { lista, sinFecha: Math.max(0, redondear4(queda)) };
}
const redondear4 = (v) => Math.round((Number(v) || 0) * 10000) / 10000;
const fechaCortaArf = (iso) => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0].slice(2)}` : ''; };
const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// En A.R.F., de qué accidente es cada frasco: plegado detrás de un «+» para que el renglón no crezca.
function fechasArfDelLote(r, existencia) {
  if (!(Number(existencia) > 0)) return '';
  const { lista, sinFecha } = accidentesDelRenglon(r, existencia);
  const partes = lista.map((e) => `<li title="${escHtmlBV(e.motivo)}">Accidente del ${fechaCortaArf(e.fecha)}: <b>${redondearFrascos(e.frascos)}</b></li>`);
  if (!lista.length) partes.push('<li>Sin fecha de accidente registrada</li>');
  else if (sinFecha > 0.0001) partes.push(`<li>Sin fecha: <b>${redondearFrascos(sinFecha)}</b></li>`);
  const etiqueta = `Fechas de accidente del lote ${escHtmlBV(String(r.biovac_lotes.numero_lote || ''))}`;
  return `<button type="button" class="arf-mas" data-pd="fuera" data-action="fechas-arf" aria-expanded="false" aria-label="${etiqueta}" title="Ver las fechas de accidente"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><ul class="lote-nota arf" hidden>${partes.join('')}</ul>`;
}

// Bajo la existencia anterior: de dónde salió lo que cambió (lo que regresó de A.R.F., lo que se movió entre estatus).
function origenAnteriorHtml(r, subcategoria) {
  const cat = r.categoria || 'NORMAL';
  const signo = (n) => `${n > 0 ? '+' : ''}${redondearFrascos(n)}`;
  const linea = (texto, titulo, extra) => `<span class="tag-ajuste-ant"${extra || ''} title="${titulo}">${texto}</span>`;
  const h = estado.arf || { salidas: [] };
  const resultado = { NORMAL: 'FAVORABLE', CANJE: 'CANJE' }[cat];
  const vuelta = !estado.movimiento || !resultado ? 0 : redondear4((h.salidas || [])
    .filter((x) => x.movimiento_id === estado.movimiento.id && x.lote_id === r.lote_id && x.resultado === resultado)
    .reduce((t, x) => t + Number(x.frascos), 0));
  if (vuelta > 0) {
    const sumados = redondear4((Number(r.existencia_anterior_frascos) || 0) + (Number(r.recibido_frascos) || 0));
    return linea(`${signo(vuelta)} de A.R.F.`, `Tenías ${redondearFrascos(Math.max(0, sumados - vuelta))} y llegaron ${redondearFrascos(vuelta)} de A.R.F.`, ` data-reintegro="${r.id}"`);
  }
  const ajuste = Number(r.ajuste_anterior_frascos) || 0;
  if (estado.anteriorEditable !== false || Math.abs(ajuste) <= 0.0001) return '';
  // Si otro estatus del mismo lote tiene el ajuste contrario, fue un movimiento entre ellos
  const otro = (estado.renglones || []).find((x) => x.id !== r.id && x.lote_id === r.lote_id && (Number(x.ajuste_anterior_frascos) || 0) * ajuste < 0);
  if (!otro) return linea(`${signo(ajuste)} de ajuste`, 'Ajuste manual sobre el cierre del mes anterior. Si ese mes cambia, se conserva.');
  const nombre = { ARF: 'A.R.F.', CANJE: 'Canje' }[otro.categoria] || 'Normal';
  return linea(`${signo(ajuste)} ${ajuste > 0 ? 'de' : 'a'} ${nombre}`, `Movido ${ajuste > 0 ? 'desde' : 'hacia'} ${nombre}`);
}

async function crearMovimiento() {
  const usuario = usuarioActual();
  if (!usuario) return;
  const unidadId = unidadIdMovimientoActivo();
  const anio = Number(document.getElementById('selAnio').value);
  const mes = Number(document.getElementById('selMes').value);
  if (movimientoEsDerivado(unidadId, anio, mes)) { toast('Desde octubre el Movimiento del municipio se concentra desde sus unidades: ya no se captura.', 'error'); return; }
  const { error } = await estado.db.from('biovac_movimientos')
    .insert({ unidad_id: unidadId, anio, mes, responsable_elaboracion: responsableElaboracion(), fecha_corte: ultimoDiaMes(anio, mes) });
  if (error) { toast('Error: ' + error.message, 'error'); return; }
  toast('Movimiento creado.', 'ok');
  await cargarMovimiento();
}

// El SIS-06-P avisa cuando ya conoce la ventana del mes: el Movimiento se vuelve a pintar con ese candado.
window.__biovacRefrescarPorVentana = () => { if (estado.movimiento && estado.perfil && estado.perfil.rol === 'UNIDAD') render(); };

function render() {
  deshacerActualizarBoton();
  // Mismo resguardo que cargarMovimiento(): si para cuando esto corre el
  // usuario ya no está en la pestaña Movimiento (la cambió mientras algo
  // async estaba en vuelo -- guardar cabecera, cerrar mes, etc.), no hay que
  // reaparecer el panel encima de la pestaña activa.
  const btnMovRender = document.getElementById('btnSeccionMovimiento');
  if (btnMovRender && !btnMovRender.classList.contains('activo')) return;

  const m = estado.movimiento;
  document.getElementById('panelMovimiento').style.display = 'block';
  document.getElementById('filaCabeceraMovimiento').style.display = 'contents';
  document.getElementById('filaBotonesCabecera').style.display = 'flex';

  const badge = document.getElementById('badgeEstado');
  badge.textContent = m.estado.replace('_', ' ');
  badge.className = 'estado-badge estado-' + m.estado;

  document.getElementById('infoCorregido').textContent = m.fue_corregido ? '⚠ Corregido posteriormente' : '';

  const editable = (m.estado === 'BORRADOR' || m.estado === 'EN_CORRECCION') && !movimientoBloqueadoParaUnidad();
  // El renglón jurisdiccional (m.id === null) no es un movimiento real --
  // no hay nada que exportar/imprimir desde aquí (ya existe Concentrado
  // Biológico para eso, con su propio motor de exportación) ni histórico
  // que importarle a una "unidad" que no existe como tal. Pero SÍ es un
  // movimiento del que jurisdicción es responsable -- su cabecera
  // (responsable, fecha de corte) se puede editar y guardar aunque la
  // tabla de lotes siga siendo de solo lectura (esos números siempre se
  // calculan sumando las unidades, nunca se editan aquí directamente).
  const esJurisdiccional = m.id === null;
  const cabeceraEditable = editable || esJurisdiccional;

  const inpResp = document.getElementById('inpResponsable');
  inpResp.value = m.responsable_elaboracion || '';
  inpResp.readOnly = !cabeceraEditable;
  // El nombre de quien elabora se captura UNA sola vez, en el SINBA-SIS ("Responsable de la información").
  // Aquí solo se muestra (de la captura del SIS), para que no haya dos nombres distintos del mismo documento.
  if (!esJurisdiccional) {
    inpResp.readOnly = true;
    inpResp.title = 'Se toma del «Responsable de la información» del SINBA-SIS de esta unidad y mes.';
    const unidadMov = (estado.unidades || []).find((u) => u.id === m.unidad_id);
    const leido = unidadMov && estado.perfil && estado.perfil.rol === 'UNIDAD' && estado.sisResponsable
      && estado.sisResponsable.clave === `${unidadMov.clues}|${m.anio}|${m.mes}` ? estado.sisResponsable : null;
    if (leido) {
      if (leido.nombre) inpResp.value = leido.nombre; // ya venía con el estado de la captura: no se vuelve a pedir
    } else if (unidadMov && unidadMov.clues) {
      try {
        estado.db.from('sis06p_capturas').select('capturado_por')
          .eq('clues', unidadMov.clues).eq('anio', m.anio).eq('mes', m.mes).maybeSingle()
          .then(({ data }) => {
            if (data && data.capturado_por && estado.movimiento === m) inpResp.value = data.capturado_por;
          }, () => {});
      } catch (e) { /* solo informativo: sin captura se queda el nombre del movimiento */ }
    }
  }
  // UNIDAD: el responsable ya está en el encabezado (uno solo para las 4
  // hojas del SINBA-SIS) -- no se repite aquí.
  const campoResp = inpResp.closest('.campo');
  if (campoResp) campoResp.style.display = (estado.perfil && estado.perfil.rol === 'UNIDAD') ? 'none' : '';

  // La fecha de corte es mensual (último día del mes elegido) -- se
  // calcula sola, no se pide un día específico.
  const fechaCorte = m.fecha_corte || ultimoDiaMes(m.anio, m.mes);
  document.getElementById('infoFechaCorte').textContent = new Date(fechaCorte + 'T00:00:00')
    .toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });

  // "Cerrar mes" es el candado del Movimiento y es de los revisores. La unidad tiene UN solo
  // candado: Enviar el SINBA-SIS (que cierra el Movimiento dentro del mismo envío). Si pudiera
  // cerrarlo aparte no podría reabrirlo y se quedaría sin forma de corregir.
  document.getElementById('btnCerrarMes').style.display = (m.estado === 'BORRADOR' && !movimientoBloqueadoParaUnidad()
    && !(estado.perfil && estado.perfil.rol === 'UNIDAD')) ? 'inline-block' : 'none';
  // La unidad no reabre un mes ya cerrado (el servidor tampoco lo permite): solo MUNICIPAL/JURISDICCIONAL/ADMIN.
  // «Reabrir» de la cabecera duplicaba el «Corregir movimiento» del aviso de arriba de la tabla (hacen lo mismo): se deja solo el del aviso, que además explica qué pasa.
  document.getElementById('btnAbrirCorreccion').style.display = 'none';
  document.getElementById('btnAplicarCorreccion').style.display = m.estado === 'EN_CORRECCION' ? 'inline-block' : 'none';
  document.getElementById('btnGuardarCabecera').disabled = !cabeceraEditable;

  // El botón "Exportar Excel" de esta pestaña ahora genera el mismo Excel
  // oficial 1:1 (SIS-06-P + Movimiento + SIS-SS-CE-H-2026) que la pestaña
  // SIS-06-P, en vez de un archivo aparte solo con Movimiento -- así que
  // sigue la MISMA regla: para la unidad, solo disponible hasta que el
  // municipal marque VALIDADO el concentrado SIS-06-P de este mes. Los
  // roles revisores conservan el export rápido de solo-Movimiento (lo
  // necesitan para revisar ANTES de validar, cuando por definición SIS-06-P
  // todavía no está VALIDADO).
  const esUnidad = estado.perfil && estado.perfil.rol === 'UNIDAD';
  const btnExportarExcel = document.getElementById('btnExportarExcel');
  const puedeExportarUnidad = !esUnidad || estado.sis06pEstadoActual === 'VALIDADO';
  btnExportarExcel.style.display = esJurisdiccional ? 'none' : 'inline-flex';
  btnExportarExcel.disabled = esJurisdiccional ? false : !puedeExportarUnidad;
  btnExportarExcel.title = (!esJurisdiccional && esUnidad && !puedeExportarUnidad)
    ? 'Disponible hasta que el municipal valide el concentrado SIS-06-P de este mes'
    : 'Exportar Excel oficial (SIS-06-P + Movimiento de Biológico)';
  document.getElementById('btnVerPdf').style.display = esJurisdiccional ? 'none' : 'inline-flex';
  // El importador solo entiende la hoja "MOV-DE-BIOLÓGICO" de un Excel. El
  // archivo de una UNIDAD trae 4 hojas (SIS-06-P + Movimiento + SIS-SS-CE-H +
  // Influenza), así que importarlo dejaría el SIS a medias (solo Movimiento):
  // la unidad captura directo en el sistema y nunca importa (queda solo para
  // los roles revisores).
  // Tampoco aplica al Movimiento del municipio de octubre en adelante: se arma solo con las unidades (importar un Excel manual lo pisaría).
  const porUnidadesMuni = movimientoDelMunicipioPorUnidades() && !(estado.perfil && estado.perfil.rol === 'ADMIN');
  document.getElementById('btnAbrirImportador').style.display = (esJurisdiccional || esUnidad || porUnidadesMuni) ? 'none' : 'inline-flex';

  renderBannerMovimiento(m, esJurisdiccional);
  renderGuiaCaptura(m, editable);
  renderBloques(editable);
  aplicarEtiquetasCorreccion();
  sincronizarDockMovimiento();
  sincronizarDockMovimientoExtras();
  pendAplicar();
}

function renderBloques(editable) {
  const cont = document.getElementById('contenedorBloques');
  const anio = estado.movimiento.anio, mes = estado.movimiento.mes;
  let html = '';

  for (const bloque of estado.bloques) {
    const biosDelBloque = estado.biologicos
      .filter((b) => b.bloque_id === bloque.id && biologicoVigente(b, anio, mes))
      .sort((a, b) => a.orden_en_bloque - b.orden_en_bloque);
    if (biosDelBloque.length === 0) continue;

    for (const bio of biosDelBloque) {
      html += renderBiologico(bio, editable);
    }
  }
  cont.innerHTML = avisoCaducidadMovimiento() + (html || '<p>Sin biológicos vigentes para este periodo.</p>');
  if (window.SISMovGuia) window.SISMovGuia.programar();
}

// Lotes Normal que caducan este mes (o antes) y todavía tienen existencia: el servidor no deja cerrar/enviar así.
// Lo usa «Qué falta para enviar» (sis06p_biovac_module.js).
function lotesCaducadosConExistencia() {
  if (!estado.movimiento) return [];
  return (estado.renglones || [])
    .filter((r) => r.categoria === 'NORMAL' && Number(r.existencia_final_frascos) > 0 && r.biovac_lotes && r.biovac_lotes.caducidad && loteVencido(r.biovac_lotes.caducidad))
    .map((r) => {
      const bio = (estado.biologicos || []).find((x) => x.id === r.biovac_lotes.biologico_id);
      return { biologico: bio ? bio.nombre_excel.replace(/\n/g, ' ') : 'Biológico', lote: r.biovac_lotes.numero_lote, caducidad: formatMmmAa(r.biovac_lotes.caducidad), existencia: redondearFrascos(r.existencia_final_frascos) };
    });
}

// Aviso de biológico caducado / próximo a caducar (<= DIAS_PROXIMO_A_VENCER) entre los lotes con existencia final.
function avisoCaducidadMovimiento() {
  // Solo existencia NORMAL (la que todavía se puede usar o hay que dar de baja): lo que ya está en A.R.F. o en canje ya fue
  // apartado y tiene su propio estado por renglón (etiqueta «Caducado» y botón para darlo de baja), no vuelve a avisarse aquí.
  const conExistencia = (estado.renglones || []).filter((r) => r.categoria === 'NORMAL' && Number(r.existencia_final_frascos) > 0 && r.biovac_lotes && r.biovac_lotes.caducidad);
  const nombre = (r) => {
    const bio = (estado.biologicos || []).find((b) => b.id === r.biovac_lotes.biologico_id);
    return `${bio ? bio.nombre_excel.replace(/\n/g, ' ') : 'Biológico'} · lote ${r.biovac_lotes.numero_lote} (${formatMmmAa(r.biovac_lotes.caducidad)})`;
  };
  const noUsable = conExistencia.filter((r) => loteVencido(r.biovac_lotes.caducidad) || semaforoCaducidad(r.biovac_lotes.caducidad) === 'sem-vencido');
  // La caducidad es por MES (OCT-26 caduca el 31): mientras ese mes no termina el lote todavía no está caducado, pero el
  // Movimiento de ese mes no puede cerrar con existencia; se avisa aparte para no decir «caducado» de algo que aún sirve hoy.
  const hoyIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const finDeMesCaducidad = (iso) => ultimoDiaMes(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)));
  const vencidos = noUsable.filter((r) => finDeMesCaducidad(r.biovac_lotes.caducidad) < hoyIso);
  const caducanEsteMes = noUsable.filter((r) => !vencidos.includes(r));
  const proximos = conExistencia.filter((r) => !noUsable.includes(r) && semaforoCaducidad(r.biovac_lotes.caducidad) === 'sem-proximo');
  if (!vencidos.length && !caducanEsteMes.length && !proximos.length) return '';
  const lista = (rs) => `<ul>${[...new Set(rs.map(nombre))].map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const bloque = (cls, icono, titulo, rs, ayuda) => rs.length
    ? `<div class="aviso-caducidad ${cls}" role="status"><span class="material-symbols-rounded" aria-hidden="true">${icono}</span><div><b>${titulo}</b><small>${ayuda}</small>${lista(rs)}</div></div>` : '';
  return `<div class="avisos-caducidad">
    ${bloque('vencido', 'event_busy', 'Biológico caduca al terminar este mes', caducanEsteMes, 'Su caducidad es este mes: aplícalo, o dalo de baja o pásalo a A.R.F. o canje antes de cerrar el mes.')}
    ${bloque('vencido', 'event_busy', 'Biológico caducado con existencia', vencidos, 'Dalo de baja como desechado, o pásalo a A.R.F. o canje si aplica, antes de cerrar el mes.')}
    ${bloque('proximo', 'schedule', `Próximo a caducar (menos de ${DIAS_PROXIMO_A_VENCER} días)`, proximos, 'Prioriza su uso o avisa a tu municipio para redistribuirlo.')}
  </div>`;
}

function numColumnas(split) { return split ? 11 : 9; }

function colgroupRenglones(split) {
  // El ancho total de cada columna "de rol" (recibido, aplicadas,
  // desechadas) se mantiene fijo entre tablas normales y de dosis
  // fraccionada (Hepatitis B) -- en vez de agregar columnas extra que
  // empujan el ancho total por encima de 100% (lo que el navegador
  // compensa encogiendo TODAS las columnas y desalinea la tabla con las
  // de los demás biológicos), aplicadas/desechadas simplemente se
  // reparten en dos mitades cuando hay dosis fraccionada.
  const parDato = split ? '<col class="col-dato-mitad"><col class="col-dato-mitad">' : '<col class="col-dato">';
  return `<colgroup>
    <col class="col-lote"><col class="col-caducidad"><col class="col-ant">
    <col class="col-dato">
    ${parDato}
    ${parDato}
    <col class="col-final"><col class="col-obs"><col class="col-accion">
  </colgroup>`;
}

// mL de la dosis fraccionada (pediátrica) y completa (adulto) por biológico
// -- la proporción siempre es 2:1 (2 fraccionadas = 1 completa en consumo de
// frasco, ver SPLIT_DOSE en biovac_engine.js/.sql), pero el mL exacto de cada
// una cambia según el biológico: Hepatitis B es 0.5/1 mL, COVID Moderna es
// 0.25/0.5 mL (Pfizer no aplica dosis pediátrica, así que no usa SPLIT_DOSE).
const ML_DOSIS_FRACCIONADA = {
  HEPB: ['0.5 mL', '1 mL'],
  COVID_MODERNA: ['0.25 mL', '0.5 mL']
};

function encabezadoColumnas(split, clave) {
  // Cuando hay dosis fraccionada, cada columna de "aplicadas" y "desechadas"
  // se separa en dos: una fila de subencabezado marca cuál corresponde a la
  // dosis fraccionada (pediátrica) y cuál a la completa (adulto) -- de otro
  // modo, con solo el título del grupo arriba, no se distingue a simple
  // vista qué recuadro es cuál dosis.
  const rs = split ? ' rowspan="2"' : '';
  const [mlFraccionada, mlCompleta] = ML_DOSIS_FRACCIONADA[clave] || ['Fraccionada', 'Completa'];
  const subfila = split ? `<tr class="fila-subencabezado">
    <th class="col-dosis-05" title="${mlFraccionada}: dosis pediátrica (media dosis)">${mlFraccionada}</th><th class="col-dosis-1" title="${mlCompleta}: dosis de adulto (dosis completa)">${mlCompleta}</th>
    <th class="col-dosis-05" title="${mlFraccionada}: dosis pediátrica (media dosis)">${mlFraccionada}</th><th class="col-dosis-1" title="${mlCompleta}: dosis de adulto (dosis completa)">${mlCompleta}</th>
  </tr>` : '';
  return `<thead>
    <tr>
      <th style="text-align:left"${rs}>Lote</th>
      <th${rs}>Caducidad</th>
      <th class="c-ant"${rs} title="Lo que quedó del mes anterior (un renglón por lote)"><span class="th-con-icono"><span class="material-symbols-rounded">inventory_2</span>Existencia anterior</span></th>
      <th class="c-rec"${rs} title="${recibidoSoloDeRequisicion() ? 'Viene de Requisiciones: no se captura aquí' : 'Entradas de este mes. Si recibiste un lote que ya tienes, captúralo aquí en su renglón'}"><span class="th-con-icono"><span class="material-symbols-rounded">move_to_inbox</span>Recibido</span></th>
      <th class="c-apl" colspan="${split ? 2 : 1}"><span class="th-con-icono"><span class="material-symbols-rounded">vaccines</span>Dosis aplicadas</span></th>
      <th class="c-des" colspan="${split ? 2 : 1}"><span class="th-con-icono"><span class="material-symbols-rounded">delete_sweep</span>Dosis desechadas</span></th>
      <th class="c-fin"${rs}><span class="th-con-icono"><span class="material-symbols-rounded">calculate</span>Final</span></th>
      <th${rs}>Observaciones</th>
      <th${rs}><span class="sr-solo">Acciones</span></th>
    </tr>
    ${subfila}
  </thead>`;
}

// Semaforización de caducidad: rojo = ya caducó, ámbar = vence dentro de
// los próximos 90 días (umbral típico de control de caducidades en frío),
// verde = con vigencia holgada. Solo es informativo aquí -- el bloqueo real
// de guardar un lote NORMAL caducado lo hace el motor (biovac_trg_20_autocalc).
const DIAS_PROXIMO_A_VENCER = 90;
const TEXTO_NEGATIVA = 'La existencia final no puede ser negativa: aplicaste o desechaste más de lo que tenías. Revisa las aplicadas, las desechadas o la existencia anterior de este lote.';
function marcarNegativa(celda, negativa) {
  if (!celda) return;
  celda.classList.toggle('existencia-negativa', negativa);
  if (negativa) celda.title = TEXTO_NEGATIVA; else celda.removeAttribute('title');
}

function semaforoCaducidad(caducidadIso) {
  if (!caducidadIso) return 'sem-ok';
  const hoyMs = Date.now();
  const caducidadMs = new Date(caducidadIso + 'T00:00:00').getTime();
  const diasRestantes = (caducidadMs - hoyMs) / 86400000;
  if (diasRestantes < 0) return 'sem-vencido';
  if (diasRestantes <= DIAS_PROXIMO_A_VENCER) return 'sem-proximo';
  return 'sem-ok';
}

// Compara contra el ÚLTIMO DÍA DEL MES del movimiento abierto, no contra
// la fecha real de hoy -- mismo criterio que biovac_trg_20_autocalc en la
// base de datos. Así, al reabrir un mes pasado para corregir (o al ver un
// mes ya cerrado), un lote no se marca "caducado" solo porque, visto desde
// HOY, ya pasó su fecha; lo que importa es si ya estaba caducado EN ese mes.
function loteVencido(caducidadIso) {
  if (!caducidadIso || !estado.movimiento) return false;
  const finDeMes = ultimoDiaMes(estado.movimiento.anio, estado.movimiento.mes);
  // La caducidad es por MES (OCT-26 caduca el 31): en el Movimiento de ese mes
  // ya no puede quedar existencia. Igual que biovac_trg_20_autocalc.
  return caducidadIso.slice(0, 7) <= finDeMes.slice(0, 7);
}

// Caducó en un mes ANTERIOR al del Movimiento. En A.R.F. y Canje solo esto lo deja inservible: el lote que caduca este
// mes todavía se puede liberar y aplicar antes de que termine. Igual que biovac_dictamen_arf y biovac_mover_existencia.
function loteCaducadoMesesAtras(caducidadIso) {
  if (!caducidadIso || !estado.movimiento) return false;
  return caducidadIso.slice(0, 7) < ultimoDiaMes(estado.movimiento.anio, estado.movimiento.mes).slice(0, 7);
}

// Aviso comparativo paloteo (SIS-06-P/Influenza) vs. lo que se está dando
// de baja aquí en Movimiento -- el paloteo se llena PRIMERO y no tiene
// lotes; la validación real solo puede pasar aquí, al capturar "aplicadas"
// por lote, comparando la SUMA de todos los lotes del biológico contra el
// total ya reportado en el paloteo. `recalcularTotalBio()` vuelve a llamar
// esta misma función en cada tecleo (leyendo los inputs aún sin guardar),
// así que el semáforo coincide/no-coincide se actualiza en vivo mientras
// se captura, sin esperar a "Guardar". Aquí solo avisa; el bloqueo real
// (no enviar/validar mientras no coincida) lo aplica el servidor en
// sis06p_enviar_para_validacion / sis06p_marcar_validado.
// Dosis aplicadas EQUIVALENTES de un biológico leyendo lo que hay TECLEADO en pantalla (aunque no haya salido de la casilla) y,
// si no hay casilla, lo guardado. Los avisos de los biológicos hermanos (COVID Moderna+Pfizer, SR+SRP, DPT+TdPa) dependen
// unos de otros: con lo guardado solamente se quedaban con la cifra vieja hasta pulsar Tab.
function aplicadasVivasDeBio(bio) {
  return estado.renglones.filter((r) => r.biovac_lotes.biologico_id === bio.id).reduce((acc, r) => {
    const v = (campo) => {
      const el = document.querySelector(`[data-renglon="${r.id}"][data-campo="${campo}"]`);
      return el ? (Number(el.value) || 0) : (Number(r[campo]) || 0);
    };
    const a = v('aplicadas_a'); const b = v('aplicadas_b');
    return acc + (bio.regla_especial === 'SPLIT_DOSE' ? a / 2 + b : a + b);
  }, 0);
}

function htmlComparacionSIS06P(bio, totalAplicadasA, totalAplicadasB, editable, normalesLotes) {
  const info = estado.sis06pTotales ? estado.sis06pTotales[bio.clave] : undefined;
  if (info === undefined) return '';
  const totalSIS06P = info.paloteo;
  // Si el grupo SIS abarca más de un biológico de BioVac (COVID Moderna +
  // Pfizer), lo que se compara contra el paloteo es la SUMA de los
  // biológicos del grupo: los hermanos con lo ya guardado, este con lo que
  // se está tecleando ahora.
  // Dosis EQUIVALENTES, igual que el servidor (sis06p_comparativo) y que la
  // columna VALIDACIÓN del Excel municipal: en Hepatitis B y COVID Moderna
  // (SPLIT_DOSE) la dosis pediátrica (columna A) cuenta como media dosis.
  const equivalente = (b, a, bb) => (b.regla_especial === 'SPLIT_DOSE' ? a / 2 + bb : a + bb);
  const aplicadasHermanos = info.claves.filter((c) => c !== bio.clave).reduce((acc, clave) => {
    const bioHermano = estado.biologicos.find((b) => b.clave === clave);
    if (!bioHermano) return acc;
    return acc + aplicadasVivasDeBio(bioHermano);
  }, 0);
  const totalAplicadas = equivalente(bio, totalAplicadasA, 0) + totalAplicadasB + aplicadasHermanos + (info.ajusteAplicado || 0);
  const coincide = totalSIS06P === totalAplicadas;
  // Sin nada en ninguno de los dos lados no hay nada que comparar (evita un
  // "coincide 0 = 0" en cada uno de los 18 biológicos).
  if (totalSIS06P === 0 && totalAplicadas === 0) return `<div data-sis06p-compara="${bio.id}" style="display:none;"></div>`;
  const fuente = bio.clave === 'ANTIINFLUENZA' ? 'Influenza (panel semanal) reportó' : 'SIS-06-P reportó';
  // Al paloteo semanal de Influenza (meta/logro de campaña) le corresponde
  // un concentrado MENSUAL real aquí -- si nunca se traslada a "aplicadas"
  // del lote, la existencia final (y el arrastre al mes siguiente) se
  // queda mal aunque el paloteo esté completo. Con un solo lote normal
  // abierto el traslado es inequívoco, así que se OFRECE un botón (nunca
  // se escribe solo -- mismo criterio que ofrecerCargaDesdeRequisiciones);
  // con 2+ lotes se deja en manual porque no hay forma de saber cómo
  // repartir el total entre ellos.
  // SR/SRP y DPT/TdPa: si no coincide, explicar con las cifras de las DOS
  // vacunas del par (una sustitución mueve dosis de una a otra) si se trata
  // de un comodín, o de un error de captura -- mismo diagnóstico que el panel
  // del paloteo (window.SIS06PComodin, sis06p_biovac_module.js).
  let avisoPar = '';
  const cmd = window.SIS06PComodin;
  const par = cmd && cmd.PARES.find((d) => d.claves.indexOf(bio.clave) >= 0);
  if (par && !coincide) {
    const claveOtra = par.claves.find((c) => c !== bio.clave);
    const infoOtra = estado.sis06pTotales[claveOtra];
    const bioOtra = estado.biologicos.find((b) => b.clave === claveOtra);
    if (infoOtra && bioOtra) {
      const aplicadaOtra = aplicadasVivasDeBio(bioOtra);
      const esA = bio.clave === par.claves[0];
      const mia = { p: totalSIS06P - (info.ajustePaloteo || 0), a: totalAplicadas - (info.ajusteAplicado || 0) };
      const otra = { p: infoOtra.paloteo - (infoOtra.ajustePaloteo || 0), a: aplicadaOtra };
      const A = esA ? mia : otra;
      const B = esA ? otra : mia;
      const n2 = cmd.num2;
      const x = {
        pA: n2(A.p), aA: n2(A.a), pB: n2(B.p), aB: n2(B.a),
        exceso: n2(A.p - A.a), faltante: n2(B.a - B.p),
        difTotal: n2((A.p + B.p) - (A.a + B.a)),
        limiteFwd: Math.max(0, Math.min(n2(A.p), n2(B.a))), limiteRev: Math.max(0, Math.min(n2(B.p), n2(A.a)))
      };
      // Comodín ya aplicado por el servidor: en el biológico A el sentido "B
      // reportada como A" sube su aplicado y "A como B" su paloteo; en B al revés.
      const aj = esA
        ? { fwd: n2(info.ajusteAplicado), rev: n2(info.ajustePaloteo) }
        : { fwd: n2(info.ajustePaloteo), rev: n2(info.ajusteAplicado) };
      const dg = cmd.diagnosticoPar(par, x, aj);
      // La sustitución se registra aquí mismo, con un botón (se guarda sola): ya no hay que ir a la hoja SIS-06-P.
      const claveAj = dg.sug ? (dg.sug.dir === 'fwd' ? par.keyFwd : par.keyRev) : '';
      const claveOp = dg.sug ? (dg.sug.dir === 'fwd' ? par.keyRev : par.keyFwd) : '';
      const accion = (dg.sug && editable)
        ? ` <button type="button" class="btn-mini" data-comodin-mov="${claveAj}" data-opuesto="${claveOp}" data-valor="${dg.sug.n}" style="margin-left:6px; background:#d97706; color:#fff; border:0; font-weight:800;"><span class="material-symbols-rounded" aria-hidden="true">swap_horiz</span> Sí, fue sustitución: registrar ${dg.sug.n} dosis</button>`
        : '';
      avisoPar = `<div style="flex-basis:100%; font-weight:600; font-size:11px; opacity:.95;">${par.a} = paloteo ${x.pA} / aplicadas ${x.aA} · ${par.b} = paloteo ${x.pB} / aplicadas ${x.aB}. ${dg.texto}${accion}</div>`;
    }
  }
  // COVID-19: el recuadro habla de SU vacuna; la suma de las dos marcas solo se menciona cuando no cuadra
  const porVacuna = bio.clave.indexOf('COVID_') === 0 && window.SISMovGuia ? window.SISMovGuia.veredictoCovid(bio, coincide) : null;
  if (porVacuna) {
    const t = porVacuna.suma ? 'falta' : porVacuna.tipo;
    const c = t === 'ok' ? ['var(--success-bg)', 'var(--success)', 'check_circle'] : t === 'falta' ? ['#f0f9ff', '#075985', 'edit'] : ['var(--error-bg)', '#991b1b', 'error'];
    return `<div data-sis06p-compara="${bio.id}" style="margin-top:8px; padding:10px 12px; border-radius:12px; font-size:12.5px; font-weight:700; line-height:1.5; background:${c[0]}; color:${c[1]};">
      <span class="material-symbols-rounded" aria-hidden="true" style="font-size:14px; vertical-align:middle;">${c[2]}</span> ${porVacuna.texto}${porVacuna.suma ? `<div style="margin-top:4px;">${porVacuna.suma}</div>` : ''}</div>`;
  }
  const tono = coincide ? ['var(--success-bg)', 'var(--success)', 'check_circle'] : totalAplicadas < totalSIS06P ? ['#f0f9ff', '#075985', 'edit'] : ['var(--error-bg)', '#991b1b', 'error'];
  return `<div data-sis06p-compara="${bio.id}" style="margin-top:8px; padding:10px 12px; border-radius:12px; font-size:12.5px; font-weight:700;
      background:${tono[0]};
      color:${tono[1]};
      display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
      <span><span class="material-symbols-rounded" style="font-size:14px; vertical-align:middle;">${tono[2]}</span>
      ${textoConciliacion(bio, info, fuente, totalSIS06P, totalAplicadas, coincide)}</span>
      ${avisoPar}
    </div>`;
}

// Texto de la tarjeta «paloteo vs Movimiento» en lenguaje llano: qué dice cada lado y qué hacer.
// (La media dosis de Hepatitis B / COVID Moderna pediátrica ya está sumada en las cifras; no se explica aquí.)
function textoConciliacion(bio, info, fuente, totalPaloteo, totalMov, coincide) {
  const nombre = (info.claves && info.claves.length > 1 ? String(info.etiqueta || '').replace(' (se concilian juntas)', '') : (info.etiqueta || bio.nombre_excel || 'este biológico')).replace(/\n/g, ' ');
  const lado = bio.clave === 'ANTIINFLUENZA' ? 'En los reportes semanales de Influenza' : 'En el paloteo (SIS-06-P)';
  const comodin = (n) => (n ? ` (incluye ${n} por sustitución)` : '');
  if (coincide) return `Coinciden: ${totalPaloteo} dosis de ${nombre} en el paloteo y en este Movimiento.`;
  const cifras = `${lado} hay ${totalPaloteo}${comodin(info.ajustePaloteo)} y aquí llevas ${totalMov}${comodin(info.ajusteAplicado)}`;
  const media = bio.regla_especial === 'SPLIT_DOSE' ? ' (la dosis pediátrica cuenta como media)' : '';
  const dif = Math.round(Math.abs(totalPaloteo - totalMov) * 100) / 100;
  return totalMov < totalPaloteo
    ? `Faltan ${dif} dosis de ${nombre} por anotar en tus lotes${media}. ${cifras}.`
    : `Anotaste ${dif} dosis de ${nombre} de más${media}. ${cifras}: baja las aplicadas aquí o corrige el paloteo.`;
}

function renderBiologico(bio, editable) {
  const renglonesBio = estado.renglones.filter((r) => r.biovac_lotes.biologico_id === bio.id);
  const normales = renglonesBio.filter((r) => r.categoria === 'NORMAL');
  const arf = renglonesBio.filter((r) => r.categoria === 'ARF');
  const canje = renglonesBio.filter((r) => r.categoria === 'CANJE');
  const split = bio.regla_especial === 'SPLIT_DOSE';
  const color = colorDeBiologico(bio.clave);

  // Lo que más se hace mes a mes no es agregar lotes nuevos, es dar
  // seguimiento a los que ya vienen arrastrando -- este resumen hace
  // visible de un vistazo cuántos siguen pendientes (y si alguno ya
  // caducó sin dictamen) antes de que el usuario entre a la tabla.
  const arfPendientes = arf.filter((r) => Number(r.existencia_final_frascos) > 0);
  const canjePendientes = canje.filter((r) => Number(r.existencia_final_frascos) > 0);
  const arfVencidos = arfPendientes.filter((r) => loteCaducadoMesesAtras(r.biovac_lotes.caducidad));
  let resumenHtml = '';
  if (arfPendientes.length || canjePendientes.length) {
    const partes = [];
    if (arfPendientes.length) partes.push(`${arfPendientes.length} en A.R.F.`);
    if (canjePendientes.length) partes.push(`${canjePendientes.length} en canje`);
    resumenHtml = `<div class="bio-resumen">${partes.join(' · ')} pendiente${(arfPendientes.length + canjePendientes.length) > 1 ? 's' : ''} de seguimiento${arfVencidos.length ? ` <span class="alerta">· ${arfVencidos.length} caducado${arfVencidos.length > 1 ? 's' : ''} sin dictamen</span>` : ''}</div>`;
  }

  const cols = numColumnas(split);
  let html = `<div class="bloque" data-bio-bloque="${bio.id}">
    <div class="bloque-titulo">
      <div class="bio-icon" style="background: rgba(${hexToRgb(color)}, .13); color: ${color};"><svg class="icono-frasco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path stroke-width="1.1" d="M9.2 3.2v-.6a.6.6 0 0 1 .6-.6h4.4a.6.6 0 0 1 .6.6v.6"/><path d="M7.8 3.2h8.4v3.2l-.6.7H8.4l-.6-.7z"/><path d="M9.4 7.1v1c0 1.3-2.6 1.5-2.6 3.5v7.5a2.4 2.4 0 0 0 2.4 2.4h5.6a2.4 2.4 0 0 0 2.4-2.4v-7.5c0-2-2.6-2.2-2.6-3.5v-1"/><g stroke-width="0.9"><path d="M7.6 12.3c1 .7 2.1.7 3.2 0s2.2-.7 3.2 0 1.6.5 2.4.2"/><path d="M6.8 14.2h10.4M6.8 19h10.4"/><path d="M9.6 16h4.8M9.6 17.6h3"/></g></svg></div>
      <div class="bio-meta"><h2>${bio.nombre_excel.replace(/\n/g, ' ')}</h2>${resumenHtml}</div>
      ${editable && estado.movimiento.estado === 'BORRADOR' && estado.movimiento.id && renglonesBio.length && !(estado.aporteUnidades && estado.aporteUnidades.size) ? `<button type="button" class="btn-reiniciar-bio btn-fantasma btn-mini" data-action="reiniciar-bio" data-bio="${bio.id}" title="Deshace lo capturado este mes en este biológico: aplicadas, desechadas, movimientos a A.R.F./canje y dictámenes"><span class="material-symbols-rounded" aria-hidden="true">restart_alt</span> Reiniciar biológico</button>` : ''}
    </div>
    <div class="tabla-wrap">
    <table class="renglones">${colgroupRenglones(split)}${encabezadoColumnas(split, bio.clave)}<tbody>`;

  if (normales.length === 0) html += `<tr><td colspan="${cols}" style="color:var(--muted); text-align:left; font-style:italic">Sin lotes normales capturados.</td></tr>`;
  for (const r of normales) html += renderRenglonFila(r, bio, editable, split);

  if (arf.length > 0) {
    html += `<tr><td colspan="${cols}" class="subseccion arf">A.R.F. — En dictamen</td></tr>`;
    for (const r of arf) html += renderRenglonFila(r, bio, editable, split, 'arf');
  }
  if (canje.length > 0) {
    html += `<tr><td colspan="${cols}" class="subseccion canje">Canje</td></tr>`;
    for (const r of canje) html += renderRenglonFila(r, bio, editable, split, 'canje');
  }
  html += `</tbody>`;

  // Total del biológico: igual que la fila "Total" del Excel real, suma
  // NORMAL + A.R.F. + Canje columna por columna (existencia anterior,
  // recibido, aplicadas, desechadas y existencia final) -- no solo el
  // final; el ARF/canje sí suma al total impreso, aunque no cuente como
  // "dado de baja" en la lógica de negocio.
  const sumarCampo = (campo) => renglonesBio.reduce((acc, r) => acc + (Number(r[campo]) || 0), 0);
  const totalAnt = redondearFrascos(sumarCampo('existencia_anterior_frascos'));
  const totalRecibido = sumarCampo('recibido_frascos');
  const totalAplicadasA = sumarCampo('aplicadas_a');
  const totalAplicadasB = sumarCampo('aplicadas_b');
  const totalDesechadasA = sumarCampo('desechadas_a');
  const totalDesechadasB = sumarCampo('desechadas_b');
  const totalFinal = redondearFrascos(renglonesBio.reduce((acc, r) => acc + (Number(BiovacEngine.calcExistenciaFinal({
    presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
    reglaEspecial: bio.regla_especial, existenciaAnterior: r.existencia_anterior_frascos, recibido: r.recibido_frascos,
    aplicadasA: r.aplicadas_a, aplicadasB: r.aplicadas_b, desechadasA: r.desechadas_a, desechadasB: r.desechadas_b
  })) || 0), 0));
  html += `<tfoot><tr>
    <td colspan="2">Total ${bio.nombre_excel.replace(/\n/g, ' ')}</td>
    <td data-et="Anterior" data-total-ant="${bio.id}">${totalAnt}</td>
    <td data-et="Recibido" data-total-recibido="${bio.id}">${totalRecibido}</td>
    <td class="${split ? 'col-dosis-05' : ''}" data-et="Aplicadas${split ? ' ' + (ML_DOSIS_FRACCIONADA[bio.clave] || ['fraccionada'])[0] : ''}" data-total-aplicadas-a="${bio.id}">${totalAplicadasA}</td>
    ${split ? `<td class="col-dosis-1" data-et="Aplicadas ${(ML_DOSIS_FRACCIONADA[bio.clave] || ['', 'completa'])[1]}" data-total-aplicadas-b="${bio.id}">${totalAplicadasB}</td>` : ''}
    <td class="${split ? 'col-dosis-05' : ''}" data-et="Desechadas${split ? ' ' + (ML_DOSIS_FRACCIONADA[bio.clave] || ['fraccionada'])[0] : ''}" data-total-desechadas-a="${bio.id}">${totalDesechadasA}</td>
    ${split ? `<td class="col-dosis-1" data-et="Desechadas ${(ML_DOSIS_FRACCIONADA[bio.clave] || ['', 'completa'])[1]}" data-total-desechadas-b="${bio.id}">${totalDesechadasB}</td>` : ''}
    <td data-et="Final"><span class="valor-final" data-total-final="${bio.id}">${totalFinal}</span></td>
    <td colspan="2"></td>
  </tr></tfoot>`;
  html += `</table></div>`;

  // El botón va pegado a la tabla (como su última fila), antes de la comparación SIS-06P,
  // para que no quede fuera de la vista debajo del total.
  if (editable) {
    html += renderPanelAgregar(bio);
  }

  html += htmlComparacionSIS06P(bio, totalAplicadasA, totalAplicadasB, editable, normales);
  html += `</div>`;
  return html;
}

function renderRenglonFila(r, bio, editable, split, subcategoria) {
  const lote = r.biovac_lotes;
  const dosis = redondearFrascos(BiovacEngine.calcExistenciaFinal({
    presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: lote.dosis_por_frasco_override,
    reglaEspecial: bio.regla_especial, existenciaAnterior: r.existencia_anterior_frascos, recibido: r.recibido_frascos,
    aplicadasA: r.aplicadas_a, aplicadasB: r.aplicadas_b, desechadasA: r.desechadas_a, desechadasB: r.desechadas_b
  }));
  const negativa = dosis < 0;
  const cols = numColumnas(split);
  const caducado = Number(dosis) > 0 && loteVencido(lote.caducidad);
  const pasado = Number(dosis) > 0 && loteCaducadoMesesAtras(lote.caducidad);
  const vencidoArf = subcategoria === 'arf' && pasado;
  const caducaEsteMesArf = subcategoria === 'arf' && caducado && !pasado;
  const bloqueadoNormal = !subcategoria && caducado;
  const semaforo = semaforoCaducidad(lote.caducidad);

  // La corrección jurisdiccional (ADMIN/JURISDICCIONAL) solo admite los campos de movimiento; la existencia
  // anterior la corrige la propia unidad o el municipal.
  const puedeEditarAnt = editable && anteriorEditablePorRol()
    && !(estado.correccionEsJurisdiccional && estado.movimiento.estado === 'EN_CORRECCION');
  // Un mes encadenado (la anterior viene del cierre del mes pasado) que el municipal corrigió a mano:
  // se muestra cuánto se separa del cierre. Ese ajuste se conserva si el mes de origen cambia después.
  const origenAnterior = origenAnteriorHtml(r, subcategoria);
  // Movimiento del municipio armado con sus unidades: lo que reportan las unidades se corrige en la unidad (con motivo y
  // auditoría) y el municipio se actualiza solo; aquí solo se ajustan los lotes que NINGUNA unidad reporta (almacén municipal).
  const aporte = estado.aporteUnidades && estado.aporteUnidades.get(`${r.lote_id}|${r.categoria}`);
  const porUnidades = Boolean(editable && aporte && aporte.length);
  const recibidoDeRequisicion = recibidoSoloDeRequisicion();
  // A.R.F./Canje del municipio: de qué unidades es y cuánto (misma nota que sale en el Excel).
  // En pantalla va como botón con tarjeta flotante (la lista larga estiraba la fila); el texto completo sale en el Excel.
  const unidadesArfCanje = (aporte && (r.categoria === 'ARF' || r.categoria === 'CANJE')) ? aporte.filter((a) => Number(a.fin) > 0.0001) : [];
  const notaUnidadesHtml = unidadesArfCanje.length
    ? `<button type="button" class="btn-unidades-arf ${r.categoria === 'CANJE' ? 'canje' : 'arf'}" data-action="detalle-unidades-arf" data-renglon="${r.id}" aria-haspopup="dialog" aria-expanded="false" title="De qué unidades es este lote y cuánto tiene cada una"><span class="material-symbols-rounded" aria-hidden="true">groups</span> ${unidadesArfCanje.length === 1 ? '1 unidad' : unidadesArfCanje.length + ' unidades'}</button>`
    : '';
  // Nombre accesible de cada casilla: «lote — columna» (sin esto se armaba con el texto de la celda del lote y salía «Mover»).
  const [mlFraccionada, mlCompleta] = ML_DOSIS_FRACCIONADA[bio.clave] || ['dosis fraccionada', 'dosis completa'];
  const ETIQUETA_CAMPO = {
    existencia_anterior_frascos: 'Existencia anterior (frascos)', recibido_frascos: 'Recibido (frascos)',
    aplicadas_a: split ? `Dosis aplicadas ${mlFraccionada}` : 'Dosis aplicadas', aplicadas_b: `Dosis aplicadas ${mlCompleta}`,
    desechadas_a: split ? `Dosis desechadas ${mlFraccionada}` : 'Dosis desechadas', desechadas_b: `Dosis desechadas ${mlCompleta}`
  };
  const etiquetaDe = (nombreCampo) => `${lote.numero_lote} — ${ETIQUETA_CAMPO[nombreCampo] || nombreCampo}`;
  // En A.R.F. y Canje la unidad no captura salidas a mano: si hubo un error, «Reiniciar biológico».
  const salidaBloqueada = (c) => Boolean(subcategoria) && /^(aplicadas|desechadas)/.test(c) && estado.perfil && estado.perfil.rol === 'UNIDAD';
  const campo = (campo, valor, clase) => (campo === 'recibido_frascos' && recibidoDeRequisicion)
    ? `<span class="recibido-requi" title="Lo recibido viene de Requisiciones: no se captura aquí. Si no coincide con lo que llegó, avisa al municipal."><span class="recibido-num">${valor || 0}</span><span class="material-symbols-rounded recibido-candado" role="img" aria-label="bloqueado, viene de Requisiciones">lock</span></span>`
    : (subcategoria && (campo === 'aplicadas_a' || campo === 'aplicadas_b') && !Number(valor))
    ? `<span class="sin-aplicar" title="Un lote en A.R.F. o Canje no se aplica: primero pásalo a Normal («Usar o desechar» o «Canje»).">0</span>`
    : (subcategoria && (campo === 'desechadas_a' || campo === 'desechadas_b') && !Number(valor))
    ? `<span class="sin-aplicar" title="${subcategoria === 'canje' ? 'Un lote en Canje no se desecha: resuélvelo con el canje (lote nuevo y caducidad).' : 'Un lote en A.R.F. se desecha con «Usar o desechar» (o «Desechar», si ya caducó), no aquí.'}">0</span>`
    : (editable && !porUnidades && !salidaBloqueada(campo))
    ? `<input type="number" ${/^(aplicadas|desechadas)/.test(campo) ? 'step="1" inputmode="numeric"' : 'step="any" inputmode="decimal"'} class="${clase || ''}" data-renglon="${r.id}" data-campo="${campo}" value="${valor ? valor : ''}" placeholder="0" aria-label="${etiquetaDe(campo)}">`
    : `<span>${valor || 0}</span>`;

  let botonResolver = '';
  let filaResolver = '';
  if (editable && subcategoria === 'arf' && Number(dosis) > 0 && !porUnidades && pasado && !split) {
    // Caducado: se da de baja sin esperar el dictamen (acuerdo), el lote completo.
    botonResolver = `<button class="btn-resolver arf" data-action="desechar-caducado" data-renglon="${r.id}" title="Da de baja los ${dosis} frascos en A.R.F.: el lote caduca en ${formatMmmAa(lote.caducidad)}, no se espera el dictamen"><span class="material-symbols-rounded">delete_sweep</span> Desechar</button>`;
  } else if (editable && subcategoria === 'arf' && Number(dosis) > 0 && !porUnidades) {
    botonResolver = `<button class="btn-resolver arf" data-action="toggle-resolver" data-renglon="${r.id}"><span class="material-symbols-rounded">${pasado ? 'delete_sweep' : 'task_alt'}</span> ${pasado ? 'Desechar' : 'Usar o desechar'}</button>`;
    filaResolver =`<tr><td colspan="${cols}" style="padding:0; border-bottom:1px solid #f1f5f9;">${panelResolverArfHtml(r, bio, dosis, pasado, { caducaEsteMes: caducaEsteMesArf })}</td></tr>`;
  } else if (editable && subcategoria === 'canje' && Number(dosis) > 0) {
    botonResolver = `<button class="btn-resolver canje" data-action="toggle-resolver" data-renglon="${r.id}"><span class="material-symbols-rounded">sync_alt</span> Canje</button>`;
    filaResolver = `<tr><td colspan="${cols}" style="padding:0; border-bottom:1px solid #f1f5f9;">${panelResolverCanjeHtml(r.id, bio)}</td></tr>`;
  } else if (editable && !subcategoria && Number(dosis) > 0 && caducado) {
    // Un lote Normal caducado solo se da de baja (mandarlo a A.R.F. o canje está en «Mover»).
    botonResolver = `<button class="btn-resolver arf" data-action="desechar-caducado" data-renglon="${r.id}" title="Da de baja los ${dosis} frascos: el lote caduca en ${formatMmmAa(lote.caducidad)}"><span class="material-symbols-rounded">delete_sweep</span> Dar de baja</button>`;
  }

  // «Mover»: solo desde Normal (a A.R.F. o a Canje). De A.R.F. se sale con «Usar o desechar» y de Canje con «Canje».
  const puedeMover = editable && !subcategoria && Number(dosis) > 0 && !porUnidades;
  const botonMover = puedeMover
    ? `<button type="button" class="btn-resolver mover" data-action="toggle-mover" data-renglon="${r.id}" aria-expanded="false" title="Mover: pasa parte o todo este lote a A.R.F. (accidente de red de frío) o a Canje."><span class="material-symbols-rounded" aria-hidden="true">swap_horiz</span> Mover</button>` : '';
  const filaMover = puedeMover ? `<tr><td colspan="${cols}" style="padding:0; border-bottom:1px solid #f1f5f9;">${panelMoverHtml(r, dosis)}</td></tr>` : '';

  const edicionJurisdiccion = estado.ultimasEdicionesJurisdiccion.get(r.id);
  const tagEditado = edicionJurisdiccion
    ? `<span class="tag-editado-jurisdiccion" title="${new Date(edicionJurisdiccion.creado_en).toLocaleString('es-MX')}">Editado por ${escHtmlBV(edicionJurisdiccion.usuario)}</span>`
    : '';

  const apartado = Boolean(subcategoria) && editable && !Number(r.aplicadas_a) && !Number(r.aplicadas_b) && !Number(r.desechadas_a) && !Number(r.desechadas_b);
  const celdasSalida = apartado
    ? `<td class="col-mov" colspan="${split ? 4 : 2}"><span class="mg-apartado" title="${subcategoria === 'canje' ? 'En Canje no se aplica ni se desecha: resuélvelo con el botón Canje.' : 'En A.R.F. no se aplica ni se da de baja aquí: usa el botón del lote.'}"><span class="material-symbols-rounded" aria-hidden="true">lock</span>Bloqueado</span></td>`
    : `<td class="col-mov c-apl${split ? ' col-dosis-05' : ''}" data-et="Aplicadas${split ? ' ' + mlFraccionada : ''}">${campo('aplicadas_a', r.aplicadas_a)}</td>
    ${split ? `<td class="col-mov c-apl col-dosis-1" data-et="Aplicadas ${mlCompleta}">${campo('aplicadas_b', r.aplicadas_b)}</td>` : ''}
    <td class="col-mov c-des${split ? ' col-dosis-05' : ''}" data-et="Desechadas${split ? ' ' + mlFraccionada : ''}">${campo('desechadas_a', r.desechadas_a)}</td>
    ${split ? `<td class="col-mov c-des col-dosis-1" data-et="Desechadas ${mlCompleta}">${campo('desechadas_b', r.desechadas_b)}</td>` : ''}`;

  const botonPorUnidad = porUnidades ? `<button type="button" class="btn-resolver unidades" data-action="ver-por-unidad" data-renglon="${r.id}" aria-expanded="${estado.unidadesAbiertas && estado.unidadesAbiertas.has(r.id) ? 'true' : 'false'}" title="Qué aportó cada unidad a este lote; ahí se corrige"><span class="material-symbols-rounded" aria-hidden="true">groups</span> Por unidad</button>` : '';
  const accionesLote = botonResolver + botonMover + botonPorUnidad + (subcategoria === 'arf' ? fechasArfDelLote(r, dosis) : '');

  return `<tr class="${subcategoria ? 'categoria-' + subcategoria : ''}">
    <td>
      <div class="lote-texto"><div class="lote-linea"><span class="lote-num" data-pd="fuera" role="button" tabindex="0" data-lote-recep="${escHtmlBV(BiovacEngine.claveLote(lote.biologico_id, lote.numero_lote))}" aria-expanded="false" title="Toca para ver cuándo se recibió este lote">${escHtmlBV(lote.numero_lote)}</span>${tagEditado}<span data-etiqueta-corr="${lote.id}|${r.categoria}"></span></div>${accionesLote ? `<div class="lote-acciones">${accionesLote}</div>` : ''}</div>
    </td>
    <td>
      <div class="caducidad-chip ${semaforo}"><span class="semaforo"></span>${formatMmmAa(lote.caducidad)}</div>
      ${vencidoArf ? '<div class="badge-vencido"><span class="material-symbols-rounded">warning</span> Caducado</div>' : ''}
      ${caducaEsteMesArf ? '<div class="badge-vencido"><span class="material-symbols-rounded">schedule</span> Caduca este mes</div>' : ''}
      ${bloqueadoNormal ? '<div class="badge-vencido"><span class="material-symbols-rounded">warning</span> Debe desecharse</div>' : ''}
    </td>
    <td class="col-anterior c-ant" data-et="Anterior"><span class="ant-valor" data-ant-valor="${r.id}">${redondearFrascos(r.existencia_anterior_frascos) || 0}</span>${origenAnterior}${puedeEditarAnt ? `<input type="number" step="any" inputmode="decimal" class="ant-input" data-renglon="${r.id}" data-campo="existencia_anterior_frascos" value="${r.existencia_anterior_frascos ? r.existencia_anterior_frascos : ''}" placeholder="0" aria-label="${etiquetaDe('existencia_anterior_frascos')}">` : ''}</td>
    <td class="col-mov c-rec" data-et="Recibido">${campo('recibido_frascos', r.recibido_frascos)}</td>
    ${celdasSalida}
    <td class="col-final c-fin" data-et="Final"><span class="valor-final ${negativa ? 'existencia-negativa' : ''}"${negativa ? ` title="${TEXTO_NEGATIVA}"` : ''} data-existencia-final="${r.id}">${dosis}</span></td>
    <td>${editable ? `<input type="text" data-renglon="${r.id}" data-campo="observaciones" value="${escHtmlBV(r.observaciones || '')}" title="${escHtmlBV(r.observaciones || '')}">` : escHtmlBV(r.observaciones || '')}${notaUnidadesHtml}</td>
    <td>${editable && unidadSoloAplicadasYDesechadas() ? `<div class="acciones-fila"><span class="nota-lote-requi" role="img" aria-label="Los lotes no se quitan ni se cambian: solo registras aplicadas y desechadas" title="Los lotes no se quitan ni se cambian: solo registras aplicadas y desechadas. Si algo no coincide, avisa al municipal."><span class="material-symbols-rounded" aria-hidden="true">lock</span></span></div>` : editable && recibidoDeRequisicion && Number(r.recibido_frascos) > 0 ? `<div class="acciones-fila">${puedeEditarAnt ? `<button class="btn-fantasma" data-action="editar-ant" data-renglon="${r.id}" title="Anotar o corregir lo que tenías de este lote del mes pasado (solo este primer mes)" aria-label="Anotar o corregir la existencia anterior de este lote"><span class="material-symbols-rounded">edit</span></button>` : ''}<span class="nota-lote-requi" role="img" aria-label="Este lote llegó por Requisiciones: no se quita aquí" title="Este lote llegó por Requisiciones: no se quita aquí."><span class="material-symbols-rounded" aria-hidden="true">lock</span></span></div>` : editable ? `<div class="acciones-fila">${puedeEditarAnt ? `<button class="btn-fantasma" data-action="editar-ant" data-renglon="${r.id}" title="Corregir la existencia anterior de este lote"><span class="material-symbols-rounded">edit</span></button>` : ''}${(porUnidades || estado.anteriorEditable === false || Number(r.recibido_frascos) > 0) ? '' : `<button class="btn-fantasma" data-action="cambiar-lote" data-renglon="${r.id}" title="Cambiar el lote de esta existencia anterior (por ejemplo, si se capturó el lote 1 y era el 2): conserva las cantidades" aria-label="Cambiar el lote ${escHtmlBV(String(lote.numero_lote || ''))} sin perder las cantidades"><span class="material-symbols-rounded">sync</span></button>`}<button class="btn-fantasma" data-action="eliminar-renglon" data-renglon="${r.id}" title="Quitar este lote del SINBA-SIS (se pierden sus cantidades). Si solo el lote está mal, usa «Cambiar lote»."><span class="material-symbols-rounded">delete</span></button></div>` : ''}</td>
  </tr>${filaResolver}${filaMover}${porUnidades ? filaPorUnidadHtml(r, aporte, cols) : ''}`;
}

// Tarjeta flotante con las unidades que tienen un lote en A.R.F./Canje y cuánto cada una. Un solo elemento reutilizado;
// se cierra con Esc, al hacer clic fuera, al desplazar o cambiar el tamaño de la ventana (devuelve el foco al botón).
function cerrarTarjetaUnidadesArf() {
  const t = document.getElementById('tarjetaUnidadesArf');
  if (!t) return;
  const disparador = t._disparador;
  t.remove();
  if (disparador) { disparador.setAttribute('aria-expanded', 'false'); if (document.contains(disparador)) disparador.focus({ preventScroll: true }); }
}
function alternarTarjetaUnidadesArf(btn) {
  const abierta = document.getElementById('tarjetaUnidadesArf');
  const eraEste = abierta && abierta._disparador === btn;
  cerrarTarjetaUnidadesArf();
  if (eraEste) return;
  const r = (estado.renglones || []).find((x) => x.id === btn.dataset.renglon);
  const aporte = r && estado.aporteUnidades && estado.aporteUnidades.get(`${r.lote_id}|${r.categoria}`);
  if (!aporte) return;
  const lista = aporte.filter((a) => Number(a.fin) > 0.0001).sort((x, y) => String(x.clues || x.unidad).localeCompare(String(y.clues || y.unidad)));
  const total = lista.reduce((t, a) => t + a.fin, 0);
  const num = (v) => redondearFrascos(v) || 0;
  const esCanje = r.categoria === 'CANJE';
  const t = document.createElement('div');
  t.id = 'tarjetaUnidadesArf';
  t.className = 'tarjeta-unidades-arf ' + (esCanje ? 'canje' : 'arf');
  t.setAttribute('role', 'dialog');
  t.setAttribute('aria-label', `Unidades con el lote ${r.biovac_lotes.numero_lote} en ${esCanje ? 'canje' : 'A.R.F.'}`);
  t.innerHTML = `<div class="tua-cab"><div><b>${esCanje ? 'Canje' : 'A.R.F.'} · lote ${escHtmlBV(r.biovac_lotes.numero_lote)}</b><span>${num(total)} frasco(s) en ${lista.length} ${lista.length === 1 ? 'unidad' : 'unidades'}</span></div><button type="button" class="tua-cerrar" aria-label="Cerrar"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></div>
    <ul>${lista.map((a) => `<li><span>${escHtmlBV(a.unidad)}</span><b>${num(a.fin)}</b></li>`).join('')}</ul>`;
  t._disparador = btn;
  document.body.appendChild(t);
  btn.setAttribute('aria-expanded', 'true');
  const caja = btn.getBoundingClientRect();
  const ancho = t.offsetWidth, alto = t.offsetHeight;
  const izq = Math.max(8, Math.min(caja.right - ancho, window.innerWidth - ancho - 8));
  const abajo = caja.bottom + 6 + alto <= window.innerHeight - 8;
  t.style.left = izq + 'px';
  t.style.top = Math.max(8, abajo ? caja.bottom + 6 : caja.top - alto - 6) + 'px';
  t.querySelector('.tua-cerrar').addEventListener('click', cerrarTarjetaUnidadesArf);
  t.querySelector('.tua-cerrar').focus({ preventScroll: true });
}
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarTarjetaUnidadesArf(); });
document.addEventListener('click', (ev) => {
  const t = document.getElementById('tarjetaUnidadesArf');
  if (t && !t.contains(ev.target) && !ev.target.closest('[data-action="detalle-unidades-arf"]')) cerrarTarjetaUnidadesArf();
});
window.addEventListener('resize', cerrarTarjetaUnidadesArf);
// El desplazamiento DENTRO de la tarjeta (rueda o arrastrar su barra) no la cierra; solo el de la página.
window.addEventListener('scroll', (ev) => {
  const t = document.getElementById('tarjetaUnidadesArf');
  if (t && !(ev.target instanceof Node && t.contains(ev.target))) cerrarTarjetaUnidadesArf();
}, true);

// Detalle por unidad de un lote del municipio: suma de lo que reportó cada unidad y, si el municipio trae algo distinto,
// de dónde sale la diferencia. «Abrir en la unidad» lleva a su Movimiento en modo corrección (queda en la auditoría).
function filaPorUnidadHtml(r, aporte, cols) {
  const num = (v) => redondearFrascos(v) || 0;
  const enviadas = aporte.filter((a) => a.estado === 'CERRADO');
  const suma = (arr, k) => arr.reduce((t, a) => t + a[k], 0);
  const ordenadas = [...aporte].sort((x, y) => String(x.clues || x.unidad).localeCompare(String(y.clues || y.unidad)));
  const abierta = Boolean(estado.unidadesAbiertas && estado.unidadesAbiertas.has(r.id));
  const dRec = (Number(r.recibido_frascos) || 0) - suma(enviadas, 'rec');
  const dApl = ((Number(r.aplicadas_a) || 0) + (Number(r.aplicadas_b) || 0)) - suma(enviadas, 'apl');
  const dDes = ((Number(r.desechadas_a) || 0) + (Number(r.desechadas_b) || 0)) - suma(enviadas, 'des');
  const hayAjuste = Math.abs(dRec) > 0.001 || Math.abs(dApl) > 0.001 || Math.abs(dDes) > 0.001;
  const signo = (v) => (v > 0 ? '+' : '') + num(v);
  const rq = estado.requisicionPorLote && r.categoria === 'NORMAL' ? estado.requisicionPorLote.get(String(r.biovac_lotes.numero_lote || '').toUpperCase()) : null;
  const sumaRec = suma(aporte, 'rec');
  const lineaRq = rq
    ? `<p class="por-unidad-nota ${Math.abs(Number(rq.requisicion) - sumaRec) < 0.001 ? 'ok' : 'aviso'}"><span class="material-symbols-rounded" aria-hidden="true">${Math.abs(Number(rq.requisicion) - sumaRec) < 0.001 ? 'check_circle' : 'warning'}</span> La requisición asignó <b>${num(rq.requisicion)}</b> frasco(s) de este lote al municipio y las unidades suman <b>${num(sumaRec)}</b> recibidos${Math.abs(Number(rq.requisicion) - sumaRec) < 0.001 ? ': cuadra.' : ': no cuadra; revisa qué unidad capturó distinto.'}</p>`
    : '';
  const lineaAjuste = hayAjuste
    ? `<p class="por-unidad-nota aviso"><span class="material-symbols-rounded" aria-hidden="true">edit_note</span> El municipio trae un ajuste manual sobre lo que sumaron las unidades enviadas (recibido ${signo(dRec)}, aplicadas ${signo(dApl)}, desechadas ${signo(dDes)}). Para cambiarlo corrige en la unidad correspondiente.</p>`
    : '';
  return `<tr class="fila-por-unidad" data-panel-unidades="${r.id}"${abierta ? '' : ' hidden'}><td colspan="${cols}">
    <div class="por-unidad">
      <table class="tabla-por-unidad"><caption class="sr-solo">Lo que aportó cada unidad al lote ${escHtmlBV(String(r.biovac_lotes.numero_lote || ''))}</caption>
        <thead><tr><th scope="col">Unidad</th><th scope="col">Recibido</th><th scope="col">Aplicadas</th><th scope="col">Desechadas</th><th scope="col">Estado</th><th scope="col"><span class="sr-solo">Acción</span></th></tr></thead>
        <tbody>${ordenadas.map((a) => `<tr>
          <th scope="row">${escHtmlBV(a.unidad)}</th><td>${num(a.rec)}</td><td>${num(a.apl)}</td><td>${num(a.des)}</td>
          <td>${a.estado === 'CERRADO' ? '<span class="mini-estado ok">Enviado</span>' : '<span class="mini-estado">Aún no suma</span>'}</td>
          <td><button type="button" class="btn-mini btn-secundario" data-action="corregir-en-unidad" data-clues="${escHtmlBV(a.clues)}" aria-label="Abrir ${escHtmlBV(a.unidad)} para corregir su Movimiento"><span class="material-symbols-rounded" aria-hidden="true">open_in_new</span> Abrir en la unidad</button></td>
        </tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">Suma de unidades enviadas</th><td>${num(suma(enviadas, 'rec'))}</td><td>${num(suma(enviadas, 'apl'))}</td><td>${num(suma(enviadas, 'des'))}</td><td colspan="2"></td></tr></tfoot>
      </table>
      ${lineaRq}${lineaAjuste}
    </div></td></tr>`;
}

// Dictamen de A.R.F.: la única salida. De qué accidente, qué resultado y cuánto.
function panelResolverArfHtml(r, bio, existencia, caducado, { caducaEsteMes = false } = {}) {
  const id = r.id;
  const n = `arf_res_${id}`;
  const lote = r.biovac_lotes;
  const cad = formatMmmAa(lote.caducidad);
  const split = bio.regla_especial === 'SPLIT_DOSE';
  const dpf = bio.presentacion === 'UNIDOSIS' ? 1 : Number(lote.dosis_por_frasco_override || bio.dosis_por_frasco) || 1;
  const [mlChica, mlGrande] = ML_DOSIS_FRACCIONADA[bio.clave] || ['fraccionada', 'completa'];
  const { lista, sinFecha } = accidentesDelRenglon(r, existencia);
  const opciones = lista.map((e) => `<option value="${e.id}" data-frascos="${e.frascos}">Accidente del ${fechaCortaArf(e.fecha)} · ${redondearFrascos(e.frascos)} fco. · ${escHtmlBV(e.motivo)}</option>`);
  if (sinFecha > 0.0001 && lista.length) opciones.push(`<option value="SIN" data-frascos="${sinFecha}">Sin fecha registrada · ${redondearFrascos(sinFecha)} fco.</option>`);
  if (opciones.length > 1) opciones.push(`<option value="" data-frascos="${existencia}">Todo el lote · ${redondearFrascos(existencia)} fco.</option>`);
  const inicial = lista.length ? lista[0].frascos : existencia;
  const radio = (valor, texto, marcado, deshabilitado) => `<label class="opcion-dictamen${deshabilitado ? ' deshabilitada' : ''}"><input type="radio" name="${n}" value="${valor}" data-resultado-arf${marcado ? ' checked' : ''}${deshabilitado ? ' disabled' : ''}> ${texto}</label>`;
  return `<div class="panel-resolver" data-panel-arf="${id}" data-existencia="${existencia}" data-caducado="${caducado ? 1 : 0}" data-dpf="${dpf}" data-split="${split ? 1 : 0}">
    <p><strong>Dictamen del lote ${escHtmlBV(lote.numero_lote)}</strong>: hay ${redondearFrascos(existencia)} frasco(s) en A.R.F.${caducado
      ? ` <strong>Caduca en ${cad}</strong>: ya no puede reutilizarse, así que se desecha.`
      : caducaEsteMes ? ` <strong>Caduca en ${cad}</strong>: si sale favorable, aplícalo antes de que termine el mes.` : ''}</p>
    <div class="campos">
      ${opciones.length ? `<div class="campo campo-ancho">
        <label for="arf_ev_${id}">1. ¿De cuál accidente?</label>
        <select id="arf_ev_${id}" data-arf-evento>${opciones.join('')}</select>
      </div>` : ''}
      <div class="campo campo-ancho" role="radiogroup" aria-label="Resultado del dictamen">
        <span class="etiqueta-grupo">${opciones.length ? '2. ' : ''}¿Qué dijo el dictamen?</span>
        ${radio('REUTILIZAR', 'Favorable: regresa a Normal y se puede aplicar', !caducado, caducado)}
        ${radio('DESECHAR', 'Desfavorable o caducado: se desecha', caducado, false)}
        ${radio('CANJE', 'Se va a canje (poco común)', false, caducado)}
      </div>
    </div>
    <div class="campos arf-cantidad" data-arf-cantidad-caja${split && caducado ? ' hidden' : ''}>
      <div class="campo"><label for="arf_monto_${id}">Frascos</label><input id="arf_monto_${id}" type="number" step="any" min="0" inputmode="decimal" value="${redondear4(inicial)}" data-arf-monto></div>
      <p class="ayuda-dosis" data-arf-dosis></p>
    </div>
    ${split ? `<div class="campos arf-reparto" data-reparto-arf${caducado ? '' : ' hidden'}>
      <div class="campo"><label for="arf_nino_${id}">Dosis de ${mlChica} a desechar</label><input id="arf_nino_${id}" type="number" step="1" min="0" inputmode="numeric" data-arf-nino></div>
      <div class="campo"><label for="arf_adulto_${id}">Dosis de ${mlGrande} a desechar</label><input id="arf_adulto_${id}" type="number" step="1" min="0" inputmode="numeric" data-arf-adulto></div>
      <p class="ayuda-dosis" data-arf-reparto-total></p>
    </div>` : ''}
    <div class="campos">
      <div class="campo campo-ancho"><label for="arf_mot_${id}">Observación (opcional)</label><input id="arf_mot_${id}" type="text" data-motivo-arf value="${caducado ? 'Caducidad ' + cad : ''}" placeholder="Ej. número de oficio del dictamen"></div>
    </div>
    <p class="panel-error" data-panel-error role="alert" hidden></p>
    <div class="acciones">
      <button class="btn-primario btn-mini" data-action="confirmar-resolver-arf" data-renglon="${id}"><span class="material-symbols-rounded">check</span> Guardar dictamen</button>
      <button class="btn-fantasma btn-mini" data-action="cancelar-resolver" data-renglon="${id}">Cancelar</button>
    </div>
    ${sinFecha > 0.0001 ? `<details class="arf-fechar"><summary>Anotar la fecha de un accidente (${redondearFrascos(sinFecha)} fco. sin fecha)</summary>
      <div class="campos">
        <div class="campo"><label for="arf_ff_${id}">Fecha del accidente</label><input id="arf_ff_${id}" type="date" max="${hoyIso()}" data-fechar-fecha></div>
        <div class="campo"><label for="arf_fn_${id}">Frascos</label><input id="arf_fn_${id}" type="number" step="any" min="0" value="${redondear4(sinFecha)}" data-fechar-monto></div>
        <div class="campo campo-ancho"><label for="arf_fm_${id}">Qué pasó</label><input id="arf_fm_${id}" type="text" data-fechar-motivo placeholder="Ej. falla de energía eléctrica"></div>
        <button type="button" class="btn-secundario btn-mini" data-action="fechar-arf" data-renglon="${id}">Guardar fecha</button>
      </div>
    </details>` : ''}
  </div>`;
}

function panelResolverCanjeHtml(renglonId, bio) {
  return `<div class="panel-resolver" data-panel-canje="${renglonId}" data-bio="${bio.id}">
    <p>El canje se realizó: este lote se sustituye por el lote nuevo recibido, y su existencia pasa a un renglón normal.</p>
    <div class="campos">
      <div class="campo">
        <label>N° de lote nuevo</label>
        <select data-nuevo-lote-canje><option value="">Selecciona un lote…</option></select>
        <span class="ayuda">Solo lotes ya dados de alta en Carga de lotes por municipio</span>
      </div>
      <div class="campo">
        <label>Caducidad del nuevo</label>
        <input type="text" data-nueva-caducidad-canje placeholder="Se completa al elegir el lote" readonly>
      </div>
      <div class="campo" style="width:220px">
        <label>Motivo</label>
        <input type="text" data-motivo-canje placeholder="Ej. Canje recibido de laboratorio">
      </div>
    </div>
    <div class="acciones">
      <button class="btn-primario btn-mini" data-action="confirmar-resolver-canje" data-renglon="${renglonId}"><span class="material-symbols-rounded">check</span> Registrar canje</button>
      <button class="btn-fantasma btn-mini" data-action="cancelar-resolver" data-renglon="${renglonId}">Cancelar</button>
    </div>
  </div>`;
}

const NOMBRE_CATEGORIA = { ARF: 'A.R.F. (en dictamen)', CANJE: 'Canje (por canjear con el proveedor)' };
function panelMoverHtml(r, existencia) {
  const id = r.id;
  return `<div class="panel-resolver" data-panel-mover="${id}" data-existencia="${existencia}" role="group" aria-label="Mover existencia del lote a A.R.F. o a Canje">
    <p>Aparta parte o todo este lote. Hay <b>${existencia}</b> frasco(s). Cada accidente se guarda con su fecha. <button type="button" class="tut-enlace" data-tutorial="mover"><span class="material-symbols-rounded" aria-hidden="true">play_circle</span><span class="tut-txt">Ver cómo (tutorial corto)</span></button></p>
    <div class="campos">
      <div class="campo campo-ancho">
        <label for="mover_dest_${id}">Mover a</label>
        <select id="mover_dest_${id}" data-mover-destino>${Object.entries(NOMBRE_CATEGORIA).map(([c, t]) => `<option value="${c}">${t}</option>`).join('')}</select>
      </div>
      <div class="campo" data-mover-fecha-caja>
        <label for="mover_fecha_${id}">Fecha del accidente</label>
        <input id="mover_fecha_${id}" type="date" max="${hoyIso()}" value="${hoyIso()}" data-mover-fecha>
      </div>
      <div class="campo">
        <label for="mover_monto_${id}">Frascos</label>
        <input id="mover_monto_${id}" type="number" step="any" min="0" max="${existencia}" value="${existencia}" data-mover-monto>
      </div>
      <div class="campo campo-ancho">
        <label for="mover_motivo_${id}">¿Qué pasó?</label>
        <input id="mover_motivo_${id}" type="text" data-mover-motivo placeholder="Ej. falla en cadena de frío">
      </div>
    </div>
    <p class="panel-error" data-panel-error role="alert" hidden></p>
    <div class="acciones">
      <button class="btn-primario btn-mini" data-action="confirmar-mover" data-renglon="${id}"><span class="material-symbols-rounded" aria-hidden="true">check</span> Mover</button>
      <button class="btn-fantasma btn-mini" data-action="cancelar-mover" data-renglon="${id}">Cancelar</button>
    </div>
  </div>`;
}


function alertaRepetidoHtml() {
  return `<div class="alerta-lote-repetido" data-alerta-repetido role="status">
        <span class="material-symbols-rounded" aria-hidden="true">warning</span>
        <div class="texto" data-alerta-repetido-texto></div>
        <button type="button" class="btn-primario btn-mini" data-action="ir-a-recibido" data-renglon="">
          <span class="material-symbols-rounded" aria-hidden="true">south</span> Ir a la casilla RECIBIDO de ese lote
        </button>
      </div>`;
}

function renderPanelAgregar(bio) {
  const bioId = bio.id;
  const antOk = anteriorEditablePorRol();
  const soloReq = recibidoSoloDeRequisicion();
  // Con el recibido de Requisiciones ya cargado, «agregar lote» solo sirve para registrar lo que la unidad YA TENÍA del mes
  // pasado (su primer mes); después ya no hay nada que agregar a mano: los lotes llegan solos.
  if (soloReq && !antOk) {
    return `<p class="nota-lotes-requisicion"><span class="material-symbols-rounded" aria-hidden="true">inventory</span><span>Los lotes que recibes llegan <b>solos</b> desde Requisiciones. Si te falta uno, avísale a tu municipal.</span></p>`;
  }
  if (soloReq) {
    return `
  <button type="button" class="btn-agregar-lote" aria-expanded="false" data-action="toggle-agregar" data-bio="${bioId}"><span class="material-symbols-rounded">add_circle</span> Agregar un lote que ya tenías de ${bio.nombre_excel.replace(/\n/g, ' ')}</button>
  <div class="panel-agregar" data-panel-agregar="${bioId}" data-bio="${bioId}">
    <p class="nota-panel-agregar">Solo para lo que te quedó del mes pasado. Lo que recibiste este mes ya está cargado desde Requisiciones; si es el mismo lote (dirá «lo recibiste este mes»), elígelo aquí: el botón cambia a «Añadir existencia anterior» y los frascos se suman a ese lote, sin duplicarlo. También puedes usar el lápiz de su fila. <button type="button" class="tut-enlace" data-tutorial="primer_mes"><span class="material-symbols-rounded" aria-hidden="true">play_circle</span><span class="tut-txt">Ver cómo (tutorial corto)</span></button></p>
    <input type="radio" class="sr-solo" name="tipo-cant-${bioId}" value="ANTERIOR" data-nuevo-tipo-cantidad checked aria-hidden="true" tabindex="-1">
    <div class="campos">
      <div class="campo">
        <label>1. Estatus</label>
        <select data-nuevo-categoria aria-label="Estatus del lote">
          <option value="">Selecciona el Estatus…</option>
          <option value="NORMAL">Normal</option>
          <option value="ARF">A.R.F. (en dictamen)</option>
          <option value="CANJE">Canje</option>
        </select>
      </div>
      <div class="campo campo-lote">
        <label>2. N° de lote</label>
        <select data-nuevo-lote disabled aria-label="Número de lote"><option value="">Primero elige el Estatus…</option></select>
      </div>
      <div class="campo">
        <label>Caducidad</label>
        <input type="text" data-nuevo-caducidad aria-label="Caducidad del lote" placeholder="Se completa al elegir el lote" readonly>
      </div>
      <div class="campo">
        <label>3. Cuántos frascos tenías</label>
        <input type="number" step="any" data-nuevo-cantidad aria-label="Cuántos frascos" placeholder="0">
      </div>
      ${alertaRepetidoHtml()}
    </div>
    <div class="acciones">
      <button class="btn-primario btn-mini" data-action="confirmar-agregar" data-bio="${bioId}"><span class="material-symbols-rounded">check</span> <span data-texto-confirmar>Agregar lote</span></button>
      <button class="btn-fantasma btn-mini" data-action="cancelar-agregar" data-bio="${bioId}">Cancelar</button>
    </div>
  </div>`;
  }
  return `
  <button type="button" class="btn-agregar-lote" aria-expanded="false" data-action="toggle-agregar" data-bio="${bioId}"><span class="material-symbols-rounded">add_circle</span> Agregar lote a ${bio.nombre_excel.replace(/\n/g, ' ')}</button>
  <div class="panel-agregar" data-panel-agregar="${bioId}" data-bio="${bioId}">
    <div class="campos">
      <div class="campo">
        <label>1. Estatus</label>
        <select data-nuevo-categoria aria-label="Estatus del lote">
          <option value="">Selecciona el Estatus…</option>
          <option value="NORMAL">Normal</option>
          <option value="ARF">A.R.F. (en dictamen)</option>
          <option value="CANJE">Canje</option>
        </select>
      </div>
      <div class="campo campo-lote">
        <label>2. N° de lote</label>
        <select data-nuevo-lote disabled aria-label="Número de lote"><option value="">Primero elige el Estatus…</option></select>
        <span class="ayuda">Lotes dados de alta en Carga de lotes por municipio — para A.R.F. se ofrecen también los lotes dados de alta como Normal, porque suele ser el mismo lote en dictamen</span>
      </div>
      <div class="campo">
        <label>Caducidad</label>
        <input type="text" data-nuevo-caducidad aria-label="Caducidad del lote" placeholder="Se completa al elegir el lote" readonly>
      </div>
      <div class="campo campo-tipo">
        <span class="etiqueta-grupo" id="tipo-cant-lbl-${bioId}">3. Tipo de cantidad</span>
        <div class="tipo-cantidad" role="radiogroup" aria-labelledby="tipo-cant-lbl-${bioId}">
          <label class="t-ant${antOk ? '' : ' deshabilitado'}"${antOk ? ' title="Lo que ya tenía del mes pasado"' : ' title="La existencia anterior solo se captura el primer mes: después viene sola del cierre del mes pasado."'}><input type="radio" name="tipo-cant-${bioId}" value="ANTERIOR" data-nuevo-tipo-cantidad ${antOk ? 'checked' : 'disabled'}><span class="material-symbols-rounded t-off" aria-hidden="true">radio_button_unchecked</span><span class="material-symbols-rounded t-on" aria-hidden="true">check_circle</span><b>Existencia anterior</b></label>
          <label class="t-rec${recibidoSoloDeRequisicion() ? ' deshabilitado' : ''}" title="${recibidoSoloDeRequisicion() ? 'Lo recibido viene de Requisiciones: no se captura aquí' : 'Una entrada nueva de un lote que NO tenía'}"><input type="radio" name="tipo-cant-${bioId}" value="RECIBIDO" data-nuevo-tipo-cantidad ${recibidoSoloDeRequisicion() ? 'disabled' : (antOk ? '' : 'checked')}><span class="material-symbols-rounded t-off" aria-hidden="true">radio_button_unchecked</span><span class="material-symbols-rounded t-on" aria-hidden="true">check_circle</span><b>Recibido este mes</b></label>
        </div>
      </div>
      <div class="campo">
        <label>4. Cuántos frascos</label>
        <input type="number" step="any" data-nuevo-cantidad aria-label="Cuántos frascos" placeholder="0">
      </div>
      ${alertaRepetidoHtml()}
    </div>
    <div class="acciones">
      <button class="btn-primario btn-mini" data-action="confirmar-agregar" data-bio="${bioId}"><span class="material-symbols-rounded">check</span> <span data-texto-confirmar>Agregar lote</span></button>
      <button class="btn-fantasma btn-mini" data-action="cancelar-agregar" data-bio="${bioId}">Cancelar</button>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Edición de renglones (delegación de eventos)
// ---------------------------------------------------------------------------

function recalcularFilaEnVivo(renglonId) {
  const inputs = document.querySelectorAll(`[data-renglon="${renglonId}"]`);
  const r = estado.renglones.find((x) => x.id === renglonId);
  if (!r) return;
  const bio = estado.biologicos.find((b) => b.id === r.biovac_lotes.biologico_id);
  const valores = {};
  inputs.forEach((inp) => { if (inp.dataset.campo !== 'observaciones') valores[inp.dataset.campo] = Number(inp.value) || 0; });
  const dosis = redondearFrascos(BiovacEngine.calcExistenciaFinal({
    presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
    reglaEspecial: bio.regla_especial, existenciaAnterior: valores.existencia_anterior_frascos ?? r.existencia_anterior_frascos,
    recibido: valores.recibido_frascos ?? r.recibido_frascos, aplicadasA: valores.aplicadas_a ?? r.aplicadas_a,
    aplicadasB: valores.aplicadas_b ?? r.aplicadas_b, desechadasA: valores.desechadas_a ?? r.desechadas_a, desechadasB: valores.desechadas_b ?? r.desechadas_b
  }));
  const celda = document.querySelector(`[data-existencia-final="${renglonId}"]`);
  if (celda) { celda.textContent = dosis; marcarNegativa(celda, dosis < 0); }
  recalcularTotalBio(bio.id);
}

// Total por biológico (suma NORMAL + A.R.F. + Canje, igual que la fila
// "Total" del Excel real) -- lee directo de los inputs en pantalla para
// reflejar también ediciones aún no guardadas de cualquier renglón del
// mismo bloque, y cae a los valores ya guardados cuando no hay inputs
// (vista de solo lectura de un mes CERRADO).
function recalcularTotalBio(bioId, sinPropagar) {
  const bio = estado.biologicos.find((b) => b.id === bioId);
  if (!bio) return;
  const renglonesBio = estado.renglones.filter((r) => r.biovac_lotes.biologico_id === bioId);
  const totales = { ant: 0, recibido: 0, aplicadasA: 0, aplicadasB: 0, desechadasA: 0, desechadasB: 0, final: 0 };
  for (const r of renglonesBio) {
    const inputs = document.querySelectorAll(`[data-renglon="${r.id}"]`);
    const valores = {};
    inputs.forEach((inp) => { if (inp.dataset.campo && inp.dataset.campo !== 'observaciones') valores[inp.dataset.campo] = Number(inp.value) || 0; });
    const anterior = valores.existencia_anterior_frascos ?? r.existencia_anterior_frascos;
    const recibido = valores.recibido_frascos ?? r.recibido_frascos;
    const aplicadasA = valores.aplicadas_a ?? r.aplicadas_a;
    const aplicadasB = valores.aplicadas_b ?? r.aplicadas_b;
    const desechadasA = valores.desechadas_a ?? r.desechadas_a;
    const desechadasB = valores.desechadas_b ?? r.desechadas_b;
    const dosis = BiovacEngine.calcExistenciaFinal({
      presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
      reglaEspecial: bio.regla_especial, existenciaAnterior: anterior,
      recibido, aplicadasA, aplicadasB, desechadasA, desechadasB
    });
    totales.ant += Number(anterior) || 0;
    totales.recibido += Number(recibido) || 0;
    totales.aplicadasA += Number(aplicadasA) || 0;
    totales.aplicadasB += Number(aplicadasB) || 0;
    totales.desechadasA += Number(desechadasA) || 0;
    totales.desechadasB += Number(desechadasB) || 0;
    totales.final += Number(dosis) || 0;
  }
  const setCelda = (attr, valor) => {
    const celda = document.querySelector(`[${attr}="${bioId}"]`);
    if (celda) celda.textContent = valor;
  };
  setCelda('data-total-ant', redondearFrascos(totales.ant));
  setCelda('data-total-recibido', totales.recibido);
  setCelda('data-total-aplicadas-a', totales.aplicadasA);
  setCelda('data-total-aplicadas-b', totales.aplicadasB);
  setCelda('data-total-desechadas-a', totales.desechadasA);
  setCelda('data-total-desechadas-b', totales.desechadasB);
  setCelda('data-total-final', redondearFrascos(totales.final));

  // Mismo aviso comparativo de renderBiologico(), refrescado en vivo con lo
  // que ya se tecleó (aunque no se haya guardado todavía) -- así la unidad
  // ve si "lo dado de baja aquí" ya coincide con el paloteo SIN esperar a
  // guardar cada celda y recargar el bloque completo.
  const panelExistente = document.querySelector(`[data-sis06p-compara="${bioId}"]`);
  if (panelExistente) {
    const editable = estado.movimiento && (estado.movimiento.estado === 'BORRADOR' || estado.movimiento.estado === 'EN_CORRECCION') && !movimientoBloqueadoParaUnidad();
    const normalesLotes = renglonesBio.filter((r) => r.categoria === 'NORMAL');
    const nuevoHtml = htmlComparacionSIS06P(bio, totales.aplicadasA, totales.aplicadasB, editable, normalesLotes);
    if (nuevoHtml) panelExistente.outerHTML = nuevoHtml;
  }

  // Los avisos de los biológicos que se concilian juntos (COVID Moderna+Pfizer, SR+SRP, DPT+TdPa) también cambian con lo
  // que se acaba de teclear aquí: se repintan en el acto, sin esperar a salir de la casilla (Tab).
  if (!sinPropagar) {
    const info = estado.sis06pTotales ? estado.sis06pTotales[bio.clave] : undefined;
    const cmd = window.SIS06PComodin;
    const par = cmd && cmd.PARES.find((d) => d.claves.indexOf(bio.clave) >= 0);
    const relacionadas = new Set([...(info && info.claves ? info.claves : []), ...(par ? par.claves : [])]);
    relacionadas.delete(bio.clave);
    relacionadas.forEach((clave) => {
      const otra = estado.biologicos.find((b) => b.clave === clave);
      if (otra) recalcularTotalBio(otra.id, true);
    });
  }
}

// Botón «registrar N dosis» del aviso de SR/SRP y DPT/TdPa en Movimiento: guarda el comodín en el SIS-06-P y vuelve a leer
// los totales para que el aviso (y la barra de acciones) cuadren al instante.
async function registrarComodinDesdeMovimiento(btn) {
  if (!window.SIS06PBiovac || !window.SIS06PBiovac.guardarComodin) return;
  btn.disabled = true;
  const ok = await window.SIS06PBiovac.guardarComodin(btn.dataset.comodinMov, btn.dataset.opuesto, Number(btn.dataset.valor));
  if (!ok) { btn.disabled = false; return; }
  await cargarSIS06PTotalesParaComparar(Number(document.getElementById('selAnio').value), Number(document.getElementById('selMes').value));
  const cmd = window.SIS06PComodin;
  const par = cmd && cmd.PARES.find((d) => d.keyFwd === btn.dataset.comodinMov || d.keyRev === btn.dataset.comodinMov);
  (par ? par.claves : []).forEach((clave) => {
    const b = estado.biologicos.find((x) => x.clave === clave);
    if (b) recalcularTotalBio(b.id, true);
  });
  toast('Sustitución registrada: el paloteo y el Movimiento ya cuadran.', 'ok');
}

// La caducidad ya NO bloquea el guardado de un renglón (ni en el cliente ni en la base de datos): se puede precargar la
// existencia anterior o recibir un lote que caduca este mes y desecharlo después. La regla se aplica al cerrar el mes /
// enviar el SINBA-SIS (biovac_cerrar_mes), y la pantalla avisa antes («Biológico caduca al terminar este mes»).
// Tampoco se revisa aquí que BCG/SR no quede fraccionario: con autoguardado por celda, «aplicadas» y «desechadas» se
// escriben en dos momentos y el estado intermedio casi siempre deja un decimal; esa cuenta se revisa al cerrar.
function validarGuardadoRenglon(r, bio, dosisProspectiva) {
  return null;
}

// Cada celda de renglón (recibido/aplicadas/desechadas/observaciones) se
// guarda sola al perder el foco -- no hace falta "Cerrar mes" para que el
// progreso quede a salvo, eso solo bloquea edición y arrastra la existencia
// al mes siguiente. Este set trackea celdas tecleadas (evento "input") que
// AÚN no confirmaron ese guardado (evento "change", que dispara recién al
// salir del campo) -- se usa para advertir antes de cerrar la pestaña con
// algo a medio escribir, y para el destello verde de "guardado".
const camposSinGuardar = new Set();

function marcarCampoSinGuardar(input) {
  camposSinGuardar.add(input);
}

function destellarGuardado(input) {
  input.classList.remove('campo-guardado-ok');
  // Forzar reflow para poder re-disparar la animación si el usuario edita
  // el mismo campo dos veces seguidas.
  void input.offsetWidth;
  input.classList.add('campo-guardado-ok');
}

window.addEventListener('beforeunload', (ev) => {
  if (camposSinGuardar.size === 0) return;
  ev.preventDefault();
  ev.returnValue = '';
});

async function guardarCampoRenglon(input) {
  const renglonId = input.dataset.renglon;
  const campo = input.dataset.campo;
  const valor = campo === 'observaciones' ? (input.value.trim() || null) : (Number(input.value) || 0);

  const r = estado.renglones.find((x) => x.id === renglonId);
  const valorAnterior = r ? r[campo] : undefined;
  if (movimientoBloqueadoParaUnidad()) {
    pendQuitar(renglonId, campo);
    camposSinGuardar.delete(input);
    toast(movimientoEnviadoParaUnidad() ? 'El SINBA-SIS de este mes ya fue enviado: el Movimiento ya no se puede modificar.' : 'Este mes está fuera de su ventana de captura: el Movimiento no se puede modificar.', 'error');
    return;
  }
  // las dosis van enteras (el servidor también lo exige): se avisa aquí sin esperar el viaje
  if (/^(aplicadas|desechadas)_[ab]$/.test(campo) && !Number.isInteger(valor)) {
    toast('Las dosis van en números enteros, sin decimales.', 'error');
    input.value = (r && r[campo]) || '';
    camposSinGuardar.delete(input);
    pendQuitar(renglonId, campo);
    if (r) recalcularFilaEnVivo(renglonId);
    return;
  }
  if (r && campo !== 'observaciones') {
    const bio = estado.biologicos.find((b) => b.id === r.biovac_lotes.biologico_id);
    const dosisProspectiva = BiovacEngine.calcExistenciaFinal({
      presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
      reglaEspecial: bio.regla_especial, existenciaAnterior: campo === 'existencia_anterior_frascos' ? valor : r.existencia_anterior_frascos,
      recibido: campo === 'recibido_frascos' ? valor : r.recibido_frascos,
      aplicadasA: campo === 'aplicadas_a' ? valor : r.aplicadas_a, aplicadasB: campo === 'aplicadas_b' ? valor : r.aplicadas_b,
      desechadasA: campo === 'desechadas_a' ? valor : r.desechadas_a, desechadasB: campo === 'desechadas_b' ? valor : r.desechadas_b
    });
    const errorValidacion = validarGuardadoRenglon(r, bio, dosisProspectiva);
    if (errorValidacion) {
      toast(errorValidacion, 'error');
      input.value = r[campo] || '';
      camposSinGuardar.delete(input);
      pendQuitar(renglonId, campo);
      recalcularFilaEnVivo(renglonId);
      return;
    }
  }

  // Si quien está corrigiendo entró directo a Movimiento de Biológico sin
  // ser la propia unidad (ver abrirCorreccion), cada campo se audita igual
  // que en el drill-down de Concentrado Biológico -- mismo RPC, para que la
  // unidad reciba la misma alerta sin importar desde qué pantalla se hizo.
  const esCorreccionJurisdiccional = estado.correccionEsJurisdiccional && estado.movimiento.estado === 'EN_CORRECCION';
  let final;
  // Un fallo de red conserva el respaldo local (se reintenta solo al volver el
  // internet); cualquier otro rechazo del servidor (mes enviado, cerrado...) se
  // muestra tal cual y se descarta el respaldo para no reintentarlo en bucle.
  const falloGuardado = (error) => {
    if (esErrorDeRed(error)) {
      toast('Sin conexión o conexión inestable: tu cambio quedó protegido en este dispositivo y se guardará solo al volver el internet.', 'error');
    } else {
      pendQuitar(renglonId, campo);
      camposSinGuardar.delete(input);
      // la pantalla no debe mostrar como bueno algo que el servidor rechazó
      if (r) {
        input.value = r[campo] || '';
        if (campo !== 'observaciones') recalcularFilaEnVivo(renglonId);
      }
      toast('No se guardó: ' + (error.message || error), 'error');
    }
    pendActualizarBanner();
  };
  try {
    if (esCorreccionJurisdiccional) {
      const usuario = usuarioActual();
      if (!usuario) return;
      const { data, error } = await estado.db.rpc('biovac_guardar_campo_correccion_jurisdiccional', {
        p_renglon_id: renglonId, p_campo: campo, p_valor: valor == null ? '' : String(valor),
        p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'JURISDICCIONAL'), p_cascade_batch_id: estado.correccionBatchId
      });
      if (error) { falloGuardado(error); return; }
      final = data;
    } else {
      const { data, error } = await estado.db.from('biovac_renglones').update({ [campo]: valor }).eq('id', renglonId)
        .select('existencia_final_frascos').single();
      if (error) { falloGuardado(error); return; }
      final = data.existencia_final_frascos;
    }
  } catch (errRed) {
    falloGuardado(errRed);
    return;
  }
  pendQuitar(renglonId, campo);
  camposSinGuardar.delete(input);
  destellarGuardado(input);
  if (r && !estado.deshaciendo && String(valorAnterior == null ? '' : valorAnterior) !== String(valor == null ? '' : valor)) {
    deshacerRegistrar({ tipo: 'campo', movimientoId: estado.movimiento && estado.movimiento.id, renglonId, campo, anterior: valorAnterior,
      etiqueta: (campo === 'existencia_anterior_frascos' ? 'Existencia anterior' : (FIELD_LABEL[campo] || campo)).toLowerCase() + ' de ' + ((r.biovac_lotes && r.biovac_lotes.numero_lote) || 'el renglón') });
  }
  if (r) {
    r[campo] = valor;
    r.existencia_final_frascos = final;
    if (campo === 'existencia_anterior_frascos') {
      const vista = document.querySelector(`[data-ant-valor="${renglonId}"]`);
      if (vista) vista.textContent = redondearFrascos(valor) || 0;
    }
    const celda = document.querySelector(`[data-existencia-final="${renglonId}"]`);
    if (celda) { celda.textContent = redondearFrascos(final); marcarNegativa(celda, Number(final) < 0); }
  }
  // La píldora de Movimiento y la ruta del mes (barra de hojas) leen la
  // conciliación con el paloteo: se vuelve a pedir al servidor tras guardar.
  if (window.SIS06PBiovac && window.SIS06PBiovac.refrescarConciliacion) window.SIS06PBiovac.refrescarConciliacion();
  if (window.SISMovGuia) window.SISMovGuia.programar();
  refrescarCorreccionesJurisdiccion();
}

// ---------------------------------------------------------------------------
// Lote repetido: la unidad ya tiene el lote como existencia anterior y quiere "darlo de alta" otra vez
// para registrar lo recibido. No se duplica: se le avisa y se le lleva a la casilla RECIBIDO de su fila.
// ---------------------------------------------------------------------------

function renglonRepetido(bioId, categoria, numeroLote) {
  const clave = String(numeroLote || '').trim().toUpperCase();
  return estado.renglones.find((r) => r.categoria === categoria && r.biovac_lotes.biologico_id === bioId
    && String(r.biovac_lotes.numero_lote || '').trim().toUpperCase() === clave) || null;
}

function avisarLoteRepetido(panel) {
  const aviso = panel.querySelector('[data-alerta-repetido]');
  if (!aviso) return;
  const numero = (panel.querySelector('[data-nuevo-lote]') || {}).value || '';
  const categoria = (panel.querySelector('[data-nuevo-categoria]') || {}).value || '';
  const r = numero ? renglonRepetido(panel.dataset.bio, categoria, numero) : null;
  const btnConfirmar = panel.querySelector('[data-action="confirmar-agregar"]');
  const txtBtn = btnConfirmar && btnConfirmar.querySelector('[data-texto-confirmar]');
  const poner = (t) => { if (txtBtn) txtBtn.textContent = t; };
  const btnIr = aviso.querySelector('[data-action="ir-a-recibido"]');
  const tipo = (panel.querySelector('[data-nuevo-tipo-cantidad]:checked') || {}).value || 'ANTERIOR';
  aviso.classList.remove('info');
  if (!r) {
    aviso.classList.remove('visible');
    poner('Agregar lote');
    if (btnConfirmar) btnConfirmar.disabled = false;
    return;
  }
  // El lote ya llegó este mes (Requisiciones) y la unidad lo tenía también del mes pasado: no se duplica el renglón,
  // lo que tenía se anota en la «Existencia anterior» de ese mismo renglón. El botón lo dice con esas palabras.
  if (tipo === 'ANTERIOR' && anteriorEditablePorRol()) {
    const antActual = Number(r.existencia_anterior_frascos) || 0;
    const icono = aviso.querySelector('.material-symbols-rounded');
    if (btnIr) btnIr.style.display = 'none';
    poner('Añadir existencia anterior');
    if (antActual > 0) {
      poner('Ya tiene existencia anterior');
      aviso.querySelector('[data-alerta-repetido-texto]').innerHTML = `<b>El lote ${escHtmlBV(r.biovac_lotes.numero_lote)} ya tiene ${redondearFrascos(antActual)} frasco(s) de existencia anterior.</b> `
        + 'Ya la anotaste, por eso este botón está apagado: no hay nada más que añadir. Si la cantidad es otra, corrígela con el lápiz ✏️ de su fila (la resaltamos arriba).';
      if (icono) icono.textContent = 'warning';
      if (btnConfirmar) btnConfirmar.disabled = true;
    } else {
      aviso.classList.add('info');
      if (icono) icono.textContent = 'info';
      aviso.querySelector('[data-alerta-repetido-texto]').innerHTML = `<b>Este es el lote que recibiste este mes (${redondearFrascos(r.recibido_frascos) || 0} frascos).</b> `
        + 'Sí se puede guardar: escribe cuántos frascos de este lote te quedaban del mes pasado y pulsa «Añadir existencia anterior». Se suman a su fila (resaltada arriba), no se crea otra.';
      if (btnConfirmar) btnConfirmar.disabled = false;
    }
    aviso.classList.add('visible');
    resaltarFilaLote(r.id);
    return;
  }
  const icono = aviso.querySelector('.material-symbols-rounded');
  if (icono) icono.textContent = 'warning';
  poner('Agregar lote');
  if (btnIr) btnIr.style.display = '';
  aviso.querySelector('[data-alerta-repetido-texto]').innerHTML = `<b>El lote ${escHtmlBV(r.biovac_lotes.numero_lote)} ya está dado de alta en este movimiento</b> `
    + `(existencia anterior: ${redondearFrascos(r.existencia_anterior_frascos) || 0}, recibido: ${r.recibido_frascos || 0}).<br>`
    + 'No lo agregues otra vez: si <b>recibiste ese mismo lote</b>, captura la cantidad en la casilla <b>RECIBIDO</b> de su renglón (la resaltamos por ti).';
  aviso.querySelector('[data-action="ir-a-recibido"]').dataset.renglon = r.id;
  aviso.classList.add('visible');
  if (btnConfirmar) btnConfirmar.disabled = true;
}

// Resalta (animado) la fila de un lote para que se vea a cuál se refiere la acción; se acerca a la vista solo si no se ve.
function resaltarFilaLote(renglonId) {
  const celda = document.querySelector(`[data-ant-valor="${renglonId}"]`) || document.querySelector(`[data-renglon="${renglonId}"]`);
  const fila = celda && celda.closest('tr');
  if (!fila) return;
  document.querySelectorAll('tr.fila-destacada').forEach((t) => t.classList.remove('fila-destacada'));
  void fila.offsetWidth;   // reinicia la animación si se vuelve a elegir el mismo lote
  fila.classList.add('fila-destacada');
  const rect = fila.getBoundingClientRect();
  if (rect.top < 80 || rect.bottom > window.innerHeight - 110) fila.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => fila.classList.remove('fila-destacada'), 4600);
}

function irACasillaRecibido(renglonId) {
  document.querySelectorAll('[data-panel-agregar].abierto').forEach((p) => p.classList.remove('abierto'));
  const input = document.querySelector(`input[data-renglon="${renglonId}"][data-campo="recibido_frascos"]`);
  if (!input) return;
  const celda = input.closest('td');
  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (celda) { celda.classList.add('pulso'); setTimeout(() => celda.classList.remove('pulso'), 4500); }
  setTimeout(() => { input.focus(); input.select(); }, 350);
}

// ---------------------------------------------------------------------------
// Existencia anterior: solo se captura el primer mes de la unidad (después viene sola del cierre del mes
// pasado). Los meses previos al arranque por unidad son de prueba y se dejan editar.
// ---------------------------------------------------------------------------
// La unidad no edita la anterior de un mes encadenado (queda bloqueada). El municipal y la jurisdicción sí:
// al corregirla, el servidor guarda la diferencia contra el cierre del mes pasado como "ajuste" y, si ese
// mes cambia después, la anterior se recalcula como cierre + ajuste (la secuencia no se rompe).
// Desde noviembre 2026 la UNIDAD solo registra aplicadas y desechadas: no agrega, cambia ni elimina lotes y no toca la
// existencia anterior (lo hace cumplir el servidor: trg_biovac_15 y trg_biovac_16). Hospitales y JS1-* quedan fuera.
function unidadSoloAplicadasYDesechadas() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  const mv = estado.movimiento;
  if (rol !== 'UNIDAD' || !mv) return false;
  const u = unidadDelMovimiento(mv);
  if (u && u.clues && u.clues.startsWith('JS1-')) return false;
  return `${mv.anio}-${String(mv.mes).padStart(2, '0')}-01` >= (estado.inicioUnidadSinLotes || '2026-11-01');
}

function anteriorEditablePorRol() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (unidadSoloAplicadasYDesechadas()) return false;
  // Movimiento del municipio armado con unidades: la anterior es la del cierre del mes pasado (solo mantenimiento ADMIN la toca).
  if (movimientoDelMunicipioPorUnidades() && rol !== 'ADMIN') return false;
  return estado.anteriorEditable !== false || Boolean(rol && rol !== 'UNIDAD');
}

async function calcularAnteriorEditable(unidadId, anio, mes) {
  try {
    const inicio = estado.inicioPorUnidad || '2026-10-01';
    const idxInicio = Number(inicio.slice(0, 4)) * 12 + Number(inicio.slice(5, 7));
    const idx = anio * 12 + mes;
    if (idx < idxInicio) return true;
    const { data } = await estado.db.from('biovac_movimientos').select('id, anio, mes').eq('unidad_id', unidadId).lte('anio', anio);
    const previos = (data || []).filter((x) => { const i = x.anio * 12 + x.mes; return i < idx && i >= idxInicio; });
    if (previos.length === 0) return true;
    // «Primera vez»: la existencia anterior solo se captura mientras la unidad no tenga NINGÚN mes previo con información; en cuanto
    // hay datos, los meses siguientes la heredan del cierre anterior y la opción ya no aparece (un movimiento vacío no cuenta).
    const { data: conDatos } = await estado.db.from('biovac_renglones').select('id').in('movimiento_id', previos.map((x) => x.id))
      .or('existencia_anterior_frascos.neq.0,recibido_frascos.neq.0,aplicadas_a.neq.0,aplicadas_b.neq.0,desechadas_a.neq.0,desechadas_b.neq.0').limit(1);
    return !(conDatos && conDatos.length);
  } catch (e) {
    return true;
  }
}

// ---------------------------------------------------------------------------
// Correcciones que pidió Jurisdicción sobre el movimiento del MUNICIPIO (suma de sus unidades): se muestran
// la fila de hoy en gris, debajo la corrección y lo que falta; el municipal ajusta sus unidades y, cuando la
// suma coincide, el servidor marca la solicitud como resuelta y desaparece sola.
// ---------------------------------------------------------------------------
let _timerCorrJur = null;
function refrescarCorreccionesJurisdiccion() {
  clearTimeout(_timerCorrJur);
  _timerCorrJur = setTimeout(() => cargarCorreccionesJurisdiccion(true), 500);
}

function aplicarEtiquetasCorreccion() {
  const pend = new Set((estado.correccionesJur || []).map((c) => `${c.lote_id}|${c.categoria}`));
  document.querySelectorAll('[data-etiqueta-corr]').forEach((el) => {
    el.innerHTML = pend.has(el.dataset.etiquetaCorr)
      ? '<span class="tag-correccion-jur" title="Jurisdicción pidió ajustar este lote: revisa el aviso de arriba">Jurisdicción pidió ajustar</span>' : '';
  });
}

async function cargarCorreccionesJurisdiccion(avisarCumplidas) {
  const panel = document.getElementById('panelCorreccionesJur');
  if (!panel) return;
  const rol = estado.perfil ? estado.perfil.rol : null;
  const m = estado.movimiento;
  const u = m && m.id ? (estado.unidades || []).find((x) => x.id === m.unidad_id) : null;
  if (!u || !u.jurisdiccion_id || (rol !== 'MUNICIPAL' && rol !== 'ADMIN')) {
    panel.innerHTML = ''; estado.correccionesJur = []; aplicarEtiquetasCorreccion(); return;
  }
  const { data, error } = await estado.db.rpc('biovac_correcciones_municipio_estado', {
    p_jurisdiccion_id: u.jurisdiccion_id, p_anio: m.anio, p_mes: m.mes, p_municipio: u.municipio
  });
  if (error || !Array.isArray(data)) return;
  const cumplidas = data.filter((c) => c.coincide);
  const pend = data.filter((c) => !c.coincide);
  if (avisarCumplidas && cumplidas.length) {
    toast(`✅ Corrección de Jurisdicción cumplida: ${cumplidas.map((c) => 'lote ' + c.numero_lote).join(', ')}. Ya coincide con la suma de tus unidades.`, 'ok');
  }
  estado.correccionesJur = pend;
  if (!pend.length) { panel.innerHTML = ''; aplicarEtiquetasCorreccion(); return; }

  // Detalle por unidad de cada lote pendiente (para saber dónde ajustar)
  const detalles = await Promise.all(pend.map(async (c) => {
    const { data: d } = await estado.db.rpc('biovac_detalle_lote_jurisdiccion', {
      p_jurisdiccion_id: u.jurisdiccion_id, p_anio: m.anio, p_mes: m.mes, p_lote_id: c.lote_id, p_categoria: c.categoria
    });
    return (d || []).filter((x) => x.renglon_id && (estado.unidades || []).some((uu) => uu.id === x.unidad_id && uu.municipio === u.municipio));
  }));

  const n = (v) => Number(v) || 0;
  const celda = (obj, act) => (obj == null ? '<span style="color:#9ca3af">—</span>' : String(n(obj)));
  const falta = (obj, act) => {
    if (obj == null) return '<span style="color:#9ca3af">—</span>';
    const d = n(obj) - n(act);
    return d === 0 ? '<span class="ok">✓ listo</span>' : `<span class="mal">${d > 0 ? 'faltan ' + d : 'sobran ' + (-d)}</span>`;
  };
  const par = (a, b, split) => (split ? `${a} / ${b}` : a);
  const html = pend.map((c, i) => {
    const bio = (estado.biologicos || []).find((b) => b.id === c.biologico_id);
    const split = Boolean(bio && bio.regla_especial === 'SPLIT_DOSE');
    const aplObj = split ? `${c.obj_aplicadas_a == null ? '—' : n(c.obj_aplicadas_a)} / ${c.obj_aplicadas_b == null ? '—' : n(c.obj_aplicadas_b)}` : celda(c.obj_aplicadas_a);
    const desObj = split ? `${c.obj_desechadas_a == null ? '—' : n(c.obj_desechadas_a)} / ${c.obj_desechadas_b == null ? '—' : n(c.obj_desechadas_b)}` : celda(c.obj_desechadas_a);
    const aplFalta = split ? `${falta(c.obj_aplicadas_a, c.act_aplicadas_a)} / ${falta(c.obj_aplicadas_b, c.act_aplicadas_b)}` : falta(c.obj_aplicadas_a, c.act_aplicadas_a);
    const desFalta = split ? `${falta(c.obj_desechadas_a, c.act_desechadas_a)} / ${falta(c.obj_desechadas_b, c.act_desechadas_b)}` : falta(c.obj_desechadas_a, c.act_desechadas_a);
    const unidades = (detalles[i] || []).map((d) => {
      const uu = (estado.unidades || []).find((x) => x.id === d.unidad_id);
      return `<b>${escHtmlBV((uu && uu.nombre) || d.unidad_nombre)}</b>: recibido ${n(d.recibido_frascos)}, aplicadas ${par(n(d.aplicadas_a), n(d.aplicadas_b), split)}, desechadas ${par(n(d.desechadas_a), n(d.desechadas_b), split)}`;
    }).join(' · ');
    return `<div class="corr-item">
      <h4>${String(c.nombre_excel || '').replace(/\n/g, ' ')} · lote ${escHtmlBV(c.numero_lote)} <small>(${escHtmlBV(c.categoria)})</small></h4>
      <div class="corr-motivo">Motivo: ${escHtmlBV(c.motivo)} — ${escHtmlBV(c.creado_por)}, ${new Date(c.creado_en).toLocaleDateString('es-MX')}</div>
      <table class="corr-tabla"><thead><tr><th></th><th>Recibido</th><th>${split ? 'Aplicadas (A / B)' : 'Aplicadas'}</th><th>${split ? 'Desechadas (A / B)' : 'Desechadas'}</th></tr></thead><tbody>
        <tr class="hoy"><td>Hoy: suma de tus unidades</td><td>${n(c.act_recibido)}</td><td>${par(n(c.act_aplicadas_a), n(c.act_aplicadas_b), split)}</td><td>${par(n(c.act_desechadas_a), n(c.act_desechadas_b), split)}</td></tr>
        <tr class="objetivo"><td>Corrección de Jurisdicción</td><td>${celda(c.obj_recibido)}</td><td>${aplObj}</td><td>${desObj}</td></tr>
        <tr class="falta"><td>Falta ajustar</td><td>${falta(c.obj_recibido, c.act_recibido)}</td><td>${aplFalta}</td><td>${desFalta}</td></tr>
      </tbody></table>
      ${unidades ? `<div class="corr-unidades">Unidades con este lote: ${unidades}</div>` : ''}
    </div>`;
  }).join('');
  panel.innerHTML = `<div class="corr-jur"><div class="corr-jur-titulo"><span class="material-symbols-rounded">gavel</span>
    <div><b>Jurisdicción pidió corregir el movimiento de ${u.municipio === 'MARQUES' ? 'El Marqués' : u.municipio.charAt(0) + u.municipio.slice(1).toLowerCase()}</b>
    <small>El movimiento del municipio es la suma de sus unidades: ajusta los movimientos de las unidades hasta que coincidan. Cuando cuadre, este aviso desaparece solo.</small></div></div>${html}</div>`;
  aplicarEtiquetasCorreccion();
}

// Lápiz: la existencia anterior se vuelve editable en su renglón (sin borrar toda la fila).
function alternarEdicionAnterior(renglonId, cancelar) {
  const inp = document.querySelector(`input[data-renglon="${renglonId}"][data-campo="existencia_anterior_frascos"]`);
  const fila = inp && inp.closest('tr');
  if (!fila) return;
  const activando = !fila.classList.contains('fila-editando');
  const celdaAnt = inp.closest('td');
  const btn = fila.querySelector('[data-action="editar-ant"]');
  const loteTxt = (fila.querySelector('td') || {}).textContent ? fila.querySelector('td').textContent.replace(/\s+/g, ' ').replace('Mover', '').trim() : '';
  if (activando) {
    inp.dataset.valorInicial = inp.value;
    fila.classList.add('fila-editando');
    // Retroalimentación: etiqueta «Editando», pista junto a la casilla y botón con texto.
    const primera = fila.querySelector('td');
    if (primera && !primera.querySelector('.chip-editando')) {
      primera.insertAdjacentHTML('beforeend', '<div class="chip-editando" role="status"><span class="material-symbols-rounded" aria-hidden="true">edit</span>Editando</div>');
    }
    if (celdaAnt && !celdaAnt.querySelector('.pista-edicion')) {
      celdaAnt.insertAdjacentHTML('beforeend', '<div class="pista-edicion">Escribe la cantidad y pulsa <b>Enter</b> o «Listo». <b>Esc</b> cancela.</div>');
    }
    if (btn) {
      btn.classList.add('activo');
      btn.title = 'Terminar de editar';
      btn.setAttribute('aria-label', 'Terminar de editar la existencia anterior');
      btn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">check</span><span class="txt-listo">Listo</span>';
    }
    inp.focus(); inp.select();
    return;
  }
  const antes = inp.dataset.valorInicial;
  if (cancelar) inp.value = antes == null ? inp.value : antes;
  const cambio = !cancelar && antes != null && String(inp.value) !== String(antes);
  fila.classList.remove('fila-editando');
  fila.querySelectorAll('.chip-editando, .pista-edicion').forEach((e) => e.remove());
  if (btn) {
    btn.classList.remove('activo');
    btn.title = 'Corregir la existencia anterior de este lote';
    btn.setAttribute('aria-label', 'Anotar o corregir la existencia anterior de este lote');
    btn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">edit</span>';
  }
  // Confirmación visible: la fila parpadea en verde y un aviso dice qué quedó.
  fila.classList.remove('fila-guardada'); void fila.offsetWidth;
  fila.classList.add(cancelar ? 'fila-cancelada' : 'fila-guardada');
  setTimeout(() => fila.classList.remove('fila-guardada', 'fila-cancelada'), 1800);
  const valor = redondearFrascos(Number(inp.value) || 0);
  if (cancelar) toast('Sin cambios: la existencia anterior sigue igual.', 'ok');
  else toast(cambio ? `✅ Existencia anterior de ${loteTxt || 'este lote'}: ${valor} frasco(s). Se guardó.` : 'Listo: no hubo cambios.', 'ok');
}

// Aviso de arriba de la tabla: cerrado (el municipal puede corregir) / modo corrección.
function renderBannerMovimiento(m, esJurisdiccional) {
  queueMicrotask(() => document.dispatchEvent(new Event('bv:movimiento-pintado')));   // el cierre guiado actualiza su «Qué te toca»
  const cont = document.getElementById('bannerMovimiento');
  if (!cont) return;
  // La franja "Recibido, aplicadas y desechadas por lote..." repite lo que ya dice el aviso del Movimiento del municipio
  const franja = document.querySelector('#panelMovimiento .ayuda-franja');
  if (franja) franja.style.display = (estado.perfil && estado.perfil.rol !== 'UNIDAD' && movimientoDelMunicipioPorUnidades()
    && (m.estado === 'BORRADOR' || m.estado === 'EN_CORRECCION')) ? 'none' : '';
  const rol = estado.perfil ? estado.perfil.rol : null;
  if (esJurisdiccional || !rol) { cont.innerHTML = ''; return; }
  if (rol === 'UNIDAD' && movimientoBloqueadoParaUnidad()) {
    cont.innerHTML = (movimientoEnviadoParaUnidad() && estado.sis06pEstadoActual === 'PROGRAMADO')
      ? `<div class="banner-mov cerrado"><span class="material-symbols-rounded">schedule_send</span>
      <div class="texto"><b>Cerrado y programado: solo lectura</b>${estado.sis06pProgramadoAutorizada ? 'Tu municipal autorizó el envío: se enviará solo el' : 'Tu municipal debe autorizar el envío del'} ${(estado.sis06pProgramadoPara ? String(estado.sis06pProgramadoPara).slice(8, 10) + '/' + String(estado.sis06pProgramadoPara).slice(5, 7) + '/' + String(estado.sis06pProgramadoPara).slice(0, 4) : 'día programado')}${estado.sis06pProgramadoAutorizada ? '' : ' (si no lo autoriza a tiempo, lo envías tú)'}. Si necesitas editar, cancela la programación en la hoja SIS-06-P.</div></div>`
      : movimientoEnviadoParaUnidad()
      ? `<div class="banner-mov cerrado"><span class="material-symbols-rounded">lock</span>
      <div class="texto"><b>Enviado: solo lectura</b>Ya enviaste el SINBA-SIS de este mes, así que el Movimiento de Biológico no se puede modificar. Si algo está mal, pide la corrección al municipal.</div></div>`
      : `<div class="banner-mov cerrado"><span class="material-symbols-rounded">lock_clock</span>
      <div class="texto"><b>Fuera de la ventana de captura: solo lectura</b>Este mes ya no (o todavía no) se puede capturar. El aviso de SIS-06-P dice las fechas; si necesitas capturarlo, pide al administrador que habilite el mes.</div></div>`;
  } else if (m.estado === 'CERRADO' && rol !== 'UNIDAD') {
    const porEnvio = estado.sis06pEstadoActual && estado.sis06pEstadoActual !== 'BORRADOR';
    const quien = m.cerrado_por ? ` por ${String(m.cerrado_por).replace(/[<>&"]/g, '')}` : '';
    cont.innerHTML = `<div class="banner-mov cerrado"><span class="material-symbols-rounded">lock</span>
      <div class="texto"><b>${porEnvio ? 'Movimiento cerrado con el envío del SINBA-SIS' : 'Movimiento cerrado' + quien}</b>Para corregir lotes, cantidades, la existencia anterior o eliminar renglones, ábrelo en modo corrección: queda registrado y los meses siguientes se recalculan solos (la existencia de cada mes arrastra la del anterior y tus ajustes manuales se conservan). <b style="display:inline;">Usa «Reabrir y corregir» en la barra de abajo.</b></div></div>`;
  } else if (m.estado === 'EN_CORRECCION') {
    cont.innerHTML = `<div class="banner-mov correccion"><span class="material-symbols-rounded">edit_note</span>
      <div class="texto"><b>Modo corrección</b>Puedes editar cantidades, corregir la existencia anterior (lápiz), eliminar renglones (bote) o agregar lotes. Al terminar pulsa <b style="display:inline;">Guardar</b> en la barra de abajo.</div></div>`;
  } else if (rol === 'UNIDAD' && m.estado === 'BORRADOR') {
    // Aviso de una sola vez: la unidad lo lee, pulsa «Entendido» y ya no estorba (queda en este navegador).
    let visto = false;
    try { visto = localStorage.getItem('bv_candado_enviar_visto') === '1'; } catch (e) { /* sin storage */ }
    if (visto) { cont.innerHTML = ''; return; }
    cont.innerHTML = `<div class="banner-mov info" role="note" aria-label="Aviso: para terminar el mes solo falta Enviar"><span class="material-symbols-rounded" aria-hidden="true">info</span>
      <div class="texto"><b>Para terminar el mes, solo pulsa Enviar</b>Captura el Movimiento de Biológico y el paloteo (SIS-06-P) y, cuando las dosis aplicadas coincidan en ambos, pulsa <b style="display:inline">Enviar</b> en la barra de abajo. Al enviar, toda tu información del mes queda bloqueada a la vez; no hay ningún otro paso por hacer.</div>
      <button type="button" class="btn-fantasma btn-mini" data-banner="entendido"><span class="material-symbols-rounded" aria-hidden="true">check</span> Entendido</button></div>`;
  } else {
    cont.innerHTML = '';
  }
  // Movimiento del municipio (desde octubre): se arma SOLO con lo que envían las unidades y se ajusta aquí.
  if (rol !== 'UNIDAD' && movimientoDelMunicipioPorUnidades() && (m.estado === 'BORRADOR' || m.estado === 'EN_CORRECCION')) {
    cont.insertAdjacentHTML('afterbegin', `<div class="banner-mov info"><span class="material-symbols-rounded" aria-hidden="true">auto_awesome</span>
      <div class="texto"><b>Se arma solo con tus unidades</b>Cada envío se suma aquí. La existencia anterior viene del mes pasado y no se edita. Lo que reportan las unidades se corrige en la unidad (botón «Por unidad» de cada lote), con motivo y auditoría; aquí solo se ajustan los lotes que ninguna unidad reporta.</div></div>
      <div id="discrepanciasMunicipio" class="disc-caja" aria-live="polite"></div>`);
    const u = (estado.unidades || []).find((x) => x.id === m.unidad_id);
    if (u) pintarDiscrepanciasMunicipio(document.getElementById('discrepanciasMunicipio'), u.municipio, m.mes, m.anio);
  }
}

// Detector de discrepancias entre las unidades y el Movimiento del municipio (RPC biovac_discrepancias_municipio).
// Lo usan la hoja Movimiento y el cierre guiado del municipal. Solo informa: nunca cambia datos.
const TITULO_DISCREPANCIA = {
  FINAL_NEGATIVA: 'Quedaron frascos en negativo', UNIDAD_CAMBIO_POSTERIOR: 'Una unidad cambió su Movimiento', INCONSISTENCIA: 'No se explica',
  EDITADO_A_MANO: 'Ajustado a mano', SOLO_MUNICIPIO: 'Solo está en el municipio', ANTERIOR_DISTINTA: 'Existencia anterior distinta'
};
const ICONO_DISCREPANCIA = { ERROR: 'error', ADVERTENCIA: 'warning', INFO: 'info' };
function _escD(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Cuenta del municipio y tabla de las unidades que tienen el lote (columna `detalle` del detector). Las que declararon más
// existencia anterior de la que cerraron el mes pasado salen primero y marcadas como posible causa.
function htmlDetalleDiscrepancia(f) {
  const det = Array.isArray(f.detalle) ? f.detalle : [];
  if (!det.length) return '';
  const q = (v) => { const n = Math.round((Number(v) || 0) * 100) / 100; return String(n); };
  const cuenta = f.tipo === 'FINAL_NEGATIVA'
    ? `<div class="disc-cuenta" role="group" aria-label="Cuenta del municipio">
        <span>Municipio</span><span><small>Anterior</small>${q(f.mun_anterior)}</span><span class="op" aria-hidden="true">+</span>
        <span><small>Recibido</small>${q(f.mun_recibido)}</span><span class="op" aria-hidden="true">−</span>
        <span><small>Aplicadas</small>${q(f.mun_aplicadas)}</span><span class="op" aria-hidden="true">−</span>
        <span><small>Desechadas</small>${q(f.mun_desechadas)}</span><span class="op" aria-hidden="true">=</span>
        <span class="res"><small>Final</small>${q(f.mun_final)}</span></div>` : '';
  const filasU = det.map((u) => `<tr class="${u.sospechosa ? 'sosp' : ''}">
      <th scope="row">${_escD(u.unidad)}<small>${_escD(u.clues)}</small>${u.sospechosa ? '<em>Posible error</em>' : ''}</th>
      <td>${q(u.anterior)}</td><td>${q(u.cierre_mes_pasado)}</td><td>${q(u.recibido)}</td><td>${q(u.aplicado)}</td></tr>`).join('');
  return `${cuenta}<div class="disc-tabla-wrap"><table class="disc-tabla">
      <caption>Unidades que tienen este lote${det.some((u) => u.sospechosa) ? ' · «Posible error»: declaró más existencia anterior de la que cerró el mes pasado' : ''}</caption>
      <thead><tr><th scope="col">Unidad</th><th scope="col">Anterior declarada</th><th scope="col">Cerró el mes pasado</th><th scope="col">Recibió</th><th scope="col">Aplicó</th></tr></thead>
      <tbody>${filasU}</tbody></table></div>`;
}

// Qué hacer, en palabras sencillas, para los avisos que más confunden. La cuenta larga del servidor queda en «Ver la cuenta».
const QUE_HACER_DISCREPANCIA = {
  UNIDAD_CAMBIO_POSTERIOR: 'El municipio quedó con cifras distintas a las de sus unidades. Abre la unidad que cambió y pulsa Guardar para que se vuelva a sumar.',
  FINAL_NEGATIVA: 'Se dieron de baja más frascos de los que había. Revisa en la tabla la unidad marcada «Posible error».'
};
// Aviso que es CONSECUENCIA de unidades con el Movimiento abierto: se resuelve solo al guardarlas.
function esConsecuenciaDeAbiertas(f, hayAbiertas) {
  return !!hayAbiertas && f.tipo === 'UNIDAD_CAMBIO_POSTERIOR' && /abierto en corrección/.test(String(f.mensaje || ''));
}

function htmlItemDiscrepancia(f) {
  const simple = QUE_HACER_DISCREPANCIA[f.tipo];
  const cuerpo = simple
    ? `<p>${_escD(simple)}</p><details class="disc-cuenta-det"><summary>Ver la cuenta</summary><p>${_escD(f.mensaje)}</p></details>`
    : `<p>${_escD(f.mensaje)}</p>`;
  return `
    <li class="disc-${String(f.severidad).toLowerCase()}">
      <span class="material-symbols-rounded" aria-hidden="true">${ICONO_DISCREPANCIA[f.severidad] || 'info'}</span>
      <div><b>${_escD(f.biologico)} · lote ${_escD(f.numero_lote)}${f.categoria && f.categoria !== 'NORMAL' ? ' (' + _escD(f.categoria) + ')' : ''}</b>
        <small>${_escD(TITULO_DISCREPANCIA[f.tipo] || f.tipo)}</small>
        ${cuerpo}${htmlDetalleDiscrepancia(f)}</div>
    </li>`;
}

function htmlDiscrepancias(filas, opts) {
  if (!filas || !filas.length) {
    return '<p class="disc-ok"><span class="material-symbols-rounded" aria-hidden="true">check_circle</span> Las unidades y el municipio cuadran en todos los lotes.</p>';
  }
  const hayAbiertas = !!(opts && opts.hayAbiertas);
  const conseq = filas.filter((f) => esConsecuenciaDeAbiertas(f, hayAbiertas));
  const propias = filas.filter((f) => !conseq.includes(f));
  const n = (sev) => propias.filter((f) => f.severidad === sev).length;
  const partes = [];
  if (n('ERROR')) partes.push(`<b class="disc-err">${n('ERROR')} por corregir</b>`);
  if (n('ADVERTENCIA')) partes.push(`<b class="disc-adv">${n('ADVERTENCIA')} por confirmar</b>`);
  if (n('INFO')) partes.push(`${n('INFO')} informativas`);
  const items = propias.slice(0, 60).map(htmlItemDiscrepancia).join('');
  const grupo = conseq.length === 0 ? '' : `<details class="disc-det disc-consecuencia">
    <summary><span class="material-symbols-rounded" aria-hidden="true">autorenew</span> ${conseq.length} aviso${conseq.length === 1 ? '' : 's'} más se resuelve${conseq.length === 1 ? '' : 'n'} solo${conseq.length === 1 ? '' : 's'} al guardar las unidades con el Movimiento abierto</summary>
    <ul class="disc-lista">${conseq.slice(0, 60).map(htmlItemDiscrepancia).join('')}</ul></details>`;
  const lista = propias.length === 0 ? '' : `<details class="disc-det"${n('ERROR') ? ' open' : ''}>
    <summary><span class="material-symbols-rounded" aria-hidden="true">fact_check</span> Revisión de unidades contra municipio: ${partes.join(' · ')}</summary>
    <ul class="disc-lista">${items}</ul>${propias.length > 60 ? `<p class="disc-mas">Se muestran 60 de ${propias.length}.</p>` : ''}
  </details>`;
  return lista + grupo;
}

async function pintarDiscrepanciasMunicipio(contenedor, municipio, mes, anio, opts) {
  if (!contenedor) return null;
  contenedor.innerHTML = '<p class="disc-carga">Revisando unidades contra el municipio…</p>';
  try {
    const C = window.SIS06PConcentradoMunicipal;
    const [{ data, error }, seg, abiertas] = await Promise.all([
      estado.db.rpc('biovac_discrepancias_municipio', { p_municipio: municipio, p_mes: mes, p_anio: anio }),
      estado.db.rpc('sis06p_resumen_seguimiento', { p_mes: mes, p_anio: anio }).then((r) => r, () => ({ data: null })),
      (C && C.movimientosAbiertos ? C.movimientosAbiertos(municipio, mes, anio) : Promise.resolve([])).catch(() => [])
    ]);
    if (error) throw error;
    const hayEnvios = !seg || !Array.isArray(seg.data) || seg.data.some((f) => f.municipio === municipio && (f.estado === 'ENVIADO' || f.estado === 'VALIDADO'));
    if (!document.body.contains(contenedor)) return null;
    // Unidades con el Movimiento reabierto sin guardar: no se suman al del municipio (alerta arriba de todo; el cierre guiado la muestra en su caja de pendientes)
    const alertaAbiertas = (C && C.htmlMovimientosAbiertos && !(opts && opts.sinAlertaAbiertas)) ? C.htmlMovimientosAbiertos(abiertas) : '';
    // Asistente de revisión (diagnostico_sis.js): explica POR QUÉ no cuadra y a qué unidad preguntarle. Solo lectura; si falla, no estorba.
    // UN solo panel: el asistente agrupa por biológico y ya incluye los avisos del detector (sin repetirlos).
    // Solo si el asistente no está disponible o falla se pinta la lista clásica del detector.
    const hayAb = abiertas.length > 0;
    const todas = data || [];
    const propias = todas.filter((f) => !esConsecuenciaDeAbiertas(f, hayAb));
    let htmlRevision = null;
    try {
      const DX = window.DiagnosticoSIS;
      if (DX && propias.length) {
        let evidencia = [];
        // PostgREST corta en 1000 filas por respuesta: se pide por páginas para que la evidencia nunca quede truncada
        try {
          for (let pag = 0; pag < 30; pag++) {
            const b = estado.db.rpc('biovac_diagnostico_unidades', { p_municipio: municipio, p_mes: mes, p_anio: anio });
            const pagina = typeof b.range === 'function';
            const ev = await (pagina ? b.range(pag * 1000, pag * 1000 + 999) : b);
            if (!ev || !Array.isArray(ev.data)) break;
            evidencia.push(...ev.data);
            if (!pagina || ev.data.length < 1000) break;
          }
        } catch (_) { evidencia = []; }
        const diag = DX.diagnosticar(propias, evidencia);
        const panel = DX.htmlDiagnostico(diag, { htmlAviso: htmlItemDiscrepancia, htmlDetalle: htmlDetalleDiscrepancia });
        const consec = todas.filter((f) => esConsecuenciaDeAbiertas(f, hayAb));
        // Sin diferencias reales (p. ej. solo lotes que pasaron a A.R.F. en el mes): cuadra, con la nota de lo esperado
        htmlRevision = (panel || (htmlDiscrepancias([]) + DX.htmlNotaEstatus(diag))) + (consec.length ? htmlDiscrepancias(consec, { hayAbiertas: true }) : '');
      }
    } catch (_) { htmlRevision = null; }
    contenedor.innerHTML = alertaAbiertas + ((alertaAbiertas && !todas.length) ? '' : (!hayEnvios && !todas.length)
      ? (opts && opts.sinAvisoVacio ? '' : '<p class="disc-carga"><span class="material-symbols-rounded" aria-hidden="true">hourglass_top</span> Aún ninguna unidad ha enviado: la revisión empieza cuando lleguen los primeros envíos.</p>')
      : (htmlRevision != null ? htmlRevision : htmlDiscrepancias(todas, { hayAbiertas: hayAb })));
    const filas = data || [];
    const conseq = filas.filter((f) => esConsecuenciaDeAbiertas(f, abiertas.length > 0)).length;
    return { abiertas, errores: filas.filter((f) => f.severidad === 'ERROR').length - conseq, consecuencia: conseq };
  } catch (err) {
    if (document.body.contains(contenedor)) contenedor.innerHTML = '';
    return null;
  }
}

function renderGuiaCaptura(m, editable) {
  const cont = document.getElementById('guiaCaptura');
  if (!cont) return;
  const esUnidad = estado.perfil && estado.perfil.rol === 'UNIDAD';
  if (!editable || !esUnidad || m.id === null) { cont.style.display = 'none'; cont.innerHTML = ''; return; }
  cont.style.display = 'flex';
  let vista = false;
  try { vista = localStorage.getItem('sis_guia_captura_vista') === '1'; localStorage.setItem('sis_guia_captura_vista', '1'); } catch (e) { /* sin almacenamiento se queda abierta */ }
  const previa = cont.querySelector('details');
  const abierta = previa ? previa.open : !vista;
  cont.innerHTML = `<details${abierta ? ' open' : ''}><summary><span class="material-symbols-rounded" aria-hidden="true">help</span>¿Cómo se llena esta hoja? (4 pasos)</summary><div class="pasos">
    <div class="paso ant"><b><i class="n">1</i>Existencia anterior</b>${estado.anteriorEditable === false
      ? 'Viene <u>sola</u> del cierre del mes pasado: no se captura ni se edita.'
      : 'Lo que te quedó del mes pasado: <u>un renglón por lote</u>. Solo se captura este primer mes.'}</div>
    ${recibidoSoloDeRequisicion()
      ? '<div class="paso rec"><b><i class="n">2</i>Recibido</b>Viene <u>solo</u> de Requisiciones (candado): ya está cargado, no se captura. Si no coincide con lo que llegó, avisa a tu municipal.</div>'
      : '<div class="paso rec"><b><i class="n">2</i>Recibido</b>Entradas de este mes. ¿Es un lote que ya tienes? Captúralo en <u>su misma fila</u>, no lo agregues otra vez.</div>'}
    <div class="paso sal"><b><i class="n">3</i>Aplicadas y desechadas</b>Lo que salió durante el mes.</div>
    <div class="paso fin"><b><i class="n">4</i>Final</b>Se calcula sola.${unidadSoloAplicadasYDesechadas() ? ' Los lotes no se quitan ni se cambian: tú solo registras aplicadas y desechadas.' : estado.anteriorEditable === false ? ' Con el bote quitas un lote que no corresponde.' : ' Con el lápiz corriges una cifra; con el bote quitas el lote.'}</div></div></details>`;
}

// Cambia el lote de un renglón SIN perder lo capturado (existencia anterior, recibido, aplicadas, desechadas, observaciones):
// la unidad puso el lote 1 y era el 2. El lote nuevo sale del catálogo central, igual que al agregar un lote.
async function cambiarLoteRenglon(renglonId) {
  if (unidadSoloAplicadasYDesechadas()) { toast('La unidad no cambia lotes: solo registra aplicadas y desechadas. Avisa a tu municipal si algo no coincide.', 'error'); return; }
  const usuario = usuarioActual();
  if (!usuario) return;
  const r = estado.renglones.find((x) => x.id === renglonId);
  if (!r) return;
  const bio = estado.biologicos.find((b) => b.id === r.biovac_lotes.biologico_id);
  if (!bio) return;
  const detalleHtml = `<label for="cambiarLoteSelect" style="font-weight:700; font-size:13px;">Lote correcto</label>
    <select id="cambiarLoteSelect" aria-label="Lote correcto" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;"><option value="">Cargando lotes…</option></select>
    <span id="cambiarLoteCad" style="font-size:12px; color:#475569;"></span>`;
  const btnAceptar = document.getElementById('modalBtnAceptar');
  const promesa = mostrarModal({
    titulo: 'Cambiar lote',
    mensaje: `Hoy dice lote ${r.biovac_lotes.numero_lote}. Elige el lote correcto: se conservan todas las cantidades capturadas (existencia anterior, recibido, aplicadas y desechadas). Solo corrige la existencia anterior capturada este mes (lo recibido viene validado de Requisiciones); los meses siguientes la arrastran solos. Queda en la auditoría.`,
    detalleHtml, pedirMotivo: true, placeholderMotivo: 'Motivo (ej. La unidad capturó el lote 1 y era el 2)', textoAceptar: 'Cambiar lote'
  });
  const sel = document.getElementById('cambiarLoteSelect');
  const cad = document.getElementById('cambiarLoteCad');
  btnAceptar.disabled = true;
  sel.addEventListener('change', () => {
    btnAceptar.disabled = !sel.value;
    const c = sel.selectedOptions[0] && sel.selectedOptions[0].dataset.cad;
    cad.textContent = c ? 'Caducidad: ' + formatMmmAa(c) : '';
  });
  const lista = await obtenerLotesCatalogoCentral(bio, r.categoria);
  const actual = _normLote(r.biovac_lotes.numero_lote);
  const opciones = lista.filter((l) => _normLote(l.lote) !== actual);
  const yaEn = lotesYaEnMovimiento(bio.id, r.categoria);
  sel.innerHTML = '<option value="">Selecciona el lote correcto…</option>' + opciones.map((l) => {
    const ocupado = yaEn.has(_normLote(l.lote));
    return `<option value="${escHtmlBV(l.lote)}" data-cad="${l.caducidad || ''}"${ocupado ? ' disabled' : ''}>${escHtmlBV(l.lote)}${l.caducidad ? ' — ' + formatMmmAa(l.caducidad) : ''}${ocupado ? ' (ya tiene fila: captura ahí y elimina la equivocada)' : ''}</option>`;
  }).join('') + (opciones.length ? '' : '<option value="" disabled>No hay otros lotes dados de alta: regístralo en Carga de lotes por municipio</option>');
  const motivo = await promesa;
  btnAceptar.disabled = false;
  if (!motivo || !sel.value) return;
  const { data, error } = await estado.db.rpc('biovac_corregir_lote_renglon', {
    p_renglon_id: renglonId, p_nuevo_numero_lote: sel.value, p_nueva_caducidad: sel.selectedOptions[0].dataset.cad || null,
    p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'MUNICIPAL'), p_motivo: motivo
  });
  if (error) { toast('No se pudo cambiar el lote: ' + error.message.replace(/^.*?ERROR:\s*/, ''), 'error'); return; }
  toast(`Lote corregido a ${sel.value}${data > 1 ? ' (los ' + (data - 1) + ' mes(es) siguientes lo arrastran)' : ''}. Las cantidades se conservaron.`, 'ok');
  await cargarRenglones();
  render();
  refrescarCorreccionesJurisdiccion();
  if (window.SIS06PBiovac && window.SIS06PBiovac.refrescarConciliacion) window.SIS06PBiovac.refrescarConciliacion();
}

// ---------------------------------------------------------------------------
// Deshacer: Ctrl+Z / botón «Deshacer» revierte las últimas ediciones de celdas y la eliminación de renglones del
// Movimiento abierto. Lo eliminado se guarda completo en el servidor (biovac_eliminar_renglon): «Eliminados» lo lista
// y lo restaura aunque se haya recargado la página.
// ---------------------------------------------------------------------------
const pilaDeshacer = [];

function deshacerDelMovimiento() {
  const id = estado.movimiento && estado.movimiento.id;
  return pilaDeshacer.filter((x) => x.movimientoId === id);
}

function deshacerRegistrar(item) {
  pilaDeshacer.push(item);
  if (pilaDeshacer.length > 40) pilaDeshacer.shift();
  deshacerActualizarBoton();
}

function deshacerActualizarBoton() {
  const btn = document.getElementById('btnDeshacer');
  const btnElim = document.getElementById('btnEliminados');
  if (!btn) return;
  const ult = deshacerDelMovimiento().slice(-1)[0];
  const mov = estado.movimiento;
  const panel = document.getElementById('panelMovimiento');
  const enPantalla = Boolean(mov && mov.id && panel && panel.offsetParent !== null);
  const editable = Boolean(mov && (mov.estado === 'BORRADOR' || mov.estado === 'EN_CORRECCION'));
  btn.style.display = enPantalla && (editable || ult) ? 'inline-flex' : 'none';
  if (btnElim) btnElim.style.display = enPantalla && editable && !unidadSoloAplicadasYDesechadas() ? 'inline-flex' : 'none';
  btn.disabled = !ult;
  btn.title = ult ? 'Deshacer: ' + (ult.tipo === 'borrado' ? 'restaurar el renglón eliminado de ' : 'devolver ') + ult.etiqueta + ' (Ctrl+Z)' : 'Nada que deshacer (Ctrl+Z)';
}

async function deshacerUltimo() {
  if (estado.deshaciendo) return;
  const lista = deshacerDelMovimiento();
  const ult = lista[lista.length - 1];
  if (!ult) { toast('No hay nada que deshacer en este movimiento.', 'ok'); return; }
  estado.deshaciendo = true;
  try {
    if (ult.tipo === 'borrado') {
      const { error } = await estado.db.rpc('biovac_restaurar_renglon', { p_borrado_id: ult.borradoId });
      if (error) { toast('No se pudo restaurar: ' + error.message.replace(/^.*?ERROR:\s*/, ''), 'error'); return; }
      pilaDeshacer.splice(pilaDeshacer.lastIndexOf(ult), 1);
      await cargarRenglones();
      render();
      refrescarCorreccionesJurisdiccion();
      toast('Renglón restaurado: ' + ult.etiqueta + '.', 'ok');
    } else {
      const input = document.querySelector(`[data-renglon="${ult.renglonId}"][data-campo="${ult.campo}"]`);
      if (!input) { toast('Ese renglón ya no está en pantalla: no se puede deshacer ese cambio.', 'error'); pilaDeshacer.splice(pilaDeshacer.lastIndexOf(ult), 1); return; }
      pilaDeshacer.splice(pilaDeshacer.lastIndexOf(ult), 1);
      input.value = ult.anterior ? ult.anterior : '';
      await guardarCampoRenglon(input);
      toast('Deshecho: ' + ult.etiqueta + '.', 'ok');
    }
  } finally {
    estado.deshaciendo = false;
    deshacerActualizarBoton();
  }
}

async function abrirEliminados() {
  const movId = estado.movimiento && estado.movimiento.id;
  if (!movId) return;
  const { data, error } = await estado.db.rpc('biovac_renglones_eliminados', { p_movimiento_id: movId });
  if (error) { toast('No se pudo consultar: ' + error.message.replace(/^.*?ERROR:\s*/, ''), 'error'); return; }
  const filas = data || [];
  const nf = (v) => { const n = Number(v) || 0; return String(Math.round(n * 100) / 100); };
  const cat = (c) => (c === 'ARF' ? ' (A.R.F.)' : c === 'CANJE' ? ' (Canje)' : '');
  const detalle = filas.length ? filas.map((f) => `<div class="elim-fila">
      <div><b>${escHtmlBV(f.numero_lote || 'Lote')}${cat(f.categoria)}</b> · ${escHtmlBV(String(f.biologico || '').replace(/\n/g, ' '))}<br>
      <small>Anterior ${nf(f.existencia_anterior)} · recibido ${nf(f.recibido)} · aplicadas ${nf(f.aplicadas)} · desechadas ${nf(f.desechadas)} — eliminado ${new Date(f.borrado_en).toLocaleString('es-MX')}${f.usuario ? ' por ' + escHtmlBV(f.usuario) : ''}</small></div>
      <button type="button" class="btn-primario btn-mini" data-restaurar-borrado="${f.id}">Restaurar</button></div>`).join('')
    : '<p>No hay renglones eliminados en este movimiento.</p>';
  const detalleEl = document.getElementById('modalDetalle');
  const alClic = async (ev) => {
    const b = ev.target.closest('[data-restaurar-borrado]');
    if (!b) return;
    b.disabled = true;
    const { error: e2 } = await estado.db.rpc('biovac_restaurar_renglon', { p_borrado_id: b.dataset.restaurarBorrado });
    if (e2) { toast('No se pudo restaurar: ' + e2.message.replace(/^.*?ERROR:\s*/, ''), 'error'); b.disabled = false; return; }
    const i = pilaDeshacer.findIndex((x) => x.tipo === 'borrado' && x.borradoId === b.dataset.restaurarBorrado);
    if (i >= 0) pilaDeshacer.splice(i, 1);
    toast('Renglón restaurado.', 'ok');
    document.getElementById('modalBtnAceptar').click();
  };
  detalleEl.addEventListener('click', alClic);
  await mostrarModal({ titulo: 'Renglones eliminados', mensaje: 'Estos renglones se eliminaron de este movimiento. Restaurar los devuelve con todas sus cantidades.', detalleHtml: detalle, textoAceptar: 'Cerrar', sinCancelar: true });
  detalleEl.removeEventListener('click', alClic);
  await cargarRenglones();
  render();
  refrescarCorreccionesJurisdiccion();
  deshacerActualizarBoton();
}

async function eliminarRenglon(renglonId) {
  if (unidadSoloAplicadasYDesechadas()) { toast('La unidad no elimina lotes: solo registra aplicadas y desechadas. Avisa a tu municipal si algo no coincide.', 'error'); return; }
  const r =estado.renglones.find((x) => x.id === renglonId);
  const ok = await mostrarModal({ titulo: 'Eliminar renglón', mensaje: '¿Eliminar este renglón (lote) con todas sus cantidades? Puedes recuperarlo con «Deshacer» (Ctrl+Z) o desde «Eliminados». Si solo el número de lote está mal, cancela y usa «Cambiar lote» (el ícono de flechas), que conserva las cantidades.', textoAceptar: 'Eliminar', peligro: true });
  if (!ok) return;
  const { data, error } = await estado.db.rpc('biovac_eliminar_renglon', { p_renglon_id: renglonId, p_usuario: usuarioActual() || '' });
  if (error) {
    if (error.code === '23503' || /foreign key|23503/.test(error.message || '')) {
      toast('No se pudo eliminar: este renglón tiene historial de auditoría vinculado. Intenta de nuevo — si persiste, avísale al desarrollador.', 'error');
    } else {
      toast('Error al eliminar: ' + error.message.replace(/^.*?ERROR:\s*/, ''), 'error');
    }
    return;
  }
  deshacerRegistrar({ tipo: 'borrado', movimientoId: estado.movimiento && estado.movimiento.id, borradoId: data,
    etiqueta: ((r && r.biovac_lotes && r.biovac_lotes.numero_lote) || 'el renglón') });
  await cargarRenglones();
  render();
  refrescarCorreccionesJurisdiccion();
}

// ---------------------------------------------------------------------------
// Lotes disponibles desde el catálogo central (tabla "lotes") para ofrecer
// en la lista desplegable -- filtrados por biológico, por el municipio de
// la unidad activa (o "*"/"TODOS", registrado para toda la jurisdicción) y
// por tipo, según el Estatus elegido. El Estatus se elige PRIMERO a
// propósito: es el dato que decide contra qué columna de la matriz de
// lotes se busca, así que "N° de lote" se queda deshabilitado hasta que
// haya un Estatus elegido, en vez de asumir "Normal" en silencio -- eso
// era justo lo que escondía los lotes de A.R.F./Canje: el desplegable de
// lote nunca llegaba a pedirse con esa categoría si el Estatus no se
// tocaba.
//
// A.R.F. es un caso especial al mapear el Estatus a tipo(s) de la matriz:
// un lote en dictamen casi siempre ES el mismo lote ya dado de alta como
// Normal (una parte de ese mismo lote queda retenida en revisión, no es
// un lote distinto recibido aparte) -- por eso el Tipo "A.R.F." en la
// matriz central casi nunca se usa en la práctica, y exigirlo dejaba el
// desplegable vacío aunque el lote sí existiera. Para Estatus=A.R.F. se
// ofrecen los lotes con tipo NORMAL o ARF de la matriz; Canje sigue
// exigiendo tipo CANJE estricto, porque ahí sí son lotes físicamente
// distintos (el lote nuevo que llega a cambio del que se retira).
//
// Cacheado por bio+categoría+municipio dentro de la sesión (el municipio
// va en la llave porque una sesión JURISDICCIONAL/ADMIN puede ver varias
// unidades sin recargar la página -- sin el municipio en la llave, ver
// primero un municipio CON canje y luego otro SIN canje reusaba por error
// la lista del primero). Solo se cachea un resultado NO VACÍO -- si en el
// catálogo central aún no había nada para esa combinación (ej. un canje
// que otro usuario registra en la app principal mientras esta pestaña
// sigue abierta), la próxima vez que se abra el panel se vuelve a
// consultar en vez de quedarse con el "no hay nada" de la primera vez.
// ---------------------------------------------------------------------------

const TIPOS_MATRIZ_POR_CATEGORIA = { NORMAL: ['NORMAL'], ARF: ['NORMAL', 'ARF'], CANJE: ['CANJE'] };

async function obtenerLotesCatalogoCentral(bio, categoria) {
  const unidad = estado.unidades.find((u) => u.id === estado.movimiento.unidad_id);
  const nombres = CLAVE_A_EXISTENCIA_BIOLOGICO[bio.clave];
  const municipioLotes = unidad ? MUNICIPIO_BIOVAC_A_LOTES[unidad.municipio] : null;
  if (!nombres || !municipioLotes) return [];

  const key = bio.clave + '::' + categoria + '::' + municipioLotes;

  // Se consulta SIEMPRE al abrir el desplegable: antes se reusaba la lista cacheada de la sesión
  // si no estaba vacía, y un lote dado de alta en el panel Lotes mientras la unidad tenía
  // el SINBA-SIS abierto (o desde que cargó la página) no aparecía hasta recargar. El caché
  // queda solo como respaldo si la consulta falla (sin red).
  const tiposMatriz = TIPOS_MATRIZ_POR_CATEGORIA[categoria] || [categoria];
  const { data, error } = await estado.db.from('lotes')
    .select('lote, caducidad, municipio')
    .in('biologico', nombres).in('tipo', tiposMatriz);
  if (error) {
    console.error('[BioVac] Error consultando catálogo central de lotes:', error);
    return estado.catalogoLotesCentral[key] || [];
  }
  if (!data) return estado.catalogoLotesCentral[key] || [];

  const vistos = new Map();
  for (const fila of data) {
    const m = String(fila.municipio || '').trim().toUpperCase();
    if (m !== municipioLotes && m !== '*' && m !== 'TODOS') continue;
    const lote = String(fila.lote || '').trim();
    if (!lote || vistos.has(lote)) continue;
    vistos.set(lote, fila.caducidad);
  }
  const lista = [...vistos.entries()].map(([lote, caducidad]) => ({ lote, caducidad }));
  estado.catalogoLotesCentral[key] = lista;
  return lista;
}

// biovac_renglones tiene unique(movimiento_id, lote_id, categoria) -- un
// mismo lote+categoría no puede tener dos renglones en el mismo movimiento
// (para eso está editar el renglón que ya existe, no agregar otro). El
// dropdown consulta el catálogo central, que no sabe nada de qué renglones
// ya trae ESTE movimiento -- sin este filtro, ofrecía lotes que, al
// elegirlos, Supabase rechazaba con el error crudo de la restricción.
function lotesYaEnMovimiento(bioId, categoria) {
  const set = new Set();
  for (const r of estado.renglones) {
    if (r.categoria === categoria && r.biovac_lotes.biologico_id === bioId) {
      set.add(String(r.biovac_lotes.numero_lote || '').trim().toUpperCase());
    }
  }
  return set;
}

// Llena un <select> de lote SOLO con lo que ya existe en el catálogo
// central ("lotes", panel "Carga de lotes por municipio") -- BioVac ya no
// deja capturar un número de lote nuevo por su cuenta: la matriz de lotes
// es la única fuente de verdad, así biovac_lotes nunca vuelve a divergir de
// ella (numero_lote y caducidad, los dos). Si un lote real todavía no
// aparece aquí, hay que darlo de alta primero en esa pantalla -- no hay
// atajo para agregarlo desde Movimiento de Biológico. Los lotes que ya
// tienen renglón en este movimiento con esta misma categoría se muestran
// deshabilitados (en vez de ocultarlos) para que quede claro por qué no se
// pueden seleccionar de nuevo -- ese lote ya está en la tabla de arriba, se
// edita ahí directamente.
async function poblarSelectLote(bio, categoria, selectEl) {
  selectEl.disabled = true;
  selectEl.innerHTML = '<option value="">Cargando lotes…</option>';
  const lista = [...await obtenerLotesCatalogoCentral(bio, categoria)];
  const yaUsados = lotesYaEnMovimiento(bio.id, categoria);
  // Los lotes que ya están en la tabla (p. ej. los que llegaron por Requisiciones) se ofrecen siempre, aunque la matriz de
  // «Carga de lotes por municipio» no los tenga: así la unidad puede anotar lo que ya tenía de ese mismo lote.
  const enLista = new Set(lista.map((l) => String(l.lote).trim().toUpperCase()));
  for (const r of estado.renglones) {
    if (r.categoria !== categoria || r.biovac_lotes.biologico_id !== bio.id) continue;
    const clave = String(r.biovac_lotes.numero_lote || '').trim().toUpperCase();
    if (enLista.has(clave)) continue;
    enLista.add(clave);
    lista.push({ lote: String(r.biovac_lotes.numero_lote).trim(), caducidad: r.biovac_lotes.caducidad });
  }
  const opciones = lista
    .map((l) => {
      const clave = String(l.lote).trim().toUpperCase();
      const usado = yaUsados.has(clave);
      const fila = usado ? estado.renglones.find((r) => r.categoria === categoria && r.biovac_lotes.biologico_id === bio.id && String(r.biovac_lotes.numero_lote || '').trim().toUpperCase() === clave) : null;
      const marca = !usado ? '' : (fila && Number(fila.recibido_frascos) > 0 ? ' (lo recibiste este mes)' : ' (ya tiene fila arriba)');
      return `<option value="${escHtmlBV(l.lote)}" data-cad="${escHtmlBV(l.caducidad || '')}">${escHtmlBV(l.lote)}${l.caducidad ? ' — ' + formatMmmAa(l.caducidad) : ''}${marca}</option>`;
    })
    .join('');
  const vacio = !lista.length ? '<option value="" disabled>Sin lotes con este Estatus dados de alta para este municipio — regístralo en Carga de lotes por municipio</option>' : '';
  selectEl.innerHTML = `<option value="">Selecciona un lote…</option>${opciones}${vacio}`;
  selectEl.disabled = false;
}

// Deja "N° de lote" deshabilitado con un texto que explica por qué, en vez
// de mostrarlo vacío sin más -- se usa mientras todavía no hay un Estatus
// elegido en el panel de "Agregar lote".
function resetearSelectLote(selectEl, placeholder) {
  selectEl.innerHTML = `<option value="">${placeholder}</option>`;
  selectEl.disabled = true;
}

// Al elegir un lote de la matriz, su caducidad se completa sola y queda de
// solo lectura -- ya no se captura a mano (mismo criterio que el número de
// lote: todo sale del catálogo central, nunca de lo que teclee el usuario).
function onCambioSelectLote(selectEl) {
  const panel = selectEl.closest('[data-bio]');
  const campoCaducidad = panel && panel.querySelector('[data-nuevo-caducidad], [data-nueva-caducidad-canje]');
  if (!campoCaducidad) return;
  const opt = selectEl.selectedOptions[0];
  const cad = opt && opt.dataset ? opt.dataset.cad : '';
  campoCaducidad.value = cad ? formatMmmAa(cad) : '';
}

// "Agregar lote": el Estatus (Normal/A.R.F./Canje) se elige PRIMERO -- hasta
// entonces "N° de lote" se queda deshabilitado, para que sea imposible
// dejarlo en un Estatus por default sin darse cuenta (la causa real de que
// los lotes de A.R.F./Canje "no aparecieran": el desplegable de lote nunca
// llegaba a pedirse con esa categoría si el Estatus no se tocaba).
function poblarSelectLoteAgregar(panel) {
  const bio = estado.biologicos.find((b) => b.id === panel.dataset.bio);
  const selectLote = panel.querySelector('[data-nuevo-lote]');
  const categoria = panel.querySelector('[data-nuevo-categoria]')?.value || '';
  if (!bio || !selectLote) return;
  if (!categoria) { resetearSelectLote(selectLote, 'Primero elige el Estatus…'); return; }
  poblarSelectLote(bio, categoria, selectLote);
}

// Resolución de canje: el lote nuevo siempre entra como existencia normal.
function poblarSelectLoteCanje(panel) {
  const bio = estado.biologicos.find((b) => b.id === panel.dataset.bio);
  const selectEl = panel.querySelector('[data-nuevo-lote-canje]');
  if (!bio || !selectEl) return;
  poblarSelectLote(bio, 'NORMAL', selectEl);
}

async function agregarLote(bioId, panel) {
  const loteSelect = panel.querySelector('[data-nuevo-lote]');
  if (!loteSelect.value) { toast('Selecciona un lote de la lista (Carga de lotes por municipio).', 'error'); return; }
  const numeroLote = loteSelect.value.trim();
  const caducidad = loteSelect.selectedOptions[0]?.dataset.cad || null;
  const categoria = panel.querySelector('[data-nuevo-categoria]').value;
  const existente = renglonRepetido(bioId, categoria, numeroLote);
  const tipoSel = (panel.querySelector('[data-nuevo-tipo-cantidad]:checked') || {}).value || 'ANTERIOR';
  if (existente && tipoSel === 'ANTERIOR' && anteriorEditablePorRol() && !(Number(existente.existencia_anterior_frascos) > 0)) {
    const cant = Number(panel.querySelector('[data-nuevo-cantidad]').value) || 0;
    if (cant <= 0) { toast('Indica cuántos frascos tenías de este lote.', 'error'); return; }
    const { error } = await estado.db.from('biovac_renglones').update({ existencia_anterior_frascos: cant }).eq('id', existente.id);
    if (error) { toast('No se pudo anotar: ' + error.message, 'error'); return; }
    toast('Existencia anterior anotada en el lote que ya estaba en tu SIS.', 'ok');
    await cargarRenglones();
    render();
    resaltarFilaLote(existente.id);
    if (window.SIS06PBiovac && window.SIS06PBiovac.refrescarConciliacion) window.SIS06PBiovac.refrescarConciliacion();
    refrescarCorreccionesJurisdiccion();
    return;
  }
  if (existente) {
    avisarLoteRepetido(panel);
    toast('Ese lote ya está en la tabla: si lo recibiste de nuevo, captúralo en su casilla RECIBIDO.', 'error');
    return;
  }
  const tipoCantidad = (panel.querySelector('[data-nuevo-tipo-cantidad]:checked') || {}).value || 'ANTERIOR';
  const cantidad = Number(panel.querySelector('[data-nuevo-cantidad]').value) || 0;
  if (tipoCantidad === 'ANTERIOR' && !anteriorEditablePorRol()) {
    toast('La existencia anterior solo se captura el primer mes; ahora viene sola del cierre anterior. Usa "Recibido".', 'error');
    return;
  }

  let { data: lote, error: errSel } = await estado.db.from('biovac_lotes')
    .select('id, caducidad').eq('biologico_id', bioId).eq('numero_lote', numeroLote).maybeSingle();
  if (errSel) { toast('Error: ' + errSel.message, 'error'); return; }

  let loteReciénCreado = false;
  if (!lote) {
    const { data: nuevo, error: errIns } = await estado.db.from('biovac_lotes')
      .insert({ biologico_id: bioId, numero_lote: numeroLote, caducidad }).select('id').single();
    if (errIns) { toast('Error creando lote: ' + errIns.message, 'error'); return; }
    lote = nuevo;
    loteReciénCreado = true;
  } else if (caducidad && caducidad !== lote.caducidad) {
    // biovac_lotes no está segmentado por municipio -- este número de lote
    // puede ya existir con una caducidad vieja/equivocada capturada por
    // otro municipio o antes de esta integración con el catálogo central.
    // Si el usuario está viendo/escribiendo una caducidad distinta ahora
    // (típicamente porque el desplegable la trajo del catálogo central,
    // que es la fuente de verdad), se actualiza -- si no, se quedaba
    // guardada la vieja en silencio sin que el usuario se enterara. Mismo
    // criterio que ya usa biovac_resolver_canje al reutilizar un lote.
    const { error: errUpd } = await estado.db.from('biovac_lotes').update({ caducidad }).eq('id', lote.id);
    if (errUpd) { toast('Error actualizando caducidad del lote: ' + errUpd.message, 'error'); return; }
  }

  const renglon = { movimiento_id: estado.movimiento.id, lote_id: lote.id, categoria };
  if (tipoCantidad === 'RECIBIDO') renglon.recibido_frascos = cantidad;
  else renglon.existencia_anterior_frascos = cantidad;

  const { error: errRenglon } = await estado.db.from('biovac_renglones').insert(renglon);
  if (errRenglon) {
    if (errRenglon.code === '23505') {
      toast(`El lote "${numeroLote}" ya está agregado en este movimiento con este mismo Estatus. Edítalo directamente en la tabla de arriba en vez de agregarlo otra vez.`, 'error');
    } else {
      toast('Error agregando renglón: ' + errRenglon.message, 'error');
    }
    // si el lote se acababa de crear para este intento, no dejarlo huérfano
    // (si no, un reintento con la caducidad corregida reutilizaría por error
    // el lote viejo -- ya bloqueado -- en vez de crear uno con el dato bueno)
    if (loteReciénCreado) {
      await estado.db.from('biovac_lotes').delete().eq('id', lote.id);
    }
    return;
  }

  toast('Lote agregado.', 'ok');
  await cargarRenglones();
  render();
  refrescarCorreccionesJurisdiccion();
}

// ---------------------------------------------------------------------------
// Resolución de A.R.F. / Canje -- lo que más se da seguimiento mes a mes:
// un lote en A.R.F. se reactiva íntegro a existencia normal cuando llega el
// dictamen (si el dictamen ordena desecharlo, eso se registra como dosis
// desechada directo en el renglón, sin pasar por aquí); un lote en canje se
// sustituye por el lote nuevo recibido, que entra como existencia normal.
// ---------------------------------------------------------------------------

// Errores dentro del propio panel: qué falta y en qué casilla (el aviso flotante no alcanzaba para explicarlo).
function errorEnPanel(panel, mensaje, campo) {
  const p = panel.querySelector('[data-panel-error]');
  panel.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  if (p) { p.textContent = mensaje; p.hidden = !mensaje; }
  if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); }
  if (mensaje && !p) toast(mensaje, 'error');
  return false;
}
const mensajeBd = (error) => String(error.message || error).replace(/^.*?ERROR:\s*/, '');

// El panel de dictamen sigue a lo que se elige: accidente -> frascos; desecho en dosis fraccionada -> dosis de cada tamaño.
function datosDictamen(panel) {
  const sel = panel.querySelector('[data-resultado-arf]:checked');
  const ev = panel.querySelector('[data-arf-evento]');
  const opcion = ev ? ev.selectedOptions[0] : null;
  const maximo = opcion ? Number(opcion.dataset.frascos) : Number(panel.dataset.existencia);
  return { resultado: sel ? sel.value : '', evento: ev ? ev.value : '', maximo, dpf: Number(panel.dataset.dpf) || 1, split: panel.dataset.split === '1' };
}
function pintarDictamen(panel, reponer) {
  const d = datosDictamen(panel);
  const monto = panel.querySelector('[data-arf-monto]');
  const reparto = panel.querySelector('[data-reparto-arf]');
  const porDosis = d.split && d.resultado === 'DESECHAR';
  panel.querySelector('[data-arf-cantidad-caja]').hidden = porDosis;
  if (reparto) reparto.hidden = !porDosis;
  monto.max = redondear4(d.maximo);
  if (reponer) monto.value = redondear4(d.maximo);
  const dosis = redondear4((Number(monto.value) || 0) * d.dpf);
  const ayuda = panel.querySelector('[data-arf-dosis]');
  ayuda.textContent = d.dpf > 1 ? `= ${dosis} dosis · máximo ${redondearFrascos(d.maximo)} fco.` : `Máximo ${redondearFrascos(d.maximo)}.`;
  if (reparto) {
    const nino = reparto.querySelector('[data-arf-nino]');
    const adulto = reparto.querySelector('[data-arf-adulto]');
    const total = redondear4(d.maximo * d.dpf);
    if (reponer || (nino.value === '' && adulto.value === '')) { adulto.value = Math.floor(total); nino.value = Math.round((total - Math.floor(total)) * 2); }
    const usadas = redondear4((Number(nino.value) || 0) / 2 + (Number(adulto.value) || 0));
    reparto.querySelector('[data-arf-reparto-total]').textContent =
      `Se desechan ${redondearFrascos(usadas / d.dpf)} de ${redondearFrascos(d.maximo)} frasco(s). La dosis chica cuenta como media.`;
  }
}
document.addEventListener('input', (e) => {
  const panel = e.target.closest && e.target.closest('[data-panel-arf]');
  if (!panel || e.target.matches('[data-resultado-arf], [data-arf-evento]')) return;
  if (!e.target.matches('[data-arf-monto], [data-arf-nino], [data-arf-adulto]')) return;
  errorEnPanel(panel, '');
  // Si con las dosis chicas anotadas ya no caben las completas, las completas bajan solas
  if (e.target.matches('[data-arf-nino]')) {
    const d = datosDictamen(panel);
    const adulto = panel.querySelector('[data-arf-adulto]');
    const caben = Math.max(0, Math.floor(d.maximo * d.dpf - (Number(e.target.value) || 0) / 2 + 0.0001));
    if (Number(adulto.value) > caben) adulto.value = caben;
  }
  pintarDictamen(panel, false);
});
document.addEventListener('change', (e) => {
  if (!e.target.matches) return;
  if (e.target.matches('[data-resultado-arf], [data-arf-evento]')) {
    const panel = e.target.closest('[data-panel-arf]');
    errorEnPanel(panel, '');
    pintarDictamen(panel, true);
  }
  if (e.target.matches('[data-mover-destino]')) {
    const panel = e.target.closest('[data-panel-mover]');
    panel.querySelector('[data-mover-fecha-caja]').hidden = e.target.value !== 'ARF';
  }
});

async function llamarDictamen(renglonId, { resultado, monto, motivo, dosisChicas, eventoId }) {
  const { error } = await estado.db.rpc('biovac_dictamen_arf', {
    p_renglon_id: renglonId, p_resultado: resultado, p_monto: monto, p_usuario: usuarioActual(),
    p_rol: (estado.perfil ? estado.perfil.rol : 'MUNICIPAL'), p_motivo: motivo,
    ...(dosisChicas ? { p_dosis_fraccionada: dosisChicas } : {}),
    ...(eventoId ? { p_evento_id: eventoId } : {})
  });
  if (error) return mensajeBd(error);
  await cargarRenglones();
  render();
  return '';
}

async function reactivarArf(renglonId, panel) {
  if (!usuarioActual()) return;
  errorEnPanel(panel, '');
  const d = datosDictamen(panel);
  const campoMonto = panel.querySelector('[data-arf-monto]');
  const motivo = panel.querySelector('[data-motivo-arf]').value.trim();
  if (!d.resultado) { errorEnPanel(panel, 'Elige qué dijo el dictamen: favorable, desfavorable o canje.', panel.querySelector('[data-resultado-arf]:not(:disabled)')); return; }
  let monto = Number(campoMonto.value);
  let dosisChicas = 0;
  if (d.split && d.resultado === 'DESECHAR') {
    const nino = panel.querySelector('[data-arf-nino]');
    const adulto = panel.querySelector('[data-arf-adulto]');
    const n = Number(nino.value || 0), a = Number(adulto.value || 0);
    if (n < 0 || a < 0 || !Number.isInteger(n) || !Number.isInteger(a)) { errorEnPanel(panel, 'Las dosis van en números enteros, sin decimales.', Number.isInteger(n) ? adulto : nino); return; }
    const equivalentes = n / 2 + a;
    const disponibles = redondear4(d.maximo * d.dpf);
    if (equivalentes <= 0) { errorEnPanel(panel, 'Anota cuántas dosis se desechan.', adulto); return; }
    if (equivalentes > disponibles + 0.0001) { errorEnPanel(panel, `Son más dosis de las que hay: caben ${disponibles} dosis completas (la dosis chica cuenta como media).`, adulto); return; }
    dosisChicas = n;
    monto = redondear4(equivalentes / d.dpf);
  } else {
    if (!(monto > 0)) { errorEnPanel(panel, 'Anota cuántos frascos.', campoMonto); return; }
    if (monto > d.maximo + 0.0001) { errorEnPanel(panel, `Solo hay ${redondearFrascos(d.maximo)} frasco(s) en lo que elegiste.`, campoMonto); return; }
    if (d.resultado === 'DESECHAR' && Math.abs(monto * d.dpf - Math.round(monto * d.dpf)) > 0.001) {
      errorEnPanel(panel, `${monto} frasco(s) son ${redondear4(monto * d.dpf)} dosis: anota una cantidad que dé dosis completas.`, campoMonto); return;
    }
  }
  if (d.resultado === 'DESECHAR') {
    const ok = await mostrarModal({
      titulo: 'Desechar existencia',
      mensaje: `Se darán de baja ${redondearFrascos(monto)} frasco(s) de este lote como desechados.`,
      textoAceptar: 'Desechar'
    });
    if (!ok) return;
  }
  // «SIN»: lo que no tiene fecha se toma primero, sin amarrarlo a un accidente
  const eventoId = d.evento && d.evento !== 'SIN' ? d.evento : null;
  const fallo = await llamarDictamen(renglonId, { resultado: d.resultado, monto, motivo, dosisChicas, eventoId });
  if (fallo) { errorEnPanel(panel, 'No se pudo registrar: ' + fallo); return; }
  toast(d.resultado === 'DESECHAR' ? 'Dictamen registrado: existencia desechada.'
    : d.resultado === 'CANJE' ? 'Dictamen registrado: pasó a canje.' : 'Dictamen registrado: regresó a Normal.', 'ok');
}

async function fecharArf(renglonId, panel) {
  const usuario = usuarioActual();
  if (!usuario) return;
  errorEnPanel(panel, '');
  const fecha = panel.querySelector('[data-fechar-fecha]');
  const monto = panel.querySelector('[data-fechar-monto]');
  if (!fecha.value) { errorEnPanel(panel, 'Anota la fecha del accidente.', fecha); return; }
  if (!(Number(monto.value) > 0)) { errorEnPanel(panel, 'Anota cuántos frascos fueron de ese accidente.', monto); return; }
  const { error } = await estado.db.rpc('biovac_arf_fechar', {
    p_renglon_id: renglonId, p_monto: Number(monto.value), p_fecha: fecha.value,
    p_motivo: panel.querySelector('[data-fechar-motivo]').value.trim(), p_usuario: usuario
  });
  if (error) { errorEnPanel(panel, mensajeBd(error)); return; }
  toast('Fecha del accidente guardada.', 'ok');
  await cargarRenglones();
  render();
  abrirPanelArf(renglonId);
}
function abrirPanelArf(renglonId) {
  const panel = document.querySelector(`[data-panel-arf="${renglonId}"]`);
  if (!panel) return;
  panel.classList.add('abierto');
  pintarDictamen(panel, false);
}

async function reiniciarBiologico(bioId) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const bio = estado.biologicos.find((b) => b.id === bioId);
  if (!bio) return;
  const nombre = bio.nombre_excel.replace(/\n/g, ' ');
  const ok = await mostrarModal({
    titulo: 'Reiniciar ' + nombre,
    mensaje: 'Queda como empezó el mes: la existencia del cierre pasado y lo recibido, con sus lotes en su estatus de entonces. Se pierden las aplicadas, las desechadas, lo movido a A.R.F. o canje y los dictámenes de este mes en este biológico. El paloteo (SIS-06-P) no cambia.',
    textoAceptar: 'Reiniciar', peligro: true
  });
  if (!ok) return;
  const ids = estado.renglones.filter((r) => r.biovac_lotes.biologico_id === bioId).map((r) => r.id);
  const { error } = await estado.db.rpc('biovac_reiniciar_biologico', {
    p_movimiento_id: estado.movimiento.id, p_biologico_id: bioId, p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'MUNICIPAL')
  });
  if (error) { toast('No se pudo reiniciar: ' + mensajeBd(error), 'error'); return; }
  // lo que estuviera sin confirmar de este biológico ya no aplica
  ids.forEach((id) => ['aplicadas_a', 'aplicadas_b', 'desechadas_a', 'desechadas_b', 'recibido_frascos', 'existencia_anterior_frascos', 'observaciones'].forEach((c) => pendQuitar(id, c)));
  await cargarRenglones();
  render();
  toast(nombre + ': quedó como empezó el mes.', 'ok');
}

// Lote que ya caducó con existencia: se desecha completo con un clic.
async function desecharCaducado(renglonId) {
  if (!usuarioActual()) return;
  const r = estado.renglones.find((x) => x.id === renglonId);
  const cad = r ? formatMmmAa(r.biovac_lotes.caducidad) : '';
  const ok = await mostrarModal({
    titulo: 'Desechar por caducidad',
    mensaje: `El lote caduca en ${cad}: toda su existencia se dará de baja como desechada.`,
    textoAceptar: 'Desechar'
  });
  if (!ok) return;
  const fallo = await llamarDictamen(renglonId, { resultado: 'DESECHAR', monto: null, motivo: 'Caducidad ' + cad });
  toast(fallo ? 'No se pudo registrar: ' + fallo : 'Existencia desechada por caducidad.', fallo ? 'error' : 'ok');
}

async function resolverCanje(renglonId, panel) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const loteSelect = panel.querySelector('[data-nuevo-lote-canje]');
  if (!loteSelect.value) { toast('Selecciona el lote nuevo de la lista (Carga de lotes por municipio).', 'error'); return; }
  const nuevoLote = loteSelect.value.trim();
  const caducidad = loteSelect.selectedOptions[0]?.dataset.cad || null;
  const motivo = panel.querySelector('[data-motivo-canje]').value.trim();
  if (!motivo) { toast('Escribe el motivo del canje.', 'error'); return; }

  const { error } = await estado.db.rpc('biovac_resolver_canje', {
    p_renglon_id: renglonId, p_nuevo_numero_lote: nuevoLote, p_nueva_caducidad: caducidad,
    p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'MUNICIPAL'), p_motivo: motivo
  });
  if (error) { toast('No se pudo registrar el canje: ' + error.message, 'error'); return; }
  toast('Canje registrado: el lote nuevo entró a existencia normal.', 'ok');
  await cargarRenglones();
  render();
}

// Sentido inverso de reactivarArf: parte (o toda) la existencia de un
// renglón Normal se manda a dictamen y pasa a un renglón A.R.F. del mismo
// lote (se crea si no existía, o se le suma si ya había uno con existencia
// pendiente de un dictamen anterior).
async function moverExistencia(renglonId, panel) {
  const usuario = usuarioActual();
  if (!usuario || !panel) return;
  errorEnPanel(panel, '');
  const destino = panel.querySelector('[data-mover-destino]').value;
  const campoMonto = panel.querySelector('[data-mover-monto]');
  const campoFecha = panel.querySelector('[data-mover-fecha]');
  const campoMotivo = panel.querySelector('[data-mover-motivo]');
  const monto = Number(campoMonto.value);
  const existencia = Number(panel.dataset.existencia);
  const motivo = campoMotivo.value.trim();
  if (destino === 'ARF' && !campoFecha.value) { errorEnPanel(panel, 'Anota la fecha del accidente.', campoFecha); return; }
  if (destino === 'ARF' && campoFecha.value > hoyIso()) { errorEnPanel(panel, 'La fecha del accidente no puede ser futura.', campoFecha); return; }
  if (!(monto > 0)) { errorEnPanel(panel, 'Indica cuántos frascos se mueven.', campoMonto); return; }
  if (monto > existencia + 0.0001) { errorEnPanel(panel, `Solo hay ${existencia} frasco(s) de este lote.`, campoMonto); return; }
  if (!motivo) { errorEnPanel(panel, 'Escribe en «¿Qué pasó?» el motivo (por ejemplo, falla en cadena de frío).', campoMotivo); return; }
  const { error } = await estado.db.rpc('biovac_mover_existencia', {
    p_renglon_id: renglonId, p_destino: destino, p_monto: monto, p_usuario: usuario,
    p_rol: (estado.perfil ? estado.perfil.rol : 'MUNICIPAL'), p_motivo: motivo,
    ...(destino === 'ARF' ? { p_fecha: campoFecha.value } : {})
  });
  if (error) { errorEnPanel(panel, 'No se pudo mover: ' + mensajeBd(error)); return; }
  toast(`${monto} frasco(s) pasaron a ${destino === 'ARF' ? 'A.R.F.' : 'Canje'}.`, 'ok');
  await cargarRenglones();
  render();
}

// ---------------------------------------------------------------------------
// Cabecera, cierre y corrección
// ---------------------------------------------------------------------------

async function guardarCabecera(silencioso) {
  const usuario = usuarioActual();
  if (!usuario) return;
  // UNIDAD: el responsable es el del encabezado (uno solo para todo el
  // SINBA-SIS); el resto de roles lo sigue capturando en la cabecera del Movimiento.
  const esUnidadCab = estado.perfil && estado.perfil.rol === 'UNIDAD';
  // Fuera del renglón jurisdiccional, el campo del Movimiento es solo lectura (el nombre viene del SIS): no se reescribe aquí.
  const responsable = (esUnidadCab ? responsableElaboracion()
    : (estado.movimiento.id === null ? document.getElementById('inpResponsable').value.trim() : (estado.movimiento.responsable_elaboracion || ''))) || null;
  const fechaCorte = ultimoDiaMes(estado.movimiento.anio, estado.movimiento.mes);

  if (estado.movimiento.id === null) {
    // Cabecera del renglón jurisdiccional -- no hay un biovac_movimientos
    // real que actualizar (los lotes siguen siendo 100% calculados en
    // vivo), así que su responsable/fecha de corte vive en su propia
    // tabla, una fila por (jurisdicción, año, mes).
    const { error } = await estado.db.from('biovac_movimientos_jurisdiccionales')
      .upsert({
        jurisdiccion_id: estado.movimiento.jurisdiccionId, anio: estado.movimiento.anio, mes: estado.movimiento.mes,
        responsable_elaboracion: responsable, fecha_corte: fechaCorte, actualizado_en: new Date().toISOString()
      }, { onConflict: 'jurisdiccion_id,anio,mes' });
    if (error) { toast('Error: ' + error.message, 'error'); return; }
    estado.movimiento.responsable_elaboracion = responsable;
    estado.movimiento.fecha_corte = fechaCorte;
    if (!silencioso) toast('Datos guardados.', 'ok');
    return;
  }

  const { error } = await estado.db.from('biovac_movimientos')
    .update({ responsable_elaboracion: responsable, fecha_corte: fechaCorte }).eq('id', estado.movimiento.id);
  if (error) { toast('Error: ' + error.message, 'error'); return; }
  if (!silencioso) toast('Datos guardados.', 'ok');
}

async function cerrarMes() {
  const usuario = usuarioActual();
  if (!usuario) return;
  const ok = await mostrarModal({
    titulo: 'Cerrar mes',
    mensaje: movimientoDelMunicipioPorUnidades()
      ? 'Cierra el Movimiento del municipio: ya validado con la jurisdicción y empatado, queda bloqueado y su existencia final pasa como existencia anterior al mes siguiente. Solo se puede cerrar si todas las unidades están validadas (o marcadas «sin envío»). Si después hay que corregir algo, se reabre con «Corregir movimiento» y queda en la auditoría.'
      : 'Esto cierra SOLO el Movimiento de Biológico de este mes: queda bloqueado para edición directa y su existencia final pasa como existencia anterior al mes siguiente. No envía ni valida el SINBA-SIS. Si después necesitas corregir algo, puedes reabrirlo con «Corregir movimiento» (queda en la auditoría) y el cambio se propaga a los meses siguientes ya cerrados.',
    textoAceptar: 'Cerrar mes'
  });
  if (!ok) return;
  const { error } = await estado.db.rpc('biovac_cerrar_mes', { p_movimiento_id: estado.movimiento.id, p_usuario: usuario });
  if (error) { toast('No se pudo cerrar: ' + String(error.message || '').slice(0, 260), 'error'); return; }
  toast('Mes cerrado correctamente.', 'ok');
  await cargarMovimiento();
}

// Corregir un mes cerrado: ya no se pide escribir el motivo a mano. Al reabrir se guarda una foto de los renglones y, al guardar la
// corrección, la página arma sola el resumen de lo que cambió («Se editó la existencia anterior de BCG, de 1 a 2») y lo anota
// como motivo en la auditoría.
const CAMPOS_CORRECCION = {
  existencia_anterior_frascos: 'la existencia anterior', recibido_frascos: 'lo recibido', aplicadas_a: 'las dosis aplicadas',
  aplicadas_b: 'las dosis aplicadas (dosis completa)', desechadas_a: 'las dosis desechadas', desechadas_b: 'las dosis desechadas (dosis completa)',
  observaciones: 'las observaciones'
};
function fotoRenglones() {
  const foto = {};
  (estado.renglones || []).forEach((r) => { foto[r.id] = { ...r }; });
  return foto;
}
function resumenCambiosCorreccion(antes, despues) {
  const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
  const fmt = (v) => { const n = Math.round(num(v) * 100) / 100; return String(n); };
  const frases = [];
  (despues || []).forEach((r) => {
    const a = antes[r.id];
    const lote = r.biovac_lotes || {};
    const bio = (estado.biologicos || []).find((b) => b.id === lote.biologico_id);
    const nombreBio = String((bio && (bio.nombre_excel || bio.clave)) || 'un biológico').replace(/\n/g, ' ').trim();
    const donde = `${nombreBio}${lote.numero_lote ? ` (lote ${lote.numero_lote})` : ''}`;
    Object.keys(CAMPOS_CORRECCION).forEach((campo) => {
      const antesV = a ? a[campo] : null;
      const nuevoV = r[campo];
      if (campo === 'observaciones') {
        if (String(antesV || '') !== String(nuevoV || '')) frases.push(`Se editó ${CAMPOS_CORRECCION[campo]} de ${donde}`);
      } else if (num(antesV) !== num(nuevoV)) {
        frases.push(`Se editó ${CAMPOS_CORRECCION[campo]} de ${donde}, de ${fmt(antesV)} a ${fmt(nuevoV)}`);
      }
    });
    if (!a) frases.push(`Se agregó un renglón de ${donde}`);
  });
  Object.keys(antes).forEach((id) => {
    if (!(despues || []).some((r) => r.id === id)) {
      const r = antes[id]; const lote = r.biovac_lotes || {};
      const bio = (estado.biologicos || []).find((b) => b.id === lote.biologico_id);
      frases.push(`Se quitó un renglón de ${String((bio && (bio.nombre_excel || bio.clave)) || 'un biológico').replace(/\n/g, ' ').trim()}${lote.numero_lote ? ` (lote ${lote.numero_lote})` : ''}`);
    }
  });
  return frases;
}

async function abrirCorreccion() {
  const usuario = usuarioActual();
  if (!usuario) return;
  const ok = await mostrarModal({
    titulo: 'Reabrir para corregir',
    mensaje: 'El mes se abre para editarlo. No tienes que escribir ningún motivo: al guardar la corrección, la página anota sola lo que cambiaste.',
    textoAceptar: 'Reabrir'
  });
  if (!ok) return;
  const motivo = 'Reapertura para corregir (el detalle de lo editado se anota al guardar la corrección)';
  // Quien reabre desde AQUÍ (Movimiento de Biológico) sin ser la propia
  // unidad municipal está corrigiendo "desde arriba" igual que si lo
  // hiciera desde el drill-down de Concentrado Biológico -- debe generar
  // la misma alerta para el municipio, no una corrección silenciosa.
  const rol = estado.perfil ? estado.perfil.rol : 'MUNICIPAL';
  const esJurisdiccional = rol && rol !== 'MUNICIPAL';
  const { data, error } = await estado.db.rpc('biovac_abrir_correccion', {
    p_movimiento_id: estado.movimiento.id, p_usuario: usuario, p_rol: rol, p_motivo: motivo.trim(),
    p_tipo: esJurisdiccional ? 'CORRECCION_JURISDICCIONAL' : 'REAPERTURA'
  });
  if (error) { toast('No se pudo abrir corrección: ' + error.message, 'error'); return; }
  estado.correccionBatchId = data;
  estado.correccionEsJurisdiccional = esJurisdiccional;
  toast('Mes reabierto para corrección. Edita lo necesario y pulsa "Guardar corrección".', 'ok');
  await cargarMovimiento();
  estado.correccionFoto = fotoRenglones();   // lo que había al reabrir: contra esto se arma el resumen
}

async function aplicarCorreccion() {
  const usuario = usuarioActual();
  if (!usuario) return;
  // Sin nada editado no hay qué confirmar: se termina la edición directamente
  const hayCambios = correccionConCambios();
  if (hayCambios) {
    const ok = await mostrarModal({
      titulo: 'Guardar corrección',
      mensaje: 'Se recalculará este mes y se propagará en cascada a los meses siguientes ya cerrados.' + (estado.perfil && estado.perfil.rol === 'ADMIN'
        ? ' Como administrador puedes guardar aunque no coincida con el SIS-06-P: la hoja no cambia y queda anotado como excepción.' : ''),
      textoAceptar: 'Guardar corrección'
    });
    if (!ok) return;
  }
  const { data, error } = await estado.db.rpc('biovac_aplicar_correccion', {
    p_movimiento_id: estado.movimiento.id, p_usuario: usuario, p_cascade_batch_id: estado.correccionBatchId
  });
  if (error) { toast('No se pudo aplicar la corrección: ' + error.message, 'error'); return; }
  toast(`Corrección aplicada. Meses recalculados: ${data}.`, 'ok');
  estado.correccionGuardado = { id: estado.movimiento.id, t: Date.now() };
  setTimeout(sincronizarDockCorreccion, 4600);
  const lote = estado.correccionBatchId;
  const foto = estado.correccionFoto;
  estado.correccionBatchId = null;
  estado.correccionEsJurisdiccional = false;
  estado.correccionFoto = null;
  estado.baseCorreccionUI = null;
  await cargarMovimiento();
  // Resumen automático de lo que se editó (queda como motivo de esta corrección en la auditoría)
  if (foto && lote) {
    const frases = resumenCambiosCorreccion(foto, estado.renglones || []);
    const texto = frases.length ? frases.join('. ') + '.' : 'Se reabrió y se guardó sin cambios en las cifras.';
    try {
      await estado.db.from('biovac_correcciones').update({ motivo: texto.slice(0, 900) })
        .eq('cascade_batch_id', lote).in('tipo', ['REAPERTURA', 'CORRECCION_JURISDICCIONAL']);
    } catch (e) { /* el resumen igual se muestra; si la auditoría no deja anotarlo, queda el motivo genérico */ }
    if (frases.length) await mostrarModal({   // sin cambios no hay nada que mostrar
      titulo: 'Corrección guardada',
      mensaje: frases.length ? 'Esto es lo que cambiaste (quedó anotado en la auditoría):' : texto,
      detalleHtml: frases.length ? `<ul style="margin:8px 0 0 18px; padding:0; text-align:left; font-size:13px; line-height:1.5;">${frases.slice(0, 40).map((f) => `<li>${String(f).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))}</li>`).join('')}</ul>` : '',
      textoAceptar: 'Entendido', sinCancelar: true
    });
  }
}

// ---------------------------------------------------------------------------
// Exportación
// ---------------------------------------------------------------------------

async function exportarExcel() {
  const btn = document.getElementById('btnExportarExcel');
  // Para la unidad, "exportar" desde CUALQUIER pestaña es siempre el mismo
  // documento oficial 1:1 (SIS-06-P + Movimiento + SIS-SS-CE-H-2026), con la
  // misma regla de validación -- se delega a exportarSISOficialCompleto()
  // (sis06p_biovac_module.js) en vez de generar aquí un archivo aparte solo
  // con Movimiento (eso era exactamente lo que producía un Excel incompleto
  // y descargable sin esperar la validación municipal). Los roles revisores
  // conservan el export rápido de solo-Movimiento para su propia revisión.
  const esUnidad = estado.perfil && estado.perfil.rol === 'UNIDAD';
  if (esUnidad) {
    if (window.SIS06PBiovac && window.SIS06PBiovac.exportarSISOficialCompleto) {
      await window.SIS06PBiovac.exportarSISOficialCompleto();
    } else {
      toast('No se pudo cargar el exportador oficial del SIS.', 'error');
    }
    return;
  }
  const htmlOriginal = btn.innerHTML;
  btn.disabled = true; btn.title = 'Generando…'; btn.innerHTML = '<span class="material-symbols-rounded">hourglass_top</span>';
  try {
    const unidad = estado.unidades.find((u) => u.id === estado.movimiento.unidad_id);
    const resp = await fetch('./Formatos/biovac_plantilla.xlsx');
    const plantillaBuffer = await resp.arrayBuffer();
    const buffer = await BiovacExportExcel.exportarExcel({ db: estado.db, unidad, movimiento: estado.movimiento, plantillaBuffer });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Movimiento_Biologico_${unidad.nombre}_${estado.movimiento.anio}-${String(estado.movimiento.mes).padStart(2, '0')}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Excel generado.', 'ok');
  } catch (e) {
    toast('No se pudo exportar: ' + e.message, 'error');
  } finally {
    btn.disabled = false; btn.title = 'Exportar a Excel'; btn.innerHTML = htmlOriginal;
  }
}

function verPdf() {
  const unidadId = unidadIdMovimientoActivo();
  const anio = document.getElementById('selAnio').value;
  const mes = document.getElementById('selMes').value;
  window.open(`biovac_print.html?unidad=${unidadId}&anio=${anio}&mes=${mes}`, '_blank');
}

// ---------------------------------------------------------------------------
// Importación de histórico (autoservicio por municipio) -- lee el mismo
// Excel oficial ya llenado, mes por mes, y usa SIEMPRE biovac_cerrar_mes
// del motor para cerrarlos en orden cronológico (biovac_importer.js). El
// RLS de biovac_unidades ya limita `selUnidad` al propio municipio del
// capturista, así que el destino de la importación siempre es su unidad.
// ---------------------------------------------------------------------------

let archivoImportadoParseado = null;
let nombresRemapPendientes = []; // nombres no reconocidos únicos mostrados en la sección de remapeo

function abrirPanelImportador() {
  if (estado.perfil && estado.perfil.rol === 'UNIDAD') return; // ver nota en render(): la unidad nunca importa
  document.getElementById('panelImportador').style.display = 'block';
  const nombreUnidad = document.getElementById('selUnidad').selectedOptions[0]?.textContent;
  document.getElementById('importadorMunicipio').textContent = nombreUnidad || 'tu municipio';
  document.getElementById('resultadoImportador').innerHTML = '';
  document.getElementById('revisionImportador').innerHTML = '';
  document.getElementById('btnConfirmarImportacion').style.display = 'none';
  archivoImportadoParseado = null;
  nombresRemapPendientes = [];
}

async function analizarArchivoImportacion() {
  const input = document.getElementById('inputArchivoImportar');
  const file = input.files[0];
  if (!file) { toast('Selecciona un archivo .xlsx primero.', 'error'); return; }
  const unidadId = document.getElementById('selUnidad').value;
  if (!unidadId) { toast('Selecciona tu municipio arriba primero.', 'error'); return; }

  const btn = document.getElementById('btnAnalizarImportacion');
  const cont = document.getElementById('resultadoImportador');
  btn.disabled = true;
  document.getElementById('btnConfirmarImportacion').style.display = 'none';
  cont.innerHTML = '<p>Analizando archivo…</p>';
  try {
    const buffer = await file.arrayBuffer();
    const parsed = await BiovacImporter.parseWorkbook(buffer);
    archivoImportadoParseado = parsed;
    renderResumenAnalisis(parsed);
    renderRevisionImportacion(parsed);
    if (parsed.meses.length) document.getElementById('btnConfirmarImportacion').style.display = 'inline-flex';
  } catch (e) {
    cont.innerHTML = `<div class="resumen-importador"><p class="err">Error al leer el archivo: ${e.message}</p></div>`;
  } finally {
    btn.disabled = false;
  }
}

function renderResumenAnalisis(parsed) {
  const cont = document.getElementById('resultadoImportador');
  if (!parsed.meses.length) {
    cont.innerHTML = '<div class="resumen-importador"><p class="aviso">No se encontraron meses con datos en este archivo.</p></div>';
    return;
  }
  const noReconocidos = new Set();
  let advertenciasTotal = 0;
  parsed.meses.forEach((m) => { m.noReconocidos.forEach((n) => noReconocidos.add(n)); advertenciasTotal += m.advertencias.length; });

  let html = `<div class="resumen-importador">
    <p><b>${parsed.meses.length}</b> mes(es) con datos: ${parsed.meses.map((m) => `${m.mesClave} ${m.anio}`).join(', ')}.</p>`;
  if (noReconocidos.size) {
    html += `<p class="aviso">⚠ ${noReconocidos.size} nombre(s) de biológico no reconocido(s) en el archivo (asígnalos abajo, en "Biológicos no reconocidos" — si se dejan sin asignar, se omiten): ${[...noReconocidos].join(', ')}</p>`;
  }
  if (advertenciasTotal) {
    html += `<p class="aviso">⚠ ${advertenciasTotal} fila(s) con datos pero sin número de lote identificable (se omiten).</p>`;
  }
  html += `<p>Revisa la tabla de abajo y corrige lo que haga falta — lote, caducidad, cantidades, categoría (Normal/A.R.F./Canje) — antes de confirmar. Al confirmar, cada mes se guarda y se cierra automáticamente en orden; si un mes ya estaba cerrado en el sistema, se conserva tal cual y no se toca.</p></div>`;
  cont.innerHTML = html;
}

// ---------------------------------------------------------------------------
// Revisión editable antes de confirmar -- deja corregir cualquier error de
// lectura del escaneo estructural (nombre de biológico no reconocido, lote
// mal leído, caducidad, cantidades, categoría) sin tener que corregir el
// Excel y volver a subirlo. Los cambios mutan archivoImportadoParseado
// directamente, así que confirmarImportacion() los usa tal cual, sin pasos
// intermedios.
// ---------------------------------------------------------------------------

function renderRevisionImportacion(parsed) {
  const cont = document.getElementById('revisionImportador');
  if (!parsed.meses.length) { cont.innerHTML = ''; return; }

  const vistos = new Set();
  nombresRemapPendientes = [];
  parsed.meses.forEach((m) => m.bloques.forEach((b) => {
    if (!b.clave && !vistos.has(b.nombreExcel)) { vistos.add(b.nombreExcel); nombresRemapPendientes.push(b.nombreExcel); }
  }));

  const opcionesBiologicos = [...new Map(estado.biologicos.map((b) => [b.clave, b])).values()]
    .sort((a, b) => a.nombre_excel.localeCompare(b.nombre_excel))
    .map((b) => `<option value="${b.clave}">${b.nombre_excel.replace(/\n/g, ' ')}</option>`).join('');

  let html = '<div class="revision-importador">';

  if (nombresRemapPendientes.length) {
    html += `<div class="revision-remap">
      <h3><span class="material-symbols-rounded" style="font-size:15px">warning</span> Biológicos no reconocidos</h3>
      <p>Estos nombres del archivo no coinciden con el catálogo. Asígnalos al biológico correcto para que se importen; si se dejan en "Omitir" no se importarán.</p>
      ${nombresRemapPendientes.map((nombre, idx) => `
        <div class="revision-remap-fila">
          <span class="nombre-orig">${nombre.replace(/\n/g, ' ')}</span>
          <select data-remap-idx="${idx}" style="max-width:300px">
            <option value="">Omitir (no importar)</option>
            ${opcionesBiologicos}
          </select>
        </div>`).join('')}
    </div>`;
  }

  parsed.meses.forEach((mes, mi) => {
    const numRenglones = mes.bloques.reduce((n, b) => n + b.renglones.length, 0);
    html += `<details class="revision-mes" open>
      <summary>${mes.mesClave} ${mes.anio || '¿año no leído?'} <span style="font-weight:600; color:var(--muted)">${numRenglones} renglón(es)</span></summary>
      <div class="tabla-wrap"><table class="tabla-revision"><thead><tr>
        <th style="width:16%; text-align:left">Biológico</th><th>Categ.</th><th>Lote</th><th>Caducidad</th>
        <th>Ant.</th><th>Recibido</th><th>Aplic. A</th><th>Aplic. B</th><th>Desech. A</th><th>Desech. B</th>
        <th style="width:14%">Observaciones</th><th></th>
      </tr></thead><tbody>`;
    mes.bloques.forEach((bloque, bi) => {
      html += `<tr class="fila-bloque-titulo${bloque.clave ? '' : ' no-reconocido'}"><td colspan="12">${bloque.nombreExcel.replace(/\n/g, ' ')}${bloque.clave ? '' : ' — sin asignar, ver arriba'}</td></tr>`;
      bloque.renglones.forEach((r, ri) => { html += filaRevisionHtml(mi, bi, ri, r); });
    });
    html += '</tbody></table></div></details>';
  });

  html += '</div>';
  cont.innerHTML = html;
}

function filaRevisionHtml(mi, bi, ri, r) {
  const d = (campo) => `data-mes="${mi}" data-bloque="${bi}" data-renglon="${ri}" data-campo="${campo}"`;
  return `<tr>
    <td></td>
    <td><select ${d('categoria')}>
      <option value="NORMAL" ${r.categoria === 'NORMAL' ? 'selected' : ''}>Normal</option>
      <option value="ARF" ${r.categoria === 'ARF' ? 'selected' : ''}>A.R.F.</option>
      <option value="CANJE" ${r.categoria === 'CANJE' ? 'selected' : ''}>Canje</option>
    </select></td>
    <td><input type="text" ${d('numeroLote')} value="${(r.numeroLote || '').replace(/"/g, '&quot;')}"></td>
    <td><input type="date" ${d('caducidad')} value="${r.caducidad || ''}"></td>
    <td><input type="number" step="any" ${d('existenciaAnterior')} value="${r.existenciaAnterior || 0}"></td>
    <td><input type="number" step="any" ${d('recibido')} value="${r.recibido || 0}"></td>
    <td><input type="number" step="any" ${d('aplicadasA')} value="${r.aplicadasA || 0}"></td>
    <td><input type="number" step="any" ${d('aplicadasB')} value="${r.aplicadasB || 0}"></td>
    <td><input type="number" step="any" ${d('desechadasA')} value="${r.desechadasA || 0}"></td>
    <td><input type="number" step="any" ${d('desechadasB')} value="${r.desechadasB || 0}"></td>
    <td><input type="text" ${d('observaciones')} value="${escHtmlBV(r.observaciones || '')}"></td>
    <td><button type="button" class="btn-fantasma" data-action="eliminar-renglon-import" data-mes="${mi}" data-bloque="${bi}" data-renglon="${ri}" title="Quitar este renglón de la importación"><span class="material-symbols-rounded">delete</span></button></td>
  </tr>`;
}

function onCambioRevisionImportacion(ev) {
  const remapSel = ev.target.closest('[data-remap-idx]');
  if (remapSel) {
    const nombre = nombresRemapPendientes[Number(remapSel.dataset.remapIdx)];
    const nuevaClave = remapSel.value || null;
    archivoImportadoParseado.meses.forEach((m) => m.bloques.forEach((b) => {
      if (b.nombreExcel === nombre) b.clave = nuevaClave;
    }));
    renderRevisionImportacion(archivoImportadoParseado);
    return;
  }
  const campoEl = ev.target.closest('[data-campo][data-mes][data-bloque][data-renglon]');
  if (!campoEl) return;
  const renglon = archivoImportadoParseado.meses[Number(campoEl.dataset.mes)].bloques[Number(campoEl.dataset.bloque)].renglones[Number(campoEl.dataset.renglon)];
  const campo = campoEl.dataset.campo;
  if (campo === 'numeroLote' || campo === 'observaciones') renglon[campo] = campoEl.value.trim() || null;
  else if (campo === 'caducidad') renglon.caducidad = campoEl.value || null;
  else if (campo === 'categoria') renglon.categoria = campoEl.value;
  else renglon[campo] = Number(campoEl.value) || 0;
}

function onClickRevisionImportacion(ev) {
  const btn = ev.target.closest('[data-action="eliminar-renglon-import"]');
  if (!btn) return;
  archivoImportadoParseado.meses[Number(btn.dataset.mes)].bloques[Number(btn.dataset.bloque)].renglones.splice(Number(btn.dataset.renglon), 1);
  renderRevisionImportacion(archivoImportadoParseado);
}

async function confirmarImportacion() {
  if (!archivoImportadoParseado) return;
  const usuario = usuarioActual();
  if (!usuario) return;
  const unidadId = document.getElementById('selUnidad').value;

  const ok = await mostrarModal({
    titulo: 'Confirmar importación',
    mensaje: `Se importarán ${archivoImportadoParseado.meses.length} mes(es) para esta unidad, cerrando automáticamente cada uno que no lo esté ya. Revisa el resumen antes de continuar.`,
    textoAceptar: 'Importar'
  });
  if (!ok) return;

  const btn = document.getElementById('btnConfirmarImportacion');
  const cont = document.getElementById('resultadoImportador');
  btn.disabled = true;
  cont.innerHTML = '<p>Importando… esto puede tardar varios segundos por mes.</p>';
  document.getElementById('revisionImportador').innerHTML = '';
  try {
    const resumen = await BiovacImporter.importParsedData(estado.db, unidadId, archivoImportadoParseado, usuario);
    renderResumenFinal(resumen);
    toast('Importación completada.', 'ok');
    archivoImportadoParseado = null;
    btn.style.display = 'none';
  } catch (e) {
    cont.innerHTML = `<div class="resumen-importador"><p class="err">Error durante la importación: ${e.message}</p></div>`;
    toast('Error al importar: ' + e.message, 'error');
    if (archivoImportadoParseado) renderRevisionImportacion(archivoImportadoParseado);
  } finally {
    btn.disabled = false;
  }
}

function renderResumenFinal(resumen) {
  const cont = document.getElementById('resultadoImportador');
  let html = '<div class="resumen-importador"><p><b>Importación completada:</b></p><ul>';
  for (const m of resumen.meses) {
    if (m.omitido) {
      html += `<li>${m.mes} ${m.anio || ''}: omitido (${m.omitido})</li>`;
      continue;
    }
    if (m.error) {
      html += `<li class="err">${m.mes}: error — ${m.error}</li>`;
      continue;
    }
    html += `<li>${m.mes} ${m.anio}: ${m.insertados} renglón(es) nuevo(s), ${m.actualizados} actualizado(s)${m.omitidos ? `, <span class="aviso">${m.omitidos} omitido(s)</span>` : ''}</li>`;
    if (m.discrepancias && m.discrepancias.length) {
      html += '<ul>' + m.discrepancias.map((d) => `<li class="aviso">${d}</li>`).join('') + '</ul>';
    }
  }
  html += '</ul>';
  if (resumen.noReconocidos.length) html += `<p class="aviso">Biológicos no reconocidos (omitidos): ${resumen.noReconocidos.join(', ')}</p>`;
  html += '</div>';
  cont.innerHTML = html;
}

// ---------------------------------------------------------------------------
// Enlace directo desde la notificación "Concentrado SIS-06-P validado" (ver
// notificarUnidadValidacion en sis06p_biovac_module.js y openNotifDetailModal
// en main.js/index.html): ?clues=...&mes=...&anio=...&seccion=sis06p --
// mismo criterio de query params que ya usa biovac_print_ui.js para su
// propio "enlace directo". Deja a la unidad (o al municipal que la revisa)
// ya parada en la pestaña SIS-06-P del mes que se acaba de validar, sin
// tener que volver a elegir mes/año/unidad a mano.
// ---------------------------------------------------------------------------

async function aplicarEnlaceDirectoNotificacion() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('seccion') !== 'sis06p') return;
  const clues = params.get('clues');
  if (!clues) return;

  const mes = params.get('mes');
  const anio = params.get('anio');
  if (mes) document.getElementById('selMes').value = mes;
  if (anio) document.getElementById('selAnio').value = anio;
  actualizarChipPeriodo();

  const rol = estado.perfil ? estado.perfil.rol : null;
  if ((rol === 'MUNICIPAL' || rol === 'JURISDICCIONAL') && window.MunicipalGuiado && window.MunicipalGuiado.activo()) {
    await window.MunicipalGuiado.revisarPeriodo(clues);
    return;
  }
  if (rol === 'UNIDAD') {
    // #selUnidad ya está bloqueado en la CLUES propia -- solo falta abrir
    // la pestaña SIS-06-P con el mes/año ya resueltos.
    document.getElementById('btnSeccionSIS06P')?.click();
  } else if (rol === 'MUNICIPAL') {
    const selUnidadRevision = document.getElementById('selUnidadRevision');
    const opt = selUnidadRevision && Array.from(selUnidadRevision.options).find((o) => {
      const u = (estado.unidadesClues || estado.unidades || []).find((x) => x.id === o.value);
      return u && u.clues === clues;
    });
    if (!opt) return; // unidad fuera de su alcance -- nada que hacer aquí
    selUnidadRevision.value = opt.value;
    document.getElementById('btnSeccionSIS06P')?.click();
    selUnidadRevision.dispatchEvent(new Event('change'));
  }
  // JURISDICCIONAL/ADMIN no bajan a nivel unidad para SIS-06-P (ver
  // inicializarToggleSIS06P) -- el enlace no aplica para ellos.
}

// ---------------------------------------------------------------------------
// Arranque y delegación de eventos
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  initDb();
  await cargarSesionReal();
  await cargarCatalogo();
  cargarCorreccionesPendientes();
  await aplicarEnlaceDirectoNotificacion();

  document.getElementById('btnReconocerTodasCorrecciones').addEventListener('click', reconocerTodasCorrecciones);
  document.getElementById('btnVerCorrecciones').addEventListener('click', (ev) => {
    const boton = ev.currentTarget;
    boton.setAttribute('aria-expanded', String(boton.getAttribute('aria-expanded') !== 'true'));
    pintarPlegadoCorrecciones((estado.correccionesPendientes || []).length);
  });
  document.getElementById('alertaCorreccionesLista').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action="reconocer-correccion"]');
    if (btn) reconocerCorreccion(btn.dataset.correccion);
  });

  // Ya no hay botón "Cargar movimiento": el Movimiento se abre solo al elegir
  // la pestaña y se recarga solo al cambiar unidad/año/mes. Sin pestañas
  // (uso sin sesión o rol sin acceso al SINBA-SIS) la página ES el
  // Movimiento, así que se abre directo.
  ['selUnidad', 'selAnio', 'selMes'].forEach((id) => document.getElementById(id).addEventListener('change', recargarMovimientoPorFiltro));
  if (!toggleSeccionesVisible()) cargarMovimiento();

  // Responsable editable de la unidad: se guarda al salir del campo (ver
  // guardarResponsable en sis06p_biovac_module.js).
  const inpUsuario = document.getElementById('selUsuario');
  inpUsuario.addEventListener('input', () => { if (window.SIS06PBiovac) window.SIS06PBiovac.marcarResponsableManual(); });
  inpUsuario.addEventListener('change', () => { if (window.SIS06PBiovac) window.SIS06PBiovac.guardarResponsable(); });

  // Guardar/Exportar de la barra, en modo Movimiento (roles revisores): hacen lo
  // de los botones de la cabecera del Movimiento (captura: corre antes que las
  // acciones del SINBA-SIS y las frena).
  [['btnGuardarSIS06P', () => guardarCabecera()], ['btnExportarSISCompleto', () => exportarExcel()]].forEach(([id, accion]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', (ev) => {
      if (!dockEnModoMovimiento()) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      accion();
    }, true);
  });
  document.getElementById('btnIniciarMovimiento').addEventListener('click', crearMovimiento);
  document.getElementById('btnGuardarCabecera').addEventListener('click', guardarCabecera);
  document.getElementById('btnCerrarMes').addEventListener('click', cerrarMes);
  document.getElementById('btnAbrirCorreccion').addEventListener('click', abrirCorreccion);
  document.getElementById('btnAplicarCorreccion').addEventListener('click', aplicarCorreccion);
  const btnCorrDock = document.getElementById('btnCorreccionDock');
  if (btnCorrDock) btnCorrDock.addEventListener('click', async () => {
    // Un solo «Guardar»: primero los datos de la cabecera (responsable) y luego se aplica la corrección y se cierra la edición
    if (btnCorrDock.dataset.modo === 'guardar') { await guardarCabecera(true); await aplicarCorreccion(); }
    else if (btnCorrDock.dataset.modo === 'reabrir') abrirCorreccion();
  });
  document.getElementById('btnExportarExcel').addEventListener('click', exportarExcel);
  document.getElementById('btnDeshacer').addEventListener('click', deshacerUltimo);
  document.getElementById('btnEliminados').addEventListener('click', abrirEliminados);
  document.addEventListener('keydown', (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.shiftKey || ev.altKey || String(ev.key).toLowerCase() !== 'z') return;
    const btn = document.getElementById('btnDeshacer');
    if (!btn || btn.offsetParent === null || btn.disabled) return;
    if (document.getElementById('modalOverlay') && document.getElementById('modalOverlay').classList.contains('abierto')) return;
    const el = document.activeElement;
    // en un campo con texto sin guardar, Ctrl+Z deshace el texto (comportamiento normal del navegador)
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
      if (!el.matches('[data-renglon][data-campo]') || el.dataset.campo === 'observaciones' || camposSinGuardar.has(el)) return;
    }
    ev.preventDefault();
    deshacerUltimo();
  });
  document.getElementById('btnVerPdf').addEventListener('click', verPdf);
  DOCK_EXTRAS_MOVIMIENTO.forEach(([dockId, hdrId]) => {
    const d = document.getElementById(dockId);
    if (d) d.addEventListener('click', () => document.getElementById(hdrId).click());
  });
  document.getElementById('btnAbrirImportador').addEventListener('click', abrirPanelImportador);
  document.getElementById('btnCerrarImportador').addEventListener('click', () => { document.getElementById('panelImportador').style.display = 'none'; });
  document.getElementById('btnAnalizarImportacion').addEventListener('click', analizarArchivoImportacion);
  document.getElementById('btnConfirmarImportacion').addEventListener('click', confirmarImportacion);
  document.getElementById('revisionImportador').addEventListener('change', onCambioRevisionImportacion);
  document.getElementById('revisionImportador').addEventListener('click', onClickRevisionImportacion);

  const cont = document.getElementById('contenedorBloques');
  cont.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-comodin-mov]');
    if (b) { ev.preventDefault(); registrarComodinDesdeMovimiento(b); }
  });
  cont.addEventListener('input', (ev) => {
    if (ev.target.matches('[data-renglon][data-campo]')) {
      marcarCampoSinGuardar(ev.target);
      pendAnotar(ev.target.dataset.renglon, ev.target.dataset.campo, ev.target.value);
      if (ev.target.dataset.campo !== 'observaciones') recalcularFilaEnVivo(ev.target.dataset.renglon);
      return;
    }
  });
  cont.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-renglon][data-campo]')) { guardarCampoRenglon(ev.target); return; }
    if (ev.target.matches('[data-nuevo-lote], [data-nuevo-lote-canje]')) {
      onCambioSelectLote(ev.target);
      const panelAg = ev.target.closest('[data-panel-agregar]');
      if (panelAg) avisarLoteRepetido(panelAg);
      return;
    }
    if (ev.target.matches('[data-nuevo-tipo-cantidad]')) {
      const panelTipo = ev.target.closest('[data-panel-agregar]');
      if (panelTipo) avisarLoteRepetido(panelTipo);
      return;
    }
    if (ev.target.matches('[data-nuevo-categoria]')) {
      const panel = ev.target.closest('[data-panel-agregar]');
      if (panel) { poblarSelectLoteAgregar(panel); avisarLoteRepetido(panel); }
    }
  });
  // Enter en la existencia anterior: confirma y cierra el modo edición del renglón
  cont.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('input.ant-input')) {
      ev.preventDefault();
      ev.target.blur();
      alternarEdicionAnterior(ev.target.dataset.renglon);
    } else if (ev.key === 'Escape' && ev.target.matches('input.ant-input')) {
      ev.preventDefault();
      alternarEdicionAnterior(ev.target.dataset.renglon, true);
    }
  });
  const bannerPend = document.getElementById('bannerPendientes');
  if (bannerPend) bannerPend.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-pend]');
    if (!b) return;
    if (b.dataset.pend === 'reintentar') { await pendReintentar(); return; }
    if (b.dataset.pend === 'descartar') {
      const ok = await mostrarModal({ titulo: 'Descartar cambios', mensaje: 'Se borrarán de este dispositivo los cambios que no se guardaron y se volverá a lo que está en el servidor. ¿Descartarlos?', textoAceptar: 'Descartar', peligro: true });
      if (!ok) return;
      pendGuardar({});
      camposSinGuardar.clear();
      await cargarMovimiento();
    }
  });
  const bannerMov = document.getElementById('bannerMovimiento');
  if (bannerMov) bannerMov.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-banner]');
    if (!b) return;
    if (b.dataset.banner === 'entendido') {
      try { localStorage.setItem('bv_candado_enviar_visto', '1'); } catch (e) { /* sin storage */ }
      const cont = document.getElementById('bannerMovimiento'); if (cont) cont.innerHTML = '';
      const sig = document.querySelector('[data-action="toggle-agregar"], .tarjeta-biologico button, #contenedorBloques button'); if (sig) sig.focus();
      return;
    }
    if (b.dataset.banner === 'corregir') abrirCorreccion();
    if (b.dataset.banner === 'guardar') aplicarCorreccion();
  });
  // seleccionar todo el contenido al enfocar un número, para que escribir
  // reemplace el "0" en vez de concatenarse ("05")
  cont.addEventListener('focus', (ev) => {
    if (ev.target.matches('input[type=number]')) ev.target.select();
  }, true);
  cont.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    const accion = btn.dataset.action;

    if (accion === 'eliminar-renglon') { eliminarRenglon(btn.dataset.renglon); return; }
    if (accion === 'cambiar-lote') { cambiarLoteRenglon(btn.dataset.renglon); return; }
    if (accion === 'editar-ant') { alternarEdicionAnterior(btn.dataset.renglon); return; }
    if (accion === 'detalle-unidades-arf') { alternarTarjetaUnidadesArf(btn); return; }
    if (accion === 'ver-por-unidad') {
      const fila = document.querySelector(`[data-panel-unidades="${btn.dataset.renglon}"]`);
      if (!fila) return;
      const abre = fila.hidden;
      fila.hidden = !abre;
      btn.setAttribute('aria-expanded', String(abre));
      estado.unidadesAbiertas = estado.unidadesAbiertas || new Set();
      if (abre) estado.unidadesAbiertas.add(btn.dataset.renglon); else estado.unidadesAbiertas.delete(btn.dataset.renglon);
      return;
    }
    if (accion === 'corregir-en-unidad') {
      if (window.MunicipalGuiado && window.MunicipalGuiado.activo && window.MunicipalGuiado.activo()) window.MunicipalGuiado.revisar(btn.dataset.clues, 'btnSeccionMovimiento');
      else toast('Abre la unidad desde «Revisión» para corregir su Movimiento.', 'error');
      return;
    }
    if (accion === 'ir-a-recibido') { irACasillaRecibido(btn.dataset.renglon); return; }

    if (accion === 'toggle-agregar' || accion === 'cancelar-agregar' || accion === 'confirmar-agregar') {
      const panel = document.querySelector(`[data-panel-agregar="${btn.dataset.bio}"]`);
      const disparador = document.querySelector(`[data-action="toggle-agregar"][data-bio="${btn.dataset.bio}"]`);
      if (accion === 'toggle-agregar') {
        const abriendo = !panel.classList.contains('abierto');
        panel.classList.toggle('abierto');
        if (disparador) disparador.setAttribute('aria-expanded', String(abriendo));
        if (abriendo) poblarSelectLoteAgregar(panel);
      }
      if (accion === 'cancelar-agregar') {
        panel.classList.remove('abierto');
        if (disparador) { disparador.setAttribute('aria-expanded', 'false'); disparador.focus(); }
      }
      if (accion === 'confirmar-agregar') agregarLote(btn.dataset.bio, panel);
      return;
    }

    if (accion === 'toggle-resolver' || accion === 'cancelar-resolver') {
      const panel = document.querySelector(`[data-panel-arf="${btn.dataset.renglon}"], [data-panel-canje="${btn.dataset.renglon}"]`);
      if (!panel) return;
      if (accion === 'toggle-resolver') {
        const abriendo = !panel.classList.contains('abierto');
        panel.classList.toggle('abierto');
        if (abriendo && panel.dataset.bio) poblarSelectLoteCanje(panel);
        if (abriendo && panel.dataset.panelArf) pintarDictamen(panel, false);
      } else {
        panel.classList.remove('abierto');
      }
      return;
    }
    if (accion === 'toggle-mover' || accion === 'cancelar-mover') {
      const panel = document.querySelector(`[data-panel-mover="${btn.dataset.renglon}"]`);
      if (!panel) return;
      const abre = accion === 'toggle-mover' && !panel.classList.contains('abierto');
      panel.classList.toggle('abierto', abre);
      const disp = document.querySelector(`[data-action="toggle-mover"][data-renglon="${btn.dataset.renglon}"]`);
      if (disp) disp.setAttribute('aria-expanded', String(abre));
      if (abre) { const f = panel.querySelector('[data-mover-destino]'); if (f) f.focus(); } else if (disp) disp.focus();
      return;
    }
    if (accion === 'confirmar-mover') { moverExistencia(btn.dataset.renglon, document.querySelector(`[data-panel-mover="${btn.dataset.renglon}"]`)); return; }
    if (accion === 'desechar-caducado') {
      desecharCaducado(btn.dataset.renglon);
      return;
    }
    if (accion === 'confirmar-resolver-arf') {
      reactivarArf(btn.dataset.renglon, document.querySelector(`[data-panel-arf="${btn.dataset.renglon}"]`));
      return;
    }
    if (accion === 'fechas-arf') {
      const abrir = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(abrir));
      btn.nextElementSibling.hidden = !abrir;
    }
    if (accion === 'confirmar-resolver-canje') {
      resolverCanje(btn.dataset.renglon, document.querySelector(`[data-panel-canje="${btn.dataset.renglon}"]`));
      return;
    }
    if (accion === 'fechar-arf') { fecharArf(btn.dataset.renglon, document.querySelector(`[data-panel-arf="${btn.dataset.renglon}"]`)); return; }
    if (accion === 'reiniciar-bio') { reiniciarBiologico(btn.dataset.bio); return; }
  });
});

// ---------------------------------------------------------------------------
// Botón flotante de feedback -- mismo mecanismo que el resto de SIREVAQ
// (envía a Discord vía webhook, con imágenes adjuntas opcionales), solo que
// aquí la info de usuario/unidad sale de `estado` (sesión real de BioVac o
// el campo de texto libre) en vez del `USER` global de main.js.
// ---------------------------------------------------------------------------

const FEEDBACK_ENDPOINT = SUPABASE_URL + '/functions/v1/send-feedback'; // Edge Function; el webhook de Discord ya no vive en el navegador

document.addEventListener('DOMContentLoaded', () => {
  const btnFeedbackFAB = document.getElementById('btnFeedbackFAB');
  const feedbackModal = document.getElementById('feedbackModal');
  if (!btnFeedbackFAB || !feedbackModal) return;

  const btnCancelFeedback = document.getElementById('btnCancelFeedback');
  const btnCloseFeedbackHeader = document.getElementById('btnCloseFeedbackHeader');
  const formFeedback = document.getElementById('formFeedback');
  const feedbackImagesInput = document.getElementById('feedbackImagesInput');
  const feedbackUploadArea = document.getElementById('feedbackUploadArea');
  const feedbackPreviewGrid = document.getElementById('feedbackPreviewGrid');
  const btnSelectFilesTrigger = document.getElementById('btnSelectFilesTrigger');

  let uploadedFiles = [];

  // Al abrir, preseleccionar la sección del formulario según la pestaña
  // activa (SIS-06-P/Movimiento/CSV/Seguimiento) -- así el reporte llega
  // clasificado correctamente aunque el usuario no piense en cambiarlo,
  // que es la causa más común de reportes mal etiquetados como "General".
  const NOMBRE_PESTANA = {
    sis06p: 'SIS-06-P',
    movimiento: 'Movimiento de Biológico',
    ceh: 'SIS-SS-CE-H',
    influenza: 'Influenza',
    csv: 'CSV',
    seguimiento: 'Seguimiento'
  };

  btnFeedbackFAB.addEventListener('click', () => {
    const tabActiva = document.querySelector('#toggleSeccionUnidad .hoja-tab.activo');
    const seccion = tabActiva?.dataset.seccion;
    const feedbackModule = document.getElementById('feedbackModule');
    const feedbackSubtitle = document.getElementById('feedbackModalSubtitle');
    if (seccion && feedbackModule) {
      const opt = feedbackModule.querySelector(`option[data-tab="${seccion}"]`);
      if (opt) feedbackModule.value = opt.value;
    }
    if (feedbackSubtitle) {
      const etiqueta = NOMBRE_PESTANA[seccion] || 'Movimiento de Biológico';
      feedbackSubtitle.textContent = `Reporta un error o sugiere mejoras — ${etiqueta}`;
    }
    feedbackModal.classList.add('show');
  });

  const renderPreviews = () => {
    if (!feedbackPreviewGrid) return;
    feedbackPreviewGrid.innerHTML = '';
    uploadedFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const item = document.createElement('div');
        item.className = 'feedback-preview-item';
        const img = document.createElement('img');
        img.src = e.target.result;
        img.alt = `Preview ${index}`;
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'feedback-preview-remove';
        removeBtn.innerHTML = '✕';
        removeBtn.addEventListener('click', (evt) => {
          evt.stopPropagation();
          uploadedFiles.splice(index, 1);
          renderPreviews();
        });
        item.appendChild(img);
        item.appendChild(removeBtn);
        feedbackPreviewGrid.appendChild(item);
      };
      reader.readAsDataURL(file);
    });
  };

  const closeModal = () => {
    feedbackModal.classList.remove('show');
    formFeedback.reset();
    uploadedFiles = [];
    renderPreviews();
  };

  btnCancelFeedback?.addEventListener('click', closeModal);
  btnCloseFeedbackHeader?.addEventListener('click', closeModal);

  // Respuestas automáticas para dudas con solución conocida (ver feedback_autoreply.js).
  // En BioVac la sesión real vive en `estado.perfil`.
  window.FeedbackAutoReply?.attach({
    textarea: document.getElementById('feedbackMessage'),
    form: formFeedback,
    typeSelect: document.getElementById('feedbackType'),
    getContext: () => ({ loggedIn: !!estado.perfil }),
    onClose: closeModal,
    onResolved: closeModal
  });
  feedbackModal.addEventListener('click', (e) => { if (!e.target.closest('.feedback-modal-card')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && feedbackModal.classList.contains('show')) closeModal(); });

  btnSelectFilesTrigger?.addEventListener('click', (e) => { e.preventDefault(); feedbackImagesInput.click(); });

  if (feedbackUploadArea && feedbackImagesInput) {
    feedbackUploadArea.addEventListener('click', () => feedbackImagesInput.click());
    feedbackUploadArea.addEventListener('dragover', (e) => { e.preventDefault(); feedbackUploadArea.classList.add('dragover'); });
    feedbackUploadArea.addEventListener('dragleave', () => feedbackUploadArea.classList.remove('dragover'));
    feedbackUploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      feedbackUploadArea.classList.remove('dragover');
      if (e.dataTransfer.files) {
        Array.from(e.dataTransfer.files).forEach((file) => { if (file.type.startsWith('image/')) uploadedFiles.push(file); });
        renderPreviews();
      }
    });
  }

  feedbackImagesInput?.addEventListener('change', (e) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach((file) => { if (file.type.startsWith('image/')) uploadedFiles.push(file); });
      renderPreviews();
      feedbackImagesInput.value = '';
    }
  });

  feedbackModal.addEventListener('paste', (e) => {
    if (!feedbackModal.classList.contains('show')) return;
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    let hasImage = false;
    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          const pFile = new File([file], `paste_${Date.now()}.png`, { type: file.type });
          uploadedFiles.push(pFile);
          hasImage = true;
        }
      }
    }
    if (hasImage) renderPreviews();
  });

  formFeedback.addEventListener('submit', async (e) => {
    e.preventDefault();

    const type = document.getElementById('feedbackType').value;
    const moduleVal = document.getElementById('feedbackModule').value;
    const message = document.getElementById('feedbackMessage').value;
    const submitBtn = document.getElementById('btnSubmitFeedback');

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<span class="material-symbols-rounded">refresh</span> Enviando...';
    submitBtn.disabled = true;

    const userName = nombreCompletoDePerfil(estado.perfil) || document.getElementById('selUsuario')?.value.trim() || 'Usuario anónimo';
    const userRole = estado.perfil?.rol || 'N/A (sin sesión real)';
    const unidadSel = document.getElementById('selUnidad');
    const unidadTexto = unidadSel?.selectedOptions[0]?.textContent || 'N/A';
    const periodo = estado.movimiento ? `${MESES.find((m) => m.v === estado.movimiento.mes)?.l || estado.movimiento.mes} ${estado.movimiento.anio} (${estado.movimiento.estado})` : 'N/A (sin movimiento cargado)';

    // Pestaña activa + unidad que un revisor (MUNICIPAL/JURISDICCIONAL/ADMIN)
    // haya elegido en #selUnidadRevision -- sin esto un reporte de un revisor
    // llegaba diciendo solo el municipio, sin la CLUES real donde vio el bug.
    const tabActivaBtn = document.querySelector('#toggleSeccionUnidad .hoja-tab.activo');
    const pestanaTexto = NOMBRE_PESTANA[tabActivaBtn?.dataset.seccion] || 'N/A';
    const selUnidadRevision = document.getElementById('selUnidadRevision');
    const unidadRevisionTexto = (selUnidadRevision && selUnidadRevision.offsetParent !== null && selUnidadRevision.selectedOptions[0])
      ? selUnidadRevision.selectedOptions[0].textContent
      : null;

    let embedColor = 3447003;
    let typeEmoji = '❓ Pregunta/Duda';
    if (type === 'Sugerencia') { embedColor = 16766720; typeEmoji = '💡 Sugerencia'; }
    else if (type === 'Error') { embedColor = 15158332; typeEmoji = '🚨 Reporte de Error'; }

    const fields = [
      { name: '👤 Usuario', value: userName, inline: true },
      { name: '🔑 Rol', value: userRole, inline: true },
      { name: '🏥 Unidad', value: unidadTexto, inline: true },
      { name: '📅 Periodo', value: periodo, inline: true },
      { name: '🛠️ Sección afectada', value: moduleVal, inline: true },
      { name: '📑 Pestaña activa', value: pestanaTexto, inline: true }
    ];
    if (unidadRevisionTexto) fields.push({ name: '🔎 Unidad en revisión (CLUES)', value: unidadRevisionTexto, inline: true });

    // Se adjuntan los errores recientes de consola sin importar el tipo de
    // reporte elegido: una "Sugerencia" o "Pregunta" a veces esconde un bug
    // que el usuario no identificó como tal, y perder esa pista aquí
    // significa no poder reproducirlo después.
    if (window.RECENT_ERRORS && window.RECENT_ERRORS.length > 0) {
      fields.push({ name: '💻 Errores recientes de consola', value: '```js\n' + window.RECENT_ERRORS.join('\n') + '\n```', inline: false });
    }

    const embed = {
      title: `[Movimiento de Biológico] ${typeEmoji}`,
      description: `**Mensaje del Usuario:**\n${message}`,
      color: embedColor,
      fields,
      footer: { text: 'SIREVAQ · Movimiento de Biológico' },
      timestamp: new Date().toISOString()
    };
    if (uploadedFiles.length > 0) embed.image = { url: 'attachment://image_0.png' };

    const formData = new FormData();
    formData.append('payload_json', JSON.stringify({ embeds: [embed] }));
    uploadedFiles.forEach((file, index) => {
      const extension = file.name.split('.').pop() || 'png';
      formData.append(`files[${index}]`, file, `image_${index}.${extension}`);
    });

    try {
      const response = await fetch(FEEDBACK_ENDPOINT, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, body: formData });
      if (!response.ok) throw new Error('Error al enviar el feedback');
      toast('¡Gracias! Hemos recibido tu mensaje y capturas correctamente.', 'ok');
      closeModal();
    } catch (err) {
      toast('Hubo un problema al enviar tu mensaje. Intenta de nuevo más tarde.', 'error');
    } finally {
      // Antes solo se restauraba al fallar: tras un envío exitoso el botón quedaba deshabilitado.
      submitBtn.innerHTML = originalBtnText;
      submitBtn.disabled = false;
    }
  });
});

// PostgREST corta cada respuesta en 1000 filas: las funciones que devuelven TABLE se piden por bloques
// (.range) y se juntan. Tolera clientes simulados sin .range (una sola respuesta).
if (typeof window !== 'undefined') window.rpcPorBloques = window.rpcPorBloques || async function rpcPorBloques(db, nombre, args) {
  const todo = [];
  for (let desde = 0; ; desde += 1000) {
    const q = db.rpc(nombre, args);
    const paginable = q && typeof q.range === 'function';
    const r = await (paginable ? q.range(desde, desde + 999) : q);
    if (r.error) return { data: null, error: r.error };
    if (!Array.isArray(r.data)) return r;
    todo.push(...r.data);
    if (!paginable || r.data.length < 1000) break;
  }
  return { data: todo, error: null };
};
