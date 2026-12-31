// ============================================================================
// BioVac — UI de vista jurisdiccional (Fase 4 del plan)
//
// Concentrado en vivo (nunca se guarda aparte), validaciones, generación de
// informe (snapshot), y corrección con drill-down: toda corrección se
// aplica sobre el renglón municipal de origen usando el MISMO motor
// (biovac_abrir_correccion / biovac_aplicar_correccion) que usa la UI
// municipal, solo que con rol='JURISDICCIONAL' y motivo obligatorio.
// ============================================================================

const SUPABASE_URL = "https://utclfqjietlxzlorxhrs.supabase.co";
const SUPABASE_KEY = "sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH";

const MESES = [
  { v: 1, l: 'Enero' }, { v: 2, l: 'Febrero' }, { v: 3, l: 'Marzo' }, { v: 4, l: 'Abril' },
  { v: 5, l: 'Mayo' }, { v: 6, l: 'Junio' }, { v: 7, l: 'Julio' }, { v: 8, l: 'Agosto' },
  { v: 9, l: 'Septiembre' }, { v: 10, l: 'Octubre' }, { v: 11, l: 'Noviembre' }, { v: 12, l: 'Diciembre' }
];
const MESES_ABREV3 = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

// Mismos colores oficiales por biológico que usa biovac_ui.js / el resto de
// SIREVAQ (window.BIOLOGICO_COLORS en main.js), mapeados por `clave`.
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
function formatMmmAa(fechaIso) {
  if (!fechaIso) return '—';
  const d = new Date(fechaIso + 'T00:00:00');
  if (isNaN(d.getTime())) return fechaIso;
  return `${MESES_ABREV3[d.getMonth()]}-${String(d.getFullYear()).slice(2)}`;
}
// En frascos MULTIDOSIS, existencia_final_frascos/existencia_anterior_frascos
// son una división entre dosis_por_frasco -- si aplicadas/desechadas no caen
// en un múltiplo exacto, arrastra decimales largos que no aportan nada al
// usuario (no se puede tener un tercio de frasco físico). Se muestra
// redondeado a 2 decimales; UNIDOSIS siempre da enteros, así que no le afecta.
function redondearFrascos(valor) {
  const n = Number(valor);
  if (!isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}
function loteVencido(caducidadIso) {
  if (!caducidadIso) return false;
  return caducidadIso < new Date().toISOString().slice(0, 10);
}
const DIAS_PROXIMO_A_VENCER = 90;
function semaforoCaducidad(caducidadIso) {
  if (!caducidadIso) return 'sem-ok';
  const diasRestantes = (new Date(caducidadIso + 'T00:00:00').getTime() - Date.now()) / 86400000;
  if (diasRestantes < 0) return 'sem-vencido';
  if (diasRestantes <= DIAS_PROXIMO_A_VENCER) return 'sem-proximo';
  return 'sem-ok';
}

// perfiles.usuario guarda un nombre corto de login -- este mapa es solo de
// despliegue dentro de BioVac (no toca la tabla perfiles compartida).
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

const estado = {
  db: null,
  perfil: null,
  jurisdicciones: [],
  bloques: [],
  concentrado: [],
  drilldownAbierto: null, // {loteId, categoria}
  correccionesAbiertas: {}, // renglonId -> batchId
  paso: 1,
  unidadesCuentan: [],   // unidades que suman en el concentrado del mes elegido
  movPorUnidad: new Map(),
  validaciones: [],
  informes: [],
  sisFilas: [],
  inicioPorUnidad: '2026-10-01',
  inicioHospitales: '2026-09-01',   // desde este mes los hospitales (NHG, HENM) capturan en su propia cuenta
  filtroBio: '',
  soloAlertas: false,
  munisAbiertas: new Set(),
  unidadPorId: new Map()
};

function initDb() { estado.db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, window.SirevaqRed && window.SirevaqRed.opciones()); }

async function cargarSesionReal() {
  const { data: { session } } = await estado.db.auth.getSession();
  if (!session) return;
  const { data: perfil } = await estado.db.from('perfiles').select('id, usuario, rol').eq('id', session.user.id).maybeSingle();
  if (!perfil) return;
  if (String(perfil.rol || '').toUpperCase() === 'VISUALIZADOR_JURISDICCIONAL') {
    // Este perfil no tiene acceso a esta pantalla: se oculta todo y se regresa al inicio.
    document.documentElement.style.display = 'none';
    window.location.replace('index.html');
    estado.accesoDenegado = true;
    return;
  }
  estado.perfil = perfil;
  const inp = document.getElementById('selUsuario');
  inp.value = nombreCompletoDePerfil(perfil);
  inp.readOnly = true;
}

function usuarioActual() {
  if (estado.perfil) return nombreCompletoDePerfil(estado.perfil);
  const v = document.getElementById('selUsuario').value.trim();
  if (!v) { toast('Ingresa tu nombre antes de continuar.', 'error'); return null; }
  localStorage.setItem('biovac_usuario_jurisdiccion', v);
  return v;
}

function toast(msg, tipo) {
  if (tipo === 'error') { if (typeof window.falloSirevaq === 'function') window.falloSirevaq('error'); }
  else if (tipo === 'warn') { if (typeof window.falloSirevaq === 'function') window.falloSirevaq('aviso'); }
  else if (typeof window.exitoSiGuardado === 'function') window.exitoSiGuardado(msg);
  const el = document.getElementById('toast');
  el.textContent = msg; el.className = 'toast' + (tipo ? ' ' + tipo : '');
  el.style.display = 'block';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.style.display = 'none'; }, 5000);
}

// Reemplaza confirm()/prompt() nativos del navegador por un modal propio
// (mismo patrón que biovac_ui.js).
function mostrarModal({ titulo, mensaje, pedirMotivo = false, placeholderMotivo = '', textoAceptar = 'Aceptar' }) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalMensaje').textContent = mensaje;
    const campoMotivo = document.getElementById('modalCampoMotivo');
    const inputMotivo = document.getElementById('modalInputMotivo');
    campoMotivo.style.display = pedirMotivo ? 'block' : 'none';
    inputMotivo.value = '';
    inputMotivo.placeholder = placeholderMotivo;
    const btnAceptar = document.getElementById('modalBtnAceptar');
    const btnCancelar = document.getElementById('modalBtnCancelar');
    btnAceptar.textContent = textoAceptar;

    function cerrar(resultado) {
      overlay.classList.remove('abierto');
      document.removeEventListener('keydown', onTecla);
      btnAceptar.removeEventListener('click', onAceptar);
      btnCancelar.removeEventListener('click', onCancelar);
      resolve(resultado);
    }
    function onAceptar() {
      if (pedirMotivo) {
        const m = inputMotivo.value.trim();
        if (!m) { inputMotivo.focus(); return; }
        cerrar(m);
      } else {
        cerrar(true);
      }
    }
    function onCancelar() { cerrar(pedirMotivo ? null : false); }
    function onTecla(ev) { if (ev.key === 'Escape') onCancelar(); if (ev.key === 'Enter' && !pedirMotivo) onAceptar(); }

    btnAceptar.addEventListener('click', onAceptar);
    btnCancelar.addEventListener('click', onCancelar);
    document.addEventListener('keydown', onTecla);
    overlay.classList.add('abierto');
    if (pedirMotivo) inputMotivo.focus();
  });
}

// Mes que corresponde reportar hoy: el anterior al actual (el que acaba de cerrar).
function periodoQueSeReporta(hoy) {
  const d = hoy || new Date();
  const m = d.getMonth();          // 0-11: ya es el mes anterior en base 1
  return m === 0 ? { anio: d.getFullYear() - 1, mes: 12 } : { anio: d.getFullYear(), mes: m };
}

// Etiqueta junto al selector: mes que se reporta, mes en curso o histórico.
function actualizarChipPeriodo() {
  const chip = document.getElementById('chipPeriodo');
  const mes = Number(document.getElementById('selMes').value);
  const anio = Number(document.getElementById('selAnio').value);
  if (!chip || !mes || !anio) return;
  const rep = periodoQueSeReporta();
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
  else texto = `${etiqueta} · mes anterior (consulta)`;
  chip.className = `periodo-chip ${clase}`.trim();
  chip.textContent = texto;
}

async function cargarInicial() {
  const [{ data: jurisdicciones, error: e1 }, { data: bloques, error: e2 }] = await Promise.all([
    estado.db.from('biovac_jurisdicciones').select('*').order('nombre'),
    estado.db.from('biovac_bloques_catalogo').select('*').order('pagina').order('orden')
  ]);
  if (e1 || e2) { toast('Error cargando catálogo: ' + (e1 || e2).message, 'error'); return; }
  estado.jurisdicciones = jurisdicciones;
  estado.bloques = bloques;

  document.getElementById('selJurisdiccion').innerHTML = jurisdicciones.map((j) => `<option value="${j.id}">${j.nombre}</option>`).join('');

  // El concentrado es del mes que acaba de cerrar: en octubre se abre Septiembre (en enero, Diciembre del año anterior).
  const { anio: anioReporte, mes: mesReporte } = periodoQueSeReporta();
  const anioActual = new Date().getFullYear();
  const anios = [anioActual - 1, anioActual, anioActual + 1];
  document.getElementById('selAnio').innerHTML = anios.map((a) => `<option value="${a}" ${a === anioReporte ? 'selected' : ''}>${a}</option>`).join('');

  document.getElementById('selMes').innerHTML = MESES.map((m) => `<option value="${m.v}" ${m.v === mesReporte ? 'selected' : ''}>${m.l}</option>`).join('');
  actualizarChipPeriodo();
  ['selAnio', 'selMes'].forEach((id) => document.getElementById(id).addEventListener('change', actualizarChipPeriodo));

  if (!estado.perfil) {
    const usuarioGuardado = localStorage.getItem('biovac_usuario_jurisdiccion');
    if (usuarioGuardado) document.getElementById('selUsuario').value = usuarioGuardado;
  }
}

function seleccion() {
  return {
    jurisdiccionId: document.getElementById('selJurisdiccion').value,
    anio: Number(document.getElementById('selAnio').value),
    mes: Number(document.getElementById('selMes').value)
  };
}

// ---------------------------------------------------------------------------
// Flujo guiado en 4 pasos, por MUNICIPIO. Desde octubre de 2026 la cadena es:
// unidades -> municipio -> jurisdicción. Cada unidad cierra su Movimiento al
// enviar su SINBA-SIS; el municipio (que valida a sus unidades) queda como la
// suma de ellas, y la jurisdicción es la suma de los municipios y hospitales.
// Por eso aquí se trabaja a nivel municipio: las unidades solo se consultan.
//
//   1. Municipios   -- ¿ya cerró cada municipio y hospital?
//   2. Por revisar  -- lo que el concentrado detecta, dicho en claro y con quién lo resuelve.
//   3. Concentrado  -- la suma por biológico y lote; "Ver" abre el detalle por municipio.
//   4. Informe      -- lista de verificación, informe (foto del mes), Excel y PDF.
// ---------------------------------------------------------------------------

const PASOS_JUR = [
  { n: 1, t: 'Municipios', icono: 'location_city', color: '#0284c7', titulo: '1. ¿Ya cerró cada municipio y hospital?' },
  { n: 2, t: 'Avisos', icono: 'rule', color: '#d97706', titulo: '2. Lo que el concentrado detecta' },
  { n: 3, t: 'Concentrado', icono: 'table_chart', color: '#16a34a', titulo: '3. Concentrado por biológico y lote' },
  { n: 4, t: 'Informe', icono: 'summarize', color: '#7c3aed', titulo: '4. Informe del mes' }
];
const ORDEN_MUNICIPIOS_JUR = ['QUERETARO', 'CORREGIDORA', 'MARQUES', 'HUIMILPAN', 'NHG', 'HENM'];
const ETIQUETA_MUNI_JUR = {
  QUERETARO: 'Querétaro', CORREGIDORA: 'Corregidora', MARQUES: 'El Marqués', HUIMILPAN: 'Huimilpan',
  NHG: 'Nuevo Hospital General', HENM: 'Hospital del Niño y la Mujer'
};
const ES_HOSPITAL_JUR = { NHG: true, HENM: true };
const TEXTO_MOV = { CERRADO: 'Cerrado', EN_CORRECCION: 'En corrección', BORRADOR: 'En captura', SIN_MOVIMIENTO: 'Sin movimiento' };

function puedeEditar() {
  const rol = estado.perfil ? estado.perfil.rol : null;
  return !estado.perfil || rol === 'ADMIN' || rol === 'JURISDICCIONAL';
}
function plural(n, uno, varios) { return `${n} ${n === 1 ? uno : varios}`; }
function escJ(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function nombreMesJ(m) { const x = MESES.find((k) => k.v === m); return x ? x.l : String(m); }
function etiquetaMuniJ(m) { return ETIQUETA_MUNI_JUR[m] || m; }
function sinSaltos(t) { return String(t || '').replace(/\s*\n\s*/g, ' ').trim(); }
function desdeArranquePorUnidad() {
  const { anio, mes } = seleccion();
  return `${anio}-${String(mes).padStart(2, '0')}-01` >= (estado.inicioPorUnidad || '2026-10-01');
}

// Misma regla que biovac_cuenta_para_jurisdiccion en la base: qué filas de
// biovac_unidades se suman en el concentrado de ese mes.
function cuentaParaJurisdiccion(u, anio, mes, todas) {
  const primerDia = `${anio}-${String(mes).padStart(2, '0')}-01`;
  const esPseudo = (x) => Boolean(x.clues && x.clues.startsWith('JS1-'));
  // Hospitales con cuenta propia: desde su mes de arranque solo cuenta su fila real (la JS1- queda guardada, sin sumar)
  if (ES_HOSPITAL_JUR[u.municipio] && primerDia >= (estado.inicioHospitales || '2026-09-01')) return !esPseudo(u);
  // La jurisdicción suma por MUNICIPIO (fila JS1-), nunca por unidad: las unidades son la base del municipio y este
  // y los hospitales (cuenta propia) forman la jurisdicción. Mismo criterio que biovac_cuenta_para_jurisdiccion.
  return esPseudo(u);
}

// Cada aviso del servidor, dicho en claro: qué pasa, quién lo resuelve y qué hacer.
const INFO_VALIDACION = {
  EXISTENCIA_NEGATIVA: { titulo: 'Existencia negativa', icono: 'remove_circle', nivel: 'ERROR' },
  CADUCIDAD_INCONSISTENTE: { titulo: 'Caducidades distintas', icono: 'event_busy', nivel: 'ADVERTENCIA' },
  MUNICIPIO_VS_UNIDADES: { titulo: 'Municipio vs. sus unidades', icono: 'compare_arrows', nivel: 'ADVERTENCIA' },
  LOTE_CADUCADO: { titulo: 'Biológico caducado con existencia', icono: 'event_busy', nivel: 'ADVERTENCIA' },
  LOTE_PROXIMO_A_CADUCAR: { titulo: 'Biológico próximo a caducar', icono: 'schedule', nivel: 'ADVERTENCIA' }
};

function filasDeLote(v) {
  const bio = sinSaltos(v.biologico);
  return estado.concentrado.filter((f) => sinSaltos(f.nombre_excel) === bio && String(f.numero_lote) === String(v.lote));
}
function municipiosDeNombres(texto) {
  const nombres = String(texto || '').split(',').map((x) => x.trim()).filter(Boolean);
  const munis = new Set();
  nombres.forEach((n) => { const u = (estado.unidadesCuentan || []).find((x) => x.nombre === n); if (u) munis.add(u.municipio); });
  return [...munis];
}
function suma(filas, campo) { return filas.reduce((a, f) => a + (Number(f[campo]) || 0), 0); }

function explicarValidacion(v) {
  const filas = filasDeLote(v);
  const munis = municipiosDeNombres(v.unidad).map(etiquetaMuniJ);
  const donde = munis.length ? ` en ${munis.join(' y ')}` : '';
  if (v.codigo === 'EXISTENCIA_NEGATIVA') {
    const neg = filas.filter((f) => Number(f.existencia_final_frascos) < 0);
    const total = redondearFrascos(suma(neg.length ? neg : filas, 'existencia_final_frascos'));
    return {
      que: `Se dieron de baja más frascos de los que había${donde}: la existencia final del lote queda en ${total}.`,
      quien: 'Lo resuelve la unidad o el municipio',
      hacer: 'Pide que revisen lo recibido o lo aplicado de ese lote. Si ya está confirmado, puedes corregirlo tú en el detalle del lote (queda con motivo y auditado).'
    };
  }
  if (v.codigo === 'CADUCIDAD_INCONSISTENTE') {
    const cads = [...new Set(filas.map((f) => formatMmmAa(f.caducidad)))];
    return {
      que: `El mismo lote aparece con caducidades diferentes${cads.length > 1 ? ` (${cads.join(' y ')})` : ''}${donde}.`,
      quien: 'Lo resuelve quien capturó la fecha mal',
      hacer: 'Confirma la fecha correcta en el empaque y pide que corrijan la que esté mal.'
    };
  }
  if (v.codigo === 'MUNICIPIO_VS_UNIDADES') {
    return {
      que: v.mensaje || `El Movimiento del municipio no coincide con la suma de sus unidades${donde}.`,
      quien: 'Lo resuelve el municipal',
      hacer: 'El municipal revisa ese lote contra sus unidades (el aviso dice la causa probable) y lo ajusta o lo confirma. Aquí no hace falta corregir nada.'
    };
  }
  if (v.codigo === 'LOTE_CADUCADO' || v.codigo === 'LOTE_PROXIMO_A_CADUCAR') {
    const f = filas.filter((x) => Number(x.existencia_final_frascos) > 0 && (!x.categoria || x.categoria === 'NORMAL'));
    const total = redondearFrascos(suma(f.length ? f : filas, 'existencia_final_frascos'));
    const cad = f.length ? formatMmmAa(f[0].caducidad) : '';
    const enDictamen = false;
    if (v.codigo === 'LOTE_CADUCADO') {
      return {
        que: `Este lote caducó (${cad}) y todavía tiene ${total} frascos en existencia${enDictamen ? ' (parte en A.R.F. o canje)' : ''}.`,
        quien: 'Lo resuelve el municipio o la unidad que lo tiene',
        hacer: 'Que lo registren como desechado (o lo envíen a canje/A.R.F. si aplica) para que no siga contando como existencia utilizable.'
      };
    }
    return {
      que: `Este lote caduca en ${cad} (menos de ${DIAS_PROXIMO_A_VENCER} días) y hay ${total} frascos en existencia.`,
      quien: 'Lo resuelve el municipio con sus unidades',
      hacer: 'Priorizar su uso o redistribuirlo a una unidad con más demanda antes de que caduque.'
    };
  }
  return { que: v.mensaje || '', quien: '', hacer: '' };
}

function alertasDeLote(fila) {
  return estado.validaciones.filter((v) => v.codigo !== 'MOVIMIENTO_NO_CERRADO'
    && sinSaltos(v.biologico) === sinSaltos(fila.nombre_excel) && String(v.lote) === String(fila.numero_lote));
}

// Alertas de caducidad calculadas sobre el concentrado: lote con existencia final > 0 que ya caducó
// o caduca dentro de DIAS_PROXIMO_A_VENCER días. La fecha de referencia es hoy, o el último día del mes
// consultado si ese mes ya pasó (así un mes viejo no se marca por lo que pasó después).
function avisosDeCaducidad(filas, anio, mes) {
  const hoy = new Date().toISOString().slice(0, 10);
  const finMes = new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10);
  const ref = finMes < hoy ? finMes : hoy;
  const limite = new Date(new Date(ref + 'T00:00:00Z').getTime() + DIAS_PROXIMO_A_VENCER * 86400000).toISOString().slice(0, 10);
  const vistos = new Map();
  (filas || []).forEach((f) => {
    if (!f.caducidad || !(Number(f.existencia_final_frascos) > 0)) return;
    // Lo que ya está en A.R.F. o canje está en trámite: solo el stock Normal es utilizable y puede alertar (igual que en la unidad)
    if (f.categoria && f.categoria !== 'NORMAL') return;
    const cod = f.caducidad < ref ? 'LOTE_CADUCADO' : (f.caducidad <= limite ? 'LOTE_PROXIMO_A_CADUCAR' : null);
    if (!cod) return;
    const k = cod + '|' + f.biologico_id + '|' + f.numero_lote;
    if (!vistos.has(k)) vistos.set(k, { severidad: 'ADVERTENCIA', codigo: cod, mensaje: '', unidad: null, biologico: f.nombre_excel, lote: f.numero_lote });
  });
  return [...vistos.values()];
}

async function cargarConcentrado(opciones) {
  const { jurisdiccionId, anio, mes } = seleccion();
  if (!jurisdiccionId) return;
  estado.drilldownAbierto = null;
  estado.cargando = true;

  const [{ data: unidades, error: eU }, { data: validaciones, error: eV },
    { data: concentrado, error: eC }, { data: informes, error: eI }, { data: cfg }] = await Promise.all([
    estado.db.from('biovac_unidades').select('*').eq('jurisdiccion_id', jurisdiccionId).eq('activo', true).order('clues'),
    window.rpcPorBloques(estado.db, 'biovac_validar_concentrado', { p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes }),
    window.rpcPorBloques(estado.db, 'biovac_concentrado_jurisdiccion', { p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_incluir_borrador: true }),
    estado.db.from('biovac_informes_jurisdiccionales').select('*').eq('jurisdiccion_id', jurisdiccionId).eq('anio', anio).eq('mes', mes).order('generado_en', { ascending: false }),
    estado.db.from('sis_config').select('clave, valor').in('clave', ['inicio_captura_por_unidad', 'inicio_captura_hospitales'])
  ]);
  estado.cargando = false;
  if (eU || eV || eC || eI) { toast('Error: ' + (eU || eV || eC || eI).message, 'error'); return; }
  (cfg || []).forEach((c) => {
    if (c.clave === 'inicio_captura_por_unidad' && c.valor) estado.inicioPorUnidad = c.valor;
    if (c.clave === 'inicio_captura_hospitales' && c.valor) estado.inicioHospitales = c.valor;
  });

  const cuentan = (unidades || []).filter((u) => cuentaParaJurisdiccion(u, anio, mes, unidades));
  const { data: movimientos } = await estado.db.from('biovac_movimientos')
    .select('unidad_id, estado, fue_corregido').in('unidad_id', cuentan.map((u) => u.id)).eq('anio', anio).eq('mes', mes);
  estado.unidadesCuentan = cuentan;
  estado.unidadPorId = new Map(cuentan.map((u) => [u.id, u]));
  estado.movPorUnidad = new Map((movimientos || []).map((m) => [m.unidad_id, m]));
  estado.concentrado = concentrado || [];
  // Lo apartado en A.R.F. o canje pasa de 3 meses por naturaleza: ese aviso del servidor no se muestra.
  estado.validaciones = (validaciones || []).filter((v) => v.codigo !== 'ARF_SIN_RESOLVER').concat(avisosDeCaducidad(estado.concentrado, anio, mes));
  estado.informes = informes || [];
  estado.correccionesPend = [];
  try {
    const { data: pend } = await estado.db.rpc('biovac_correcciones_municipio_estado', {
      p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_municipio: null
    });
    estado.correccionesPend = (pend || []).filter((c) => !c.coincide);
  } catch (e) { /* sin la función en la base: no estorba */ }
  estado.sisFilas = [];
  // Avance del SINBA-SIS de las unidades: solo consulta (el concentrado sale del Movimiento).
  try {
    const { data: sis } = await estado.db.rpc('sis06p_resumen_seguimiento', { p_mes: mes, p_anio: anio });
    estado.sisFilas = sis || [];
  } catch (e) { /* sin permiso o sin datos: no estorba */ }
  // Unidades que el municipal dejó "sin envío" (no bloquean el cierre ni se suman)
  estado.sinEnvio = new Set();
  try {
    const { data: marcas } = await estado.db.rpc('sis06p_sin_envio_lista', { p_mes: mes, p_anio: anio });
    (marcas || []).filter((m) => m.vigente).forEach((m) => estado.sinEnvio.add(m.clues));
  } catch (e) { /* sin la función: todo sigue como antes */ }

  document.getElementById('panelResultados').style.display = 'block';
  document.getElementById('dockJuris').style.display = 'flex';
  document.body.classList.add('con-dock');
  renderTodoJur();
  if (!(opciones && opciones.mantenerPaso)) activarPasoJur(estado.paso || 1, true);
}

// Resumen por municipio/hospital: una unidad "cerró" cuando su Movimiento está CERRADO;
// el municipio cierra cuando cierran todas las unidades que suman en él.
function gruposMunicipio() {
  const porMuni = new Map();
  (estado.unidadesCuentan || []).forEach((u) => { if (!porMuni.has(u.municipio)) porMuni.set(u.municipio, []); porMuni.get(u.municipio).push(u); });
  const orden = ORDEN_MUNICIPIOS_JUR.filter((m) => porMuni.has(m)).concat([...porMuni.keys()].filter((m) => !ORDEN_MUNICIPIOS_JUR.includes(m)));
  const est = (u) => (estado.movPorUnidad.get(u.id) || {}).estado || 'SIN_MOVIMIENTO';
  return orden.map((m) => {
    const unidades = porMuni.get(m);
    const omitida = (u) => Boolean(estado.sinEnvio && estado.sinEnvio.has(u.clues) && est(u) !== 'CERRADO');
    const omitidas = unidades.filter(omitida).length;
    const cerradas = unidades.filter((u) => est(u) === 'CERRADO' || omitida(u)).length;
    return { muni: m, unidades, cerradas, omitidas, completo: cerradas === unidades.length, est };
  });
}

function resumenJur() {
  const grupos = gruposMunicipio();
  const total = grupos.reduce((a, g) => a + g.unidades.length, 0);
  const cerradas = grupos.reduce((a, g) => a + g.cerradas, 0);
  const errores = estado.validaciones.filter((v) => v.severidad === 'ERROR').length;
  const avisos = estado.validaciones.filter((v) => v.codigo !== 'MOVIMIENTO_NO_CERRADO').length;
  const advertencias = avisos - errores;
  const lotes = new Set(estado.concentrado.map((f) => f.lote_id + '|' + f.categoria)).size;
  return {
    grupos, total, cerradas, errores, advertencias, avisos, lotes, informes: estado.informes.length,
    munis: grupos.length, munisCerrados: grupos.filter((g) => g.completo).length
  };
}

function estadoPasosJur() {
  const r = resumenJur();
  const cierreHecho = r.munis > 0 && r.munisCerrados === r.munis;
  const revisado = cierreHecho && r.avisos === 0;
  return [
    { hecho: cierreHecho, texto: r.munis ? `${r.munisCerrados} de ${r.munis} municipios y hospitales cerrados` : 'Sin unidades', pill: r.munis ? `${r.munisCerrados}/${r.munis}` : '', pillCls: cierreHecho ? 'ok' : '' },
    { hecho: revisado, alerta: r.errores > 0, texto: r.errores ? plural(r.errores, 'error por atender', 'errores por atender') : (r.avisos ? plural(r.avisos, 'aviso informativo', 'avisos informativos') : (cierreHecho ? 'Sin avisos' : 'Se completa cuando todos cierren')), pill: r.avisos ? String(r.avisos) : (revisado ? '✓' : ''), pillCls: r.avisos ? 'aviso' : (revisado ? 'ok' : '') },
    { hecho: revisado, texto: r.lotes ? `${plural(r.lotes, 'lote', 'lotes')} sumados` : 'Sin movimientos este mes', pill: r.lotes ? String(r.lotes) : '', pillCls: '' },
    { hecho: r.informes > 0, texto: r.informes ? `${plural(r.informes, 'revisión registrada', 'revisiones registradas')}` : 'Revisión sin registrar', pill: r.informes ? '✓' : '', pillCls: r.informes ? 'ok' : '' }
  ];
}

function pintarRutaJur() {
  const cont = document.getElementById('rutaJuris');
  if (!cont) return;
  const ps = estadoPasosJur();
  cont.innerHTML = `
    <div class="ruta-pasos" role="group" aria-label="Pasos del concentrado jurisdiccional">
      ${PASOS_JUR.map((p, i) => {
        const e = ps[i];
        const cls = e.hecho ? 'hecho' : (e.alerta ? 'alerta' : (estado.paso === p.n ? 'actual' : ''));
        return `<div class="ruta-paso ${cls}" data-jpaso="${p.n}" role="button" tabindex="0" ${estado.paso === p.n ? 'aria-current="step"' : ''} title="Ir al paso ${p.n}">
          <span class="ruta-num">${e.hecho ? '<span class="material-symbols-rounded">check</span>' : (e.alerta ? '<span class="material-symbols-rounded">priority_high</span>' : p.n)}</span>
          <span class="ruta-txt"><b>${p.t}</b><small>${escJ(e.texto)}</small></span>
        </div>`;
      }).join('')}
    </div>
    <button type="button" class="ayuda-btn ruta-ayuda" data-ayuda="jur" title="Cómo funciona el concentrado jurisdiccional" aria-label="Cómo funciona el concentrado jurisdiccional"><span class="material-symbols-rounded">help</span></button>`;
  PASOS_JUR.forEach((p, i) => {
    const el = document.getElementById('pildoraJ' + p.n);
    if (!el) return;
    el.textContent = ps[i].pill;
    el.className = 'hoja-pildora' + (ps[i].pillCls ? ' ' + ps[i].pillCls : '');
  });
  const actual = ps[estado.paso - 1];
  document.getElementById('dockJTitulo').textContent = `Paso ${estado.paso} de 4 · ${PASOS_JUR[estado.paso - 1].t}`;
  document.getElementById('dockJDetalle').textContent = actual.texto;
  const r = resumenJur();
  document.getElementById('dockJPunto').className = 'dock-punto' + (actual.hecho ? ' validado' : (r.cerradas ? ' enviado' : ''));
  document.getElementById('btnSiguiente').style.display = estado.paso < 4 ? 'inline-flex' : 'none';
  document.getElementById('btnGenerarInforme').style.display = (estado.paso === 4 && puedeEditar()) ? 'inline-flex' : 'none';
  ['btnExportarExcelJurisdiccional', 'btnVerPdfJurisdiccional'].forEach((id) => { const x = document.getElementById(id); if (x) x.style.display = estado.paso === 4 ? 'inline-flex' : 'none'; });
}

function activarPasoJur(n, sinScroll) {
  estado.paso = n;
  document.querySelectorAll('#dockJTabs .hoja-tab').forEach((t) => t.classList.toggle('activo', Number(t.dataset.jpaso) === n));
  document.querySelectorAll('.paso-panel').forEach((p) => { p.style.display = p.id === 'panelPaso' + n ? 'block' : 'none'; });
  pintarRutaJur();
  if (!sinScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTodoJur() {
  renderCierre();
  renderValidaciones(estado.validaciones);
  renderChipsBioJur();
  pintarConcentrado();
  renderInforme();
  pintarSigueJur();
  if (window.SIS06PParalelos) window.SIS06PParalelos.pintar();   // PARALELOS (paso 4; solo JURISDICCIONAL/ADMIN)
  if (window.ConciliacionBiologico) window.ConciliacionBiologico.pintar();   // Conciliación de biológico (paso 4)
  if (window.SIS06PCsvJurisdiccional) window.SIS06PCsvJurisdiccional.pintar();   // CSV jurisdiccional (paso 4; solo JURISDICCIONAL/ADMIN)
  pintarRutaJur();
}

// «Qué te toca»: las tres tareas del mes de Jurisdicción en orden, dichas sin dar nada por sabido.
function pintarSigueJur() {
  const caja = document.getElementById('jurSigue');
  if (!caja) return;
  if (!puedeEditar()) { caja.hidden = true; return; }
  const r = resumenJur();
  const { mes, anio } = seleccion();
  const nombres = (l) => l.map((x) => etiquetaMuniJ(x.municipio || x.muni)).join(' y ');

  const hosp = (estado.sisFilas || []).filter((f) => ES_HOSPITAL_JUR[f.municipio]);
  const porValidar = hosp.filter((f) => f.estado === 'ENVIADO');
  const sinEnviar = hosp.filter((f) => f.estado !== 'ENVIADO' && f.estado !== 'VALIDADO' && !(estado.sinEnvio && estado.sinEnvio.has(f.clues)));
  const hospListos = !porValidar.length && !sinEnviar.length;
  const faltan = r.grupos.filter((g) => !g.completo);
  const cerrados = r.munis > 0 && !faltan.length;
  const ultimo = (estado.informes || [])[0];
  const revisado = Boolean(ultimo && ultimo.estado === 'GENERADO');

  const btn = (attr, texto) => `<button type="button" class="qs-btn" ${attr}>${texto}</button>`;
  const t1 = {
    hecho: hospListos, toca: porValidar.length > 0,
    titulo: 'Validar el SINBA-SIS de los hospitales',
    detalle: porValidar.length ? `${nombres(porValidar)}: ya envió y espera que lo revises y lo valides.`
      : sinEnviar.length ? `Todavía no envía: ${nombres(sinEnviar)}. Cuando envíe, aquí aparece el botón para validar.`
      : hosp.length ? 'Hospitales validados.' : 'Este mes no hay envíos de hospitales por validar.',
    accion: porValidar.length ? '<a class="qs-btn" href="biovac.html">Revisar y validar</a>' : ''
  };
  const t2 = {
    hecho: cerrados, toca: false,
    titulo: 'Esperar a que cierren municipios y hospitales',
    detalle: cerrados ? `Los ${r.munis} ya cerraron su Movimiento.`
      : `Faltan: ${faltan.map((g) => etiquetaMuniJ(g.muni)).join(', ')}. Cada municipio cierra el suyo; tú no tienes que hacerlo.`,
    accion: ''
  };
  const t3Toca = !revisado && cerrados && !porValidar.length;
  const t3 = {
    hecho: revisado, toca: t3Toca,
    titulo: 'Registrar tu revisión del concentrado',
    detalle: revisado ? `Registrada por ${ultimo.generado_por || '—'}.`
      : ultimo ? 'Hubo cambios después de tu última revisión: regístrala otra vez.'
      : r.errores ? `Antes revisa ${plural(r.errores, 'error', 'errores')} del paso 2.`
      : cerrados ? 'Revisa el concentrado y deja constancia con «Registrar mi revisión».' : 'Se hace al final, cuando todos hayan cerrado.',
    accion: !t3Toca ? '' : r.errores ? btn('data-jir="2"', 'Ver los errores') : btn('data-jir="4"', 'Ir a registrar mi revisión')
  };
  const tareas = [t1, t2, t3];
  const titulo = t1.toca ? `Te toca validar ${nombres(porValidar)}`
    : t3.toca ? (r.errores ? 'Te toca revisar los errores del concentrado' : 'Te toca registrar tu revisión')
    : tareas.every((t) => t.hecho) ? `${nombreMesJ(mes)} ${anio} está terminado: no te falta nada`
    : 'Por ahora no te toca nada: estás esperando envíos o cierres';

  caja.hidden = false;
  caja.innerHTML = `
    <p class="qs-ceja">Qué te toca · ${nombreMesJ(mes)} ${anio}</p>
    <h3 id="jurSigueTitulo">${escJ(titulo)}</h3>
    <ol>${tareas.map((t, i) => `<li class="${t.hecho ? 'hecho' : (t.toca ? 'toca' : '')}" ${t.toca ? 'aria-current="step"' : ''}>
      <i aria-hidden="true">${t.hecho ? '✓' : i + 1}</i><div><b>${t.titulo}</b><small>${escJ(t.detalle)}</small></div>${t.accion}</li>`).join('')}</ol>
    <p>El Movimiento jurisdiccional no se valida ni se cierra: se suma solo con lo de cada municipio y hospital.</p>`;
}

// ------------------------------------------------------------------ paso 1
function renderCierre() {
  const { anio, mes } = seleccion();
  const r = resumenJur();
  const conUnidades = desdeArranquePorUnidad();
  const todos = r.munis > 0 && r.munisCerrados === r.munis;

  const cta = todos
    ? `<button type="button" class="btn-primario" data-jir="2"><span class="material-symbols-rounded">rule</span> Todos cerrados: ver lo que hay por revisar</button>`
    : `<span class="jur-espera"><span class="material-symbols-rounded">hourglass_top</span> El concentrado suma cada municipio en cuanto cierra; mientras tanto es provisional.</span>`;
  const pct = r.munis ? Math.round((r.munisCerrados / r.munis) * 100) : 0;
  document.getElementById('cierreResumen').innerHTML = `
    <div class="jur-avance">
      <div class="jur-avance-cab"><div><b>${nombreMesJ(mes)} ${anio}</b><small>${conUnidades
        ? 'Las unidades envían su SINBA-SIS y de ahí se arma solo el Movimiento de cada municipio; el municipal lo valida contigo en papel y lo cierra. Los hospitales cuentan aparte. Se suma por municipio, no por unidad.'
        : 'Antes del arranque por unidad, cada municipio y hospital cierra su propio Movimiento.'}</small></div><span class="jur-pct">${r.munisCerrados} de ${r.munis} cerrados</span></div>
      <div class="jur-barra"><i style="width:${pct}%"></i></div>
    </div>
    <div class="jur-acciones">${cta}</div>`;

  document.getElementById('estadoUnidades').innerHTML = r.grupos.map((g) => {
    const n = g.unidades.length;
    const pctM = n ? Math.round((g.cerradas / n) * 100) : 0;
    const esHosp = Boolean(ES_HOSPITAL_JUR[g.muni]);
    const porUnidad = g.unidades.some((u) => !String(u.clues || '').startsWith('JS1-'));
    const txt = porUnidad
      ? (g.completo
        ? (n === 1 ? 'La unidad cerró su Movimiento' : `Las ${n} unidades cerraron su Movimiento`)
        : (n === 1 ? 'La unidad aún no envía su SINBA-SIS' : `${g.cerradas - g.omitidas} de ${n} unidades ya enviaron su SINBA-SIS`))
      + (g.omitidas ? ` · ${g.omitidas} sin envío (se continúa)` : '')
      : (g.completo ? 'Movimiento cerrado' : `Movimiento ${String(TEXTO_MOV[g.est(g.unidades[0])]).toLowerCase()}`);
    // El SINBA-SIS lo capturan las unidades desde el primer mes (aunque el Movimiento de ese mes todavía se cierre
    // por municipio/hospital), así que su avance y el acceso para validar a los hospitales salen siempre,
    // por el municipio de cada concentrado y no por las unidades del Movimiento.
    let sis = '', accion = '';
    const filas = (estado.sisFilas || []).filter((f) => f.municipio === g.muni);
    if (filas.length) {
      const v = filas.filter((f) => f.estado === 'VALIDADO').length;
      const e = filas.filter((f) => f.estado === 'ENVIADO').length;
      const omit = filas.filter((f) => f.estado !== 'VALIDADO' && f.estado !== 'ENVIADO' && estado.sinEnvio && estado.sinEnvio.has(f.clues)).length;
      const sinEnviar = filas.length - v - e - omit;
      // "Por validar" resalta cuando hay algo que hacer; el número solo se dice una vez, aquí.
      sis = `SINBA-SIS (consulta): ${v} validados · ${e > 0 ? `<b class="jur-sis-pendiente">${e} por validar</b>` : '0 por validar'} · ${sinEnviar} sin enviar${omit ? ` · ${omit} sin envío (se continúa)` : ''}`;
      if (esHosp && e > 0 && puedeEditar()) accion = `<a class="btn-primario jur-btn-validar" href="biovac.html"><span class="material-symbols-rounded">fact_check</span> Revisar y validar el SINBA-SIS</a>`;
    }
    return `<div class="jur-muni ${g.completo ? 'completo' : ''}">
      <div class="jur-muni-cab">
        <span class="jur-muni-icono"><span class="material-symbols-rounded">${esHosp ? 'local_hospital' : 'location_city'}</span></span>
        <div class="jur-muni-tit"><b>${escJ(etiquetaMuniJ(g.muni))}</b><small>${escJ(txt)}</small></div>
        <span class="jur-estado ${g.completo ? 'ok' : ''}" title="${g.completo ? 'Cerrado: ya es definitivo' : 'Provisional: se suma lo que ya llegó y puede cambiar hasta que se cierre'}">${g.completo ? '<span class="material-symbols-rounded">check_circle</span> Cerrado' : 'Provisional'}</span>
      </div>
      <div class="jur-barra jur-barra-fina"><i style="width:${pctM}%"></i></div>
      ${sis ? `<p class="jur-sis">${sis}</p>` : ''}
      ${accion ? `<div class="jur-muni-accion">${accion}</div>` : ''}
      ${n > 1 || !g.completo ? `<details class="jur-detalle">
        <summary>Ver unidades (consulta)</summary>
        <table><tbody>${g.unidades.map((u) => {
          const mov = estado.movPorUnidad.get(u.id);
          const e = mov ? mov.estado : 'SIN_MOVIMIENTO';
          return `<tr><td>${escJ(u.nombre)}</td><td><span class="estado-badge estado-${e}">${TEXTO_MOV[e]}</span>${mov && mov.fue_corregido ? ' <span class="corregido"><span class="material-symbols-rounded">warning</span> corregido</span>' : ''}</td>
            <td>${mov ? `<button type="button" class="btn-icono" data-action="ver-pdf-unidad" data-unidad="${u.id}" data-anio="${anio}" data-mes="${mes}" title="Ver PDF de ${escJ(u.nombre)}"><span class="material-symbols-rounded">picture_as_pdf</span></button>` : ''}</td></tr>`;
        }).join('')}</tbody></table>
      </details>` : ''}
    </div>`;
  }).join('') || '<div class="jur-vacio">No hay unidades que cuenten para el concentrado de este mes.</div>';
}

// ------------------------------------------------------------------ paso 2
function renderValidaciones(validaciones) {
  const cont = document.getElementById('listaValidaciones');
  const lista = (validaciones || []).filter((v) => v.codigo !== 'MOVIMIENTO_NO_CERRADO');
  const sinCerrar = (validaciones || []).filter((v) => v.codigo === 'MOVIMIENTO_NO_CERRADO');
  const errores = lista.filter((v) => v.severidad === 'ERROR').length;

  let cabecera;
  if (!lista.length) {
    cabecera = '<p class="sin-validaciones"><span class="material-symbols-rounded">check_circle</span> Sin avisos: las cifras cuadran.</p>';
  } else if (errores) {
    const info = lista.length - errores;
    cabecera = `<p class="jur-val-resumen">Hay <b class="err">${plural(errores, 'error por atender', 'errores por atender')}</b>${info ? ` y ${plural(info, 'aviso informativo', 'avisos informativos')}` : ''}. Cada error dice qué pasa, quién lo resuelve y qué hacer.</p>`;
  } else {
    cabecera = `<p class="sin-validaciones"><span class="material-symbols-rounded">check_circle</span> No hay errores. Abajo ${lista.length === 1 ? 'hay 1 aviso informativo' : `hay ${lista.length} avisos informativos`}: son para tenerlos presentes, no hace falta corregir nada aquí.</p>`;
  }

  // Los avisos informativos (caducidades próximas, dictámenes, diferencias que el municipal ya sigue) van aparte
  // y en tono neutro: no son errores, así que no se muestran como algo que corregir.
  const soloInfo = lista.filter((v) => v.severidad !== 'ERROR');
  const infoHtml = soloInfo.length ? `<div class="aviso-prev-tit"><span class="material-symbols-rounded">info</span>Para tener presente (${soloInfo.length})</div>` + soloInfo.map((v) => {
    const info = INFO_VALIDACION[v.codigo] || { titulo: v.codigo, icono: 'info' };
    const e = explicarValidacion(v);
    const munis = municipiosDeNombres(v.unidad).map(etiquetaMuniJ);
    return `<details class="aviso-prev">
      <summary><span class="material-symbols-rounded">${info.icono}</span>
        <span class="aviso-prev-txt"><b>${escJ(sinSaltos(v.biologico))} · lote ${escJ(v.lote)}</b><small>${escJ(e.que)}</small></span>
        <span class="aviso-prev-mas">Ver detalle</span></summary>
      <div class="aviso-prev-cuerpo">
        <p><b>${escJ(info.titulo)}${munis.length ? ' · ' + escJ(munis.join(', ')) : ''}.</b> ${escJ(e.quien)}: ${escJ(e.hacer)}</p>
        <button type="button" class="btn-secundario btn-mini" data-action="ir-lote" data-biologico="${escJ(v.biologico)}" data-lote="${escJ(v.lote)}"><span class="material-symbols-rounded">manage_search</span> Ver el lote</button>
      </div></details>`;
  }).join('') : '';

  const tarjetas = lista.filter((v) => v.severidad === 'ERROR').map((v) => {
    const info = INFO_VALIDACION[v.codigo] || { titulo: v.codigo, icono: 'info' };
    const e = explicarValidacion(v);
    const munis = municipiosDeNombres(v.unidad).map(etiquetaMuniJ);
    return `<div class="validacion-grupo ${v.severidad}">
      <div class="validacion-cab">
        <span class="material-symbols-rounded">${info.icono}</span>
        <div>
          <b>${escJ(sinSaltos(v.biologico))} · lote ${escJ(v.lote)}</b>
          <small>${escJ(info.titulo)}${munis.length ? ' · ' + escJ(munis.join(', ')) : ''}</small>
        </div>
        <button type="button" class="btn-secundario btn-mini" data-action="ir-lote" data-biologico="${escJ(v.biologico)}" data-lote="${escJ(v.lote)}"><span class="material-symbols-rounded">manage_search</span> Ver el lote</button>
      </div>
      <dl class="jur-val-detalle">
        <div><dt>Qué pasa</dt><dd>${escJ(e.que)}</dd></div>
        <div><dt>Quién lo resuelve</dt><dd>${escJ(e.quien)}</dd></div>
        <div><dt>Qué hacer</dt><dd>${escJ(e.hacer)}</dd></div>
      </dl>
    </div>`;
  }).join('');

  // Las unidades que aún no cierran no son un error: solo dicen que el concentrado es provisional.
  let pendientes = '';
  if (sinCerrar.length) {
    const porMuni = new Map();
    sinCerrar.forEach((v) => {
      const u = (estado.unidadesCuentan || []).find((x) => x.nombre === v.unidad);
      const m = u ? u.municipio : '—';
      if (!porMuni.has(m)) porMuni.set(m, []);
      porMuni.get(m).push(v.unidad);
    });
    const resumen = [...porMuni.keys()].map((m) => etiquetaMuniJ(m)).join(' · ');
    pendientes = `<details class="jur-pendientes">
      <summary><span class="material-symbols-rounded">lock_open</span><b>${plural(sinCerrar.length, 'municipio u hospital sin cerrar', 'municipios u hospitales sin cerrar')}</b> <small>${escJ(resumen)}</small></summary>
      <p>Mientras no cierren, el concentrado es provisional: se completa solo en cuanto cierren. Es solo consulta; el municipal les da seguimiento.</p>
      ${[...porMuni.entries()].map(([m, l]) => `<div class="jur-pend-muni"><b>${escJ(etiquetaMuniJ(m))}</b><span>${l.map(escJ).join(' · ')}</span></div>`).join('')}
    </details>`;
  }
  cont.innerHTML = cabecera + tarjetas + infoHtml + pendientes;
}

// ------------------------------------------------------------------ paso 3
function alertasDeLotes() {
  const claves = new Set();
  estado.validaciones.filter((v) => v.codigo !== 'MOVIMIENTO_NO_CERRADO').forEach((v) => claves.add(`${sinSaltos(v.biologico)}|${v.lote}`));
  return claves;
}

function filasVisibles() {
  const alertas = alertasDeLotes();
  return estado.concentrado.filter((f) => {
    if (estado.filtroBio && f.biologico_id !== estado.filtroBio) return false;
    if (estado.soloAlertas) {
      const negativa = Number(f.existencia_final_frascos) < 0;
      const marcada = alertas.has(`${sinSaltos(f.nombre_excel)}|${f.numero_lote}`);
      if (!(negativa || marcada || f.es_provisional)) return false;
    }
    return true;
  });
}

function renderChipsBioJur() {
  const bios = [];
  estado.concentrado.forEach((f) => { if (!bios.some((b) => b.id === f.biologico_id)) bios.push({ id: f.biologico_id, nombre: sinSaltos(f.nombre_excel), clave: f.clave }); });
  const cont = document.getElementById('chipsBio');
  if (estado.filtroBio && !bios.some((b) => b.id === estado.filtroBio)) estado.filtroBio = '';
  const cortos = (n) => n.replace(/^VACUNA\s+/i, '');
  cont.innerHTML = bios.length ? `<button type="button" class="jur-chip ${estado.filtroBio ? '' : 'activo'}" data-filtro-bio="" style="--c:#0f172a">Todos</button>`
    + bios.map((b) => `<button type="button" class="jur-chip ${estado.filtroBio === b.id ? 'activo' : ''}" data-filtro-bio="${b.id}" style="--c:${colorDeBiologico(b.clave)}" title="${escJ(b.nombre)}"><i></i>${escJ(cortos(b.nombre))}</button>`).join('')
    + `<button type="button" class="jur-chip jur-chip-alertas ${estado.soloAlertas ? 'activo' : ''}" data-solo-alertas="1"><span class="material-symbols-rounded">warning</span>Solo con avisos</button>` : '';
}

// Marca en cada lote del concentrado si Jurisdicción ya pidió una corrección a algún municipio (pendiente).
function pintarChipsCorreccion() {
  const porLote = new Map();
  (estado.correccionesPend || []).forEach((c) => {
    const k = `${c.lote_id}|${c.categoria}`;
    porLote.set(k, (porLote.get(k) || 0) + 1);
  });
  document.querySelectorAll('[data-corr-chip]').forEach((el) => {
    const n = porLote.get(el.dataset.corrChip) || 0;
    el.innerHTML = n ? `<span class="tag-corr-pedida" title="Pediste una corrección en ${n === 1 ? '1 municipio' : n + ' municipios'}: falta que ajusten sus unidades">Corrección pedida${n > 1 ? ' (' + n + ')' : ''}</span>` : '';
  });
}

function pintarConcentrado() {
  renderConcentrado(filasVisibles());
  pintarChipsCorreccion();
  const cont = document.getElementById('contenedorConcentrado');
  if (!filasVisibles().length && estado.concentrado.length) cont.innerHTML = '<p class="jur-vacio">Ningún lote con avisos en este filtro.</p>';
}

async function irALote(biologico, lote) {
  const nombre = sinSaltos(biologico);
  const fila = estado.concentrado.find((f) => sinSaltos(f.nombre_excel) === nombre && String(f.numero_lote) === String(lote));
  estado.soloAlertas = false;
  estado.filtroBio = fila ? fila.biologico_id : '';
  activarPasoJur(3, true);
  renderChipsBioJur();
  if (fila) {
    estado.drilldownAbierto = { loteId: fila.lote_id, categoria: fila.categoria };
    pintarConcentrado();
    await refrescarDrilldown();
    const el = document.getElementById('drilldownContenido');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else {
    pintarConcentrado();
  }
}

// ------------------------------------------------------------------ paso 4

function renderInforme() {
  const r = resumenJur();
  const { anio, mes } = seleccion();
  const cerrado = r.munis > 0 && r.munisCerrados === r.munis;
  const fila = (ok, aviso, titulo, detalle) => `<li class="${ok ? 'ok' : (aviso ? 'aviso' : 'pend')}"><span class="material-symbols-rounded">${ok ? 'check_circle' : (aviso ? 'warning' : 'error')}</span><div><b>${titulo}</b><small>${detalle}</small></div></li>`;
  document.getElementById('checkInforme').innerHTML =
    fila(cerrado, false, 'Todos los municipios y hospitales cerrados', `${r.munisCerrados} de ${r.munis}${cerrado ? '' : ' — el informe solo suma lo que ya cerró'}`)
    + fila(r.errores === 0, false, 'Sin errores por atender', r.errores ? plural(r.errores, 'error por atender', 'errores por atender') : 'Nada que corregir')
    + fila(true, false, 'Avisos informativos', r.advertencias ? `${plural(r.advertencias, 'aviso', 'avisos')}: solo para tenerlos presentes, no bloquean` : 'Ninguno')
    + ((estado.correccionesPend || []).length
      ? fila(false, true, 'Correcciones pedidas a municipios', `${plural(estado.correccionesPend.length, 'pendiente', 'pendientes')}: los municipios aún no ajustan sus unidades (la cifra del informe sigue siendo la de hoy)`)
      : '');
  document.getElementById('tituloInforme').textContent = `Informe de ${nombreMesJ(mes)} ${anio}`;

  const cont = document.getElementById('listaInformes');
  const informes = estado.informes || [];
  const filaRev = (i) => `
    <div class="informe-fila">
      <span class="estado-badge estado-${i.estado}">${i.estado === 'GENERADO' ? 'Al día' : 'Con cambios posteriores'}</span>
      Revisó <b>${escJ(i.generado_por || '—')}</b> · ${new Date(i.generado_en).toLocaleString('es-MX')}
    </div>`;
  // Lo más reciente a la vista; el historial se pliega para que no crezca la pantalla.
  const [ultimo, ...antes] = informes;
  cont.innerHTML = informes.length
    ? filaRev(ultimo) + (antes.length ? `<details class="jur-pendientes" style="margin-top:6px"><summary><b>Revisiones anteriores (${antes.length})</b></summary>${antes.map(filaRev).join('')}</details>` : '')
    : '';
}

async function generarInforme() {
  if (!puedeEditar()) return;
  const usuario = usuarioActual();
  if (!usuario) return;
  const { jurisdiccionId, anio, mes } = seleccion();
  const r = resumenJur();
  if (r.munis > 0 && r.munisCerrados < r.munis) {
    const seguir = await mostrarModal({
      titulo: 'Hay municipios sin cerrar',
      mensaje: `Faltan ${plural(r.munis - r.munisCerrados, 'municipio u hospital por cerrar', 'municipios u hospitales por cerrar')}. El registro de revisión anota lo que ya estaba cerrado hoy; lo que cierre después no entrará en él. ¿Registrarlo de todos modos?`,
      textoAceptar: 'Registrar de todos modos'
    });
    if (!seguir) return;
  }
  const { error } = await estado.db.rpc('biovac_generar_informe_jurisdiccional', {
    p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_usuario: usuario
  });
  if (error) { toast('No se pudo generar: ' + error.message, 'error'); return; }
  toast('Revisión registrada.', 'ok');
  await cargarConcentrado({ mantenerPaso: true });
  pintarRutaJur();
}

// ---------------------------------------------------------------------------
// Tabla de concentrado
// ---------------------------------------------------------------------------

const COLS_CONCENTRADO = 9;

function renderConcentrado(filas) {
  const cont = document.getElementById('contenedorConcentrado');
  let html = '';
  let paginaActual = null, bloqueActualId = null, biologicoActualId = null;
  let filasBiologicoActual = [];

  const cerrarBiologico = () => {
    if (biologicoActualId === null) return;
    html += renderTotalBiologico(filasBiologicoActual) + `</tbody></table></div>`;
  };

  for (const f of filas) {
    if (f.pagina !== paginaActual) {
      cerrarBiologico();
      if (bloqueActualId !== null) html += `</div>`;
      html += `<div class="pagina-titulo">${f.pagina}</div>`;
      paginaActual = f.pagina; bloqueActualId = null; biologicoActualId = null;
    }
    if (f.bloque_id !== bloqueActualId) {
      cerrarBiologico();
      if (bloqueActualId !== null) html += `</div>`;
      html += `<div class="bloque">`;
      bloqueActualId = f.bloque_id; biologicoActualId = null;
    }
    if (f.biologico_id !== biologicoActualId) {
      cerrarBiologico();
      const color = colorDeBiologico(f.clave);
      html += `<div class="bloque-titulo">
        <div class="bio-icon" style="background: rgba(${hexToRgb(color)}, .13); color: ${color};"><svg class="icono-frasco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path stroke-width="1.1" d="M9.2 3.2v-.6a.6.6 0 0 1 .6-.6h4.4a.6.6 0 0 1 .6.6v.6"/><path d="M7.8 3.2h8.4v3.2l-.6.7H8.4l-.6-.7z"/><path d="M9.4 7.1v1c0 1.3-2.6 1.5-2.6 3.5v7.5a2.4 2.4 0 0 0 2.4 2.4h5.6a2.4 2.4 0 0 0 2.4-2.4v-7.5c0-2-2.6-2.2-2.6-3.5v-1"/><g stroke-width="0.9"><path d="M7.6 12.3c1 .7 2.1.7 3.2 0s2.2-.7 3.2 0 1.6.5 2.4.2"/><path d="M6.8 14.2h10.4M6.8 19h10.4"/><path d="M9.6 16h4.8M9.6 17.6h3"/></g></svg></div>
        <h2>${f.nombre_excel.replace(/\n/g, ' ')}</h2>
      </div>
      <div class="tabla-wrap">
      <table class="concentrado">
        <colgroup><col class="col-lote"><col class="col-caducidad"><col class="col-dato"><col class="col-dato"><col class="col-dato"><col class="col-dato"><col class="col-final"><col class="col-unidades"><col class="col-accion"></colgroup>
        <thead><tr>
          <th>Lote</th><th>Caducidad</th>
          <th class="c-ant"><span class="th-con-icono"><span class="material-symbols-rounded">inventory_2</span>Existencia anterior</span></th>
          <th class="c-rec"><span class="th-con-icono"><span class="material-symbols-rounded">move_to_inbox</span>Recibido</span></th>
          <th class="c-apl"><span class="th-con-icono"><span class="material-symbols-rounded">vaccines</span>Aplicadas</span></th>
          <th class="c-des"><span class="th-con-icono"><span class="material-symbols-rounded">delete_sweep</span>Desechadas</span></th>
          <th class="c-fin"><span class="th-con-icono"><span class="material-symbols-rounded">calculate</span>Final</span></th><th>Cierre</th><th></th>
        </tr></thead><tbody>`;
      biologicoActualId = f.biologico_id;
      filasBiologicoActual = [];
    }
    filasBiologicoActual.push(f);
    html += renderFilaConcentrado(f);
  }
  cerrarBiologico();
  if (bloqueActualId !== null) html += `</div>`;
  cont.innerHTML = html || '<p>Sin movimientos capturados para este periodo.</p>';
}

// Total del biológico en toda la jurisdicción: suma todos sus lotes
// (NORMAL + A.R.F. + Canje) columna por columna -- no solo la existencia
// final -- igual que el renglón "Total" de la captura municipal y del
// Excel real.
function renderTotalBiologico(filas) {
  if (!filas.length) return '';
  const sumarCampo = (campo) => filas.reduce((acc, f) => acc + (Number(f[campo]) || 0), 0);
  const nombre = filas[0].nombre_excel.replace(/\n/g, ' ');
  const isSplit = filas[0].regla_especial === 'SPLIT_DOSE';
  const totalAplicadasA = sumarCampo('aplicadas_a');
  const totalAplicadasB = sumarCampo('aplicadas_b');
  const totalDesechadasA = sumarCampo('desechadas_a');
  const totalDesechadasB = sumarCampo('desechadas_b');
  const totalAplicadas = isSplit ? `${totalAplicadasA} / ${totalAplicadasB}` : totalAplicadasA;
  const totalDesechadas = isSplit ? `${totalDesechadasA} / ${totalDesechadasB}` : totalDesechadasA;
  const totalFinal = redondearFrascos(sumarCampo('existencia_final_frascos'));
  const algunProvisional = filas.some((f) => f.es_provisional);
  return `<tfoot><tr>
    <td colspan="2">Total ${nombre}${algunProvisional ? ' <span class="tag-provisional">Provisional</span>' : ''}</td>
    <td>${redondearFrascos(sumarCampo('existencia_anterior_frascos'))}</td>
    <td>${sumarCampo('recibido_frascos')}</td>
    <td>${totalAplicadas}</td>
    <td>${totalDesechadas}</td>
    <td><span class="valor-final">${totalFinal}</span></td>
    <td colspan="2"></td>
  </tr></tfoot>`;
}

function renderFilaConcentrado(f) {
  const negativa = Number(f.existencia_final_frascos) < 0;
  const incompleto = f.unidades_cerradas < f.unidades_reportando;
  const aplicadas = f.regla_especial === 'SPLIT_DOSE' ? `${f.aplicadas_a} / ${f.aplicadas_b}` : f.aplicadas_a;
  const desechadas = f.regla_especial === 'SPLIT_DOSE' ? `${f.desechadas_a} / ${f.desechadas_b}` : f.desechadas_a;
  const semaforo = semaforoCaducidad(f.caducidad);
  let html = `<tr class="${f.categoria === 'ARF' ? 'categoria-arf' : f.categoria === 'CANJE' ? 'categoria-canje' : ''}">
    <td>
      <div class="lote-texto">${escJ(f.numero_lote)}<span data-corr-chip="${f.lote_id}|${f.categoria}"></span></div>
      ${f.categoria !== 'NORMAL' ? `<span class="tag-${f.categoria.toLowerCase()}">${f.categoria}</span>` : ''}
      ${f.es_provisional ? `<span class="tag-provisional" title="Al menos una unidad de este municipio todavía no envía su SINBA-SIS — el número puede cambiar">Provisional</span>` : ''}
    </td>
    <td><div class="caducidad-chip ${semaforo}"><span class="semaforo"></span>${formatMmmAa(f.caducidad)}</div></td>
    <td class="c-ant">${redondearFrascos(f.existencia_anterior_frascos)}</td>
    <td class="c-rec">${f.recibido_frascos}</td>
    <td class="c-apl">${aplicadas}</td>
    <td class="c-des">${desechadas}</td>
    <td class="c-fin"><span class="valor-final ${negativa ? 'existencia-negativa' : ''}">${redondearFrascos(f.existencia_final_frascos)}</span></td>
    <td class="unidades-reportando ${incompleto ? 'incompleto' : ''}">${f.unidades_cerradas} de ${f.unidades_reportando} cerraron</td>
    <td><button class="btn-mini btn-secundario" data-action="drilldown" data-lote="${f.lote_id}" data-categoria="${f.categoria}"><span class="material-symbols-rounded">manage_search</span> Ver por municipio</button></td>
  </tr>`;
  if (estado.drilldownAbierto && estado.drilldownAbierto.loteId === f.lote_id && estado.drilldownAbierto.categoria === f.categoria) {
    html += `<tr><td colspan="${COLS_CONCENTRADO}" style="padding:0; border-bottom:1px solid #f1f5f9;"><div class="drilldown" id="drilldownContenido">Cargando…</div></td></tr>`;
  }
  return html;
}

async function toggleDrilldown(loteId, categoria) {
  if (estado.drilldownAbierto && estado.drilldownAbierto.loteId === loteId && estado.drilldownAbierto.categoria === categoria) {
    estado.drilldownAbierto = null;
    pintarConcentrado();
    return;
  }
  estado.drilldownAbierto = { loteId, categoria };
  pintarConcentrado();
  await refrescarDrilldown();
}

async function refrescarDrilldown() {
  if (!estado.drilldownAbierto) return;
  const { loteId, categoria } = estado.drilldownAbierto;
  const { jurisdiccionId, anio, mes } = seleccion();
  const { data, error } = await estado.db.rpc('biovac_detalle_lote_jurisdiccion', {
    p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_lote_id: loteId, p_categoria: categoria
  });
  const cont = document.getElementById('drilldownContenido');
  if (!cont) return;
  if (error) { cont.textContent = 'Error: ' + error.message; return; }
  const fila = estado.concentrado.find((f) => f.lote_id === loteId && f.categoria === categoria);
  // Solicitudes de corrección de Jurisdicción pendientes sobre el movimiento de un municipio (la consulta
  // también marca como resueltas las que ya coinciden con la suma de las unidades).
  estado.correccionesMuni = new Map();
  try {
    const { data: pend } = await estado.db.rpc('biovac_correcciones_municipio_estado', {
      p_jurisdiccion_id: jurisdiccionId, p_anio: anio, p_mes: mes, p_municipio: null
    });
    estado.correccionesPend = (pend || []).filter((c) => !c.coincide);
    estado.correccionesPend.forEach((c) => estado.correccionesMuni.set(`${c.municipio}|${c.lote_id}|${c.categoria}`, c));
  } catch (e) { /* sin la función en la base: se ve el concentrado de siempre */ }
  pintarChipsCorreccion();
  renderInforme();   // la lista de verificación del informe también avisa de las correcciones pendientes
  estado.ultimoDetalle = { data: data || [], fila, anio, mes };
  cont.innerHTML = renderDetalleLote(data || [], fila, anio, mes);
}

function repintarDrilldown() {
  const cont = document.getElementById('drilldownContenido');
  const u = estado.ultimoDetalle;
  if (cont && u) cont.innerHTML = renderDetalleLote(u.data, u.fila, u.anio, u.mes);
}

const CAMPOS_CORR_MUNI = ['recibido_frascos', 'aplicadas_a', 'aplicadas_b', 'desechadas_a', 'desechadas_b'];

function claveCorrMuni(m, fila) { return `${m}|${fila.lote_id}|${fila.categoria}`; }

// Fila "Corrección de Jurisdicción" (pendiente o en edición) que va debajo de la fila gris del municipio.
function renderFilaCorreccionMuni(m, fila, sumas, split, pend, editando) {
  const num = (v) => Number(v) || 0;
  if (editando) {
    const inp = (c) => `<input type="number" step="any" data-cm-campo="${c}" data-cm-actual="${num(sumas[c])}" value="${num(sumas[c])}">`;
    const ab = (a, b) => (split ? `${inp(a)} / ${inp(b)}` : inp(a));
    return `<tr class="fila-correccion" data-cm-fila="${escJ(m)}">
      <td><b>Corrección de Jurisdicción</b><small class="muni-sub">Escribe cómo debe quedar</small></td><td></td><td>—</td>
      <td>${inp('recibido_frascos')}</td><td>${ab('aplicadas_a', 'aplicadas_b')}</td><td>${ab('desechadas_a', 'desechadas_b')}</td><td>—</td><td></td>
      <td><button type="button" class="btn-mini btn-primario" data-action="enviar-correccion-muni" data-muni="${escJ(m)}"><span class="material-symbols-rounded">send</span> Pedir corrección</button>
          <button type="button" class="btn-mini btn-secundario" data-action="cancelar-edicion-muni"><span class="material-symbols-rounded">close</span></button></td>
    </tr>`;
  }
  const celda = (obj, act) => {
    if (obj == null) return '<span style="color:#9ca3af">—</span>';
    const d = num(obj) - num(act);
    return `<b>${num(obj)}</b><small class="dif ${d === 0 ? 'ok' : 'mal'}">${d === 0 ? '✓ listo' : d > 0 ? 'faltan ' + d : 'sobran ' + (-d)}</small>`;
  };
  const ab = (a, b) => (split ? `${celda(pend[`obj_${a}`], sumas[a])} / ${celda(pend[`obj_${b}`], sumas[b])}` : celda(pend[`obj_${a}`], sumas[a]));
  return `<tr class="fila-correccion">
    <td><b>Corrección de Jurisdicción</b><small class="muni-sub">Pendiente: el municipal ajusta su Movimiento</small></td>
    <td><span class="estado-badge estado-EN_CORRECCION">Pendiente</span></td><td>—</td>
    <td>${celda(pend.obj_recibido, sumas.recibido_frascos)}</td><td>${ab('aplicadas_a', 'aplicadas_b')}</td><td>${ab('desechadas_a', 'desechadas_b')}</td><td>—</td>
    <td class="motivo">${escJ(pend.motivo)}<br><small>${escJ(pend.creado_por)}</small></td>
    <td>${puedeEditar() ? `<button type="button" class="btn-mini btn-secundario" data-action="cancelar-correccion-muni" data-id="${pend.id}"><span class="material-symbols-rounded">undo</span> Cancelar</button>` : ''}</td>
  </tr>`;
}

async function pedirCorreccionMunicipio(m, btn) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const fila = estado.ultimoDetalle && estado.ultimoDetalle.fila;
  if (!fila) return;
  const tr = btn.closest('tr');
  const cambios = {};
  tr.querySelectorAll('[data-cm-campo]').forEach((i) => {
    const nuevo = Number(i.value) || 0;
    if (nuevo !== Number(i.dataset.cmActual)) cambios[i.dataset.cmCampo] = nuevo;
  });
  if (!Object.keys(cambios).length) { toast('Cambia al menos una cifra para pedir la corrección.', 'error'); return; }
  const motivo = await mostrarModal({
    titulo: 'Corrección al movimiento del municipio',
    mensaje: 'El municipio verá la corrección y ajustará los movimientos de sus unidades hasta que la suma coincida. Escribe el motivo.',
    pedirMotivo: true, placeholderMotivo: 'Ej. Lo aplicado no coincide con el paloteo validado', textoAceptar: 'Pedir corrección'
  });
  if (!motivo) return;
  const { jurisdiccionId, anio, mes } = seleccion();
  const { error } = await estado.db.from('biovac_correcciones_municipio').insert({
    jurisdiccion_id: jurisdiccionId, municipio: m, anio, mes, lote_id: fila.lote_id, categoria: fila.categoria,
    ...cambios, motivo, creado_por: usuario
  });
  if (error) {
    toast(error.code === '23505' ? 'Ya hay una corrección pendiente para este lote y municipio.' : 'No se pudo guardar: ' + error.message, 'error');
    return;
  }
  estado.corrigiendoMuni = null;
  toast('Corrección pedida. El municipio verá el aviso y ajustará sus unidades.', 'ok');
  await refrescarDrilldown();
}

async function cancelarCorreccionMunicipio(id) {
  const ok = await mostrarModal({ titulo: 'Cancelar la corrección', mensaje: 'La solicitud se retira y el municipio deja de verla. ¿Continuar?', textoAceptar: 'Cancelar solicitud' });
  if (!ok) return;
  const { error } = await estado.db.from('biovac_correcciones_municipio')
    .update({ estado: 'CANCELADA', resuelto_en: new Date().toISOString() }).eq('id', id);
  if (error) { toast('No se pudo cancelar: ' + error.message, 'error'); return; }
  toast('Corrección cancelada.', 'ok');
  await refrescarDrilldown();
}

function botonVerPdfUnidad(d, anio, mes) {
  return `<button class="btn-icono" data-action="ver-pdf-unidad" data-unidad="${d.unidad_id}" data-anio="${anio}" data-mes="${mes}" title="Ver PDF de ${escJ(d.unidad_nombre)}">
    <span class="material-symbols-rounded">picture_as_pdf</span></button>`;
}

// Detalle de un lote POR MUNICIPIO: cada municipio (u hospital) es la suma de las
// unidades que reportaron ese lote; las unidades quedan como consulta dentro de
// su municipio. Solo aparece quien de verdad reportó el lote.
function renderDetalleLote(data, filaLote, anio, mes) {
  const split = Boolean(filaLote && filaLote.regla_especial === 'SPLIT_DOSE');
  const reportaron = data.filter((d) => d.movimiento_id && d.renglon_id);
  const sinLote = data.filter((d) => !d.renglon_id).length;

  // Qué revisar en este lote, con la explicación de siempre.
  const alertas = filaLote ? alertasDeLote(filaLote) : [];
  const callout = alertas.length ? `<div class="jur-callout">${alertas.map((v) => {
    const e = explicarValidacion(v);
    return `<div class="jur-callout-item ${v.severidad}"><span class="material-symbols-rounded">${(INFO_VALIDACION[v.codigo] || {}).icono || 'info'}</span>
      <div><b>${escJ((INFO_VALIDACION[v.codigo] || {}).titulo || v.codigo)}</b><p>${escJ(e.que)}</p><p class="hacer"><b>${escJ(e.quien)}.</b> ${escJ(e.hacer)}</p></div></div>`;
  }).join('')}</div>` : '';

  const porMuni = new Map();
  reportaron.forEach((d) => {
    const u = estado.unidadPorId ? estado.unidadPorId.get(d.unidad_id) : null;
    const m = u ? u.municipio : '—';
    if (!porMuni.has(m)) porMuni.set(m, []);
    porMuni.get(m).push(d);
  });
  const orden = ORDEN_MUNICIPIOS_JUR.filter((m) => porMuni.has(m)).concat([...porMuni.keys()].filter((m) => !ORDEN_MUNICIPIOS_JUR.includes(m)));
  const num = (d, c) => Number(d[c]) || 0;
  const celdaAB = (a, b) => (split ? `${a} / ${b}` : String(a));

  const filas = orden.map((m) => {
    const ds = porMuni.get(m);
    // Desde octubre cada municipio trae UNA fila: su propio Movimiento (armado con sus unidades). Conserva la fila de municipio
    // para poder pedirle correcciones; los hospitales (cuenta propia) siguen como fila simple.
    const esMovMuni = ds.length === 1 && desdeArranquePorUnidad() && !ES_HOSPITAL_JUR[m];
    if (ds.length === 1 && !esMovMuni) return renderFilaDrilldown(ds[0], anio, mes, split, etiquetaMuniJ(m));
    const s = (c) => ds.reduce((a, d) => a + num(d, c), 0);
    const todasCerradas = ds.every((d) => d.movimiento_estado === 'CERRADO');
    const abierta = estado.munisAbiertas && estado.munisAbiertas.has(m);
    const claveCm = filaLote ? claveCorrMuni(m, filaLote) : null;
    const pendCm = claveCm && estado.correccionesMuni ? estado.correccionesMuni.get(claveCm) : null;
    const editandoCm = claveCm && estado.corrigiendoMuni === claveCm;
    const sumasCm = {};
    CAMPOS_CORR_MUNI.forEach((c) => { sumasCm[c] = s(c); });
    const filaCorr = (pendCm || editandoCm) ? renderFilaCorreccionMuni(m, filaLote, sumasCm, split, pendCm, editandoCm) : '';
    const botonCorregirMuni = (filaLote && puedeEditar() && !pendCm && !editandoCm)
      ? `<button type="button" class="btn-mini btn-secundario" data-action="corregir-muni" data-muni="${escJ(m)}" title="Pide al municipal que ajuste su Movimiento para que quede como tú indiques"><span class="material-symbols-rounded">edit_note</span> Corregir municipio</button>` : '';
    return `<tr class="muni-resumen${(pendCm || editandoCm) ? ' fila-gris' : ''}">
        <td><b>${escJ(etiquetaMuniJ(m))}</b><small class="muni-sub">${esMovMuni ? 'Movimiento del municipio' : plural(ds.length, 'unidad', 'unidades')}</small></td>
        <td><span class="estado-badge estado-${todasCerradas ? 'CERRADO' : 'BORRADOR'}">${todasCerradas ? 'Cerrado' : 'En captura'}</span></td>
        <td>${redondearFrascos(s('existencia_anterior_frascos'))}</td>
        <td>${s('recibido_frascos')}</td>
        <td>${celdaAB(s('aplicadas_a'), s('aplicadas_b'))}</td>
        <td>${celdaAB(s('desechadas_a'), s('desechadas_b'))}</td>
        <td class="existencia-final"><b>${redondearFrascos(s('existencia_final_frascos'))}</b></td>
        <td></td>
        <td><button type="button" class="btn-mini btn-secundario" data-action="toggle-unidades" data-muni="${escJ(m)}"><span class="material-symbols-rounded">${abierta ? 'expand_less' : 'expand_more'}</span> ${abierta ? 'Ocultar' : 'Ver'} ${esMovMuni ? 'detalle' : 'unidades'}</button> ${botonCorregirMuni}</td>
      </tr>
      ${filaCorr}
      ${ds.map((d) => renderFilaDrilldown(d, anio, mes, split, null, m, abierta)).join('')}`;
  }).join('');

  return `${callout}
    <p class="jur-drill-nota">Cada renglón es un municipio u hospital: el Movimiento del municipio (armado con lo que enviaron sus unidades) o la cuenta propia del hospital.</p>
    <table class="jur-drill"><thead><tr>
      <th>Municipio</th><th>Estado</th><th class="c-ant">Ant.</th><th class="c-rec">Recibido</th><th class="c-apl">${split ? 'Aplicadas (A / B)' : 'Aplicadas'}</th><th class="c-des">${split ? 'Desechadas (A / B)' : 'Desechadas'}</th><th class="c-fin">Final</th><th>Observaciones</th><th></th>
    </tr></thead><tbody>${filas || '<tr><td colspan="9" style="color:var(--muted)">Ninguna unidad reportó este lote este mes.</td></tr>'}</tbody></table>
    ${sinLote ? `<p class="jur-drill-nota">${plural(sinLote, 'unidad no reportó', 'unidades no reportaron')} este lote (es normal si nunca lo recibieron).</p>` : ''}`;
}

// Una fila del detalle. Con `etiqueta` (municipio con una sola unidad) se muestra el
// municipio; con `subDe` es una unidad dentro de un municipio con varias (oculta hasta abrirlo).
function renderFilaDrilldown(d, anio, mes, split, etiqueta, subDe, visible) {
  const enCorreccion = d.movimiento_estado === 'EN_CORRECCION';
  const cerrado = d.movimiento_estado === 'CERRADO';
  const campo = (campoNombre, valor) => enCorreccion
    ? `<input type="number" step="any" data-corr-renglon="${d.renglon_id}" data-corr-campo="${campoNombre}" data-corr-movimiento="${d.movimiento_id}" value="${valor || 0}">`
    : (valor || 0);
  const celdaAB = (cA, vA, cB, vB) => (split ? `${campo(cA, vA)} / ${campo(cB, vB)}` : campo(cA, vA));
  const nombre = etiqueta ? `<b>${escJ(etiqueta)}</b>` : (subDe ? `<span class="unidad-sub">${escJ(d.unidad_nombre)}</span>` : `<b>${escJ(d.unidad_nombre)}</b>`);
  return `<tr data-fila-renglon="${d.renglon_id}" ${subDe ? `data-sub="${escJ(subDe)}" style="display:${visible ? 'table-row' : 'none'};"` : ''} class="${subDe ? 'sub-fila' : ''}">
    <td>${nombre}</td>
    <td><span class="estado-badge estado-${d.movimiento_estado}">${String(d.movimiento_estado).replace('_', ' ')}</span></td>
    <td>${redondearFrascos(d.existencia_anterior_frascos)}</td>
    <td>${campo('recibido_frascos', d.recibido_frascos)}</td>
    <td>${celdaAB('aplicadas_a', d.aplicadas_a, 'aplicadas_b', d.aplicadas_b)}</td>
    <td>${celdaAB('desechadas_a', d.desechadas_a, 'desechadas_b', d.desechadas_b)}</td>
    <td class="existencia-final" data-drill-final="${d.renglon_id}">${redondearFrascos(d.existencia_final_frascos)}</td>
    <td>${enCorreccion ? `<input type="text" data-corr-renglon="${d.renglon_id}" data-corr-campo="observaciones" data-corr-movimiento="${d.movimiento_id}" value="${escJ(d.observaciones || '')}">` : escJ(d.observaciones || '')}</td>
    <td>
      ${botonVerPdfUnidad(d, anio, mes)}
      ${cerrado && puedeEditar() ? `<button class="btn-mini btn-secundario" data-action="abrir-correccion-mov" data-movimiento="${d.movimiento_id}" title="Uso excepcional: reabre este renglón para corregirlo, con motivo"><span class="material-symbols-rounded">edit</span> Corregir</button>` : ''}
      ${enCorreccion ? `<button class="btn-mini btn-primario" data-action="aplicar-correccion-mov" data-movimiento="${d.movimiento_id}"><span class="material-symbols-rounded">check_circle</span> Guardar</button>` : ''}
    </td>
  </tr>`;
}

async function abrirCorreccionMovimiento(movimientoId) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const motivo = await mostrarModal({
    titulo: 'Corrección jurisdiccional',
    mensaje: 'Vas a editar directamente el renglón de este municipio. Escribe el motivo; queda en su auditoría.',
    pedirMotivo: true, placeholderMotivo: 'Ej. Ajuste tras validar con la unidad', textoAceptar: 'Reabrir'
  });
  if (!motivo) return;
  const { data, error } = await estado.db.rpc('biovac_abrir_correccion', {
    p_movimiento_id: movimientoId, p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'JURISDICCIONAL'), p_motivo: motivo, p_tipo: 'CORRECCION_JURISDICCIONAL'
  });
  if (error) { toast('No se pudo abrir corrección: ' + error.message, 'error'); return; }
  estado.correccionesAbiertas[movimientoId] = data;
  toast('Renglón municipal reabierto. Edita y pulsa "Guardar".', 'ok');
  await refrescarDrilldown();
}

async function aplicarCorreccionMovimiento(movimientoId) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const ok = await mostrarModal({
    titulo: 'Guardar corrección',
    mensaje: 'Se recalculará este mes y se propagará en cascada a los meses siguientes del municipio.',
    textoAceptar: 'Guardar corrección'
  });
  if (!ok) return;
  const { data, error } = await estado.db.rpc('biovac_aplicar_correccion', {
    p_movimiento_id: movimientoId, p_usuario: usuario, p_cascade_batch_id: estado.correccionesAbiertas[movimientoId] || null
  });
  if (error) { toast('No se pudo aplicar: ' + error.message, 'error'); return; }
  delete estado.correccionesAbiertas[movimientoId];
  toast(`Corrección aplicada. Meses recalculados en el municipio: ${data}.`, 'ok');
  const drilldownPrevio = estado.drilldownAbierto;
  await cargarConcentrado();
  if (drilldownPrevio) {
    estado.drilldownAbierto = drilldownPrevio;
    pintarConcentrado();
    await refrescarDrilldown();
  }
}


// El batch normalmente ya se conoce en memoria (se guardó al reabrir la
// corrección en esta misma sesión) -- pero si la página se recargó con el
// mes todavía EN_CORRECCION (abierto antes, o por otra sesión), se recupera
// consultando la fila "marcador" de biovac_abrir_correccion para ese
// movimiento, así el motivo original sigue heredándose en cada campo.
async function obtenerBatchAbierto(movimientoId) {
  if (estado.correccionesAbiertas[movimientoId]) return estado.correccionesAbiertas[movimientoId];
  const { data } = await estado.db.from('biovac_correcciones')
    .select('cascade_batch_id').eq('movimiento_id', movimientoId).eq('tipo', 'CORRECCION_JURISDICCIONAL')
    .is('campo', null).order('creado_en', { ascending: false }).limit(1).maybeSingle();
  if (data?.cascade_batch_id) estado.correccionesAbiertas[movimientoId] = data.cascade_batch_id;
  return data?.cascade_batch_id || null;
}

// Cada campo editado en el drill-down queda auditado por separado (a
// diferencia de la captura municipal normal, que no necesita esto porque
// ahí el propio dueño del dato lo está tecleando) -- así la unidad afectada
// puede ver exactamente qué cambió cuando reconozca la alerta.
async function guardarCampoDrilldown(input) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const renglonId = input.dataset.corrRenglon;
  const campo = input.dataset.corrCampo;
  const movimientoId = input.dataset.corrMovimiento;
  const batchId = await obtenerBatchAbierto(movimientoId);
  const { data: final, error } = await estado.db.rpc('biovac_guardar_campo_correccion_jurisdiccional', {
    p_renglon_id: renglonId, p_campo: campo, p_valor: String(input.value ?? ''),
    p_usuario: usuario, p_rol: (estado.perfil ? estado.perfil.rol : 'JURISDICCIONAL'), p_cascade_batch_id: batchId
  });
  if (error) { toast('Error al guardar: ' + error.message, 'error'); return; }
  const celda = document.querySelector(`[data-drill-final="${renglonId}"]`);
  if (celda) celda.textContent = redondearFrascos(final);
}

// ---------------------------------------------------------------------------
// Exportación jurisdiccional (Excel/PDF) -- mismo motor de plantilla que la
// exportación municipal (biovac_export_excel.js), alimentado por el
// concentrado en vivo de los 4 municipios en vez de un solo movimiento.
// ---------------------------------------------------------------------------

async function exportarExcelJurisdiccional() {
  const btn = document.getElementById('btnExportarExcelJurisdiccional');
  const { jurisdiccionId, anio, mes } = seleccion();
  if (!jurisdiccionId) { toast('Selecciona jurisdicción, año y mes.', 'error'); return; }
  const jurisdiccion = estado.jurisdicciones.find((j) => j.id === jurisdiccionId);
  const usuario = usuarioActual();
  if (!usuario) return;
  const htmlOriginal = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="material-symbols-rounded">hourglass_top</span>';
  try {
    const resp = await fetch('./Formatos/biovac_plantilla.xlsx');
    const plantillaBuffer = await resp.arrayBuffer();
    const buffer = await BiovacExportExcel.exportarExcelJurisdiccional({
      db: estado.db, jurisdiccion, anio, mes, responsable: usuario, plantillaBuffer
    });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Movimiento_Biologico_Jurisdiccional_${anio}-${String(mes).padStart(2, '0')}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Excel jurisdiccional generado.', 'ok');
  } catch (e) {
    toast('No se pudo exportar: ' + e.message, 'error');
  } finally {
    btn.disabled = false; btn.innerHTML = htmlOriginal;
  }
}

function verPdfJurisdiccional() {
  const { jurisdiccionId, anio, mes } = seleccion();
  if (!jurisdiccionId) { toast('Selecciona jurisdicción, año y mes.', 'error'); return; }
  window.open(`biovac_print.html?jurisdiccion=${jurisdiccionId}&anio=${anio}&mes=${mes}`, '_blank');
}

// ---------------------------------------------------------------------------
// Arranque y delegación de eventos
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  initDb();
  await cargarSesionReal();
  if (estado.accesoDenegado) return;
  await cargarInicial();
  // Sin jurisdicciones que elegir ni usuario que teclear, esos campos solo estorban.
  const ocultarCampo = (id) => { const c = document.getElementById(id).closest('.campo'); if (c) c.style.display = 'none'; };
  if (estado.jurisdicciones.length <= 1) ocultarCampo('selJurisdiccion');
  if (estado.perfil) ocultarCampo('selUsuario');
  if (!puedeEditar()) {
    document.getElementById('btnGenerarInforme').style.display = 'none';
    const bc = document.getElementById('btnGenerarInformeCuerpo');
    if (bc) bc.style.display = 'none';
  }

  const recargar = () => cargarConcentrado({ mantenerPaso: true });
  document.getElementById('btnCargar').addEventListener('click', recargar);
  ['selJurisdiccion', 'selAnio', 'selMes'].forEach((id) => document.getElementById(id).addEventListener('change', recargar));
  document.getElementById('btnGenerarInforme').addEventListener('click', generarInforme);
  const btnInfCuerpo = document.getElementById('btnGenerarInformeCuerpo');
  if (btnInfCuerpo) btnInfCuerpo.addEventListener('click', generarInforme);
  document.getElementById('btnExportarExcelJurisdiccional').addEventListener('click', exportarExcelJurisdiccional);
  document.getElementById('btnVerPdfJurisdiccional').addEventListener('click', verPdfJurisdiccional);
  document.getElementById('btnSiguiente').addEventListener('click', () => activarPasoJur(Math.min(4, estado.paso + 1)));
  // Los botones que estaban dentro de las tarjetas viven en la píldora de abajo: se mueve el mismo botón (conserva su id y sus clics).
  // Exportar y PDF son círculos de solo ícono (mismo diseño que en el resto de la app); solo aparecen en el paso 4.
  (() => {
    const acc = document.querySelector('.dock-acciones');
    if (!acc) return;
    [['btnVerPdfJurisdiccional', 'PDF', true], ['btnExportarExcelJurisdiccional', 'Exportar Excel', true], ['btnCargar', 'Actualizar', true]].forEach(([id, tip, icono]) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.classList.add('dock-btn');
      if (icono) { b.classList.add('pd-disp'); b.setAttribute('aria-label', tip); b.setAttribute('data-pd-tip', tip); b.removeAttribute('title'); }
      acc.insertBefore(b, acc.firstChild);
    });
  })();
  if (window.DockGlass) window.DockGlass.instalar(document.getElementById('dockJTabs'));

  // Los pasos de arriba son botones: también responden a Enter y Espacio.
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const paso = ev.target.closest && ev.target.closest('.ruta-paso[data-jpaso]');
    if (paso) { ev.preventDefault(); activarPasoJur(Number(paso.dataset.jpaso)); }
  });
  document.addEventListener('click', (ev) => {
    const paso = ev.target.closest('[data-jpaso]');
    if (paso) { activarPasoJur(Number(paso.dataset.jpaso)); return; }
    const ir = ev.target.closest('[data-jir]');
    if (ir) { activarPasoJur(Number(ir.dataset.jir)); return; }
    const filtro = ev.target.closest('[data-filtro-bio]');
    if (filtro) { estado.filtroBio = filtro.dataset.filtroBio; estado.drilldownAbierto = null; renderChipsBioJur(); pintarConcentrado(); return; }
    if (ev.target.closest('[data-solo-alertas]')) { estado.soloAlertas = !estado.soloAlertas; estado.drilldownAbierto = null; renderChipsBioJur(); pintarConcentrado(); return; }
    const lote = ev.target.closest('[data-action="ir-lote"]');
    if (lote) { irALote(lote.dataset.biologico, lote.dataset.lote); return; }
    const pdf = ev.target.closest('[data-action="ver-pdf-unidad"]');
    if (pdf) window.open(`biovac_print.html?unidad=${pdf.dataset.unidad}&anio=${pdf.dataset.anio}&mes=${pdf.dataset.mes}`, '_blank');
  });

  const cont = document.getElementById('contenedorConcentrado');
  cont.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'drilldown') toggleDrilldown(btn.dataset.lote, btn.dataset.categoria);
    if (btn.dataset.action === 'toggle-unidades') {
      const m = btn.dataset.muni;
      const abrir = !estado.munisAbiertas.has(m);
      if (abrir) estado.munisAbiertas.add(m); else estado.munisAbiertas.delete(m);
      cont.querySelectorAll(`tr[data-sub="${CSS.escape(m)}"]`).forEach((tr) => { tr.style.display = abrir ? 'table-row' : 'none'; });
      btn.innerHTML = `<span class="material-symbols-rounded">${abrir ? 'expand_less' : 'expand_more'}</span> ${abrir ? 'Ocultar' : 'Ver'} unidades`;
    }
    if (btn.dataset.action === 'corregir-muni') {
      const f = estado.ultimoDetalle && estado.ultimoDetalle.fila;
      if (f) { estado.corrigiendoMuni = claveCorrMuni(btn.dataset.muni, f); repintarDrilldown(); }
    }
    if (btn.dataset.action === 'cancelar-edicion-muni') { estado.corrigiendoMuni = null; repintarDrilldown(); }
    if (btn.dataset.action === 'enviar-correccion-muni') pedirCorreccionMunicipio(btn.dataset.muni, btn);
    if (btn.dataset.action === 'cancelar-correccion-muni') cancelarCorreccionMunicipio(btn.dataset.id);
    if (btn.dataset.action === 'abrir-correccion-mov') abrirCorreccionMovimiento(btn.dataset.movimiento);
    if (btn.dataset.action === 'aplicar-correccion-mov') aplicarCorreccionMovimiento(btn.dataset.movimiento);
    if (btn.dataset.action === 'ver-pdf-unidad') window.open(`biovac_print.html?unidad=${btn.dataset.unidad}&anio=${btn.dataset.anio}&mes=${btn.dataset.mes}`, '_blank');
  });
  cont.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-corr-renglon][data-corr-campo]')) guardarCampoDrilldown(ev.target);
  });

  await cargarConcentrado();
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
