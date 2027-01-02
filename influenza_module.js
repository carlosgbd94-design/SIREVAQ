// --- SIREVAQ INFLUENZA META-LOGRO MODULE ---
const INFLUENZA_RUBROS = [
  { id: "r1", categoria: "Población blanca", grupo: "Primera dosis", edad: "6 a 11 meses" },
  { id: "r2", categoria: "Población blanca", grupo: "Primera dosis", edad: "12 a 23 meses" },
  { id: "r3", categoria: "Población blanca", grupo: "Primera dosis", edad: "24 a 35 meses" },
  { id: "r4", categoria: "Población blanca", grupo: "Primera dosis", edad: "36 a 47 meses" },
  { id: "r5", categoria: "Población blanca", grupo: "Primera dosis", edad: "48 a 59 meses" },
  { id: "r6", categoria: "Población blanca", grupo: "Segunda dosis", edad: "7 a 11 meses" },
  { id: "r7", categoria: "Población blanca", grupo: "Segunda dosis", edad: "12 a 23 meses" },
  { id: "r8", categoria: "Población blanca", grupo: "Segunda dosis", edad: "24 a 35 meses" },
  { id: "r9", categoria: "Población blanca", grupo: "Segunda dosis", edad: "36 a 47 meses" },
  { id: "r10", categoria: "Población blanca", grupo: "Segunda dosis", edad: "48 a 59 meses" },
  { id: "r11", categoria: "Población blanca", grupo: "Revacunación", edad: "18 a 23 meses" },
  { id: "r12", categoria: "Población blanca", grupo: "Revacunación", edad: "24 a 35 meses" },
  { id: "r13", categoria: "Población blanca", grupo: "Revacunación", edad: "36 a 47 meses" },
  { id: "r14", categoria: "Población blanca", grupo: "Revacunación", edad: "48 a 59 meses" },
  { id: "r15", categoria: "Población blanca", grupo: "Revacunación", edad: "60 años y más" },
  { id: "r16", categoria: "Población de riesgo de 5 a 59 años", grupo: "Grupos de riesgo", edad: "EMBARAZADAS" },
  { id: "r17", categoria: "Población de riesgo de 5 a 59 años", grupo: "Grupos de riesgo", edad: "PERSONAL DE SALUD EN UNIDADES MÉDICAS" },
  { id: "r18", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas que viven con VIH/SIDA", edad: "5 a 9 años" },
  { id: "r19", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas que viven con VIH/SIDA", edad: "10 a 19 años" },
  { id: "r20", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas que viven con VIH/SIDA", edad: "20 a 59 años" },
  { id: "r21", categoria: "Población de riesgo de 5 a 59 años", grupo: "Diabetes mellitus", edad: "5 a 9 años" },
  { id: "r22", categoria: "Población de riesgo de 5 a 59 años", grupo: "Diabetes mellitus", edad: "10 a 19 años" },
  { id: "r23", categoria: "Población de riesgo de 5 a 59 años", grupo: "Diabetes mellitus", edad: "20 a 59 años" },
  { id: "r24", categoria: "Población de riesgo de 5 a 59 años", grupo: "Obesidad mórbida", edad: "5 a 9 años" },
  { id: "r25", categoria: "Población de riesgo de 5 a 59 años", grupo: "Obesidad mórbida", edad: "10 a 19 años" },
  { id: "r26", categoria: "Población de riesgo de 5 a 59 años", grupo: "Obesidad mórbida", edad: "20 a 59 años" },
  { id: "r27", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cardiopatías agudas o crónicas", edad: "5 a 9 años" },
  { id: "r28", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cardiopatías agudas o crónicas", edad: "10 a 19 años" },
  { id: "r29", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cardiopatías agudas o crónicas", edad: "20 a 59 años" },
  { id: "r30", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con enfermedad pulmonar crónica, incluye EPOC y asma", edad: "5 a 9 años" },
  { id: "r31", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con enfermedad pulmonar crónica, incluye EPOC y asma", edad: "10 a 19 años" },
  { id: "r32", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con enfermedad pulmonar crónica, incluye EPOC y asma", edad: "20 a 59 años" },
  { id: "r33", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cáncer", edad: "5 a 9 años" },
  { id: "r34", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cáncer", edad: "10 a 19 años" },
  { id: "r35", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con cáncer", edad: "20 a 59 años" },
  { id: "r36", categoria: "Población de riesgo de 5 a 59 años", grupo: "Enfermedades cardiacas o pulmonares congénitas, u otros padecimientos crónicos que requieran consumo prolongado de salicilatos", edad: "5 a 9 años" },
  { id: "r37", categoria: "Población de riesgo de 5 a 59 años", grupo: "Enfermedades cardiacas o pulmonares congénitas, u otros padecimientos crónicos que requieran consumo prolongado de salicilatos", edad: "10 a 19 años" },
  { id: "r38", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con insuficiencia renal", edad: "5 a 9 años" },
  { id: "r39", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con insuficiencia renal", edad: "10 a 19 años" },
  { id: "r40", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con insuficiencia renal", edad: "20 a 59 años" },
  { id: "r41", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con inmunosupresión adquirida por enfermedad o tratamiento, excepto VIH /SIDA", edad: "5 a 9 años" },
  { id: "r42", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con inmunosupresión adquirida por enfermedad o tratamiento, excepto VIH /SIDA", edad: "10 a 19 años" },
  { id: "r43", categoria: "Población de riesgo de 5 a 59 años", grupo: "Personas con inmunosupresión adquirida por enfermedad o tratamiento, excepto VIH /SIDA", edad: "20 a 59 años" },
  { id: "r44", categoria: "Población de riesgo de 5 a 59 años", grupo: "Otros grupos", edad: "5 a 9 años" },
  { id: "r45", categoria: "Población de riesgo de 5 a 59 años", grupo: "Otros grupos", edad: "10 a 19 años" },
  { id: "r46", categoria: "Población de riesgo de 5 a 59 años", grupo: "Otros grupos", edad: "20 a 59 años" }
];

// Fuente única de verdad: mapeo rubro (r1..r46) -> variable SIS de Influenza.
// influenza_module.js carga primero (ver orden de <script defer> en index.html), así que
// param_calculator.js (BIO_SIS_MAPPING.INFLUENZA) y rda_calculator.js (DEFAULT_DICT_2026.INFLUENZA)
// derivan su lista de aquí (Object.values(window.INFLUENZA_SIS_MAPPING)) en vez de mantener
// cada uno su propia copia hardcodeada — si necesitas agregar/quitar una variable, cámbiala
// solo aquí.
window.INFLUENZA_SIS_MAPPING = {
  "r1": "BIE01", "r2": "BIE28", "r3": "BIE29", "r4": "BIE30", "r5": "BIE31",
  "r6": "BIE04", "r7": "BIE32", "r8": "BIE33", "r9": "BIE34", "r10": "BIE35",
  "r11": "BIE36", "r12": "BIE37", "r13": "BIE38", "r14": "BIE39", "r15": "BIE40",
  "r16": "BIO96", "r17": "BIO97",
  "r18": "BIE09", "r19": "BIE10", "r20": "BIE41",
  "r21": "BIE12", "r22": "BIE13", "r23": "BIE42",
  "r24": "BIE15", "r25": "BIE16", "r26": "BIE43",
  "r27": "BIE18", "r28": "BIE19", "r29": "BIE44",
  "r30": "BIE48", "r31": "BIE49", "r32": "BIE50",
  "r33": "BIE24", "r34": "BIE25", "r35": "BIE46",
  "r36": "BIE51", "r37": "BIE52", "r38": "BIE53",
  "r39": "BIE54", "r40": "BIE55",
  "r41": "BIE56", "r42": "BIE57", "r43": "BIE58",
  "r44": "BIE59", "r45": "BIE60", "r46": "BIE61"
};

// ISO Week Helper
function getISOWeek(date) {
  const tempDate = new Date(date.valueOf());
  tempDate.setHours(0, 0, 0, 0);
  tempDate.setDate(tempDate.getDate() + 4 - (tempDate.getDay() || 7));
  const yearStart = new Date(tempDate.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((tempDate - yearStart) / 86400000) + 1) / 7);
  return weekNo;
}

let _campaignConfig = { fecha_inicio: "2025-10-03", fecha_fin: "2026-04-25" };
let _allCampaigns = [];
let _activeCampaign = null;
let _selectedCampaign = null;

/**
 * Deriva el nombre de campaña (ej. "2025-2026") a partir de las fechas.
 * Si la campaña ya terminó, calcula la siguiente automáticamente.
 */
function deriveCampaignName(startStr, endStr) {
  const start = new Date(startStr + "T12:00:00");
  const end   = new Date(endStr   + "T12:00:00");
  const today = new Date();

  // Años iniciales de la campaña configurada
  let yr1 = start.getFullYear();
  let yr2 = end.getFullYear();

  // Si la campaña ya terminó, avanzar un año
  if (today > end) {
    yr1++;
    yr2++;
  }
  return `${yr1}-${yr2}`;
}

/** Puebla todos los selectores de campaña en el DOM */
function populateCampaignSelectors() {
  const infCampanas = _allCampaigns.filter(c => c.nombre && c.nombre.startsWith("Campaña Influenza"));
  // El panel «Temporada invernal» cubre influenza y COVID-19: ahí se muestra «Temporada invernal 2026-2027»
  // (el valor sigue siendo el nombre de la campaña, que es la llave de los datos).
  const etiquetaTemporada = (n) => String(n).replace(/^Campaña Influenza\s*/i, "Temporada invernal ");

  let html = "", htmlTemporada = "";
  if (infCampanas.length > 0) {
    html = infCampanas.map(c => `<option value="${c.nombre}">${c.nombre}</option>`).join("");
    htmlTemporada = infCampanas.map(c => `<option value="${c.nombre}">${etiquetaTemporada(c.nombre)}</option>`).join("");
  } else {
    const name = deriveCampaignName(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin);
    html = `<option value="Campaña Influenza ${name}">Campaña Influenza ${name}</option>`;
    htmlTemporada = `<option value="Campaña Influenza ${name}">Temporada invernal ${name}</option>`;
  }

  ["influenza_campana", "metaCampaignSelect"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = id === "metaCampaignSelect" ? htmlTemporada : html;
      if (_selectedCampaign) {
        el.value = _selectedCampaign.nombre;
      }
    }
  });

  // Actualizar badge/eyebrow si existe
  const badge = document.getElementById("influenzaCampaignBadge");
  if (badge) {
    badge.textContent = _selectedCampaign ? _selectedCampaign.nombre : `Campaña Influenza ${deriveCampaignName(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin)}`;
  }

}

async function selectCampaignByName(name) {
  const found = _allCampaigns.find(c => c.nombre === name);
  if (!found) return;

  _selectedCampaign = found;
  _campaignConfig.fecha_inicio = found.fecha_inicio;
  _campaignConfig.fecha_fin = found.fecha_fin;

  // Sincronizar el valor de ambos selectores si existen
  ["influenza_campana", "metaCampaignSelect"].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value !== name) {
      el.value = name;
    }
  });

  const badge = document.getElementById("influenzaCampaignBadge");
  if (badge) badge.textContent = found.nombre;

}

async function handleInfluenzaCampanaChange(e) {
  await selectCampaignByName(e.target.value);
  await loadInfluenzaUnitData();

  const weeks = generateCampaignWeeks();
  const weekSelect = document.getElementById("influenza_semana");
  if (weekSelect && weeks.length) {
    weekSelect.value = influenzaSemanaPredeterminada(weeks);
    updateInfluenzaWeekBtnLabel(weekSelect.value);
    updateInfluenzaSinMovimientoUI();
  }

  renderCaptureGrid();
  loadInfluenzaHistoryList();
}

async function handleMetaCampaignSelectChange(e) {
  await selectCampaignByName(e.target.value);
  await loadInfluenzaAdminData();
  await populateInfluenzaAdminFilters();
  renderActiveAdminSection();
}


async function loadCampaignConfig() {
  try {
    const { data, error } = await window.supabase
      .from("campanas")
      .select("*")
      .order("fecha_inicio", { ascending: false });

    if (error) throw error;

    _allCampaigns = data || [];
    const infCampanas = _allCampaigns.filter(c => c.nombre && c.nombre.startsWith("Campaña Influenza"));
    
    _activeCampaign = infCampanas.find(c => c.activo) || infCampanas[0] || null;

    if (_activeCampaign) {
      _campaignConfig.fecha_inicio = _activeCampaign.fecha_inicio;
      _campaignConfig.fecha_fin    = _activeCampaign.fecha_fin;
      if (!_selectedCampaign) {
        _selectedCampaign = _activeCampaign;
      }
    }
    
    if (_selectedCampaign) {
      _campaignConfig.fecha_inicio = _selectedCampaign.fecha_inicio;
      _campaignConfig.fecha_fin    = _selectedCampaign.fecha_fin;
    }
  } catch (err) {
    console.error("Error al cargar configuración de campaña:", err);
  }
  // Siempre sincronizar los selectores después de cargar
  populateCampaignSelectors();
}

// Generar semanas epidemiológicas de Influenza.
// Los reportes son semanales y SIEMPRE caen en viernes (el avance/medallas de main.js cuenta los viernes
// dentro de la temporada), así que la lista arranca en el primer viernes >= inicio y termina en el último
// viernes <= fin, aunque las fechas de la temporada no sean viernes (ej. inicio jueves 1-oct).
// Siempre se usa la campaña seleccionada/activa; no se salta a otra temporada al terminar la actual.
function generateCampaignWeeks() {
  const weeks = [];
  const startStr = _campaignConfig.fecha_inicio || "2025-10-03";
  const endStr   = _campaignConfig.fecha_fin    || "2026-04-25";
  const d = new Date(startStr + "T12:00:00");
  const end = new Date(endStr + "T12:00:00");
  while (d.getDay() !== 5) d.setDate(d.getDate() + 1);

  while (d <= end) {
    const ymd = d.toISOString().split('T')[0];
    const weekNum = getISOWeek(d);
    weeks.push({ semana: weekNum, fecha: ymd, label: `Semana ${weekNum} (${influenzaRangoTexto(ymd, startStr, endStr)})` });
    d.setDate(d.getDate() + 7);
  }

  // Cortes de fin de mes entre semana (ver InfluenzaReglas.cortes): reporte extra fechado el último día del mes.
  const cortes = window.InfluenzaReglas ? window.InfluenzaReglas.cortes(startStr, endStr) : [];
  cortes.forEach(ymd => {
    const weekNum = getISOWeek(new Date(ymd + "T12:00:00"));
    weeks.push({ semana: weekNum, fecha: ymd, corte: true, label: `Semana ${weekNum} (corte de mes: ${influenzaRangoTexto(ymd, startStr, endStr)})` });
  });
  weeks.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return weeks;
}

/** "2026-2027": temporada de la campaña seleccionada, para títulos y nombres de archivo de los reportes. */
function campaignSeasonLabel() {
  const nombre = _selectedCampaign?.nombre || document.getElementById("influenza_campana")?.value || "";
  const m = String(nombre).match(/(\d{4}-\d{4})/);
  return m ? m[1] : deriveCampaignName(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin);
}

/** Unidad con las dos vacunas: si la semana tiene reporte de una sola, devuelve la que FALTA («COVID-19» o «Influenza»).
 *  Así el selector de semanas no dice «Capturado» cuando solo se reportó una vacuna. Devuelve "" si no aplica. */
function semanaVacunaFaltante(fecha) {
  if (typeof _covidPanelListo === "undefined" || !_covidPanelListo) return "";
  const inf = (_influenzaCapturasCache || []).some(r => r.fecha === fecha);
  const cov = (_covidCapturasCache || []).some(r => r.fecha === fecha);
  if (inf && !cov) return "COVID-19";
  if (cov && !inf) return "Influenza";
  return "";
}

// Helper para renderizar el Selector de Semanas Premium en el Dropdown
function renderInfluenzaWeekPicker() {
  const dropdown = document.getElementById("influenza_semana_dropdown");
  const hiddenInput = document.getElementById("influenza_semana");
  if (!dropdown || !hiddenInput) return;

  // Ajustar ancho del panel a 360px para dar más espacio a las etiquetas
  dropdown.style.setProperty("width", "360px", "important");

  const weeks = generateCampaignWeeks();
  // Semana en curso: la más reciente que ya abrió (el fin de semana sigue siendo de la semana que corre)
  const currentWeekFecha = influenzaSemanaPredeterminada(weeks);

  dropdown.innerHTML = "";

  const chip = (cls, icono, txt) => `<span class="inf-chip inf-chip--${cls}"><span class="material-symbols-rounded" aria-hidden="true">${icono}</span>${txt}</span>`;

  weeks.forEach(w => {
    const captureRecord = _influenzaCapturasCache.find(r => r.fecha === w.fecha);
    const isCaptured = !!captureRecord;
    const isSinMov = captureRecord && (captureRecord.sin_movimiento === true || captureRecord.sin_movimiento === 'SI');
    const isCurrent = w.fecha === currentWeekFecha;
    const isSelected = hiddenInput.value === w.fecha;
    const falta = semanaVacunaFaltante(w.fecha);

    let estado;
    if (falta) estado = chip("ambar", "error", `Falta ${falta}`);
    else if (isSinMov) estado = chip("azul", "pause_circle", "Sin movimiento");
    else if (isCaptured) estado = chip("verde", "check_circle", "Capturado");
    else if (influenzaVentanaError(w.fecha)) estado = chip("gris", "schedule", `Abre ${influenzaDiaCorto(influenzaSemanaAbre(w.fecha))}`);
    else estado = chip("ambar", "error", "Pendiente");

    const rr = window.InfluenzaReglas.rangoSemana(w.fecha, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin);
    const rangoTxt = window.InfluenzaReglas.textoRango(rr.desde, rr.hasta);
    const rango = rr.parte === "corte" ? `Corte de fin de mes · ${rangoTxt}`
      : (rr.parte === "resto" ? `${rangoTxt} · resto de la semana` : rangoTxt);

    const item = document.createElement("button");
    item.type = "button";
    item.className = "inf-sem-item" + (isSelected ? " is-selected" : "");
    if (isSelected) item.setAttribute("aria-current", "true");
    item.dataset.fecha = w.fecha;
    item.innerHTML = `
      <span class="inf-sem-item-txt">
        <span class="inf-sem-item-tit">Semana ${w.semana}${isCurrent ? '<span class="inf-sem-actual">En curso</span>' : ""}</span>
        <span class="inf-sem-item-sub">${rango}</span>
      </span>
      <span class="inf-sem-item-est">${estado}${isSelected ? '<span class="material-symbols-rounded inf-sem-check" aria-hidden="true">check</span>' : ""}</span>`;

    item.onclick = (e) => {
      e.stopPropagation();
      hiddenInput.value = w.fecha;
      hiddenInput.dispatchEvent(new Event("change"));
      cerrarSelectorSemanaInfluenza(true);
    };

    dropdown.appendChild(item);
  });
}

/** Cierra la lista de semanas; con `devolverFoco` el foco vuelve al botón (teclado). */
function cerrarSelectorSemanaInfluenza(devolverFoco) {
  const dropdown = document.getElementById("influenza_semana_dropdown");
  const btn = document.getElementById("influenza_semana_btn");
  if (dropdown) { dropdown.classList.add("hidden"); dropdown.style.display = "none"; }
  if (btn) {
    btn.setAttribute("aria-expanded", "false");
    if (devolverFoco) btn.focus();
  }
}

// Helper para actualizar la etiqueta del botón selector
function updateInfluenzaWeekBtnLabel(fecha) {
  const labelSpan = document.getElementById("influenza_semana_label");
  if (!labelSpan) return;

  const weeks = generateCampaignWeeks();
  const selected = weeks.find(w => w.fecha === fecha);
  if (selected) {
    const captureRecord = _influenzaCapturasCache.find(r => r.fecha === fecha);
    const isCaptured = !!captureRecord;
    const isSinMov = captureRecord && (captureRecord.sin_movimiento === true || captureRecord.sin_movimiento === 'SI');
    
    const chip = (cls, icon, txt) => `<span class="${cls} border text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0" style="white-space:nowrap;"><span class="material-symbols-rounded" style="font-size:12px;">${icon}</span>${txt}</span>`;
    let statusBadge = "";
    const falta = semanaVacunaFaltante(fecha);
    if (falta) {
      statusBadge = chip("text-amber-700 bg-amber-50 border-amber-200", "error", `Falta ${falta}`);
    } else if (isSinMov) {
      statusBadge = chip("text-blue-700 bg-blue-50 border-blue-200", "pause_circle", "Sin Movimiento");
    } else if (isCaptured) {
      statusBadge = chip("text-emerald-700 bg-emerald-50 border-emerald-200", "check_circle", "Capturado");
    } else if (influenzaVentanaError(fecha)) {
      statusBadge = chip("text-slate-600 bg-slate-100 border-slate-300", "schedule", `Abre ${influenzaDiaCorto(influenzaSemanaAbre(fecha))}`);
    } else {
      statusBadge = chip("text-amber-700 bg-amber-50 border-amber-200", "error", "Pendiente");
    }
    labelSpan.innerHTML = `<span class="font-extrabold text-violet-700 shrink-0" style="white-space:nowrap;">Semana ${selected.semana}${selected.corte ? " · corte" : ""}</span> <span class="text-slate-400 font-bold shrink-0" style="white-space:nowrap;">· ${influenzaRangoTexto(selected.fecha)}</span> ${statusBadge}`;
  } else {
    labelSpan.innerHTML = `<span class="text-slate-400 font-bold">Seleccionar semana...</span>`;
  }
}

let SIN_MOVIMIENTO_INF = false;

// Modo edición: un reporte ya guardado de la semana se abre BLOQUEADO (no se cambia un dato por accidente) y las
// casillas solo se habilitan al presionar «Editar» del botón flotante. Se sale al guardar, al cancelar o al cambiar de semana.
let _capEdicion = null;   // { vac: "INFLUENZA"|"COVID", fecha }
let _sisEstadosUnidad = {};   // "AAAA-MM" -> estado del SIS de la unidad; enviado/validado congela sus reportes
function capVacunaActual() { return (typeof _capturaVacuna !== "undefined" && _capturaVacuna === "COVID") ? "COVID" : "INFLUENZA"; }
function capReporteGuardado(fecha, vac) {
  const lista = vac === "COVID" ? (typeof _covidCapturasCache !== "undefined" ? _covidCapturasCache : []) : _influenzaCapturasCache;
  return (lista || []).some(r => r.fecha === fecha);
}
function capEditando(fecha, vac) { return !!(_capEdicion && _capEdicion.fecha === fecha && _capEdicion.vac === vac); }
/** true = hay reporte guardado, la semana sigue abierta y todavía no se entró a «Editar». */
function capBloqueadaPorGuardado(fecha, vac) {
  vac = vac || capVacunaActual();
  fecha = fecha || document.getElementById("influenza_semana")?.value;
  return !!fecha && influenzaEstadoCaptura(fecha).abierta && capReporteGuardado(fecha, vac) && !capEditando(fecha, vac);
}
function capSincronizarNombre() {
  const inp = document.getElementById("nombreINFLUENZA");
  const fecha = document.getElementById("influenza_semana")?.value;
  if (!inp || !fecha) return;
  inp.disabled = !influenzaEstadoCaptura(fecha).abierta || capBloqueadaPorGuardado(fecha, capVacunaActual());
}
function capRepintar() {
  updateInfluenzaSinMovimientoUI();
  renderCaptureGrid();      // también repinta COVID-19
  capSincronizarNombre();
  if (typeof syncCommandHub === "function") syncCommandHub();
}
window.capturaModoEdicion = {
  guardado: () => { const f = document.getElementById("influenza_semana")?.value; return !!f && capReporteGuardado(f, capVacunaActual()); },
  editando: () => { const f = document.getElementById("influenza_semana")?.value; return capEditando(f, capVacunaActual()); },
  entrar() {
    const fecha = document.getElementById("influenza_semana")?.value;
    const vac = capVacunaActual();
    if (!fecha || !influenzaEstadoCaptura(fecha).abierta) return;
    _capEdicion = { vac, fecha };
    capRepintar();
    const cont = document.getElementById(vac === "COVID" ? "covidCapturaContainer" : "influenzaCaptureGroupsContainer");
    const primero = Array.from(cont?.querySelectorAll(".inf-input") || []).find(i => !i.disabled);
    if (primero) { primero.scrollIntoView({ behavior: "smooth", block: "center" }); primero.focus({ preventScroll: true }); }
    showToast("Modo edición activado: corrige y presiona Guardar para actualizar el reporte.", true, "info");
  },
  cancelar() {
    _capEdicion = null; _infSinMovReabierto = null; SIN_MOVIMIENTO_INF = false;
    const nom = document.getElementById("nombreINFLUENZA"); if (nom) delete nom.dataset.tocado;
    capRepintar();
    showToast("Edición cancelada: el reporte quedó como estaba.", true, "info");
  },
  terminar() { _capEdicion = null; },
  // «Eliminar» del command hub: solo con reporte guardado, fuera de edición y con el SIS del mes sin enviar
  puedeEliminar: () => {
    const f = document.getElementById("influenza_semana")?.value;
    const vac = capVacunaActual();
    return !!f && capReporteGuardado(f, vac) && !capEditando(f, vac) && !influenzaMesCongelado(f);
  },
  eliminar(btn) {
    const fecha = document.getElementById("influenza_semana")?.value;
    const vac = capVacunaActual();
    const lista = vac === "COVID" ? (typeof _covidCapturasCache !== "undefined" ? _covidCapturasCache : []) : _influenzaCapturasCache;
    const r = (lista || []).find(x => x.fecha === fecha);
    if (r) return eliminarReporteHistorial(itemHistorialDe(r, vac), btn);
  }
};
// Un reporte guardado «Sin movimiento» se puede reabrir mientras la semana siga abierta (la semana corre de lunes a
// domingo, así que puede haber dosis después de haberlo marcado): aquí se recuerda esa decisión por semana.
let _infSinMovReabierto = null;   // { fecha, vac, valor }
/** COVID-19 con «Sin movimiento» marcado: casillas en ceros y bloqueadas (igual que en Influenza); al desmarcar, se liberan. */
function covidAplicarSinMovimiento() {
  const cont = document.getElementById("covidCapturaContainer");
  const chk = document.getElementById("chkSinMovimientoINF");
  if (!cont || !chk) return;
  const fecha = document.getElementById("influenza_semana")?.value;
  const bloqueada = capBloqueadaPorGuardado(fecha, "COVID") || !influenzaEstadoCaptura(fecha).abierta;
  cont.querySelectorAll(".inf-input[data-m]").forEach((inp) => {
    if (chk.checked && !chk.disabled) {
      if (inp.disabled) return;   // ya bloqueada (calendario o semana cerrada): no se toca
      if (inp.value !== "") { inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); }
      inp.disabled = true; inp.dataset.sinMov = "1";
    } else if (inp.dataset.sinMov === "1") {
      delete inp.dataset.sinMov;
      if (!bloqueada) inp.disabled = false;
    }
  });
}

function updateInfluenzaSinMovimientoUI() {
  const chkINF = document.getElementById("chkSinMovimientoINF");
  const cardINF = document.getElementById("cardSinMovimientoINF");
  if (!chkINF || !cardINF) return;

  const selectedFecha = document.getElementById("influenza_semana").value;
  // El interruptor sigue a la vacuna que se está capturando: guardar Influenza con dosis no lo bloquea para COVID-19 (ni al revés).
  const vacSM = capVacunaActual();
  const listaSM = vacSM === "COVID" ? (typeof _covidCapturasCache !== "undefined" ? _covidCapturasCache : []) : _influenzaCapturasCache;
  const currentReport = (listaSM || []).find(r => r.fecha === selectedFecha);

  if (currentReport) {
    cardINF.style.display = "flex";
    const isSinMov = !!(currentReport.sin_movimiento === true || currentReport.sin_movimiento === 'SI'
      || (vacSM === "COVID" && window.CovidCaptura && window.CovidCaptura.totalDosis(currentReport.valores) === 0));
    const reabierto = _infSinMovReabierto && _infSinMovReabierto.fecha === selectedFecha && (_infSinMovReabierto.vac || "INFLUENZA") === vacSM ? _infSinMovReabierto.valor : null;
    chkINF.checked = reabierto == null ? isSinMov : reabierto;
    // Un reporte con dosis no se pone en ceros de un clic (eso borraría lo capturado): se corrigen las casillas.
    chkINF.disabled = !isSinMov;
    SIN_MOVIMIENTO_INF = chkINF.checked;
  } else {
    cardINF.style.display = "flex";
    chkINF.checked = SIN_MOVIMIENTO_INF;
    chkINF.disabled = false;
  }
  if (!influenzaEstadoCaptura(selectedFecha).abierta || capBloqueadaPorGuardado(selectedFecha, vacSM)) chkINF.disabled = true;
  if (vacSM === "COVID") covidAplicarSinMovimiento();

  // Update styles
  const iconBg = document.getElementById("iconSinMovimientoINFBg");
  const labelText = document.getElementById("labelSinMovimientoINF");

  const lblSm = document.getElementById("labelSinMovimientoINF");
  if (lblSm) cardINF.title = (typeof _covidPanelListo !== "undefined" && _covidPanelListo && vacSM !== "COVID") ? "Aplica a Influenza y COVID-19: al guardar, las dos quedan en ceros" : "";

  if (chkINF.checked) {
    cardINF.style.borderColor = "var(--md-sys-color-primary)";
    cardINF.style.background = "var(--md-sys-color-primary-container)";
    if (iconBg) {
      iconBg.style.background = "var(--md-sys-color-primary)";
      iconBg.style.color = "var(--md-sys-color-on-primary)";
    }
    if (labelText) labelText.style.color = "var(--md-sys-color-primary)";
  } else {
    cardINF.style.borderColor = "";
    cardINF.style.background = "";
    if (iconBg) {
      iconBg.style.background = "";
      iconBg.style.color = "";
    }
    if (labelText) labelText.style.color = "";
  }

  // «Sin movimiento» ya no congela los selectores: al cambiar de semana se reinicia (ver initInfluenzaCaptureFlow).
  const weekBtn = document.getElementById("influenza_semana_btn");
  const campSelect = document.getElementById("influenza_campana");
  [weekBtn, campSelect].forEach(el => {
    if (!el) return;
    el.disabled = false;
    el.style.opacity = "";
    el.style.pointerEvents = "";
  });
}

// Inicializar el flujo de captura en UNIDAD
let _influenzaMetasCache = {};
let _influenzaCapturasCache = [];
let _influenzaDistribucionCache = [];
let _adminInfluenzaTrendChart = null;
let _adminInfluenzaBreakdownChart = null;


async function initInfluenzaCaptureFlow() {
  if (USER.rol !== "UNIDAD") return;
  
  await loadCampaignConfig();
  
  const campanaSelect = document.getElementById("influenza_campana");
  if (campanaSelect) {
    campanaSelect.removeEventListener("change", handleInfluenzaCampanaChange);
    campanaSelect.addEventListener("change", handleInfluenzaCampanaChange);
  }
  
  // Enlazar pestañas de Unidad
  const unitTabs = ["subtabUnitCaptura", "subtabUnitResumen", "subtabUnitHistorico"];
  unitTabs.forEach(t => {
    const el = document.getElementById(t);
    if (el) {
      el.onclick = () => {
        unitTabs.forEach(x => {
          document.getElementById(x)?.classList.remove("active");
        });
        el.classList.add("active");

        document.getElementById("secUnitCaptura").style.setProperty("display", "none", "important");
        document.getElementById("secUnitResumen").style.setProperty("display", "none", "important");
        document.getElementById("secUnitHistorico").style.setProperty("display", "none", "important");

        const targetSec = t.replace("subtabUnit", "secUnit");
        document.getElementById(targetSec).style.setProperty("display", targetSec === "secUnitHistorico" ? "block" : "flex", "important");
        if (targetSec === "secUnitResumen") renderInfluenzaResumenUnidad();

        if (typeof syncTabGroupIndicator === 'function') {
          syncTabGroupIndicator('#influenzaUnitTabsContainer');
        }
        // Guardar solo tiene sentido en «Captura de Reporte»: en Resumen e Historial el botón se oculta
        if (typeof syncCommandHub === "function") syncCommandHub();
      };
    }
  });
  
  prepararMenuExportHistorial();

  // Activar pestaña por defecto (Captura de Reporte)
  document.getElementById("subtabUnitCaptura")?.click();
  
  // Los selectores de campaña son <select> nativos: solo hay que realinear el indicador de pestañas
  // cuando el panel ya es visible.
  setTimeout(() => {
    if (typeof syncTabGroupIndicator === 'function') {
      syncTabGroupIndicator('#influenzaUnitTabsContainer');
    }
  }, 100);

  const weeks = generateCampaignWeeks();
  const weekSelect = document.getElementById("influenza_semana");
  const weekBtn = document.getElementById("influenza_semana_btn");
  const weekDropdown = document.getElementById("influenza_semana_dropdown");

  if (weekSelect && weekBtn && weekDropdown) {
    weekSelect.value = influenzaSemanaPredeterminada(weeks);

    // Abrir/cerrar la lista; con teclado: flechas para recorrerla, Esc para cerrarla
    weekBtn.onclick = (e) => {
      e.stopPropagation();

      const isHidden = weekDropdown.classList.contains("hidden");
      if (isHidden) {
        renderInfluenzaWeekPicker();
        weekDropdown.classList.remove("hidden");
        weekDropdown.style.display = "flex";
        weekBtn.setAttribute("aria-expanded", "true");
        const enfocar = weekDropdown.querySelector('[aria-current="true"]') || weekDropdown.querySelector(".inf-sem-item");
        if (enfocar && e.detail === 0) enfocar.focus();   // detail 0 = se abrió con teclado
        if (enfocar && typeof enfocar.scrollIntoView === "function") enfocar.scrollIntoView({ block: "nearest" });
      } else {
        cerrarSelectorSemanaInfluenza(false);
      }
    };

    weekDropdown.addEventListener("keydown", (e) => {
      const items = [...weekDropdown.querySelectorAll(".inf-sem-item")];
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrarSelectorSemanaInfluenza(true); }
      else if (e.key === "ArrowDown") { e.preventDefault(); (items[i + 1] || items[0])?.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (items[i - 1] || items[items.length - 1])?.focus(); }
      else if (e.key === "Tab") cerrarSelectorSemanaInfluenza(false);
    });
    weekBtn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && weekDropdown.classList.contains("hidden")) { e.preventDefault(); weekBtn.click(); }
    });

    // Cerrar al dar click fuera (una sola vez, aunque el panel se reinicialice)
    if (!window._infSemanaClickFuera) {
      window._infSemanaClickFuera = true;
      document.addEventListener("click", (e) => {
        const btn = document.getElementById("influenza_semana_btn");
        const dd = document.getElementById("influenza_semana_dropdown");
        if (btn && dd && !btn.contains(e.target) && !dd.contains(e.target)) cerrarSelectorSemanaInfluenza(false);
      });
    }

    // Enlazar evento change
    // Cada semana arranca limpia: la marca «Sin movimiento» de otra semana no se arrastra.
    if (!weekSelect.dataset.enlazado) {
      weekSelect.dataset.enlazado = "1";
      weekSelect.addEventListener("change", (e) => {
        SIN_MOVIMIENTO_INF = false;
        _infSinMovReabierto = null;
        _capEdicion = null;
        const nomInp = document.getElementById("nombreINFLUENZA");
        if (nomInp) delete nomInp.dataset.tocado;
        updateInfluenzaWeekBtnLabel(e.target.value);
        updateInfluenzaSinMovimientoUI();
        renderCaptureGrid();
      });
    }
  }

  const chkINF = document.getElementById("chkSinMovimientoINF");
  if (chkINF) {
    chkINF.onchange = () => {
      _infSinMovReabierto = { fecha: document.getElementById("influenza_semana").value, vac: capVacunaActual(), valor: chkINF.checked };
      SIN_MOVIMIENTO_INF = chkINF.checked;
      updateInfluenzaSinMovimientoUI();
      renderCaptureGrid();
      if (capVacunaActual() === "COVID") covidAplicarSinMovimiento();
    };
  }

  const nombreInf = document.getElementById("nombreINFLUENZA");
  if (nombreInf && !nombreInf.dataset.pasos) {
    nombreInf.dataset.pasos = "1";
    nombreInf.addEventListener("input", () => { nombreInf.dataset.tocado = "1"; actualizarPasosInfluenza(); });
  }
  const gridInf = document.getElementById("influenzaCaptureGroupsContainer");
  if (gridInf && !gridInf.dataset.pasos) {
    gridInf.dataset.pasos = "1";
    gridInf.addEventListener("input", actualizarPasosInfluenza);
  }

  // Cargar datos iniciales
  await loadInfluenzaUnitData();
  if (weekSelect) {
    updateInfluenzaWeekBtnLabel(weekSelect.value);
    updateInfluenzaSinMovimientoUI();
  }
  renderCaptureGrid();
  loadInfluenzaHistoryList();
  // Nota: el guardado se maneja desde el globalCommandHub (syncCommandHub → saveInfluenzaReport)
}

async function loadInfluenzaUnitData() {
  try {
    // 1. Metas de la unidad
    const campana = document.getElementById("influenza_campana").value;
    const resMetas = await AppService.call("getinfluenza_metas", { anio_campana: campana });
    const unitMetaRec = resMetas.data.find(r => r.clues === USER.clues);
    _influenzaMetasCache = unitMetaRec ? unitMetaRec.metas : {};
    covidCargarMetaUnidad(campana);
    actualizarMenuExportMeta();

    // 2. Historial de capturas
    const resCapturas = await AppService.call("getinfluenza_capturas", { clues: USER.clues, anio_campana: campana });
    _influenzaCapturasCache = resCapturas.data || [];
    try {
      const resCovid = await AppService.call("getcovid_capturas", { clues: USER.clues, anio_campana: campana }, { silent: true });
      _covidCapturasCache = (resCovid && resCovid.data) || [];
    } catch (e) { _covidCapturasCache = []; }
    pintarSelectorMesReporte();
    try {
      const resSis = await AppService.call("getsis06p_capturas", { clues: USER.clues }, { silent: true });
      _sisEstadosUnidad = {};
      ((resSis && resSis.data) || []).forEach(c => { _sisEstadosUnidad[`${c.anio}-${String(c.mes).padStart(2, "0")}`] = String(c.estado || "").toUpperCase() === "BORRADOR" && c.envio_programado_para ? "PROGRAMADO" : String(c.estado || "").toUpperCase(); });
    } catch (e) { /* sin lectura del SIS: el servidor sigue impidiendo editar un mes enviado */ }
    renderCovidCaptura();

    // 3. Distribución de frascos
    const resFrascos = await AppService.call("getinfluenza_distribucion", { clues: USER.clues, anio_campana: campana });
    _influenzaDistribucionCache = resFrascos.data || [];

    // 📈 4. CONEXIÓN AUTOMÁTICA: Pronóstico de Desabasto
    // Existencia REAL: dosis repartidas a la unidad menos las que ella misma ha capturado cada semana.
    // (Antes se leían campos que no existen y se usaba un valor fijo de 45 dosis.)
    const balance = renderInfluenzaBalanceUnidad();
    renderInfluenzaResumenUnidad();
    const contPred = document.getElementById("influenzaStockPredictorContainer");
    if (window.StockPredictor && contPred) {
      if (!balance.recibidos) {
        contPred.innerHTML = "";   // sin reparto no hay existencia que pronosticar
      } else {
        const historyApplies = _influenzaCapturasCache.map(c => ({ fecha: c.fecha, dosis: frascoDosisDeCaptura(c) }));
        window.StockPredictor.renderPredictiveWidget("influenzaStockPredictorContainer", Math.max(0, balance.existencia), historyApplies, USER?.clues);
      }
    }
  } catch (err) {
    console.error("Error al cargar datos de Influenza:", err);
  }
}

// Regla de calendario (2ª dosis no en el 1er mes, 1ª dosis no en el último) para un rubro y una semana,
// con las fechas de la campaña seleccionada. null = se puede capturar.
function reglaDosisRubro(rb, fecha) {
  return window.InfluenzaReglas
    ? window.InfluenzaReglas.reglaDosis(rb.grupo, fecha, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin)
    : null;
}

// Aviso con las reglas que aplican a la semana elegida (o "" si ninguna).
function avisoReglasSemana(fecha) {
  const ejemplos = {};
  INFLUENZA_RUBROS.forEach(rb => {
    const r = reglaDosisRubro(rb, fecha);
    if (r) ejemplos[r.tipo] = r;
  });
  return Object.values(ejemplos).map(r => `<div class="inf-aviso"><span class="material-symbols-rounded" aria-hidden="true">event_busy</span><div><b>${r.tipo === "segunda" ? "2ª dosis" : "1ª dosis"} no disponible esta semana.</b> ${r.texto}</div></div>`).join("");
}

// Estado de la tabla pintada (acumulado previo por rubro) para recalcular sin volver a pintar.
let _infGrid = { acum: {}, fecha: "", cerrada: false };

/** Tono del avance: gris sin meta, verde >= 85 %, ámbar >= 50 %, rojo debajo; «over» si rebasa la meta. */
function infTonoAvance(meta, pct) {
  if (!meta) return "none";
  if (pct > 100) return "over";
  if (pct >= 85) return "good";
  if (pct >= 50) return "warn";
  return "bad";
}

/** Repinta una fila con lo que se va tecleando: avance, barra y la línea «X de Y» (o «Te pasas por N» si rebasa la meta). */
function actualizarFilaInfluenza(rubroId, v) {
  const meta = Number(_influenzaMetasCache[rubroId] || 0);
  const acum = _infGrid.acum[rubroId] || 0;
  const input = document.getElementById(`input_inf_${rubroId}`);
  const disp = document.getElementById(`disp_inf_${rubroId}`);
  const pctEl = document.getElementById(`pct_inf_${rubroId}`);
  const barEl = document.getElementById(`bar_inf_${rubroId}`);
  if (!input || !meta) return;

  const total = acum + v;
  const exceso = total - meta;
  const pct = Math.round((total / meta) * 100);
  const tono = infTonoAvance(meta, pct);

  if (exceso > 0) {
    input.setAttribute("aria-invalid", "true");
    input.title = `Con esta cifra superas la meta de este grupo por ${exceso}: confirma que es correcta`;
    input.classList.add("is-over");
    if (disp) { disp.className = "inf-disp is-over"; disp.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">warning</span>Te pasas por ${exceso}`; }
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("title");
    input.classList.remove("is-over");
    if (disp) { disp.className = "inf-disp" + (exceso === 0 ? " is-justo" : ""); disp.textContent = `${total} de ${meta}`; }
  }
  if (pctEl) { pctEl.textContent = `${pct}%`; pctEl.dataset.tono = tono; }
  if (barEl) {
    barEl.style.width = Math.min(pct, 100) + "%";
    barEl.setAttribute("aria-valuenow", String(Math.min(pct, 100)));
    barEl.dataset.tono = tono;
  }
}

/**
 * Contador de dosis del command hub: total de dosis tecleadas en la semana elegida.
 * Se llama en cada cambio de la tabla; el texto leído por lectores de pantalla se actualiza con retardo
 * para no anunciar cada tecla.
 */
let _hubDosisTimer = null;
function actualizarContadorDosisHub() {
  const box = document.getElementById("hubDosis");
  if (!box) return;
  if (typeof _capturaVacuna !== "undefined" && _capturaVacuna === "COVID" && window.CovidCapturaUI) {
    const t = window.CovidCapturaUI.totalActual();
    const pm = window.CovidCapturaUI.totalPorMarcaActual();
    const f = (n) => Number(n || 0).toLocaleString("es-MX");
    const el = document.getElementById("hubDosisSemana");
    if (el) el.textContent = f(t);
    const marcas = document.getElementById("hubDosisMarcas");
    if (marcas) {
      marcas.innerHTML = `<span class="hub-marca hub-marca--mod"><small>Moderna</small><b>${f(pm.MODERNA)}</b></span><span class="hub-marca hub-marca--pfz"><small>Pfizer</small><b>${f(pm.PFIZER)}</b></span>`;
      marcas.hidden = false;
    }
    box.hidden = false;
    clearTimeout(_hubDosisTimer);
    _hubDosisTimer = setTimeout(() => {
      const sr = document.getElementById("hubDosisSr");
      if (sr) sr.textContent = `${f(t)} ${t === 1 ? "dosis capturada" : "dosis capturadas"} esta semana: Moderna ${f(pm.MODERNA)}, Pfizer ${f(pm.PFIZER)}.`;
    }, 700);
    return;
  }
  const marcasInf = document.getElementById("hubDosisMarcas");
  if (marcasInf) marcasInf.hidden = true;
  const grid = document.getElementById("influenzaCaptureGroupsContainer");
  const sinMov = !!document.getElementById("chkSinMovimientoINF")?.checked;
  let semana = 0, previo = 0;
  INFLUENZA_RUBROS.forEach(rb => {
    previo += Number(_infGrid.acum[rb.id] || 0);
    const input = document.getElementById(`input_inf_${rb.id}`);
    const v = sinMov ? 0 : (parseInt(input?.value, 10) || 0);
    if (v > 0) semana += v;
  });
  const fmt = (n) => n.toLocaleString("es-MX");
  const campana = previo + semana;
  const elS = document.getElementById("hubDosisSemana");
  if (elS) elS.textContent = fmt(semana);
  // Visible solo mientras la tabla de captura está pintada
  box.hidden = !grid || !grid.querySelector(".inf-input, .inf-cap-tabla");
  clearTimeout(_hubDosisTimer);
  _hubDosisTimer = setTimeout(() => {
    const sr = document.getElementById("hubDosisSr");
    if (sr) sr.textContent = `${fmt(semana)} ${semana === 1 ? "dosis capturada" : "dosis capturadas"} esta semana.`;
  }, 700);
}
window.actualizarContadorDosisHub = actualizarContadorDosisHub;

/**
 * Panel «Control de tu meta» de la captura: suma lo tecleado de toda la tabla contra la meta y lo ya acumulado,
 * dice cuántas dosis le quedan a la unidad y señala los grupos que se pasarían (el guardado los rechaza).
 */
function actualizarControlMetaInfluenza() {
  actualizarContadorDosisHub();
  const box = document.getElementById("infControlMeta");
  if (!box) return;
  const sinMov = !!document.getElementById("chkSinMovimientoINF")?.checked;
  let meta = 0, acum = 0, semana = 0;
  const excedidos = [];
  INFLUENZA_RUBROS.forEach(rb => {
    const m = Number(_influenzaMetasCache[rb.id] || 0);
    const a = _infGrid.acum[rb.id] || 0;
    const input = document.getElementById(`input_inf_${rb.id}`);
    const v = sinMov ? 0 : (parseInt(input?.value, 10) || 0);
    if (m > 0) {
      meta += m; acum += a; semana += Math.max(0, v);
      if (a + v > m) excedidos.push({ rb, exceso: a + v - m });
    }
  });

  box.hidden = false;
  if (!meta) {
    box.innerHTML = `<div class="inf-ctl-msg is-info"><span class="material-symbols-rounded" aria-hidden="true">info</span><div><b>Tu unidad aún no tiene meta asignada.</b> Cuando tu municipio la registre podrás capturar y verás aquí tu avance.</div></div>`;
    return;
  }

  const avance = (acum + semana) * 100 / meta;
  const esperado = influenzaResumenCalcular().esperadoPct;
  const diff = avance - esperado;
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const lista = excedidos.slice(0, 4).map(e => `${escapeHtml(e.rb.grupo)} · ${escapeHtml(e.rb.edad)} (+${e.exceso})`).join("; ") + (excedidos.length > 4 ? `; y ${excedidos.length - 4} más` : "");

  let msg;
  if (excedidos.length) {
    msg = `<div class="inf-ctl-msg is-over" role="alert"><span class="material-symbols-rounded" aria-hidden="true">error</span><div><b>${excedidos.length === 1 ? "1 grupo rebasa" : excedidos.length + " grupos rebasan"} su meta:</b> ${lista}. Corrige la cifra: no se puede guardar un reporte que supere la meta.</div></div>`;
  } else if (_infGrid.cerrada) {
    msg = "";
  } else if (sinMov || semana === 0) {
    msg = "";   // lo informativo («sin movimiento», «anota las dosis») vive en la ayuda: aquí solo van avisos que piden atención
  } else {
    const ritmo = diff >= -5 ? "ritmo esperado" : `${f1(-diff)} puntos abajo del ritmo`;
    msg = `<div class="inf-ctl-msg is-ok"><span class="material-symbols-rounded" aria-hidden="true">check_circle</span><div><b>${f1(avance)}% de tu meta</b> · esperado a hoy ${f1(esperado)}% · ${ritmo}</div></div>`;
  }

  // Semanas anteriores sin reporte (el panel abre toda la semana, pero cada semana se reporta una sola vez)
  const hoy = influenzaHoy();
  const atrasadas = generateCampaignWeeks().filter(w => w.fecha < hoy && w.fecha !== _infGrid.fecha
    && !_influenzaCapturasCache.some(r => r.fecha === w.fecha) && !influenzaVentanaError(w.fecha)
    && !influenzaMesCongelado(w.fecha)); // mes ya enviado/cerrado: ya no se puede capturar, no se avisa
  const pend = atrasadas.length
    ? `<div class="inf-ctl-msg is-warn"><span class="material-symbols-rounded" aria-hidden="true">history</span><div>Tienes <b>${atrasadas.length === 1 ? "1 semana anterior" : atrasadas.length + " semanas anteriores"} sin reporte</b>. <button type="button" class="inf-ctl-link" data-fecha="${atrasadas[0].fecha}">Ir a la semana del ${influenzaRangoTexto(atrasadas[0].fecha)}</button></div></div>`
    : "";

  // Abasto: lo aplicado (con lo que se teclea) contra los frascos repartidos; solo si la unidad ya tiene reparto
  let abasto = "";
  const semanaTotal = sinMov ? 0 : INFLUENZA_RUBROS.reduce((t, rb) => t + Math.max(0, parseInt(document.getElementById(`input_inf_${rb.id}`)?.value, 10) || 0), 0);
  const ab2 = _infGrid.cerrada ? null : influenzaAbastoSemana(_infGrid.fecha, semanaTotal);
  if (ab2) {
    const nf = (n) => Math.round(n).toLocaleString("es-MX");
    if (ab2.exceso > 0) {
      const fr = `${nf(ab2.frascos)} ${ab2.frascos === 1 ? "frasco" : "frascos"}`;
      abasto = `<div class="inf-ctl-msg is-over" role="alert"><span class="material-symbols-rounded" aria-hidden="true">inventory_2</span><div class="inf-abasto">
        <b class="inf-abasto__t">Con esta captura aplicarías más dosis de las que ha recibido tu unidad</b>
        <p class="inf-abasto__p">A tu unidad le han registrado <b>${fr}</b> (${nf(ab2.rep)} dosis, a ${DOSIS_POR_FRASCO} dosis por frasco). Sumando lo que aplicaste en las otras semanas y lo que capturas ahora llegarías a <b>${nf(ab2.total)} dosis</b>: <b>${nf(ab2.exceso)} de más</b>.</p>
        <dl class="inf-abasto__cuenta"><div><dt>Recibidas</dt><dd>${nf(ab2.rep)}</dd></div><div><dt>Aplicadas en otras semanas</dt><dd>${nf(ab2.otras)}</dd></div><div><dt>Capturadas esta semana</dt><dd>${nf(ab2.nuevo)}</dd></div><div class="is-exceso"><dt>De más</dt><dd>${nf(ab2.exceso)}</dd></div></dl>
        <p class="inf-abasto__que"><b>Qué hacer:</b> primero revisa que las cifras de esta semana estén bien tecleadas. Si de verdad las aplicaste, pide a tu municipio o Jurisdicción que registre la entrega de frascos que te falta${ab2.sube ? ". Mientras no se registre, el reporte no se podrá guardar" : ". El reporte ya guardado se queda como está, pero no se pueden subir más dosis"}.</p></div></div>`;
    } else if (ab2.rep > 0 && ab2.total * 100 / ab2.rep >= 90) {
      abasto = `<div class="inf-ctl-msg is-warn"><span class="material-symbols-rounded" aria-hidden="true">inventory_2</span><div><b>Te quedan ${nf(ab2.quedan)} dosis</b> de las ${nf(ab2.rep)} repartidas (${nf(ab2.frascos)} frascos). Pide tu siguiente entrega a tiempo.</div></div>`;
    }
  }

  // Las cifras de la campaña (meta, aplicadas, avance vs esperado) viven en «Resumen de meta»; aquí solo van
  // los avisos que importan al capturar: si algo rebasa la meta, si se pasa de lo repartido y si falta alguna semana.
  box.innerHTML = msg + abasto + pend;
  box.hidden = !(msg || abasto || pend);

  box.querySelectorAll(".inf-ctl-link").forEach(btn => {
    btn.addEventListener("click", () => {
      const sel = document.getElementById("influenza_semana");
      sel.value = btn.dataset.fecha;
      sel.dispatchEvent(new Event("change"));
    });
  });
}

// --- Paso a CeNSIA (plataforma federal): relleno asistido, la persona revisa y pulsa GUARDAR ---

// Código de casilla de CeNSIA por rubro r1..r46 (mismo orden que INFLUENZA_RUBROS).
const CENSIA_CODIGOS = [
  "BIE01", "BIE28", "BIE29", "BIE30", "BIE31",
  "BIE04", "BIE32", "BIE33", "BIE34", "BIE35",
  "BIE36", "BIE37", "BIE38", "BIE39", "BIE40",
  "BIO96", "BIO97",
  "BIE09", "BIE10", "BIE41", "BIE12", "BIE13", "BIE42", "BIE15", "BIE16", "BIE43",
  "BIE18", "BIE19", "BIE44", "BIE48", "BIE49", "BIE50", "BIE24", "BIE25", "BIE46",
  "BIE51", "BIE52", "BIE53", "BIE54", "BIE55", "BIE56", "BIE57", "BIE58", "BIE59", "BIE60", "BIE61"
];
const CENSIA_URL = "https://siscensia.salud.gob.mx/influenza26/ssa/captura.php";
// Unidades que CeNSIA tiene dadas de alta con otro CLUES (el de SIREVAQ no aparece en su lista). Tlacote el Bajo.
const CENSIA_CLUES = { QTSSA013034: "QTSSA002020" };
const censiaClues = (clues) => CENSIA_CLUES[clues] || clues;
// Ficha del complemento en la Chrome Web Store (se llena al publicarlo); vacío = aún no disponible.
const CENSIA_EXT_URL = "https://chromewebstore.google.com/detail/noofpbkapekpjcfegnmcndjejmkpmbin";
// Chrome no deja que una página abra chrome:// con un enlace: se copia la dirección para pegarla en otra pestaña.
const CENSIA_VIDEO_URL = "assets/guia_censia/activar-complemento.mp4";
const censiaExtInstalada = () => document.documentElement.hasAttribute("data-sirevaq-censia-ext");
// Última versión publicada del complemento (debe coincidir con extension-censia/manifest.json; lo vigila una prueba).
const CENSIA_EXT_VERSION_ACTUAL = "1.1.6";
/** ¿La versión instalada es anterior a la última? Solo con versión legible («1.1.1»); si no se puede leer, no se avisa nada. */
function censiaExtDesactualizada() {
  const v = document.documentElement.getAttribute("data-sirevaq-censia-ext") || "";
  if (!/^\d+(\.\d+){0,2}$/.test(v)) return false;
  const a = v.split(".").map(Number), b = CENSIA_EXT_VERSION_ACTUAL.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  return false;
}
// El complemento avisa cuando se actualiza con esta página abierta: su parte vieja queda huérfana hasta recargar
window.addEventListener("message", (e) => {
  if (e.source !== window || !e.data || e.data.source !== "sirevaq-ext" || e.data.type !== "ext-updated") return;
  showToast("El complemento se actualizó. Recarga esta página (F5) para que siga funcionando.", true, "warn", { duration: 12000 });
});

/** Entrega el paquete al complemento y espera su confirmación. Si el complemento se actualizó con esta página ya abierta,
 *  su parte vieja queda huérfana y no responde: se avisa que hay que recargar en vez de abrir CeNSIA vacío sin explicación. */
function censiaEntregarPaquete(paquete) {
  let confirmado = false;
  const alResponder = (e) => {
    if (e.source === window && e.data && e.data.source === "sirevaq-ext" && e.data.type === "censia-payload-ok") confirmado = true;
  };
  window.addEventListener("message", alResponder);
  window.postMessage({ source: "sirevaq", type: "censia-payload", payload: paquete }, location.origin);
  setTimeout(() => {
    window.removeEventListener("message", alResponder);
    if (!confirmado) showToast("El complemento no respondió. Recarga esta página (F5) y vuelve a pulsar «Abrir CeNSIA y rellenar».", false, "warn");
  }, 1800);
}

/** Guía visual paso a paso (capturas en assets/guia_censia/): un cursor animado muestra dónde pulsar en cada captura.
 *  t = recuadro del botón [x, y, ancho, alto] en píxeles de la captura (w × h); sin t no hay cursor.
 *  La captura del paso 8 lleva encima la tarjeta real del complemento reproducida en HTML (tarjeta: [x, y] en la captura). */
const CENSIA_GUIA_PASOS = [
  { fase: "Para empezar", img: "01-temporada.webp", w: 995, h: 110, t: [483, 30, 232, 51],
    alt: "Pestañas de la captura de reportes con «Temporada invernal» resaltada",
    titulo: "Abre «Temporada invernal»",
    texto: "En Captura de reportes entra a la pestaña <b>Temporada invernal</b> y guarda tu reporte de la semana. Al guardarlo aparece la tarjeta «Siguiente paso: pasa tu reporte a CeNSIA»." },
  { fase: "Instalación · solo una vez", img: "02-instalar.webp", w: 759, h: 205, t: [31, 129, 168, 40],
    alt: "Tarjeta «Siguiente paso» con el botón Instalar complemento",
    titulo: "Pulsa «Instalar complemento»",
    texto: "Se abre la tienda de Chrome en otra pestaña. Esto se hace una sola vez." },
  { fase: "Instalación · solo una vez", img: "03-tienda.webp", w: 1120, h: 150, t: [921, 34, 168, 40],
    alt: "Ficha de la extensión en la Chrome Web Store con el botón Agregar a Chrome",
    titulo: "Pulsa «Agregar a Chrome»",
    texto: "En la pestaña de la tienda, pulsa el botón azul que está arriba a la derecha." },
  { fase: "Instalación · solo una vez", img: "04-confirmar.webp", w: 446, h: 216, t: [204, 159, 132, 38],
    alt: "Ventana de Chrome que pregunta si quieres instalar la extensión",
    titulo: "Confirma con «Añadir extensión»",
    texto: "Chrome pregunta si quieres instalarla. Pulsa <b>Añadir extensión</b> (en algunas versiones dice «Agregar extensión»)." },
  { fase: "Instalación · solo una vez", img: "02-instalar.webp", w: 759, h: 205, t: [208, 129, 112, 40],
    alt: "Tarjeta «Siguiente paso» con el botón Ya lo instalé",
    titulo: "Regresa y pulsa «Ya lo instalé»",
    texto: "Vuelve a la pestaña de SIREVAQ y pulsa <b>Ya lo instalé</b>. La página se recarga y reconoce el complemento. No tendrás que repetir estos pasos." },
  { fase: "Cada reporte", img: "05-abrir.webp", w: 759, h: 295, t: [17, 238, 176, 40],
    alt: "Tarjeta «Siguiente paso» con el complemento instalado y el botón Abrir CeNSIA y rellenar",
    titulo: "Pulsa «Abrir CeNSIA y rellenar»",
    texto: "CeNSIA se abre en otra pestaña y el complemento le entrega tus cifras." },
  { fase: "Cada reporte", img: "06-menu.webp", w: 1118, h: 143, t: [8, 33, 358, 92],
    alt: "Menú de vacunación de CeNSIA con la tarjeta Influenza y COVID-19, Campaña 2026–2027, y su enlace Captura",
    titulo: "Inicia sesión y pulsa «Captura»",
    texto: "CeNSIA te pide usuario, contraseña y una <b>verificación de dos pasos</b>. Al terminar llegas al <b>Menú de vacunación</b>: en la tarjeta <b>Influenza y COVID-19 · Campaña 2026–2027</b> pulsa <b>Captura</b>. Al abrirse la pantalla, las casillas se llenan solas." },
  { fase: "Cada reporte", img: "07-revisar.webp", w: 700, h: 260, tarjeta: [70, 8],
    alt: "Pantalla de captura de CeNSIA con el aviso de que SIREVAQ rellenó las casillas",
    titulo: "Verifica y revisa las dosis, y guarda",
    texto: "Las casillas aparecen llenas y sale este aviso. <b>Compara cada cifra con tu reporte</b> y confirma que todo esté bien; solo entonces pulsa <b>Guardar</b> en CeNSIA. SIREVAQ nunca guarda por ti." }
];

function censiaAbrirGuiaVisual(disparador) {
  if (document.getElementById("cgFondo")) return;
  const pasos = CENSIA_GUIA_PASOS;
  let i = censiaExtInstalada() ? 5 : 0; // con el complemento ya instalado se salta la instalación
  const marca = `<span class="cg-marca"><span class="marca-sq" role="img" aria-label="SIREVAQ"></span></span>`;
  const fondo = document.createElement("div");
  fondo.id = "cgFondo";
  fondo.className = "cg-fondo";
  fondo.innerHTML = `
    <div class="cg-modal" role="dialog" aria-modal="true" aria-labelledby="cgTit">
      <div class="cg-cab"><span class="cg-fase" id="cgFase"></span><span class="cg-cuenta" id="cgCuenta"></span><button type="button" class="cg-cerrar" id="cgCerrar">Cerrar</button></div>
      <div class="cg-escena" id="cgEscena"></div>
      <h3 class="cg-tit" id="cgTit"></h3>
      <p class="cg-txt" id="cgTxt" aria-live="polite"></p>
      <div class="cg-pie"><div class="cg-puntos" id="cgPuntos"></div><div class="cg-nav"><button type="button" class="cg-btn is-sec" id="cgAnt">Anterior</button><button type="button" class="cg-btn" id="cgSig">Siguiente</button></div></div>
    </div>`;
  const $ = (id) => fondo.querySelector("#" + id);
  const escena = $("cgEscena");
  let ro = null;

  const ajustar = () => {
    const cont = escena.firstElementChild;
    if (!cont) return;
    const p = pasos[i];
    const k = Math.min(1, (escena.clientWidth - 20) / p.w, (escena.clientHeight - 20) / p.h);
    if (!(k > 0)) return; // escena aún sin tamaño (oculta)
    cont.style.width = Math.round(p.w * k) + "px";
    cont.style.height = Math.round(p.h * k) + "px";
    cont.style.setProperty("--k", String(k));
  };
  const pintar = () => {
    const p = pasos[i];
    const pc = (v, tot) => (v / tot * 100).toFixed(2) + "%";
    const lim = (v) => Math.max(6, Math.min(94, v));
    let extra = "";
    if (p.t) {
      const [x, y, w, h] = p.t;
      const tx = (x + w * 0.62) / p.w * 100, ty = (y + h * 0.6) / p.h * 100;
      const sx = lim(tx - 22), sy = lim(ty + 45);
      extra = `<span class="cg-anillo" aria-hidden="true" style="left:${pc(x, p.w)};top:${pc(y, p.h)};width:${pc(w, p.w)};height:${pc(h, p.h)}"></span>
        <span class="cg-onda" aria-hidden="true" style="--x:${tx.toFixed(2)}%;--y:${ty.toFixed(2)}%"></span>
        <span class="cg-cursor" aria-hidden="true" style="--x:${tx.toFixed(2)}%;--y:${ty.toFixed(2)}%;--sx:${sx.toFixed(2)}%;--sy:${sy.toFixed(2)}%"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 9.5-6.6 1.3 3.9 7.2-2.9 1.6-3.9-7.2L5 19.5z" fill="#fff" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/></svg></span>`;
    }
    if (p.tarjeta) {
      extra = `<div class="cg-demo" aria-hidden="true" style="left:${pc(p.tarjeta[0], p.w)};top:${pc(p.tarjeta[1], p.h)}">
        <span class="cg-demo__i"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg></span>
        <div class="cg-demo__c"><p class="cg-demo__h">${marca} rellenó tu reporte</p>
          <p class="cg-demo__r">PEDRO ESCOBEDO · QTSSA001863<br>46 casillas · 687 dosis · 21/10/2026</p>
          <p class="cg-demo__p"><strong>Verifica y revisa las dosis:</strong> compara cada cifra con tu reporte y confirma que todo esté bien antes de pulsar <b>GUARDAR</b>. ${marca} nunca guarda por ti.</p></div>
        <span class="cg-demo__x">Cerrar</span></div>`;
    }
    escena.innerHTML = `<div class="cg-img"><img src="assets/guia_censia/${p.img}" width="${p.w}" height="${p.h}" alt="${p.alt}">${extra}</div>`;
    $("cgFase").textContent = p.fase;
    $("cgCuenta").textContent = `Paso ${i + 1} de ${pasos.length}`;
    $("cgTit").textContent = p.titulo;
    $("cgTxt").innerHTML = p.texto;
    $("cgAnt").disabled = i === 0;
    $("cgSig").textContent = i === pasos.length - 1 ? "Listo" : "Siguiente";
    $("cgPuntos").innerHTML = pasos.map((_, n) => `<button type="button" class="cg-punto" data-ir="${n}" aria-label="Ir al paso ${n + 1}"${n === i ? ' aria-current="step"' : ""}></button>`).join("");
    ajustar();
  };
  const cerrar = () => {
    if (ro) ro.disconnect();
    document.removeEventListener("keydown", teclas, true);
    fondo.remove();
    document.body.style.overflow = fondo._overflow || "";
    if (disparador && disparador.isConnected) disparador.focus();
  };
  const ir = (n) => { i = Math.max(0, Math.min(pasos.length - 1, n)); pintar(); };
  const teclas = (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); }
    else if (e.key === "ArrowRight") ir(i + 1);
    else if (e.key === "ArrowLeft") ir(i - 1);
    else if (e.key === "Tab") { // el foco no sale de la ventana
      const foc = [...fondo.querySelectorAll("button:not([disabled])")];
      if (!foc.length) return;
      const a = document.activeElement, pri = foc[0], ult = foc[foc.length - 1];
      if (e.shiftKey && (a === pri || !fondo.contains(a))) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && (a === ult || !fondo.contains(a))) { e.preventDefault(); pri.focus(); }
    }
  };
  fondo.addEventListener("click", (e) => {
    if (e.target === fondo) return cerrar();
    const dot = e.target.closest("[data-ir]");
    if (dot) { ir(Number(dot.dataset.ir)); dot.blur(); }
  });
  $("cgCerrar").addEventListener("click", cerrar);
  $("cgAnt").addEventListener("click", () => ir(i - 1));
  $("cgSig").addEventListener("click", () => (i === pasos.length - 1 ? cerrar() : ir(i + 1)));
  document.addEventListener("keydown", teclas, true);
  fondo._overflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  document.body.appendChild(fondo);
  pintar();
  if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(ajustar); ro.observe(escena); }
  $("cgSig").focus();
}

// La página no distingue un complemento apagado de uno que nunca se instaló (ninguno deja señal). Por eso se recuerda en
// este equipo si alguna vez respondió ("visto") o si ya se pulsó «Ya lo instalé» sin que apareciera ("intento"): solo
// entonces se habla de encenderlo. A quien no lo tiene se le muestra únicamente cómo instalarlo.
const CENSIA_MEMORIA = "sirevaq_censia_complemento";
function censiaMemoria() { try { return localStorage.getItem(CENSIA_MEMORIA) || ""; } catch (e) { return ""; } }
function censiaRecordar(v) {
  try { if (censiaMemoria() !== "visto") localStorage.setItem(CENSIA_MEMORIA, v); } catch (e) { /* sin almacenamiento */ }
}
if (censiaExtInstalada()) censiaRecordar("visto");

/** Guía para quien no conoce el complemento: cómo instalarlo (solo una vez) o, ya instalado, cómo se usa.
 *  Se comparte entre la tarjeta de Influenza y la de COVID-19. */
function censiaGuiaExtension() {
  const d = document.createElement("div");
  d.className = "inf-censia__guia";
  if (censiaExtInstalada()) {
    censiaRecordar("visto");
    d.innerHTML = `
      <p class="inf-censia__ok"><span class="material-symbols-rounded" aria-hidden="true">check_circle</span><span><b>Complemento instalado.</b> Así se usa:</span></p>
      ${censiaExtDesactualizada() ? `<p class="inf-censia__aviso" data-ext-vieja><span class="material-symbols-rounded" aria-hidden="true">info</span><span><b>Hay una versión nueva del complemento</b> (tienes la ${document.documentElement.getAttribute("data-sirevaq-censia-ext")}; la última es la ${CENSIA_EXT_VERSION_ACTUAL}). Chrome la instala sola en unas horas. Para adelantarla, escribe <b>chrome://extensions</b> en una pestaña nueva, activa «Modo de desarrollador» (arriba a la derecha) y pulsa <b>Actualizar</b>.</span></p>` : ""}
      <ol class="inf-censia__pasos inf-censia__pasos--grandes">
        <li>Pulsa <b>Abrir CeNSIA y rellenar</b>. CeNSIA se abre en otra pestaña.</li>
        <li>Inicia sesión en CeNSIA (usuario, contraseña y verificación de dos pasos) y, en el menú, pulsa <b>Captura</b> en la tarjeta <b>Influenza y COVID-19</b>.</li>
        <li>Las casillas aparecen llenas solas. Revisa las cifras y pulsa <b>Guardar</b> en CeNSIA.</li>
      </ol>
      <div class="inf-censia__acciones"><button type="button" class="inf-censia__btn is-sec" data-guia>Ver guía paso a paso</button></div>`;
    d.querySelector("[data-guia]").addEventListener("click", (e) => censiaAbrirGuiaVisual(e.currentTarget));
    return d;
  }
  if (!CENSIA_EXT_URL) return d;
  const memoria = censiaMemoria();
  const encender = !memoria ? "" : `
    <div class="inf-censia__aviso" data-ext-apagada><span class="material-symbols-rounded" aria-hidden="true">info</span><div>
      ${memoria === "visto"
        ? "<b>El complemento ya estaba en esta computadora, pero ahora no responde.</b> Chrome pudo apagarlo. Se enciende así:"
        : "<b>¿Sigue sin aparecer?</b> Si ya lo tenías instalado, con la dirección nueva (sirevaq.com) Chrome lo apagó. Se enciende una sola vez:"}
      <ol class="inf-censia__pasos inf-censia__pasos--grandes">
        <li>Pulsa <b>Copiar dirección</b>.</li>
        <li>Abre una pestaña nueva (<b>Ctrl + T</b>), pega (<b>Ctrl + V</b>) y pulsa <b>Enter</b>.</li>
        <li>Busca <b>SIREVAQ → CeNSIA</b> y enciende su interruptor.</li>
        <li>Regresa aquí y pulsa <b>Ya lo encendí</b>.</li>
      </ol>
      <div class="inf-censia__acciones">
        <button type="button" class="inf-censia__btn" data-copiar>Copiar dirección</button>
        <button type="button" class="inf-censia__btn is-sec" data-recargar>Ya lo encendí</button>
        <a class="inf-censia__btn is-sec" href="${CENSIA_VIDEO_URL}" target="_blank" rel="noopener">Ver video</a>
      </div>
      ${memoria === "visto" ? `<p class="inf-censia__nota">¿No está en esa lista? <a href="${CENSIA_EXT_URL}" target="_blank" rel="noopener" style="text-decoration:underline;font-weight:700">Instálalo otra vez</a>.</p>` : ""}
    </div></div>`;
  const instalar = memoria === "visto" ? "" : `
    <div class="inf-censia__instala">
      <p class="inf-censia__instala-tit"><span class="material-symbols-rounded" aria-hidden="true">extension</span><b>Primero instala el complemento (solo una vez, tarda 1 minuto)</b></p>
      <ol class="inf-censia__pasos inf-censia__pasos--grandes">
        <li>Pulsa el botón <b>Instalar complemento</b>. Se abre la tienda de Chrome en otra pestaña.</li>
        <li>En esa pestaña pulsa el botón azul <b>Agregar a Chrome</b> y, si Chrome pregunta, <b>Añadir extensión</b>.</li>
        <li>Regresa a esta pestaña y pulsa <b>Ya lo instalé</b>. Listo: no tendrás que hacerlo otra vez.</li>
      </ol>
      <div class="inf-censia__acciones">
        <a class="inf-censia__btn" href="${CENSIA_EXT_URL}" target="_blank" rel="noopener">Instalar complemento</a>
        <button type="button" class="inf-censia__btn is-sec" data-recargar>Ya lo instalé</button>
        <button type="button" class="inf-censia__btn is-sec" data-guia>Ver guía paso a paso</button>
      </div>
      <p class="inf-censia__nota">Solo funciona en Google Chrome de computadora, no en el celular.</p>
    </div>`;
  d.innerHTML = encender + instalar;
  d.querySelectorAll("[data-recargar]").forEach((b) => b.addEventListener("click", () => { censiaRecordar("intento"); location.reload(); }));
  d.querySelector("[data-copiar]")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("chrome://extensions");
      showToast("Dirección copiada. Abre una pestaña nueva (Ctrl + T), pega (Ctrl + V) y pulsa Enter.", true, "warn", { duration: 12000 });
    } catch (e) {
      showToast("No se pudo copiar. En una pestaña nueva escribe chrome://extensions y pulsa Enter.", false, "warn", { duration: 12000 });
    }
  });
  d.querySelector("[data-guia]")?.addEventListener("click", (e) => censiaAbrirGuiaVisual(e.currentTarget));
  return d;
}

/** Fecha de aplicación para CeNSIA: hoy, pero nunca fuera del mes que se reporta (si ya es otro mes, el último día de ese mes). */
function censiaFechaAplicacion(fechaSemana, hoy) {
  const [a, m] = String(fechaSemana).split("-").map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  const tope = `${a}-${String(m).padStart(2, "0")}-${String(ultimo).padStart(2, "0")}`;
  return hoy > tope ? tope : hoy;
}

/** Código del marcador: corre dentro de CeNSIA (self-contained). Rellena casillas; NO guarda.
 *  Lee los datos de la dirección (#sirevaq=) o, si el login los borró, del portapapeles («SIREVAQ1:…»). */
function censiaMarcadorFn() {
  var aviso = function (msg, ok) {
    var b = document.getElementById("sirevaqAviso");
    if (!b) { b = document.createElement("div"); b.id = "sirevaqAviso"; b.setAttribute("role", "status"); document.body.appendChild(b); }
    b.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;max-width:560px;padding:12px 18px;border-radius:14px;font:600 14px/1.4 system-ui,sans-serif;background:#fff;color:#0f172a;border:1px solid " + (ok ? "#cbd5e1" : "#fca5a5") + ";box-shadow:0 8px 24px rgba(15,23,42,.18)";
    b.textContent = msg;
  };
  if (!document.getElementById("BIE01")) { aviso("SIREVAQ: abre primero la pantalla «Captura» de Influenza y COVID-19 en CeNSIA y vuelve a pulsar el marcador.", false); return; }
  var decodificar = function (tx) {
    try {
      var d = JSON.parse(decodeURIComponent(escape(atob(String(tx).replace(/^SIREVAQ1:/, "").trim()))));
      return d && d.v ? d : null;
    } catch (e) { return null; }
  };
  var rellenar = function (d) {
    if (d.t && Date.now() - d.t > 12 * 3600 * 1000) { aviso("SIREVAQ: esos datos tienen más de 12 horas. Vuelve a pulsar «Abrir CeNSIA y rellenar» en SIREVAQ.", false); return; }
    var ev = function (el, t) { el.dispatchEvent(new Event(t, { bubbles: true })); };
    var notas = [];
    var sel = document.querySelector("[name=s_clues]");
    if (sel) { sel.value = d.clues; ev(sel, "change"); if (sel.value !== d.clues) notas.push("elige tu unidad (" + d.clues + ") en CeNSIA"); }
    var f = document.querySelector("input[type=date]");
    if (f) { f.value = d.fecha; ev(f, "input"); ev(f, "change"); }
    var n = 0, total = 0;
    Object.keys(d.valores).forEach(function (k) {
      var el = document.getElementById(k);
      if (!el || el.disabled) return;
      var v = Number(d.valores[k]) || 0;
      el.value = v; ev(el, "input"); ev(el, "change"); n++; total += v;
    });
    aviso("SIREVAQ rellenó " + n + " casillas · " + total + " dosis · fecha " + d.fecha.split("-").reverse().join("/") + ". "
      + (notas.length ? "Falta: " + notas.join("; ") + ". " : "") + "Revisa y pulsa GUARDAR tú mismo.", !notas.length);
  };
  var manual = function () {
    var t = window.prompt("Pega aquí el código que copió SIREVAQ (empieza con SIREVAQ1:)");
    var d = t && decodificar(t);
    if (d) rellenar(d); else aviso("SIREVAQ: no encontré datos válidos. Vuelve a pulsar «Abrir CeNSIA y rellenar» en SIREVAQ.", false);
  };
  var h = (location.hash || "").match(/sirevaq=([^&]+)/), d = null;
  if (h) { try { d = decodificar(decodeURIComponent(h[1])); } catch (e) { } }
  if (d) { rellenar(d); return; }
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(function (t) {
      var c = decodificar(t);
      if (c) rellenar(c); else manual();
    }, manual);
  } else manual();
}

/** Casillas de CeNSIA de TODO lo guardado en la semana (Influenza + COVID-19). CeNSIA tiene una sola pantalla de captura y el
 *  complemento lleva un solo paquete: si cada panel mandara solo lo suyo, el segundo pisaría al primero. */
function censiaValoresSemana(fechaSemana, reporteInf) {
  const valores = {};
  if (reporteInf) INFLUENZA_RUBROS.forEach((rb, i) => { valores[CENSIA_CODIGOS[i]] = Number(reporteInf.valores?.[rb.id] || 0); });
  const totalInf = Object.values(valores).reduce((a, b) => a + b, 0);
  let totalCov = 0;
  const cov = typeof _covidCapturasCache !== "undefined" ? _covidCapturasCache.find((r) => r.fecha === fechaSemana) : null;
  if (cov && window.CovidCaptura) {
    const pq = window.CovidCaptura.paqueteCensia(cov.valores);
    Object.keys(pq).forEach((k) => { valores[k] = pq[k]; totalCov += pq[k]; });
  }
  return { valores, totalInf, totalCov };
}

/** Tarjeta «Pasar a CeNSIA»: aparece cuando la semana ya está guardada en SIREVAQ. */
function renderPasoCensia(container, fechaSemana, reporte) {
  const hoy = influenzaHoy();
  const fecha = censiaFechaAplicacion(fechaSemana, hoy);
  const clave = `sirevaq_censia_${USER?.clues}_${fechaSemana}`;
  const { valores, totalInf, totalCov } = censiaValoresSemana(fechaSemana, reporte);
  const total = totalInf + totalCov;
  const armar = () => btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, t: Date.now(), clues: censiaClues(USER?.clues), fecha, valores }))));
  const enlace = `${CENSIA_URL}#sirevaq=${encodeURIComponent(armar())}`;
  // El paquete lleva Influenza + COVID-19: si cualquiera de los dos ya se abrió en CeNSIA, volver a abrirlo duplicaría casillas
  const claveCov = `sirevaq_censia_covid_${USER?.clues}_${fechaSemana}`;
  let previo = null;
  try { previo = localStorage.getItem(clave) || localStorage.getItem(claveCov); } catch (e) { /* sin almacenamiento */ }
  const fmtF = (s) => s.split("-").reverse().join("/");

  const box = document.createElement("section");
  box.className = "inf-censia";
  box.setAttribute("aria-label", "Pasar este reporte a CeNSIA");
  box.innerHTML = `
    <div class="inf-censia__tit"><span class="material-symbols-rounded" aria-hidden="true">cloud_upload</span><b>Siguiente paso: pasa tu reporte a CeNSIA</b></div>
    <p>Este reporte (${total.toLocaleString("es-MX")} dosis${totalCov > 0 ? `: Influenza ${totalInf.toLocaleString("es-MX")} · COVID-19 ${totalCov.toLocaleString("es-MX")}` : ""}) también se captura en la plataforma federal. SIREVAQ rellena las casillas con fecha <b>${fmtF(fecha)}</b>; tú revisas y pulsas <b>Guardar</b> allá.</p>
    <div id="infCensiaGuia"></div>
    ${previo ? `<p class="inf-censia__aviso"><span class="material-symbols-rounded" aria-hidden="true">info</span><span>Ya abriste CeNSIA con este reporte el ${previo}. En CeNSIA las capturas <b>se suman</b> (a diferencia de SIREVAQ, que reemplaza): si ya lo guardaste allá, no lo vuelvas a guardar; si cambió algo, captura en CeNSIA solo la diferencia.</span></p>` : ""}
    <div class="inf-censia__acciones">
      <a class="inf-censia__btn" id="infCensiaAbrir" href="${enlace}" target="_blank" rel="noopener">Abrir CeNSIA y rellenar</a>
      <button type="button" class="inf-censia__btn is-sec" id="infCensiaAyuda" aria-expanded="false" aria-controls="infCensiaPasos"${censiaExtInstalada() ? " hidden" : ""}>Prefiero no instalar nada (para personas con experiencia)</button>
    </div>
    <ol id="infCensiaPasos" class="inf-censia__pasos" hidden>
      <li>Una sola vez: arrastra <a href="#" id="infCensiaMarcador" class="inf-censia__marcador">Rellenar CeNSIA</a> a tu barra de marcadores.</li>
      <li>Pulsa «Abrir CeNSIA y rellenar», inicia sesión (con la verificación de dos pasos) y pulsa <b>Captura</b> en la tarjeta <b>Influenza y COVID-19</b> del menú.</li>
      <li>Pulsa el marcador «Rellenar CeNSIA» (si Chrome pregunta por el portapapeles, permítelo). Revisa las cifras y pulsa GUARDAR.</li>
    </ol>`;
  box.querySelector("#infCensiaGuia").replaceWith(censiaGuiaExtension());
  if (box.querySelector(".inf-censia__instala, [data-ext-apagada]")) box.classList.add("inf-censia--sin-ext");   // «Abrir» pasa a segundo plano hasta que el complemento esté listo
  container.appendChild(box);

  const marc = box.querySelector("#infCensiaMarcador");
  marc.href = "javascript:" + encodeURIComponent(`(${censiaMarcadorFn.toString()})()`);
  marc.addEventListener("click", (e) => { e.preventDefault(); showToast("Arrastra este botón a tu barra de marcadores; se usa dentro de CeNSIA.", true, "warn"); });
  const ayuda = box.querySelector("#infCensiaAyuda");
  ayuda.addEventListener("click", () => {
    const pasos = box.querySelector("#infCensiaPasos");
    pasos.hidden = !pasos.hidden;
    ayuda.setAttribute("aria-expanded", String(!pasos.hidden));
  });
  const abrir = box.querySelector("#infCensiaAbrir");
  abrir.addEventListener("click", () => {
    const token = armar();
    abrir.href = `${CENSIA_URL}#sirevaq=${encodeURIComponent(token)}`;
    // Con el complemento: el paquete se entrega directo (no depende de la dirección ni del portapapeles)
    if (censiaExtInstalada()) {
      censiaEntregarPaquete({ v: 1, clues: censiaClues(USER?.clues), fecha, valores });
    }
    // Respaldo para el marcador: CeNSIA borra el «#» al iniciar sesión, así que también va al portapapeles
    try { navigator.clipboard?.writeText("SIREVAQ1:" + token).catch(() => { }); } catch (e) { /* sin portapapeles */ }
    try { localStorage.setItem(clave, fmtF(influenzaHoy())); if (totalCov > 0) localStorage.setItem(claveCov, fmtF(influenzaHoy())); } catch (e) { /* sin almacenamiento */ }
  });
}

/** Nombre del responsable: el del reporte de la semana; si no hay, el del último reporte de la unidad o el último usado en este equipo.
 *  Lo que la persona ya escribió en esta pantalla no se pisa. */
function prellenarNombreResponsableInfluenza(reporte) {
  const inp = document.getElementById("nombreINFLUENZA");
  if (!inp || inp.dataset.tocado === "1") return;
  let nombre = String(reporte?.capturado_por || "").trim();
  if (!nombre) {
    const ult = [..._influenzaCapturasCache].filter(r => r.capturado_por).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))[0];
    nombre = String(ult?.capturado_por || "").trim();
  }
  if (!nombre) { try { nombre = localStorage.getItem(`sirevaq_inf_nombre_${USER?.clues}`) || ""; } catch (e) { /* sin almacenamiento */ } }
  if (nombre && inp.value !== nombre) { inp.value = nombre; actualizarPasosInfluenza(); }
}

/**
 * Aviso informativo (sin botones) cuando el reporte guardado de la semana ya no se puede editar ni eliminar porque el SIS
 * del mes se envió. Las acciones (Editar, Cancelar, Eliminar, Guardar) viven solo en el command hub flotante.
 */
function renderAccionesReporte() {
  const ref = document.getElementById("influenzaCaptureGroupsContainer");
  if (!ref || !ref.parentNode) return;
  let bar = document.getElementById("capAccionesReporte");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "capAccionesReporte";
    bar.className = "cap-acciones cap-acciones--lock";
    bar.hidden = true;
    ref.parentNode.insertBefore(bar, ref);
  }
  const fecha = document.getElementById("influenza_semana")?.value;
  const vac = capVacunaActual();
  const lista = vac === "COVID" ? (typeof _covidCapturasCache !== "undefined" ? _covidCapturasCache : []) : _influenzaCapturasCache;
  const r = fecha ? (lista || []).find(x => x.fecha === fecha) : null;
  const congelado = r ? influenzaMesCongelado(fecha) : null;
  if (!r || !congelado) { bar.hidden = true; bar.innerHTML = ""; return; }
  const nombre = vac === "COVID" ? "COVID-19" : "Influenza";
  const folio = vac === "COVID" ? covidFolio(r) : influenzaFolio(r);
  bar.hidden = false;
  bar.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">lock</span>
    <div class="cap-acciones-txt"><b>Reporte de ${nombre} guardado · ${escapeHtml(folio)}</b><small>El SIS de ese mes ya se envió: ya no se puede editar ni eliminar. Pide la corrección al municipal.</small></div>`;
}

function renderCaptureGrid() {
  const container = document.getElementById("influenzaCaptureGroupsContainer");
  if (!container) return;
  container.innerHTML = "";
  renderAccionesReporte();

  const selectedFecha = document.getElementById("influenza_semana").value;
  const estado = influenzaEstadoCaptura(selectedFecha);
  const capturaCerrada = !estado.abierta;
  if (capturaCerrada) {
    const cerrado = document.createElement("div");
    cerrado.className = "inf-aviso inf-aviso--cerrada";
    cerrado.innerHTML = `<span class="material-symbols-rounded">lock_clock</span><div><b>Captura cerrada.</b> ${estado.motivo} Puedes revisar la tabla, pero todavía no se puede guardar información.</div>`;
    container.appendChild(cerrado);
  }
  if (estado.soloSinMov) {
    const solo = document.createElement("div");
    solo.className = "inf-aviso inf-aviso--cerrada";
    solo.innerHTML = `<span class="material-symbols-rounded">lock</span><div><b>Solo «Sin movimiento».</b> El SIS de ese mes ya se envió o está programado. Si esta semana no aplicaste dosis, activa «Sin movimiento» y guarda; si aplicaste, pide al municipal que la capture.</div>`;
    container.appendChild(solo);
    queueMicrotask(influenzaAplicarSoloSinMov);
  }
  const bloqGuardado = capBloqueadaPorGuardado(selectedFecha, "INFLUENZA");   // la barra de acciones ya explica cómo editar
  capSincronizarNombre();
  const avisoHtml = avisoReglasSemana(selectedFecha);
  if (avisoHtml && !capturaCerrada) {
    const aviso = document.createElement("div");
    aviso.className = "flex flex-col gap-2";
    aviso.innerHTML = avisoHtml;
    container.appendChild(aviso);
  }
  const currentReport = _influenzaCapturasCache.find(r => r.fecha === selectedFecha);
  const currentValores = currentReport ? currentReport.valores : {};
  prellenarNombreResponsableInfluenza(currentReport);

  // Acumulado previo por rubro (todo lo reportado en las demás semanas de la campaña)
  const acumuladosPrevios = {};
  INFLUENZA_RUBROS.forEach(rb => {
    acumuladosPrevios[rb.id] = 0;
    _influenzaCapturasCache.forEach(r => {
      if (r.fecha !== selectedFecha) {
        acumuladosPrevios[rb.id] += Number(r.valores[rb.id] || 0);
      }
    });
  });
  _infGrid = { acum: acumuladosPrevios, fecha: selectedFecha, cerrada: capturaCerrada };

  // Regla de reemplazo: cada semana lleva un solo reporte y el último guardado sustituye al anterior
  if (!capturaCerrada || currentReport) {
    const reemplazo = document.createElement("section");
    reemplazo.className = "inf-reemplazo";
    reemplazo.setAttribute("aria-label", "Cómo funciona el guardado de la semana");
    const folio = currentReport ? influenzaFolio(currentReport) : "";
    reemplazo.innerHTML = currentReport
      ? `<span class="material-symbols-rounded" aria-hidden="true">check_circle</span><div><b>Esta semana ya tiene un reporte guardado${folio ? ` (folio ${folio})` : ""}.</b> Si lo vuelves a guardar, <b>el nuevo reemplaza por completo al anterior</b>: captura siempre el <b>total de la semana</b>.</div>`
      : `<span class="material-symbols-rounded" aria-hidden="true">info</span><div><b>Un solo reporte por semana.</b> Si guardas de nuevo, <b>el nuevo reemplaza al anterior</b>: captura el <b>total de la semana</b>.</div>`;
    // Si la semana aún tiene días por delante (p. ej. se guarda el viernes y falta el sábado), recordar que el plazo es
    // el domingo (o el último día del mes en un corte) y que hay que volver a guardar el total para incluirlos.
    const hoyInf = influenzaHoy(), finSem = infFinPeriodo(selectedFecha);
    if (hoyInf >= influenzaSemanaAbre(selectedFecha) && hoyInf < finSem) {
      const aviso = document.createElement("div");
      aviso.className = "inf-reemplazo-dias";
      aviso.innerHTML = `<b>Aún quedan días de esta semana (hasta el ${influenzaDiaCorto(finSem)}).</b> Si vacunas después de guardar, vuelve a guardar el <b>total de la semana</b> antes de que venza el plazo para que esos días cuenten.`;
      reemplazo.querySelector("div")?.appendChild(aviso);
    }
    container.appendChild(reemplazo);
  }

  // Reporte ya guardado: ofrecer el paso a CeNSIA (plataforma federal)
  if (currentReport) renderPasoCensia(container, selectedFecha, currentReport);

  // Control de meta: solo avisos que piden atención (rebasa la meta, se pasa de lo repartido, semanas sin reporte)
  const control = document.createElement("section");
  control.id = "infControlMeta";
  control.className = "inf-ctl";
  control.setAttribute("aria-label", "Control de tu meta");
  container.appendChild(control);
  if (typeof renderCovidCaptura === "function") renderCovidCaptura();


  // Agrupar rubros por categoría y grupo para una presentación visual limpia y organizada
  const groups = {};
  INFLUENZA_RUBROS.forEach(rb => {
    const groupKey = `${rb.categoria} - ${rb.grupo}`;
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(rb);
  });

  const chkINF = document.getElementById("chkSinMovimientoINF");
  const isSinMovActive = !!(chkINF && chkINF.checked);

  // Renderizar cada grupo en un panel/tarjeta con fondo blanco sólido
  const gruposSinMeta = [];
  Object.entries(groups).forEach(([groupTitle, rubros]) => {
    // Un grupo donde la unidad no tiene meta en ningún renglón no se captura: va en un solo aviso al final,
    // no como una tabla entera de guiones.
    if (rubros.every(rb => !Number(_influenzaMetasCache[rb.id] || 0))) {
      gruposSinMeta.push(groupTitle);
      return;
    }
    const card = document.createElement("div");
    card.className = "inf-cap-card bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm flex flex-col gap-4";
    card.style.backgroundColor = "#ffffff";

    card.innerHTML = `
      <div class="pb-2 border-b border-slate-100">
        <h4 class="text-xs font-black text-violet-900 uppercase tracking-wider m-0">${groupTitle}</h4>
      </div>
      <div class="tableWrap overflow-x-auto w-full rounded-xl border border-slate-200 bg-white">
        <table class="inf-cap-tabla w-full border-collapse text-left text-xs font-semibold text-slate-700">
          <caption class="sr-only">${groupTitle}: meta anual, acumulado, dosis de esta semana y avance por grupo de edad</caption>
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200">
              <th scope="col" class="p-3">Subgrupo / Edad</th>
              <th scope="col" class="p-3 text-center">Meta Anual</th>
              <th scope="col" class="p-3 text-center">Acumulado</th>
              <th scope="col" class="p-3 text-center">Esta Semana</th>
              <th scope="col" class="p-3 text-center">Avance %</th>
            </tr>
          </thead>
          <tbody class="tbody-inputs">
          </tbody>
        </table>
      </div>
    `;

    const tbody = card.querySelector(".tbody-inputs");

    rubros.forEach(rb => {
      const meta = Number(_influenzaMetasCache[rb.id] || 0);
      const acum = acumuladosPrevios[rb.id];
      const val = isSinMovActive ? 0 : (currentValores[rb.id] !== undefined ? currentValores[rb.id] : "");
      const reglaCal = reglaDosisRubro(rb, selectedFecha);
      const isLocked = meta === 0 || isSinMovActive || !!reglaCal || capturaCerrada || bloqGuardado;

      const row = document.createElement("tr");

      const currentVal = Number(val || 0);
      const pct = meta > 0 ? Math.round(((acum + currentVal) / meta) * 100) : 0;
      const t = infTonoAvance(meta, pct);

      row.className = meta === 0 ? "inf-fila is-bloqueada" : "inf-fila";

      const rubroTxt = `${String(rb.grupo || rb.categoria || "").replace(/"/g, "&quot;")} · ${String(rb.edad || "").replace(/"/g, "&quot;")}`;
      const motivoBloqueo = meta === 0 ? "Sin meta asignada para este grupo: no se captura"
        : (capturaCerrada ? "La captura de esta semana está cerrada" : bloqGuardado ? "Reporte guardado: presiona Editar para modificarlo" : (isSinMovActive ? "Marcaste «Sin movimiento»: esta semana se guarda en ceros" : "Este grupo no se captura en esta fecha"));

      row.innerHTML = `
        <th scope="row" class="p-3 inf-fila-edad">
          <span class="${meta === 0 ? "inf-edad is-bloqueada" : "inf-edad"}">${rb.edad}</span>
          ${reglaCal ? `<span class="inf-pill-regla">${reglaCal.etiqueta}</span>` : ''}
        </th>
        <td class="p-3 text-center inf-num">${meta || '—'}</td>
        <td class="p-3 text-center inf-num inf-num--acum">${acum}</td>
        <td class="p-3 text-center">
          <input type="number" min="0" step="1" inputmode="numeric"
            id="input_inf_${rb.id}" class="inf-input"
            aria-label="${rubroTxt}: dosis aplicadas esta semana"
            ${meta > 0 ? `aria-describedby="disp_inf_${rb.id}"` : ''}
            ${isLocked ? `title="${motivoBloqueo}"` : ''}
            value="${val}"
            ${isLocked ? 'disabled placeholder="—"' : 'placeholder="0"'}
          >
        </td>
        <td class="p-3 text-center inf-col-avance">
          <div class="inf-av">
            <span id="pct_inf_${rb.id}" class="inf-pct" data-tono="${t}">${meta > 0 ? pct + '%' : 'N/A'}</span>
            <span id="disp_inf_${rb.id}" class="inf-disp">${meta > 0 ? `${acum + currentVal} de ${meta}` : ''}</span>
          </div>
          <div class="inf-barra">
            <div id="bar_inf_${rb.id}" class="inf-barra-fill" data-tono="${t}" role="progressbar" aria-label="Avance contra la meta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(pct, 100)}" style="width:${Math.min(pct, 100)}%;"></div>
          </div>
        </td>
      `;
      tbody.appendChild(row);

      // Validación y avance en vivo
      if (!isLocked) {
        const input = row.querySelector(`#input_inf_${rb.id}`);
        input.addEventListener("input", () => {
          let v = parseInt(input.value, 10) || 0;
          if (v < 0) { v = 0; input.value = 0; }
          actualizarFilaInfluenza(rb.id, v);
          actualizarControlMetaInfluenza();
        });
        if (currentVal > 0) actualizarFilaInfluenza(rb.id, currentVal);
      }
    });

    container.appendChild(card);
  });

  if (gruposSinMeta.length) {
    const det = document.createElement("details");
    det.className = "inf-sinmeta";
    det.innerHTML = `
      <summary><span class="material-symbols-rounded" aria-hidden="true">block</span>${gruposSinMeta.length === 1 ? "1 grupo sin meta" : gruposSinMeta.length + " grupos sin meta"} para tu unidad: no se capturan</summary>
      <ul>${gruposSinMeta.map(g => `<li>${g}</li>`).join("")}</ul>`;
    container.appendChild(det);
  }

  actualizarControlMetaInfluenza();
  actualizarPasosInfluenza();
  if (typeof syncCommandHub === "function") syncCommandHub();
}

// --- Guía por pasos del panel de captura ---

/** Pinta los 4 pasos (y la ayuda) según el estado real de la captura: semana, nombre, dosis y guardado con folio. */
function actualizarPasosInfluenza() {
  const box = document.getElementById("influenzaPasosGuia");
  if (!box) return;

  const fecha = document.getElementById("influenza_semana")?.value || "";
  const estado = influenzaEstadoCaptura(fecha);
  const nombre = (document.getElementById("nombreINFLUENZA")?.value || "").trim();
  const sinMov = !!document.getElementById("chkSinMovimientoINF")?.checked;
  const hayDosis = INFLUENZA_RUBROS.some(rb => Number(document.getElementById(`input_inf_${rb.id}`)?.value || 0) > 0);
  const semana = generateCampaignWeeks().find(w => w.fecha === fecha);

  const pasos = [
    { titulo: "Elige la semana", ok: !!semana,
      texto: semana ? (semana.corte ? `Corte de fin de mes · ${influenzaRangoTexto(fecha)}` : `Semana ${semana.semana} · ${influenzaRangoTexto(fecha)}`) : "Selecciona la semana que vas a reportar." },
    { titulo: "Escribe tu nombre", ok: !!nombre,
      texto: nombre ? nombre : "Quien captura queda registrado en el reporte." },
    { titulo: "Captura las dosis", ok: sinMov || hayDosis || estado.guardado,
      texto: sinMov ? "Marcaste «Sin movimiento»: se guarda en ceros."
        : (estado.guardado ? "Ya hay dosis guardadas; puedes corregirlas." : "Anota lo aplicado esta semana. Si no hubo, usa «Sin movimiento».") },
    { titulo: "Guarda y recibe tu folio", ok: estado.guardado,
      texto: estado.guardado ? `Folio ${estado.folio}` : "Con el botón azul de guardar. Cada reporte recibe un folio único." }
  ];

  let activo = estado.abierta ? pasos.findIndex(p => !p.ok) : -1;
  if (activo < 0) activo = pasos.length;

  const claseDe = (p, i) => (!estado.abierta && !p.ok) ? "is-lock" : (p.ok ? "is-done" : (i === activo ? "is-active" : ""));
  const tarjetas = pasos.map((p, i) => `
    <div class="inf-paso ${claseDe(p, i)}">
      <div class="inf-paso-num">${p.ok ? '<span class="material-symbols-rounded">check</span>' : i + 1}</div>
      <div class="inf-paso-cuerpo">
        <div class="inf-paso-titulo">${p.titulo}</div>
        <div class="inf-paso-texto">${p.texto}</div>
      </div>
    </div>`).join("");

  box.innerHTML = `
    <div class="inf-pasos-cab">
      <span>Tu reporte en 4 pasos</span>
      <button type="button" class="ayuda-btn" data-ayuda="influenza_captura" title="Cómo funciona este panel" aria-label="Cómo funciona este panel"><span class="material-symbols-rounded">help</span></button>
    </div>
    <div class="inf-pasos-grid">${tarjetas}</div>`;
}
window.actualizarPasosInfluenza = actualizarPasosInfluenza;

function updateFlaskCalculation() {
  // El cálculo y control de frascos para UNIDAD ha sido removido de su formulario.
  // La comparación y el balance se manejan ahora a nivel MUNICIPAL.
}

// Helper to highlight matching terms in text
function _highlightInfluenzaText(text, queryWords) {
  if (!text || !queryWords || !queryWords.length) return text || "";
  let escaped = String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sortedWords = [...queryWords].sort((a, b) => b.length - a.length);
  const pattern = sortedWords.map(w => w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|');
  if (!pattern) return escaped;
  const regex = new RegExp(`(${pattern})`, 'gi');
  return escaped.replace(regex, '<mark class="bg-violet-100 text-violet-900 rounded px-0.5 font-extrabold">$1</mark>');
}

const INF_MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function _infTotalDosis(r) {
  return Object.values(r?.valores || {}).reduce((s, v) => s + Number(v || 0), 0);
}

// Vacuna que se ve en el Historial de reportes de la unidad: "TODOS" | "INFLUENZA" | "COVID".
let _histVacuna = "TODOS";

/** Dosis de un reporte de COVID-19: total y por marca (dosis tal como se aplican; las pediátricas son de 0.25 mL). */
function _covTotales(r) {
  const por = window.CovidCaptura ? window.CovidCaptura.totalPorMarca(r?.valores) : { MODERNA: 0, PFIZER: 0 };
  return { moderna: por.MODERNA || 0, pfizer: por.PFIZER || 0, total: (por.MODERNA || 0) + (por.PFIZER || 0) };
}
function covidFolio(r) {
  if (!r) return "";
  if (r.folio) return r.folio;
  const shortId = r.id ? String(r.id).substring(0, 8).toUpperCase() : "TEMP";
  return `COV-${String(r.fecha || "").replace(/-/g, "")}-${shortId}`;
}

/** Tarjetas de resumen del historial: separadas por vacuna (Influenza / COVID-19) para no mezclar sus cifras. */
function pintarResumenHistorialInfluenza() {
  const box = document.getElementById("influenzaHistorialResumen");
  if (!box) return;

  const hoy = new Date().toLocaleDateString("en-CA");
  // Semanas esperadas = las que ya abrieron (la semana se abre el lunes, antes de su viernes): así «capturados» nunca pasa de «esperados».
  const abre = typeof influenzaSemanaAbre === "function" ? influenzaSemanaAbre : (f) => f;
  const esperados = generateCampaignWeeks().filter(w => abre(w.fecha) <= hoy);
  const covid = typeof _covidCapturasCache !== "undefined" ? (_covidCapturasCache || []) : [];
  const L = window.InfluenzaReglas ? window.InfluenzaReglas.fechaLarga : (x) => x;
  const fmt = (n) => Number(n || 0).toLocaleString("es-MX");

  // Una línea compacta por vacuna (antes: 8 tarjetas grandes). Cada dato es «cifra + etiqueta».
  const dato = (valor, etq, tono) => `<span class="inf-hist-dato${tono ? " inf-hist-dato--" + tono : ""}"><b>${valor}</b> ${etq}</span>`;

  // ── Influenza
  const capturadas = new Set(_influenzaCapturasCache.map(r => r.fecha));
  const pendientes = esperados.filter(w => !capturadas.has(w.fecha)).length;
  const dosis = _influenzaCapturasCache.reduce((s, r) => s + _infTotalDosis(r), 0);
  const meta = Object.values(_influenzaMetasCache).reduce((s, v) => s + Number(v || 0), 0);
  const avance = meta > 0 ? Math.round((dosis / meta) * 100) : null;
  const sinMov = _influenzaCapturasCache.filter(r => r.sin_movimiento === true || r.sin_movimiento === "SI").length;
  const ultimo = [..._influenzaCapturasCache].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const lInf = [
    dato(`${_influenzaCapturasCache.length}<small> de ${esperados.length}</small>`, "reportes de Influenza", pendientes ? "ambar" : "verde"),
    pendientes ? dato(pendientes, pendientes === 1 ? "pendiente" : "pendientes", "ambar") : "",
    dato(fmt(dosis), "dosis" + (avance === null ? "" : ` · ${avance}% de tu meta`)),
    sinMov ? dato(sinMov, sinMov === 1 ? "semana sin movimiento" : "semanas sin movimiento") : ""
  ].filter(Boolean).join("");

  // ── COVID-19 (por marca; dosis tal como se aplican, sin redondear ni convertir)
  const cTot = covid.reduce((a, r) => { const t = _covTotales(r); a.m += t.moderna; a.p += t.pfizer; return a; }, { m: 0, p: 0 });
  const cCap = new Set(covid.map(r => r.fecha));
  const cPend = esperados.filter(w => !cCap.has(w.fecha)).length;
  const cUlt = [...covid].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const lCov = [
    dato(`${covid.length}<small> de ${esperados.length}</small>`, "reportes de COVID-19", cPend ? "ambar" : "verde"),
    cPend ? dato(cPend, cPend === 1 ? "pendiente" : "pendientes", "ambar") : "",
    dato(fmt(cTot.m + cTot.p), "dosis"),
    dato(fmt(cTot.m), "Moderna"), dato(fmt(cTot.p), "Pfizer")
  ].filter(Boolean).join("");

  const linea = (cls, nombre, datos) => `<div class="inf-hist-linea inf-hist-linea--${cls}"><span class="inf-hist-linea-n">${nombre}</span>${datos}</div>`;
  if (_histVacuna === "INFLUENZA") box.innerHTML = linea("inf", "Influenza", lInf);
  else if (_histVacuna === "COVID") box.innerHTML = linea("cov", "COVID-19", lCov);
  else box.innerHTML = linea("inf", "Influenza", lInf) + linea("cov", "COVID-19", lCov);
}

/** Selector Todos | Influenza | COVID-19 del historial (solo si la unidad tiene reportes de COVID-19 o meta de COVID-19). */
function pintarSelectorHistorialVacuna() {
  const cont = document.getElementById("influenzaHistorialVacuna");
  if (!cont) return;
  const hayCovid = (typeof _covidCapturasCache !== "undefined" && (_covidCapturasCache || []).length > 0) || (typeof _covidPanelListo !== "undefined" && _covidPanelListo);
  cont.hidden = !hayCovid;
  if (!hayCovid) { _histVacuna = "INFLUENZA"; return; }
  if (!cont.dataset.listo) {
    cont.dataset.listo = "1";
    cont.addEventListener("click", (e) => {
      const b = e.target.closest("[data-hv]");
      if (!b) return;
      _histVacuna = b.dataset.hv;
      loadInfluenzaHistoryList();
    });
  }
  const n = { TODOS: _influenzaCapturasCache.length + (_covidCapturasCache || []).length, INFLUENZA: _influenzaCapturasCache.length, COVID: (_covidCapturasCache || []).length };
  cont.querySelectorAll("[data-hv]").forEach(b => {
    b.setAttribute("aria-pressed", String(b.dataset.hv === _histVacuna));
    const c = b.querySelector(".hv-n");
    if (c) c.textContent = n[b.dataset.hv];
  });
}

async function loadInfluenzaHistoryList() {
  const container = document.getElementById("influenzaHistorialList");
  if (!container) return;
  container.innerHTML = "";
  pintarSelectorHistorialVacuna();
  pintarResumenHistorialInfluenza();

  const searchInput = document.getElementById("influenzaHistorialSearch");
  const limitSelect = document.getElementById("influenzaHistorialLimit");
  const sortSelect = document.getElementById("influenzaHistorialSort");
  const clearBtn = document.getElementById("influenzaClearSearch");
  const filterActiveBadge = document.getElementById("influenzaHistorialFiltersActive");
  const counterEl = document.getElementById("influenzaHistorialCounter");

  const filterVal = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const limitVal = limitSelect ? limitSelect.value : "10";
  const sortVal = sortSelect ? sortSelect.value : "newest";

  // Bind controls listeners once
  if (searchInput && !searchInput.dataset.listened) {
    searchInput.dataset.listened = "true";
    
    searchInput.addEventListener("input", () => {
      if (clearBtn) {
        if (searchInput.value) {
          clearBtn.style.display = "flex";
          clearBtn.classList.remove("hidden");
        } else {
          clearBtn.style.display = "none";
          clearBtn.classList.add("hidden");
        }
      }
      if (filterActiveBadge) {
        if (searchInput.value.trim()) {
          filterActiveBadge.style.display = "flex";
          filterActiveBadge.classList.remove("hidden");
        } else {
          filterActiveBadge.style.display = "none";
          filterActiveBadge.classList.add("hidden");
        }
      }
      loadInfluenzaHistoryList();
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        searchInput.value = "";
        clearBtn.style.display = "none";
        clearBtn.classList.add("hidden");
        if (filterActiveBadge) {
          filterActiveBadge.style.display = "none";
          filterActiveBadge.classList.add("hidden");
        }
        loadInfluenzaHistoryList();
      });
    }

    if (limitSelect) {
      limitSelect.addEventListener("change", () => loadInfluenzaHistoryList());
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => loadInfluenzaHistoryList());
    }
  }

  // Reportes del historial: Influenza y/o COVID-19 según el selector; cada uno se marca con su vacuna.
  const _covLista = typeof _covidCapturasCache !== "undefined" ? (_covidCapturasCache || []) : [];
  const _fuente = [
    ...(_histVacuna !== "COVID" ? _influenzaCapturasCache.map(r => ({ vac: "INFLUENZA", r })) : []),
    ...(_histVacuna !== "INFLUENZA" ? _covLista.map(r => ({ vac: "COVID", r })) : [])
  ];
  if (!_fuente.length) {
    container.innerHTML = `<div class="text-sm text-slate-400 font-medium p-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">${_histVacuna === "COVID" ? "No se han registrado reportes de COVID-19 aún." : "No se han registrado reportes aún."}</div>`;
    if (counterEl) counterEl.textContent = "Mostrando 0 de 0 reportes";
    return;
  }

  const queryWords = filterVal.split(/\s+/).filter(Boolean);

  const monthsEs = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];

  // Map and calculate stats for all items
  const processedReports = _fuente.map(({ vac, r }) => {
    let totalDosis = 0;
    let marcas = null;
    if (vac === "COVID") {
      marcas = _covTotales(r);
      totalDosis = marcas.total;
    } else if (r.valores) {
      Object.values(r.valores).forEach(v => totalDosis += Number(v || 0));
    }

    const folio = vac === "COVID" ? covidFolio(r) : influenzaFolio(r);
    
    // Construct friendly Spanish date representation for smart search
    let friendlyDate = "";
    if (r.fecha) {
      const parts = r.fecha.split('-');
      if (parts.length === 3) {
        const y = parts[0];
        const m = parseInt(parts[1]) - 1;
        const d = parseInt(parts[2]);
        if (m >= 0 && m < 12) {
          friendlyDate = `${influenzaRangoTexto(r.fecha)} ${monthsEs[m]} ${y}`;
        }
      }
    }

    return {
      original: r,
      vac,
      marcas,
      totalDosis,
      folio,
      friendlyDate,
      searchText: `${folio} ${r.fecha} ${friendlyDate} ${(r.capturado_por || '').toLowerCase()} ${totalDosis} ${vac === "COVID" ? "covid covid-19 moderna pfizer" : "influenza"}`.toLowerCase()
    };
  });

  // Filter based on smart keywords
  const filtered = processedReports.filter(p => {
    if (!queryWords.length) return true;
    return queryWords.every(word => p.searchText.includes(word));
  });

  // Sort based on sortVal
  filtered.sort((a, b) => {
    if (sortVal === "newest") {
      return b.original.fecha.localeCompare(a.original.fecha) || a.vac.localeCompare(b.vac);
    } else if (sortVal === "oldest") {
      return a.original.fecha.localeCompare(b.original.fecha) || a.vac.localeCompare(b.vac);
    } else if (sortVal === "doses-desc") {
      return b.totalDosis - a.totalDosis;
    } else if (sortVal === "doses-asc") {
      return a.totalDosis - b.totalDosis;
    }
    return 0;
  });

  const totalMatches = filtered.length;
  const totalCached = _fuente.length;

  // Apply visual limit
  let displayCount = totalMatches;
  let itemsToDisplay = filtered;
  if (limitVal !== "all") {
    const limitInt = parseInt(limitVal) || 10;
    itemsToDisplay = filtered.slice(0, limitInt);
    displayCount = itemsToDisplay.length;
  }

  // Update statistics label
  if (counterEl) {
    if (filterVal) {
      counterEl.textContent = `Mostrando ${displayCount} de ${totalMatches} encontrados (Total: ${totalCached})`;
    } else {
      counterEl.textContent = `Mostrando ${displayCount} de ${totalCached} reportes`;
    }
  }

  if (!itemsToDisplay.length) {
    container.innerHTML = `<div class="text-sm text-slate-400 font-medium p-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">No se encontraron reportes que coincidan con la búsqueda.</div>`;
    return;
  }

  const metaTotal = Object.values(_influenzaMetasCache).reduce((acc, v) => acc + Number(v || 0), 0);
  const corteDe = (f) => influenzaEsCorte(f);

  itemsToDisplay.forEach(p => {
    const r = p.original;
    const esCov = p.vac === "COVID";
    const sinMov = r.sin_movimiento === true || r.sin_movimiento === "SI" || (esCov && p.totalDosis === 0);
    const [yy, mm, dd] = r.fecha.split("-").map(Number);
    const semana = generateCampaignWeeks().find(w => w.fecha === r.fecha);
    const pct = !esCov && metaTotal > 0 ? Math.min(100, Math.round((p.totalDosis / metaTotal) * 100)) : 0;
    const folioFormatted = _highlightInfluenzaText(p.folio, queryWords);
    const capturadoFormatted = _highlightInfluenzaText(r.capturado_por || "Desconocido", queryWords);
    const fechaFormatted = _highlightInfluenzaText(r.fecha, queryWords);
    const inicial = String(r.capturado_por || "?").trim().charAt(0).toUpperCase() || "?";
    const actualizado = r.updated_at ? new Date(r.updated_at).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : "";
    const ediciones = Array.isArray(r.historial_ediciones) ? Math.max(0, r.historial_ediciones.length - 1) : 0;

    const estado = sinMov
      ? `<span class="inf-chip inf-chip--azul"><span class="material-symbols-rounded">pause_circle</span>Sin movimiento</span>`
      : `<span class="inf-chip inf-chip--verde"><span class="material-symbols-rounded">check_circle</span>Capturado</span>`;
    const tipo = corteDe(r.fecha) ? `<span class="inf-chip inf-chip--ambar"><span class="material-symbols-rounded">event_available</span>Corte de fin de mes</span>` : "";

    const chipVac = esCov
      ? `<span class="inf-chip inf-chip--vac-cov"><span class="material-symbols-rounded">coronavirus</span>COVID-19</span>`
      : `<span class="inf-chip inf-chip--vac-inf"><span class="material-symbols-rounded">vaccines</span>Influenza</span>`;
    const detalleMarcas = esCov
      ? `<span class="inf-hist-marcas"><b>Moderna</b> ${p.marcas.moderna.toLocaleString("es-MX")} · <b>Pfizer</b> ${p.marcas.pfizer.toLocaleString("es-MX")}</span>` : "";
    const congelado = !!influenzaMesCongelado(r.fecha);
    const chipSis = congelado
      ? `<span class="inf-chip inf-chip--gris" title="El SIS de ese mes ya se envió: el reporte ya no se edita ni se elimina"><span class="material-symbols-rounded">lock</span>SIS enviado</span>` : "";
    const btnBorrar = congelado ? "" : `<button type="button" class="inf-hist-editar" aria-label="Editar reporte de ${esCov ? "COVID-19" : "Influenza"} de la semana ${semana ? semana.semana : ""}" title="Editar este reporte"><span class="material-symbols-rounded" aria-hidden="true">edit</span><span class="inf-hist-btn-txt">Editar</span></button><button type="button" class="inf-hist-borrar" aria-label="Eliminar reporte de ${esCov ? "COVID-19" : "Influenza"} de la semana ${semana ? semana.semana : ""}" title="Eliminar este reporte"><span class="material-symbols-rounded" aria-hidden="true">delete</span><span class="inf-hist-btn-txt">Eliminar</span></button>`;
    const card = document.createElement("div");
    card.className = `inf-hist-card inf-hist-card--${esCov ? "cov" : "inf"}`;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.innerHTML = `
      <div class="inf-hist-fecha">
        <span class="inf-hist-mes">Sem</span>
        <span class="inf-hist-dia">${semana ? semana.semana : "·"}</span>
        <span class="inf-hist-anio">${yy}</span>
      </div>
      <div class="inf-hist-cuerpo">
        <div class="inf-hist-top">
          ${chipVac}<span class="inf-hist-folio">${folioFormatted}</span>
          ${estado}${tipo}${chipSis}
        </div>
        <div class="inf-hist-titulo">${semana ? `Semana ${semana.semana}` : "Semana"} <span>· ${influenzaRangoTexto(r.fecha)} ${yy}</span></div>
        <div class="inf-hist-meta">${detalleMarcas}
          <span class="inf-hist-resp"><span class="inf-hist-avatar">${inicial}</span>${capturadoFormatted}</span>
          ${actualizado ? `<span><span class="material-symbols-rounded">schedule</span>Guardado ${actualizado}</span>` : ""}
          ${ediciones ? `<span><span class="material-symbols-rounded">edit_note</span>${ediciones} edici${ediciones === 1 ? "ón" : "ones"}</span>` : ""}
        </div>
      </div>
      <div class="inf-hist-dosis">
        <div class="inf-hist-dosis-num">${p.totalDosis.toLocaleString("es-MX")}</div>
        <div class="inf-hist-dosis-etq">dosis${esCov ? " COVID-19" : ""}</div>
        ${esCov ? "" : `<div class="inf-hist-barra" title="${pct}% de tu meta anual"><span style="width:${pct}%"></span></div>`}
      </div>
      ${btnBorrar}
      <div class="inf-hist-accion"><span class="material-symbols-rounded">chevron_right</span></div>
    `;
    const abrir = (editar) => {
      // Abre la captura de LA VACUNA de ese reporte (si es COVID-19, el panel de COVID-19)
      if (esCov && typeof elegirVacunaCaptura === "function") elegirVacunaCaptura("COVID");
      else if (typeof elegirVacunaCaptura === "function") elegirVacunaCaptura("INFLUENZA");
      document.getElementById("influenza_semana").value = r.fecha;
      document.getElementById("influenza_semana").dispatchEvent(new Event("change"));
      // Cambiar automáticamente a la pestaña de captura
      document.getElementById("subtabUnitCaptura").click();
      // «Editar» del historial entra directo al modo edición (antes había que abrir el reporte y luego buscar el lápiz flotante)
      if (editar === true && !influenzaMesCongelado(r.fecha) && window.capturaModoEdicion) window.capturaModoEdicion.entrar();
      else showToast(`Reporte de ${esCov ? "COVID-19" : "Influenza"} con folio ${p.folio} abierto para consulta.`, true, "info");
    };
    card.onclick = () => abrir(false);
    card.onkeydown = (ev) => { if (ev.target === card && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); abrir(false); } };
    const editarBtn = card.querySelector(".inf-hist-editar");
    if (editarBtn) editarBtn.onclick = (ev) => { ev.stopPropagation(); abrir(true); };
    const borrar = card.querySelector(".inf-hist-borrar");
    if (borrar) borrar.onclick = (ev) => { ev.stopPropagation(); eliminarReporteHistorial(p, borrar); };
    container.appendChild(card);
  });
}

/** Datos mínimos de un reporte para eliminarlo (mismo formato que usa el historial). */
function itemHistorialDe(r, vac) {
  const esCov = vac === "COVID";
  let totalDosis = 0;
  if (esCov) totalDosis = _covTotales(r).total;
  else if (r.valores) Object.values(r.valores).forEach(v => totalDosis += Number(v || 0));
  return { original: r, vac, folio: esCov ? covidFolio(r) : influenzaFolio(r), totalDosis };
}

/** Elimina un reporte semanal (Influenza o COVID-19) de la unidad mientras el SIS de ese mes no se haya enviado. */
async function eliminarReporteHistorial(p, btn) {
  const r = p.original;
  const esCov = p.vac === "COVID";
  const motivo = influenzaMesCongelado(r.fecha);
  if (motivo) { showToast(motivo, false, "warn"); return; }
  const semana = generateCampaignWeeks().find(w => w.fecha === r.fecha);
  const nombre = esCov ? "COVID-19" : "Influenza";
  const ok = await window.confirmarSirevaq(`¿Eliminar el reporte de ${nombre}${semana ? ` de la semana ${semana.semana}` : ""} (${p.folio}, ${p.totalDosis.toLocaleString("es-MX")} dosis)?\n\nEsta acción no se puede deshacer; después podrás capturar la semana de nuevo.`);
  if (!ok) return;
  if (btn) btn.disabled = true;
  try {
    await AppService.call(esCov ? "deletecovid_captura" : "deleteinfluenza_captura", { clues: USER.clues, fecha: r.fecha });
    if (_capEdicion && _capEdicion.fecha === r.fecha && _capEdicion.vac === p.vac) _capEdicion = null;
    showToast(`Reporte de ${nombre} eliminado.`, true, "info");
    await loadInfluenzaUnitData();
    updateInfluenzaWeekBtnLabel(document.getElementById("influenza_semana")?.value);
    updateInfluenzaSinMovimientoUI();
    renderCaptureGrid();
    if (typeof syncCommandHub === "function") syncCommandHub();
    loadInfluenzaHistoryList();
  } catch (e) {
    if (btn) btn.disabled = false;
    showToast(String(e?.message || e || "No se pudo eliminar el reporte."), false, "bad");
  }
}

/**
 * Semana de captura de la unidad. El reporte se fecha el viernes, pero la semana es la ISO (lunes a domingo): el
 * panel abre el lunes y se puede capturar cualquier día; sábado y domingo cuentan para el viernes de esa misma
 * semana. Sigue habiendo UN solo reporte por semana, sin importar el día en que se capture.
 * null = se puede capturar. Lo mismo lo exige el trigger influenza_trg_ventana_captura en la base.
 */
function influenzaVentanaError(fecha) {
  const ini = _campaignConfig.fecha_inicio, fin = _campaignConfig.fecha_fin;
  if (!ini || !fin || !fecha) return null;
  const hoy = influenzaHoy();
  const L = window.InfluenzaReglas ? window.InfluenzaReglas.fechaLarga : (x) => x;
  if (hoy < ini) return `La campaña de Influenza inicia el ${L(ini)}. Aún no se pueden capturar reportes.`;
  if (fecha < ini || fecha > fin) return `La semana del ${influenzaRangoTexto(fecha)} queda fuera de la campaña (${L(ini)} al ${L(fin)}).`;
  const abre = influenzaSemanaAbre(fecha);
  if (hoy < abre) return `La semana del ${influenzaRangoTexto(fecha)} aún no se puede capturar: se abre el ${influenzaDiaCorto(abre)}.`;
  return null;
}
window.influenzaVentanaError = influenzaVentanaError;

/** Hoy en la fecha local de la unidad (AAAA-MM-DD); toISOString daría el día siguiente después de las 6 pm. */
function influenzaHoy() {
  return new Date().toLocaleDateString("en-CA");
}

/** Rango que cubre el reporte de `fecha` (la semana, o su parte si hay corte de mes), p. ej. «12 al 18 oct». */
function influenzaRangoTexto(fecha, ini, fin) {
  const R = window.InfluenzaReglas;
  if (!R || !fecha) return fecha || "";
  const r = R.rangoSemana(fecha, ini || _campaignConfig.fecha_inicio, fin || _campaignConfig.fecha_fin);
  return R.textoRango(r.desde, r.hasta);
}
window.influenzaRangoTexto = influenzaRangoTexto;

function influenzaFechaCorta(ymd) {
  return window.InfluenzaReglas ? window.InfluenzaReglas.fechaCorta(ymd) : ymd;
}

function influenzaDiaCorto(ymd) {
  const dias = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const dow = window.InfluenzaReglas ? window.InfluenzaReglas.diaSemana(ymd) : 0;
  return `${dias[dow]} ${influenzaFechaCorta(ymd)}`;
}

function influenzaSumaDias(ymd, n) {
  const [y, m, d] = String(ymd).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}


/** Lunes de la semana (lunes a domingo) que contiene `ymd`. */
function influenzaLunesDe(ymd) {
  const dow = window.InfluenzaReglas ? window.InfluenzaReglas.diaSemana(ymd) : 1;
  return influenzaSumaDias(ymd, -((dow + 6) % 7));
}

/**
 * Primer día en que se puede capturar la semana de `fecha`: el lunes de esa semana (o el inicio de la campaña si es
 * después). El viernes que sigue a un corte de fin de mes entre semana abre al día siguiente del corte, porque los
 * días anteriores ya forman parte del reporte del corte.
 */
function influenzaSemanaAbre(fecha) {
  const ini = _campaignConfig.fecha_inicio;
  const lunes = influenzaLunesDe(fecha);
  let abre = lunes;
  if (!influenzaEsCorte(fecha) && window.InfluenzaReglas) {
    const previos = window.InfluenzaReglas.cortes(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin)
      .filter(c => c >= lunes && c < fecha);
    if (previos.length) abre = influenzaSumaDias(previos[previos.length - 1], 1);
  }
  return ini && ini > abre ? ini : abre;
}

/**
 * Semana que se muestra al entrar: la más reciente que ya abrió (sábado y domingo siguen en la semana que corre).
 * Antes de que abra la campaña, la primera.
 */
function influenzaSemanaPredeterminada(weeks) {
  weeks = weeks || generateCampaignWeeks();
  if (!weeks.length) return "";
  const hoy = influenzaHoy();
  const abiertas = weeks.filter(w => influenzaSemanaAbre(w.fecha) <= hoy);
  return (abiertas.length ? abiertas[abiertas.length - 1] : weeks[0]).fecha;
}
window.influenzaSemanaPredeterminada = influenzaSemanaPredeterminada;

/** true si `fecha` es un corte de fin de mes entre semana (no un viernes de corte). */
function influenzaEsCorte(fecha) {
  return !!(window.InfluenzaReglas && window.InfluenzaReglas.cortes(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin).includes(fecha));
}

/** Folio del reporte: el que asigna la base (columna folio); si aún no existe, el mismo formato derivado del id. */
function influenzaFolio(r) {
  if (!r) return "";
  if (r.folio) return r.folio;
  const shortId = r.id ? String(r.id).substring(0, 8).toUpperCase() : "TEMP";
  return `INF-${String(r.fecha || "").replace(/-/g, "")}-${shortId}`;
}
window.influenzaFolio = influenzaFolio;

/**
 * Estado de la captura de la semana elegida: abierta (se puede guardar) o cerrada con su motivo, y si ya hay
 * reporte guardado (con su folio). Lo usan el panel, los pasos y el botón flotante de Guardar.
 */
function influenzaMesCongelado(fecha) {
  if (!fecha || String(USER?.rol || "").toUpperCase() !== "UNIDAD" || typeof _sisEstadosUnidad === "undefined") return null;
  const estado = _sisEstadosUnidad[String(fecha).slice(0, 7)];
  if (!estado || estado === "BORRADOR") return null;
  const [y, m] = String(fecha).split("-");
  return `El SIS de ${m}/${y} ${estado === "PROGRAMADO" ? "está cerrado y programado para enviarse" : "ya fue enviado"}: los reportes de ese mes ya no se pueden editar ni eliminar. Pide al municipal que los corrija.`;
}

/** Mes congelado y semana SIN reporte: la unidad todavía puede registrarla «Sin movimiento» (ceros, no cambia el SIS). */
function influenzaSoloSinMov(fecha, vac) {
  return !!fecha && !!influenzaMesCongelado(fecha) && !capReporteGuardado(fecha, vac || capVacunaActual()) && !influenzaVentanaError(fecha);
}
function influenzaAplicarSoloSinMov() {
  const fecha = document.getElementById("influenza_semana")?.value;
  if (!influenzaSoloSinMov(fecha)) return;
  document.querySelectorAll("#influenzaCaptureGroupsContainer .inf-input, #covidCapturaContainer .inf-input").forEach((i) => { i.disabled = true; });
}
window.influenzaMesCongelado = influenzaMesCongelado;

function influenzaEstadoCaptura(fecha) {
  fecha = fecha || document.getElementById("influenza_semana")?.value;
  const reporte = _influenzaCapturasCache.find(r => r.fecha === fecha) || null;
  const soloSinMov = influenzaSoloSinMov(fecha);
  const motivo = influenzaVentanaError(fecha) || (soloSinMov ? null : influenzaMesCongelado(fecha));
  return { abierta: !motivo, soloSinMov, motivo, reporte, guardado: !!reporte, folio: reporte ? influenzaFolio(reporte) : "" };
}
window.influenzaEstadoCaptura = influenzaEstadoCaptura;

/**
 * Lee la tabla y valida el reporte de la semana contra la meta de la unidad y las reglas de calendario:
 * sin meta no se captura, 2ª/1ª dosis según la campaña y ningún grupo puede rebasar su meta con lo ya acumulado.
 * Solo cuenta lo NUEVO: un valor ya guardado antes de la regla (o antes de que bajara la meta) no bloquea el reporte.
 * Devuelve { error, valores, isSinMov }; error = null si se puede guardar. Lo usan el guardado normal y el offline.
 */
/**
 * Abasto de la unidad en Influenza: dosis repartidas (frascos x 10) contra lo aplicado en las demás semanas + `nuevo`
 * (lo que se captura esta semana). null si la unidad aún no tiene frascos repartidos (no hay contra qué comparar).
 * `sube` = este reporte aumenta lo aplicado respecto a lo ya guardado de la semana (solo los aumentos se bloquean).
 */
function influenzaAbastoSemana(fecha, nuevo) {
  const frascos = (_influenzaDistribucionCache || []).reduce((t, d) => t + Number(d.cantidad_frascos || 0), 0);
  if (frascos <= 0) return null;
  const rep = frascos * DOSIS_POR_FRASCO;
  const otras = (_influenzaCapturasCache || []).filter(r => r.fecha !== fecha).reduce((t, r) => t + frascoDosisDeCaptura(r), 0);
  const actual = (_influenzaCapturasCache || []).find(r => r.fecha === fecha);
  const previo = actual ? frascoDosisDeCaptura(actual) : 0;
  const total = otras + nuevo;
  return { frascos, rep, otras, previo, nuevo, total, exceso: total - rep, quedan: rep - total, sube: nuevo > previo };
}
window.influenzaAbastoSemana = influenzaAbastoSemana;

function influenzaValidarCaptura(selectedFecha) {
  const isSinMov = document.getElementById("chkSinMovimientoINF")?.checked || false;
  const valores = {};
  let reglaError = null;
  let excedeRubro = "";
  const reporteActual = _influenzaCapturasCache.find(r => r.fecha === selectedFecha);

  for (const rb of INFLUENZA_RUBROS) {
    const input = document.getElementById(`input_inf_${rb.id}`);
    const val = isSinMov ? 0 : Math.max(0, input ? parseInt(input.value, 10) || 0 : 0);
    valores[rb.id] = val;
    if (isSinMov) continue;

    const previo = Number(reporteActual?.valores?.[rb.id] || 0);
    const meta = Number(_influenzaMetasCache[rb.id] || 0);
    if (val > previo) {
      if (!meta) reglaError = reglaError || `${rb.grupo} ${rb.edad}: la unidad no tiene meta asignada en este rubro.`;
      const cal = reglaDosisRubro(rb, selectedFecha);
      if (cal) reglaError = reglaError || `${rb.grupo} ${rb.edad}: ${cal.texto}`;

      let acum = 0;
      _influenzaCapturasCache.forEach(r => {
        if (r.fecha !== selectedFecha) acum += Number(r.valores[rb.id] || 0);
      });
      if (meta > 0 && acum + val > meta && !excedeRubro) excedeRubro = `${rb.grupo} ${rb.edad}`;
    }
  }

  let error = reglaError;
  // Un reporte en ceros solo se guarda con «Sin movimiento»: así queda claro que no es un olvido.
  if (!error && !isSinMov && Object.values(valores).every(v => v === 0)) {
    error = "No hay dosis capturadas. Si esta semana no hubo aplicaciones, marca «Sin movimiento» para guardar el reporte en ceros.";
  }
  if (!error && excedeRubro) error = `No se puede guardar el reporte: ${excedeRubro} supera la meta asignada de tu unidad. Revisa los grupos marcados en rojo.`;
  if (!error && !isSinMov) {
    const ab = influenzaAbastoSemana(selectedFecha, Object.values(valores).reduce((t, v) => t + v, 0));
    if (ab && ab.sube && ab.exceso > 0) {
      const nfm = (n) => Math.round(n).toLocaleString("es-MX");
      error = `No se puede guardar el reporte: tu unidad tiene registradas ${nfm(ab.rep)} dosis (${nfm(ab.frascos)} ${ab.frascos === 1 ? "frasco" : "frascos"}) y con este reporte habría aplicado ${nfm(ab.total)} (te pasas por ${nfm(ab.exceso)}). Revisa que las cifras de esta semana estén bien tecleadas; si de verdad las aplicaste, pide a tu municipio o Jurisdicción que registre la entrega de frascos que te falta.`;
    }
  }
  if (!error) error = influenzaVentanaError(selectedFecha);
  return { error, valores, isSinMov };
}
window.influenzaValidarCaptura = influenzaValidarCaptura;

async function saveInfluenzaReport() {
  // Con «Sin movimiento» marcado y la unidad con las dos vacunas, un solo guardado deja Influenza y COVID-19 en ceros.
  // Ya NO se guarda COVID-19 en silencio: si la unidad tiene las dos vacunas y COVID-19 aún no tiene reporte esa semana, se pregunta.
  if (document.getElementById("chkSinMovimientoINF")?.checked && typeof _covidPanelListo !== "undefined" && _covidPanelListo
      && !(typeof _capturaVacuna !== "undefined" && _capturaVacuna === "COVID")) {
    const fSel = document.getElementById("influenza_semana")?.value;
    if (fSel && !capReporteGuardado(fSel, "COVID") && !capReporteGuardado(fSel, "INFLUENZA")) {
      const eleccion = await preguntarSinMovimientoCovid();
      if (eleccion === "AMBAS") return guardarSinMovimientoAmbas();
      if (eleccion !== "SOLO") return;   // cancelar: no se guarda nada
    }
  }
  if (typeof _capturaVacuna !== "undefined" && _capturaVacuna === "COVID") return guardarCovidDesdePanel();
  const selectedFecha = document.getElementById("influenza_semana").value;
  const nombre = document.getElementById("nombreINFLUENZA").value.trim();
  const campana = document.getElementById("influenza_campana").value;

  const cierre = influenzaEstadoCaptura(selectedFecha);
  if (!cierre.abierta) {
    showToast(cierre.motivo, false, "bad");
    return;
  }
  if (capBloqueadaPorGuardado(selectedFecha, "INFLUENZA")) {
    showToast("Este reporte ya está guardado. Presiona Editar si necesitas modificarlo.", false, "warn");
    return;
  }

  if (!nombre) {
    showToast("Por favor ingresa el nombre de quien reporta la captura.", false, "bad");
    return;
  }

  if (cierre.soloSinMov && !document.getElementById("chkSinMovimientoINF")?.checked) {
    showToast("El SIS de ese mes ya se envió o está programado: esta semana solo se puede guardar «Sin movimiento».", false, "bad");
    return;
  }

  const validacion = influenzaValidarCaptura(selectedFecha);
  if (validacion.error) {
    showToast(validacion.error, false, "bad");
    return;
  }
  const { isSinMov, valores } = validacion;

  const payload = {
    clues: USER.clues,
    unidad: USER.unidad,
    municipio: USER.municipio,
    fecha: selectedFecha,
    anio_campana: campana,
    valores,
    capturado_por: nombre,
    editado_por: "UNIDAD",
    sin_movimiento: isSinMov
  };

  const totalDosisEstaSemana = Object.values(valores).reduce((s, v) => s + Number(v || 0), 0);
  const rubrosCapturados = Object.values(valores).filter(v => Number(v) > 0).length;
  const metaTotal = Object.values(_influenzaMetasCache).reduce((s, v) => s + Number(v || 0), 0);
  
  // Acumulado general antes de este reporte
  const acumPrevio = {};
  INFLUENZA_RUBROS.forEach(rb => {
    acumPrevio[rb.id] = 0;
    _influenzaCapturasCache.forEach(r => {
      if (r.fecha !== selectedFecha) acumPrevio[rb.id] += Number(r.valores[rb.id] || 0);
    });
  });
  const totalAcumPrevio = Object.values(acumPrevio).reduce((s, v) => s + v, 0);
  const totalConNuevo = totalAcumPrevio + totalDosisEstaSemana;
  const avanceGlobal = metaTotal > 0 ? Math.round((totalConNuevo / metaTotal) * 100) : 0;

  const runCaptureMsg = isSinMov ? "Registrando sin movimiento..." : "Registrando reporte semanal de Influenza...";
  const runCaptureSuccess = isSinMov ? "✅ Sin movimiento de Influenza registrado" : `✅ Reporte guardado · ${totalDosisEstaSemana} dosis esta semana · Avance global: ${avanceGlobal}%`;
  const runCaptureEventMsg = isSinMov ? `Captura semana ${selectedFecha} marcada Sin Movimiento.` : `Captura semana ${selectedFecha}: ${totalDosisEstaSemana} dosis en ${rubrosCapturados} rubros. Avance acumulado: ${avanceGlobal}%.`;

  await AppService.runCapture({
    btnId: "btnSaveINFLUENZA",
    title: "Guardando reporte",
    msg: runCaptureMsg,
    successMsg: runCaptureSuccess,
    eventTitle: "Influenza",
    eventMsg: runCaptureEventMsg,
    action: async () => {
      const res = await AppService.call("saveinfluenza_captura", payload);
      _infSinMovReabierto = null;
      _capEdicion = null;
      try { localStorage.setItem(`sirevaq_inf_nombre_${USER?.clues}`, nombre); } catch (e) { /* sin almacenamiento */ }
      await loadInfluenzaUnitData();
      const folioGuardado = res?.folio || influenzaFolio(_influenzaCapturasCache.find(r => r.fecha === selectedFecha));
      if (folioGuardado) showToast(`Folio del reporte: ${folioGuardado}`, true, "info");
      updateInfluenzaWeekBtnLabel(selectedFecha);
      renderInfluenzaWeekPicker();
      updateInfluenzaSinMovimientoUI();
      renderCaptureGrid();
      loadInfluenzaHistoryList();
      const sinMovimientoVisual = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (typeof confetti === 'function' && !sinMovimientoVisual) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
      }
      return res;
    }
  });
}


// --- LÓGICA DE ADMINISTRACIÓN Y MUNICIPIOS ---

async function refreshInfluenzaAdminPanel() {
  // Manejador de subpestañas
  initInfluenzaSubtabs();
  vacunaPintarSelectores();   // respeta la vacuna elegida: con COVID-19 solo Metas y Frascos

  // Cargar configuración de fechas
  await loadCampaignConfig();

  const metaCampSelect = document.getElementById("metaCampaignSelect");
  if (metaCampSelect) {
    metaCampSelect.removeEventListener("change", handleMetaCampaignSelectChange);
    metaCampSelect.addEventListener("change", handleMetaCampaignSelectChange);
  }

  // Cargar metas de la campaña y catálogo de unidades
  await loadInfluenzaAdminData();

  // Poblar Filtros
  await populateInfluenzaAdminFilters();

  // Renderizar la sección activa
  renderActiveAdminSection();
}

function initInfluenzaSubtabs() {
  const tabs = ["subtabInfluenzaAvances", "subtabInfluenzaValidacion", "subtabInfluenzaCobertura", "subtabCovidAvance", "subtabInfluenzaMetas", "subtabInfluenzaFrascos", "subtabInfluenzaConfig"];
  
  // Inicializar estado de visibilidad
  tabs.forEach(t => {
    const el = document.getElementById(t);
    const targetSec = t.replace("subtab", "sec");
    if (el && targetSec) {
      const secEl = document.getElementById(targetSec);
      if (secEl) {
        if (el.classList.contains("active")) {
          secEl.style.setProperty("display", "flex", "important");
        } else {
          secEl.style.setProperty("display", "none", "important");
        }
      }
    }
  });

  // Semántica de pestañas para lectores de pantalla (el estado activo ya no es solo visual)
  const contTabs = document.getElementById("influenzaAdminTabsContainer");
  if (contTabs) {
    contTabs.setAttribute("role", "tablist");
    contTabs.setAttribute("aria-label", "Secciones de Temporada invernal");
  }
  const syncAriaTabs = () => {
    tabs.forEach(x => {
      const b = document.getElementById(x);
      if (!b) return;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", b.classList.contains("active") ? "true" : "false");
      b.setAttribute("aria-controls", x.replace("subtab", "sec"));
      b.tabIndex = b.classList.contains("active") ? 0 : -1;
      b.querySelectorAll(".material-symbols-rounded").forEach(i => i.setAttribute("aria-hidden", "true"));
      const panel = document.getElementById(x.replace("subtab", "sec"));
      if (panel) {
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", x);
      }
    });
  };
  syncAriaTabs();
  if (contTabs && window.MutationObserver && !contTabs.dataset.ariaObs) {
    contTabs.dataset.ariaObs = "1";
    new MutationObserver(syncAriaTabs).observe(contTabs, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }

  tabs.forEach(t => {
    const el = document.getElementById(t);
    if (el) {
      // Flechas izquierda/derecha, Inicio y Fin entre pestañas visibles
      el.addEventListener("keydown", (ev) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) return;
        const visibles = tabs.map(x => document.getElementById(x)).filter(b => b && b.offsetParent !== null);
        const i = visibles.indexOf(el);
        if (i < 0) return;
        let j = i;
        if (ev.key === "ArrowRight") j = (i + 1) % visibles.length;
        if (ev.key === "ArrowLeft") j = (i - 1 + visibles.length) % visibles.length;
        if (ev.key === "Home") j = 0;
        if (ev.key === "End") j = visibles.length - 1;
        ev.preventDefault();
        visibles[j].focus();
        visibles[j].click();
      });
      el.onclick = () => {
        tabs.forEach(x => {
          document.getElementById(x)?.classList.remove("active");
        });
        el.classList.add("active");
        syncAriaTabs();

        // Ocultar todas las secciones
        const sections = ["secInfluenzaAvances", "secInfluenzaValidacion", "secInfluenzaCobertura", "secCovidAvance", "secInfluenzaMetas", "secInfluenzaFrascos", "secInfluenzaConfig"];
        sections.forEach(s => {
          const sec = document.getElementById(s);
          if (sec) sec.style.setProperty("display", "none", "important");
        });

        const targetSec = t.replace("subtab", "sec");
        const secEl = document.getElementById(targetSec);
        if (secEl) secEl.style.setProperty("display", "flex", "important");

        if (typeof syncTabGroupIndicator === 'function') {
          syncTabGroupIndicator('#influenzaAdminTabsContainer');
        }

        if (t !== "subtabInfluenzaAvances") infSoltarTodos();
        renderActiveAdminSection();
      };
    }
  });

  // Inicializar indicador
  setTimeout(() => {
    if (typeof syncTabGroupIndicator === 'function') {
      syncTabGroupIndicator('#influenzaAdminTabsContainer');
    }
  }, 150);
}

let _adminMetasArray = [];
let _adminCapturasArray = [];
let _adminFrascosArray = [];
// Lotes reales por unidad y entrega: los asigna Requisiciones (solo lectura aquí).
let _adminLotesEntregas = [];
let _allUnidades = [];

// ─── Vacuna activa en Distribución de Metas y Control de Frascos ───────────────────────────────────────────
// INFLUENZA usa las tablas y rubros de siempre. COVID usa covid_metas / covid_remesas /
// covid_distribucion_frascos (supabase/covid_metas_frascos.sql) con sus 6 rubros, y los frascos se reparten
// por MARCA (Moderna 5 dosis, Pfizer 6): remesasVista()/frascosVista() ya traen solo la marca elegida.
let _vacuna = "INFLUENZA";          // "INFLUENZA" | "COVID"
let _marcaCovid = "MODERNA";        // "MODERNA" | "PFIZER"
let _covidMetasArray = [];
let _covidRemesasAll = [];
let _covidFrascosAll = [];
let _covidCapturasAll = [];   // reportes semanales de COVID-19 de todas las unidades (para la cobertura)
let _covidDesechadasAll = [];   // dosis desechadas según el Movimiento (unidad, mes y marca)
let _covidLotesAll = [];   // lotes reales por marca/unidad/entrega (los asigna Requisiciones)

function esCovid() { return _vacuna === "COVID"; }
// Factor de pérdida de COVID (dosis de 0.5 mL, fila JURISDICCION de covid_metas): sube lo que se debe RECIBIR
// en cada destino/unidad en la misma proporción; no cambia la meta de aplicación.
function covidFactor() {
  const rec = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
  return CovidFrascos.factorPerdida((rec && rec.metas) || {});
}
function rubrosMetas() { return esCovid() ? CovidFrascos.RUBROS : INFLUENZA_RUBROS; }
function metasVista() { return esCovid() ? _covidMetasArray : _adminMetasArray; }
function remesasVista() { return esCovid() ? _covidRemesasAll.filter(r => r.marca === _marcaCovid) : _adminRemesasArray; }
function frascosVista() { return esCovid() ? _covidFrascosAll.filter(d => d.marca === _marcaCovid) : _adminFrascosArray; }
function lotesVista() { return esCovid() ? _covidLotesAll.filter(l => l.marca === _marcaCovid) : _adminLotesEntregas; }
function dosisFrasco() { return esCovid() ? CovidFrascos.dosisPorFrasco(_marcaCovid) : DOSIS_POR_FRASCO; }
function vacunaEtiqueta() {
  return esCovid() ? `COVID-19 ${_marcaCovid === "PFIZER" ? "Pfizer" : "Moderna"}` : "influenza";
}
// Cada rubro de COVID pediátrico (0.25 mL) cuenta la mitad de una dosis de 0.5 mL.
function metaPesoRubro(rbId) { return esCovid() && (rbId === "c1" || rbId === "c2") ? 0.5 : 1; }

async function loadInfluenzaAdminData() {
  try {
    const campana = document.getElementById("metaCampaignSelect").value;
    
    // 1. Cargar metas
    const resMetas = await AppService.call("getinfluenza_metas", { anio_campana: campana });
    _adminMetasArray = resMetas.data || [];

    // 2. Cargar capturas
    const resCapturas = await AppService.call("getinfluenza_capturas", { anio_campana: campana });
    _adminCapturasArray = resCapturas.data || [];

    // 3. Cargar catálogo de unidades
    const { data: units } = await window.supabase.from("unidades").select("clues, unidad, municipio").eq("activo", "SI");
    // Siempre por CLUES: todas las listas que salen de aquí (selectores, tablas, exportaciones) heredan ese orden.
    _allUnidades = (units || []).slice().sort((a, b) => String(a.clues).localeCompare(String(b.clues)));

    // 4. Cargar entregas de frascos
    const resFrascos = await AppService.call("getinfluenza_distribucion", { anio_campana: campana });
    _adminFrascosArray = resFrascos.data || [];

    // 5. Entregas (remesas) repartidas por Jurisdicción
    const resRemesas = await AppService.call("getinfluenza_remesas", { anio_campana: campana });
    _adminRemesasArray = resRemesas.data || [];

    // 5b. COVID-19 (solo cuando es la vacuna elegida; ver loadCovidAdminData)
    if (esCovid()) await loadCovidAdminData(campana);

    // 6. Lotes asignados en Requisiciones (si falla no impide repartir: solo no se muestran)
    try {
      const resLotes = await AppService.call("getinfluenza_lotes_entregas", { anio_campana: campana }, { silent: true });
      _adminLotesEntregas = resLotes.data || [];
    } catch (e) {
      _adminLotesEntregas = [];
    }
  } catch (err) {
    console.error("Error al cargar datos administrativos de Influenza:", err);
  }
}

async function loadCovidAdminData(campana) {
  const camp = campana || document.getElementById("metaCampaignSelect")?.value || "";
  try {
    const [m, d, r] = await Promise.all([
      AppService.call("getcovid_metas", { anio_campana: camp }),
      AppService.call("getcovid_distribucion", { anio_campana: camp }),
      AppService.call("getcovid_remesas", { anio_campana: camp })
    ]);
    _covidMetasArray = m.data || [];
    if (typeof _covidAvance !== "undefined") _covidAvance.cargado = false;   // el Avance se vuelve a pedir al SIS
    _covidFrascosAll = d.data || [];
    _covidRemesasAll = r.data || [];
    try {
      const c = await AppService.call("getcovid_capturas", { anio_campana: camp }, { silent: true });
      _covidCapturasAll = c.data || [];
    } catch (eCap) {
      _covidCapturasAll = [];
    }
    try {
      const x = await AppService.call("getcovid_desechadas", { anio_campana: camp }, { silent: true });
      _covidDesechadasAll = x.data || [];
    } catch (eDes) {
      _covidDesechadasAll = [];
    }
    try {
      const l = await AppService.call("getcovid_lotes_entregas", { anio_campana: camp }, { silent: true });
      _covidLotesAll = l.data || [];
    } catch (eLotes) {
      _covidLotesAll = [];
    }
  } catch (err) {
    console.error("Error al cargar datos de COVID-19:", err);
    _covidMetasArray = []; _covidFrascosAll = []; _covidRemesasAll = [];
    showToast("No se pudieron cargar los datos de COVID-19.", false, "bad");
  }
}

// Cambia de vacuna (o de marca de COVID) en Distribución de Metas y Control de Frascos.
async function vacunaElegir(vacuna, marca) {
  const cambioVacuna = vacuna !== _vacuna;
  _vacuna = vacuna;
  if (marca) _marcaCovid = marca;
  _remesaState = { numero: null, fijos: {}, editados: new Set(), tocados: new Set() };
  _muniRepartoState = { numero: null, fijos: {}, editados: new Set(), tocados: new Set() };
  const perdidaInp = document.getElementById("covidPerdidaInput");
  if (perdidaInp) delete perdidaInp.dataset.sucio;
  if (cambioVacuna) {
    // El reporte abierto en "Corregir reportes" es de la otra vacuna: se cierra y se vuelve al listado.
    document.getElementById("validationReportContent")?.classList.add("hidden");
    document.getElementById("validationDashboard")?.classList.remove("hidden");
    _currentValidationReport = null;
    _valUltimaClues = null;
    _valIrAClues = null;
  }
  if (esCovid() && cambioVacuna) await loadCovidAdminData();
  vacunaPintarSelectores();
  renderActiveAdminSection();
}

function vacunaPintarSelectores() {
  document.querySelectorAll(".vac-seg").forEach(seg => {
    seg.querySelectorAll("[data-vac]").forEach(b => {
      const on = b.dataset.vac === _vacuna;
      b.classList.toggle("activo", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (!b.dataset.bound) {
        b.dataset.bound = "1";
        b.addEventListener("click", () => vacunaElegir(b.dataset.vac));
      }
    });
  });
  ["frascosBatchTbody", "remesaTbody"].forEach(id => {
    const t = document.getElementById(id) && document.getElementById(id).closest("table");
    if (t) { t.dataset.vac = esCovid() ? "COVID" : "INFLUENZA"; t.dataset.marca = _marcaCovid; }
  });
  const barraMarca = document.getElementById("frascosMarcaBar");
  if (barraMarca) barraMarca.style.display = esCovid() ? "" : "none";
  const botonesMarca = [...document.querySelectorAll(".marca-btn")];
  botonesMarca.forEach(b => {
    const on = b.dataset.marca === _marcaCovid;
    b.classList.toggle("activo", on);
    b.setAttribute("aria-checked", on ? "true" : "false");
    b.tabIndex = on ? 0 : -1;
    if (!b.dataset.bound) {
      b.dataset.bound = "1";
      b.addEventListener("click", () => vacunaElegir("COVID", b.dataset.marca));
      // radiogroup: las flechas cambian de marca
      b.addEventListener("keydown", (ev) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) return;
        ev.preventDefault();
        const otro = botonesMarca.find(x => x !== b);
        if (otro) { otro.focus(); vacunaElegir("COVID", otro.dataset.marca); }
      });
    }
  });
  document.querySelectorAll(".vac-marca").forEach(sel => {
    sel.value = _marcaCovid;
    if (!sel.dataset.bound) {
      sel.dataset.bound = "1";
      sel.addEventListener("change", () => vacunaElegir("COVID", sel.value));
    }
  });
  ["#frascosJurisPanel thead th:nth-child(2)", "#influenzaFrascosDeliveryForm thead th:nth-child(2)"].forEach(sel => {
    const th = document.querySelector(sel);
    if (th) th.textContent = esCovid() ? "Meta + pérdida (dosis)" : "Meta (dosis)";
  });
  const nota = document.getElementById("frascosVacunaNota");
  if (nota) {
    nota.style.display = esCovid() ? "" : "none";
    nota.innerHTML = _marcaCovid === "PFIZER"
      ? "<b>COVID-19 · Pfizer</b>: solo adultos (0.5 mL); 1 frasco = 6 dosis. Se reparte en proporción a la meta de adultos (5-59 años con riesgo, 60+, embarazadas y personal de salud)."
      : "<b>COVID-19 · Moderna</b>: pediátrica (0.25 mL) y adulto (0.5 mL); 1 frasco = 5 dosis de 0.5 mL (las pediátricas de 0.25 mL cuentan la mitad). La meta es solo referencia: no limita lo que entrega la federación (sí pasa lo mismo con Pfizer).";
  }
  temporadaAplicarVacuna();
}

// Subpestañas que solo existen para Influenza (captura semanal, reportes por semana y fechas de
// campaña). Con COVID-19 el panel muestra únicamente lo suyo: Distribución de Metas y Control de Frascos.
const TEMPORADA_SOLO_INFLUENZA = ["subtabInfluenzaConfig"];
function temporadaAplicarVacuna() {
  TEMPORADA_SOLO_INFLUENZA.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("tinv-oculta", esCovid());
  });
  const avanceCovid = document.getElementById("subtabCovidAvance");
  if (avanceCovid) avanceCovid.classList.toggle("tinv-oculta", !esCovid());
  // Si estaba en una subpestaña que la vacuna elegida no tiene, pasa a su primera (Avance COVID-19 / Concentrado).
  if (esCovid() && TEMPORADA_SOLO_INFLUENZA.some(id => document.getElementById(id)?.classList.contains("active"))) {
    const destino = document.getElementById("subtabCovidAvance") || document.getElementById("subtabInfluenzaMetas");
    if (destino) destino.click();
  } else if (!esCovid() && avanceCovid && avanceCovid.classList.contains("active")) {
    const av = document.getElementById("subtabInfluenzaAvances");
    if (av) av.click();
  }
  if (typeof syncTabGroupIndicator === "function" && document.getElementById("influenzaAdminTabsContainer")) {
    syncTabGroupIndicator("#influenzaAdminTabsContainer");
  }
}

async function populateInfluenzaAdminFilters() {
  const muniSelect = document.getElementById("adminInfluenzaMuni");
  const semInicioSelect = document.getElementById("adminInfluenzaSemanaInicio");
  const semFinSelect = document.getElementById("adminInfluenzaSemanaFin");

  if (!muniSelect) return;

  const role = USER.rol.toUpperCase();
  const allowedMunis = USER.municipiosAllowed || [USER.municipio];

  const scopeBox = document.getElementById("adminInfluenzaExportScopeBox");
  if (scopeBox) {
    if (role === "ADMIN" || role === "JURISDICCIONAL") {
      scopeBox.style.setProperty("display", "block", "important");
    } else {
      scopeBox.style.setProperty("display", "none", "important");
    }
  }

  // Municipios
  let munis = ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"];
  if (role === "MUNICIPAL") {
    munis = munis.filter(m => allowedMunis.includes(m.toUpperCase()));
  }

  muniSelect.innerHTML = munis.map(m => `<option value="${m}">${m === "MARQUES" ? "EL MARQUÉS" : m}</option>`).join("");
  if (INF_ROLES_JURIS.includes(role)) {
    // Jurisdicción/Admin: primera opción del filtro para ver el avance de toda la jurisdicción (4 municipios + hospitales)
    muniSelect.insertAdjacentHTML("afterbegin", `<option value="${INF_TODOS}">Todos los municipios y hospitales</option>`);
    // Los hospitales van al final, como destinos propios (no son parte de ningún municipio)
    muniSelect.insertAdjacentHTML("beforeend", FRASCO_DESTINOS.filter(d => d.hospital).map(d => `<option value="${INF_HOSP}${d.id}">${d.label} (hospital)</option>`).join(""));
    muniSelect.value = munis[0];
  }
  muniSelect.removeEventListener("change", updateCluesFilterAndRender);
  muniSelect.addEventListener("change", updateCluesFilterAndRender);

  // Semanas
  const weeks = generateCampaignWeeks();
  const optionsHtml = weeks.map(w => `<option value="${w.fecha}">${w.label}</option>`).join("");

  if (semInicioSelect && semFinSelect) {
    semInicioSelect.innerHTML = optionsHtml;
    semFinSelect.innerHTML = optionsHtml;

    if (weeks.length > 0) {
      semInicioSelect.value = weeks[0].fecha;
      semFinSelect.value = weeks[weeks.length - 1].fecha;
    }

    semInicioSelect.removeEventListener("change", renderAvancesAndConcentrados);
    semInicioSelect.addEventListener("change", renderAvancesAndConcentrados);
    semFinSelect.removeEventListener("change", renderAvancesAndConcentrados);
    semFinSelect.addEventListener("change", renderAvancesAndConcentrados);
  }

  await updateCluesFilterAndRender();
}

async function updateCluesFilterAndRender() {
  const muniVal = document.getElementById("adminInfluenzaMuni").value;
  const units = _allUnidades.filter(u => u.municipio.toUpperCase() === muniVal.toUpperCase());
  
  // Rellenar el selector oculto de la pestaña de reportes
  const valCluesSelect = document.getElementById("validationInfluenzaClues");
  if (valCluesSelect) {
    valCluesSelect.innerHTML = units.map(u => `<option value="${u.clues}">${u.unidad} (${u.clues})</option>`).join("");
  }

  renderAvancesAndConcentrados();
}

function renderActiveAdminSection() {
  const advancesTab = document.getElementById("subtabInfluenzaAvances");
  const validationTab = document.getElementById("subtabInfluenzaValidacion");
  const coberturaTab = document.getElementById("subtabInfluenzaCobertura");
  const metasTab = document.getElementById("subtabInfluenzaMetas");
  const frascosTab = document.getElementById("subtabInfluenzaFrascos");
  const configTab = document.getElementById("subtabInfluenzaConfig");
  const covidAvanceTab = document.getElementById("subtabCovidAvance");

  if (covidAvanceTab && covidAvanceTab.classList.contains("active")) {
    renderCovidAvance();
  } else if (advancesTab && advancesTab.classList.contains("active")) {
    renderAvancesAndConcentrados();
  } else if (validationTab && validationTab.classList.contains("active")) {
    initValidationTab();
  } else if (coberturaTab && coberturaTab.classList.contains("active")) {
    initCoberturaTab();
  } else if (metasTab && metasTab.classList.contains("active")) {
    renderMetasConfigurationGrid();
  } else if (frascosTab && frascosTab.classList.contains("active")) {
    renderFrascosDistribution();
  } else if (configTab && configTab.classList.contains("active")) {
    renderCampaignConfigScreen();
  }
}

// Helper to map cut date to month and week number in template
function mapDateToMonthAndWeek(fechaStr) {
  const d = new Date(fechaStr + "T12:00:00");
  const monthNames = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  const monthName = monthNames[d.getMonth()];
  
  const year = d.getFullYear();
  const month = d.getMonth();
  const fridays = [];
  const temp = new Date(year, month, 1, 12, 0, 0);
  while (temp.getMonth() === month) {
    if (temp.getDay() === 5) {
      fridays.push(temp.getDate());
    }
    temp.setDate(temp.getDate() + 1);
  }
  
  // Un viernes es su número de viernes del mes; el corte de fin de mes entre semana va en la columna que sigue.
  const day = d.getDate();
  return {
    month: monthName,
    weekNumInMonth: fridays.filter(f => f < day).length + 1
  };
}

// Versión para el propio botón de la unidad (Historial de Reportes): reusa
// la misma plantilla/lógica de exportUnitReportExcel, pero lee de las
// cachés que SÍ están pobladas en el flujo de captura de la unidad
// (_influenzaMetasCache/_influenzaCapturasCache, ya filtradas a USER.clues
// desde loadInfluenzaUnitData) en vez de _adminMetasArray/_adminCapturasArray
// (cachés de un panel admin -- exportUnitReportExcel nunca llegó a
// conectarse a ningún botón en el repo).
async function exportInfluenzaExcelOficialUnidad() {
  try {
    showToast("Generando reporte de Excel...", true, "info");
    await window.ensureLibsLoaded("exceljs");

    // Plantilla Individual 2026-2027: hoja resumen (logro / meta / %) + una hoja por mes con columna por semana.
    const response = await fetch(encodeURI("./Formatos/Análisis_Meta_Logro_Influenza_2026-2027_UNIDAD_DE_SALUD_Individual.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de Excel.");
    const plantilla = await response.arrayBuffer();

    const fechaCorte = document.getElementById("influenza_semana")?.value || new Date().toISOString().split("T")[0];
    const capturas = (_influenzaCapturasCache || []).filter(c => c.fecha <= fechaCorte);
    const { wb, omitidas } = await window.InfluenzaMetaLogroExport.construirLibroUnidad({
      ExcelJS, plantilla, rubroIds: INFLUENZA_RUBROS.map(r => r.id),
      metas: _influenzaMetasCache || {}, capturas,
      titulo: `${USER.unidad} (${USER.clues}) · Corte al ${fechaCorte.split("-").reverse().join("/")}`, temporada: campaignSeasonLabel()
    });

    const buffer = await hojasCarta(wb).xlsx.writeBuffer();
    descargarLibroXlsx(buffer, `Análisis_Meta_Logro_Influenza_${campaignSeasonLabel()}_${String(USER.unidad || '').replace(/ /g, "_")}_${fechaCorte}.xlsx`);
    showToast(omitidas.length
      ? `Excel descargado. ${omitidas.length} semana(s) quedan fuera por caer en un mes sin hoja en la plantilla.`
      : "Reporte Excel descargado exitosamente.", true, omitidas.length ? "warn" : "good");
  } catch (err) {
    console.error("Error al exportar reporte Excel (unidad):", err);
    showToast("Error al generar el archivo Excel.", false, "bad");
  }
}

function descargarLibroXlsx(buffer, nombre) {
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = nombre;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

/**
 * Excel Meta-Logro (plantilla Municipal_Jurisdiccional) del ámbito que se ve en el tablero de Indicadores:
 * una columna LOGRO | META | % por unidad (municipio elegido), por municipio y hospital (jurisdicción), con
 * semáforo en el avance. Usa las mismas cifras que el tablero (window._infIndicadoresDatos).
 */
async function exportInfluenzaMetaLogroPlantilla() {
  const d = window._infIndicadoresDatos;
  const T = covDatosExport();
  const conInf = !!(d && d.entidades && d.entidades.length);
  if (!conInf && !T) { showToast("Primero abre el tablero de la temporada invernal (con meta asignada) para generar el Excel.", false, "warn"); return; }
  try {
    showToast("Generando Excel de Meta-Logro...", true, "info");
    await window.ensureLibsLoaded("exceljs");
    const response = await fetch(encodeURI("./Formatos/Análisis_Meta_Logro_Influenza_2026-2027_UNIDAD_DE_SALUD_Municipal_Jurisdiccional.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de Excel.");
    const plantilla = await response.arrayBuffer();
    const campana = d ? d.campana : T.camp;
    const ambito = d ? d.ambito : T.ambito;
    const nivel = d ? d.nivel : T.nivel;
    const fechaCorte = d ? d.fechaCorte : T.cal.hoy;
    const temporada = String(campana || "").replace(/^Campa.a Influenza\s*/i, "") || campaignSeasonLabel();
    const titulo = `${ambito} · Corte al ${String(fechaCorte).split("-").reverse().join("/")}`;
    const nombreTotal = nivel === "JURIS" ? "TOTAL JURISDICCIÓN" : "TOTAL";
    // Influenza y COVID-19 van en el mismo libro, cada una en una hoja con el formato de la plantilla oficial.
    const wb = conInf
      ? await window.InfluenzaMetaLogroExport.construirLibroEntidades({ ExcelJS, plantilla, rubroIds: INFLUENZA_RUBROS.map(r => r.id), entidades: d.entidades, titulo, temporada, nombreTotal })
      : new ExcelJS.Workbook();
    if (T) {
      const respCov = await fetch(encodeURI(COVID_PLANTILLA_URL));
      if (!respCov.ok) throw new Error("No se pudo cargar la plantilla de COVID-19.");
      const plantillaCovid = await respCov.arrayBuffer();
      await window.InfluenzaMetaLogroExport.agregarHojaCovid({ ExcelJS, wb, plantilla: plantillaCovid, rubros: CovidFrascos.RUBROS, entidades: T.cov.plantilla, titulo, temporada, nombreTotal });
    }
    const limpio = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const que = conInf && T ? "Temporada_Invernal" : (conInf ? "Influenza" : "COVID19");
    descargarLibroXlsx(await hojasCarta(wb).xlsx.writeBuffer(), `Meta_Logro_${que}_${limpio(temporada)}_${limpio(ambito)}_${fechaCorte}.xlsx`);
    showToast("Excel de Meta-Logro descargado.", true, "good");
  } catch (err) {
    console.error("Error al exportar Meta-Logro (plantilla):", err);
    showToast("No se pudo generar el Excel de Meta-Logro.", false, "bad");
  }
}
window.exportInfluenzaMetaLogroPlantilla = exportInfluenzaMetaLogroPlantilla;

async function exportUnitReportExcel(report, fecha) {
  try {
    showToast("Generando reporte de Excel...", true, "info");
    
    const response = await fetch(encodeURI("./Formatos/Análisis_Meta_Logro_Influenza_2025-2026_UNIDAD_DE_SALUD.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de Excel.");
    const arrayBuffer = await response.arrayBuffer();
    
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    
    const unitMetaRecord = _adminMetasArray.find(m => m.clues === report.clues);
    const sheetMeta = wb.getWorksheet('ANÁLIS DE META-LOGRO') || wb.worksheets[1];
    
    if (sheetMeta) {
      sheetMeta.getCell('A5').value = `Meta-Logro de Vacuna Anti Influenza Estacional Temporada Invernal ${campaignSeasonLabel()} - ${report.unidad} (${report.clues})`;
      
      INFLUENZA_RUBROS.forEach((rb, idx) => {
        // Meta
        const metaVal = unitMetaRecord ? (unitMetaRecord.metas[rb.id] || 0) : 0;
        sheetMeta.getCell(9 + idx, 8).value = Number(metaVal);
        
        // Logro (Suma de acumulado histórico de la unidad hasta la fecha seleccionada)
        let totalLogro = 0;
        _adminCapturasArray.forEach(c => {
          if (c.clues === report.clues && c.fecha <= report.fecha) {
            totalLogro += Number(c.valores[rb.id] || 0);
          }
        });
        sheetMeta.getCell(9 + idx, 7).value = totalLogro;
      });
      
      // Cambiar fórmula del total general G55 a suma local ya que no hay hojas mensuales
      sheetMeta.getCell('G55').value = { formula: 'SUM(G9:G54)' };
    }
    
    // Eliminar hojas que no correspondan
    const sheetsToRemove = ['INSTRUCTIVO', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE', 'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO'];
    sheetsToRemove.forEach(name => {
      const sh = wb.getWorksheet(name);
      if (sh) wb.removeWorksheet(sh.id);
    });
    
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Análisis_Meta_Logro_Influenza_${campaignSeasonLabel()}_${report.unidad.replace(/ /g, "_")}_${fecha}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Reporte Excel descargado exitosamente.", true, "good");
  } catch (err) {
    console.error("Error al exportar reporte Excel:", err);
    showToast("Error al generar el archivo Excel.", false, "bad");
  }
}


// 1. AVANCES Y CONCENTRADOS ADMIN/MUNI
let _currentEditingReport = null;

// ─── Concentrado de Avances (Influenza y COVID-19) ───────────────────────────────────────────────────────
// Todo se calcula por UNIDAD (clues) del ámbito elegido: un municipio o, para Jurisdicción/Admin, toda la
// jurisdicción. Así los hospitales (HENM y NHGQ, cuyos frascos se registran como destino propio) entran en las
// cuentas de Querétaro, y las dosis, la meta y los frascos siempre hablan de las mismas unidades.
const INF_ROLES_JURIS = ["ADMIN", "JURISDICCIONAL", "VISUALIZADOR_JURISDICCIONAL"];
// Opción «Todos los municipios y hospitales» del selector de Municipio (solo Admin/Jurisdicción, solo en Avances).
const INF_TODOS = "__JURIS__";
const INF_HOSP = "__HOSP__";   // prefijo de las opciones de hospital (HENM, NHGQ) del mismo selector
let _muniReal = "";   // último municipio real elegido: a él se vuelve al salir de Avances
// Tonos del avance: se compara contra lo esperado a la fecha (tiempo transcurrido de la campaña), no contra 95 %.
const INF_TONO = {
  ok:   { fg: "#065f46", bg: "#d1fae5", bd: "#6ee7b7", bar: "#10b981", txt: "Al corriente" },
  warn: { fg: "#92400e", bg: "#fef3c7", bd: "#fcd34d", bar: "#f59e0b", txt: "Por debajo" },
  bad:  { fg: "#9f1239", bg: "#ffe4e6", bd: "#fda4af", bar: "#f43f5e", txt: "Rezagado" },
  none: { fg: "#475569", bg: "#f1f5f9", bd: "#cbd5e1", bar: "#94a3b8", txt: "Sin meta" }
};

/** Opciones que solo existen en Avances (Todos y los hospitales): el resto del panel las lee como un municipio y no las entiende. */
function infEsSoloAvances(v) { return v === INF_TODOS || String(v || "").startsWith(INF_HOSP); }

function infAmbito() {
  const raw = String(document.getElementById("adminInfluenzaMuni")?.value || "");
  const muni = raw.toUpperCase();
  const esJurisRol = INF_ROLES_JURIS.includes(String(USER?.rol || "").toUpperCase());
  if (esJurisRol && raw.startsWith(INF_HOSP)) {
    const h = FRASCO_DESTINOS.find(d => d.hospital && d.id === raw.slice(INF_HOSP.length));
    if (h) return { juris: false, hospital: h, muni: raw, etiqueta: `${h.label} (hospital)` };
  }
  const juris = raw === INF_TODOS && esJurisRol;
  return juris
    ? { juris: true, muni: "JURISDICCION", etiqueta: "Jurisdicción (municipios y hospitales)" }
    : { juris: false, muni, etiqueta: infMuniEtiqueta(muni) };
}

/** Los hospitales (HENM, NHGQ) son destinos aparte: no forman parte de las cuentas del municipio de Querétaro. */
function infEsHospital(u) { return FRASCO_DESTINOS.some(d => d.hospital && d.clues === u.clues); }

function infUnidadesAmbito(amb) {
  if (amb.hospital) return _allUnidades.filter(u => u.clues === amb.hospital.clues);
  return amb.juris
    ? _allUnidades.slice()
    : _allUnidades.filter(u => String(u.municipio).toUpperCase() === amb.muni && !infEsHospital(u));
}

/** Dosis de un reporte semanal. COVID-19: dosis equivalentes de 0.5 mL (las pediátricas de 0.25 mL cuentan la mitad). */
function infDosisReporte(c) {
  if (esCovid()) {
    const t = window.CovidCaptura ? window.CovidCaptura.porRubro(c.valores) : {};
    return CovidFrascos.RUBROS.reduce((s, r) => s + Number(t[r.id] || 0) * metaPesoRubro(r.id), 0);
  }
  return Object.values(c.valores || {}).reduce((s, v) => s + Number(v || 0), 0);
}

function infMetaRegistro(rec) {
  if (!rec || !rec.metas) return 0;
  return rubrosMetas().reduce((s, r) => s + Number(rec.metas[r.id] || 0) * metaPesoRubro(r.id), 0);
}

/** Meta de la unidad en las mismas unidades que las dosis. Un hospital de COVID-19 guarda su meta en el destino. */
function infMetaUnidad(u) {
  const arr = metasVista();
  const rec = arr.find(m => m.clues === u.clues);
  if (rec) return infMetaRegistro(rec);
  if (esCovid()) {
    const h = FRASCO_DESTINOS.find(d => d.hospital && d.clues === u.clues);
    if (h) return infMetaRegistro(arr.find(m => !m.clues && String(m.municipio).toUpperCase() === h.id));
  }
  return 0;
}

/** Datos de las unidades del ámbito: meta, dosis (acumuladas hasta `maxFecha`; las del filtro en `rango`) y frascos entregados. */
function infDatosAmbito(amb, minFecha, maxFecha) {
  const units = infUnidadesAmbito(amb);
  const porClues = {};
  units.forEach(u => { porClues[u.clues] = { u, meta: infMetaUnidad(u), rango: 0, acum: 0, frascos: 0, dosisFrascos: 0, ultima: "", marcas: { MODERNA: { frascos: 0, dosis: 0, apl: 0, rango: 0, des: 0 }, PFIZER: { frascos: 0, dosis: 0, apl: 0, rango: 0, des: 0 } } }; });
  // COVID-19: lo desechado (del Movimiento, por mes) hasta el mes de la semana final del filtro
  if (esCovid()) _covidDesechadasAll.forEach(d => {
    const f = porClues[d.clues];
    if (f && f.marcas[d.marca] && covidMesDe(d) <= String(maxFecha).slice(0, 7)) f.marcas[d.marca].des += Number(d.dosis) || 0;
  });
  infCapturasVista().forEach(c => {
    const f = porClues[c.clues];
    if (!f) return;
    const d = infDosisReporte(c);
    if (c.fecha <= maxFecha) f.acum += d;
    if (c.fecha >= minFecha && c.fecha <= maxFecha) f.rango += d;
    if (c.fecha > f.ultima) f.ultima = c.fecha;
    // COVID-19: aplicado de cada marca en dosis de 0.5 mL (las pediátricas c1/c2 valen media), mismo corte que el acumulado
    if (esCovid() && c.fecha <= maxFecha) Object.keys(f.marcas).forEach(m => {
      Object.entries((c.valores || {})[m] || {}).forEach(([r, v]) => {
        const eq = (Number(v) || 0) * (r === "c1" || r === "c2" ? 0.5 : 1);
        f.marcas[m].apl += eq;
        if (c.fecha >= minFecha) f.marcas[m].rango += eq;
      });
    });
  });
  (esCovid() ? _covidFrascosAll : _adminFrascosArray).forEach(d => {
    const f = porClues[d.clues];
    if (!f) return;
    const n = Number(d.cantidad_frascos || 0);
    f.frascos += n;
    const dosis = n * (esCovid() ? CovidFrascos.dosisPorFrasco(d.marca) : DOSIS_POR_FRASCO);
    f.dosisFrascos += dosis;
    if (esCovid() && f.marcas[d.marca]) { f.marcas[d.marca].frascos += n; f.marcas[d.marca].dosis += dosis; }
  });
  return Object.values(porClues);
}

/** Porcentaje esperado a hoy: tiempo transcurrido de la campaña (0-100). */
function infEsperadoPct() {
  const t0 = Date.parse((_campaignConfig.fecha_inicio || "") + "T12:00:00");
  const t1 = Date.parse((_campaignConfig.fecha_fin || "") + "T12:00:00");
  const t = Date.parse(influenzaHoy() + "T12:00:00");
  return (t1 > t0) ? Math.max(0, Math.min(100, (t - t0) * 100 / (t1 - t0))) : 0;
}

function infTonoAvanceAmbito(meta, pct, esperado) {
  if (!(meta > 0)) return "none";
  // Al corriente si va a ≥ 90 % de lo esperado; rezagado por debajo de 60 %. Con la campaña recién abierta
  // (esperado < 10 %) nada se califica como rezago.
  if (esperado < 10 || pct >= esperado * 0.9) return "ok";
  return pct >= esperado * 0.6 ? "warn" : "bad";
}

function infFmt(n, dec) {
  const v = Number(n) || 0;
  return v.toLocaleString("es-MX", { maximumFractionDigits: dec == null ? 1 : dec });
}

function infPill(tono, texto) {
  const t = INF_TONO[tono] || INF_TONO.none;
  return `<span style="display:inline-block;padding:2px 10px;border-radius:99px;font-size:10px;font-weight:800;background:${t.bg};color:${t.fg};border:1px solid ${t.bd};white-space:nowrap">${texto || t.txt}</span>`;
}

function infBarraPct(pct, tono) {
  const t = INF_TONO[tono] || INF_TONO.none;
  const w = Math.max(0, Math.min(100, pct));
  return `<div style="display:flex;align-items:center;gap:8px;justify-content:center"><div style="width:70px;height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden"><div style="height:100%;width:${w}%;background:${t.bar};border-radius:99px"></div></div><b style="min-width:44px;text-align:right;color:${t.fg};font-variant-numeric:tabular-nums">${infFmt(pct)}%</b></div>`;
}

/** Recuerda el último municipio real del selector (la opción «Todos» no cuenta como municipio). */
function infBindAmbito() {
  const sel = document.getElementById("adminInfluenzaMuni");
  if (sel && sel.value && !infEsSoloAvances(sel.value)) _muniReal = sel.value;
}

/** Las demás pestañas leen el selector como un municipio: al salir de Avances «Todos» vuelve al último municipio real. */
function infSoltarTodos() {
  const sel = document.getElementById("adminInfluenzaMuni");
  if (!sel || !infEsSoloAvances(sel.value)) return;
  const real = [...sel.options].find(o => !infEsSoloAvances(o.value) && o.value === _muniReal) || [...sel.options].find(o => !infEsSoloAvances(o.value));
  if (real) sel.value = real.value;
}

/** «2026-10-12» → «12/10/2026», igual que los selectores de fecha de la misma pantalla. */
function fechaDMA(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(f || "—");
}

function renderAvancesAndConcentrados() {
  const semInicioSelect = document.getElementById("adminInfluenzaSemanaInicio");
  const semFinSelect = document.getElementById("adminInfluenzaSemanaFin");
  if (!semInicioSelect || !semFinSelect) return;

  const semInicio = semInicioSelect.value;
  const semFin = semFinSelect.value;
  infBindAmbito();
  const amb = infAmbito();
  const cov = esCovid();

  const muniFrascosBox = document.getElementById("muniFrascosAnalisisBox");
  const muniTableContainer = document.getElementById("adminInfluenzaMunicipalTableContainer");
  const muniTbody = document.getElementById("adminInfluenzaMunicipalTbody");
  const unitDetailContainer = document.getElementById("adminInfluenzaUnitDetailContainer");

  if (unitDetailContainer) unitDetailContainer.classList.add("hidden");

  // COVID-19 exporta lo mismo que Influenza (simple, con unidades/municipios y por semana), sobre el formato oficial de Meta-Logro.
  const exportBox = document.getElementById("dropdownExportInfluenzaContainer");
  if (exportBox) exportBox.style.display = "";
  const scopeBox = document.getElementById("adminInfluenzaExportScopeBox");
  if (scopeBox) {
    const r = String(USER?.rol || "").toUpperCase();
    scopeBox.style.setProperty("display", (r === "ADMIN" || r === "JURISDICCIONAL") ? "block" : "none", "important");
  }

  const exportBtn = document.getElementById("btnExportInfluenzaConcentrado");
  if (exportBtn) exportBtn.onclick = () => { exportConcentradoSimpleExcel(); };
  const exportDetailedBtn = document.getElementById("btnExportConcentradoConUnidades");
  if (exportDetailedBtn) exportDetailedBtn.onclick = () => { exportConcentradoDetalladoUnidadesExcel(); };
  const exportSemanaBtn = document.getElementById("btnExportConcentradoPorSemana");
  if (exportSemanaBtn) exportSemanaBtn.onclick = () => { exportConcentradoPorSemanaExcel(); };

  const trigger = document.getElementById("btnExportInfluenzaDropdownTrigger");
  const menu = document.getElementById("exportInfluenzaMenu");
  if (trigger && menu) {
    const cerrarExport = (devolverFoco) => {
      menu.classList.add("hidden");
      trigger.setAttribute("aria-expanded", "false");
      if (devolverFoco) trigger.focus();
    };
    trigger.onclick = (e) => {
      e.stopPropagation();
      const abrir = menu.classList.contains("hidden");
      menu.classList.toggle("hidden", !abrir);
      trigger.setAttribute("aria-expanded", String(abrir));
      if (abrir) menu.querySelector("button")?.focus();
    };
    // Esc cierra y devuelve el foco; ↑ ↓ recorren las opciones (la primera es la más cercana al botón, la de abajo)
    menu.onkeydown = (e) => {
      const ops = [...menu.querySelectorAll("button")];
      const i = ops.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); cerrarExport(true); }
      else if (e.key === "ArrowUp") { e.preventDefault(); ops[(i + 1) % ops.length]?.focus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); ops[(i - 1 + ops.length) % ops.length]?.focus(); }
    };
    menu.onclick = (e) => { if (e.target.closest("button")) cerrarExport(false); };
    window._exportDropdownCerrar = () => cerrarExport(false);
    if (!window._exportDropdownOutsideClickListener) {
      window._exportDropdownOutsideClickListener = (e) => {
        const t = document.getElementById("btnExportInfluenzaDropdownTrigger"), m = document.getElementById("exportInfluenzaMenu");
        if (t && m && !t.contains(e.target) && !m.contains(e.target)) window._exportDropdownCerrar?.();
      };
      document.addEventListener("click", window._exportDropdownOutsideClickListener);
    }
  }

  if (muniFrascosBox) muniFrascosBox.style.setProperty("display", "block", "important");
  if (muniTableContainer) muniTableContainer.style.setProperty("display", "flex", "important");

  const minFecha = semInicio < semFin ? semInicio : semFin;
  const maxFecha = semInicio < semFin ? semFin : semInicio;

  updateInfluenzaDashboardVisuals(amb, minFecha, maxFecha);

  const filas = infDatosAmbito(amb, minFecha, maxFecha);
  const esperado = infEsperadoPct();
  const suma = (arr, k) => arr.reduce((s, f) => s + f[k], 0);
  const metaTot = suma(filas, "meta");
  const acumTot = suma(filas, "acum");
  const rangoTot = suma(filas, "rango");
  const frascosTot = suma(filas, "frascos");
  const dosisFrascosTot = suma(filas, "dosisFrascos");
  const pctTot = metaTot > 0 ? acumTot * 100 / metaTot : 0;
  const tonoTot = infTonoAvanceAmbito(metaTot, pctTot, esperado);
  // En resguardo = lo entregado menos lo aplicado hasta la semana final del filtro (acumulado: entregas y dosis son del mismo corte).
  const desTot = cov ? filas.reduce((s, f) => s + f.marcas.MODERNA.des + f.marcas.PFIZER.des, 0) : 0;
  const resguardoDosis = dosisFrascosTot - acumTot - desTot;
  const dosisPorFr = frascosTot > 0 ? dosisFrascosTot / frascosTot : (cov ? CovidFrascos.dosisPorFrasco(_marcaCovid) : DOSIS_POR_FRASCO);
  // COVID-19: Moderna rinde 5 y Pfizer 6, así que los frascos se calculan marca por marca (nunca con un promedio)
  const enFrascos = (dosisDeMarca) => ["MODERNA", "PFIZER"].reduce((s, m) => s + filas.reduce((a, f) => a + dosisDeMarca(f.marcas[m]), 0) / CovidFrascos.dosisPorFrasco(m), 0);
  const resguardoFr = cov ? enFrascos(x => x.dosis - x.apl - x.des) : resguardoDosis / dosisPorFr;
  const rangoFr = cov ? enFrascos(x => x.rango) : rangoTot / dosisPorFr;
  const unidadesConMeta = filas.filter(f => f.meta > 0);
  const conReporte = unidadesConMeta.filter(f => f.ultima).length;
  const sinReporte = unidadesConMeta.length - conReporte;
  const eq = cov ? "dosis equiv. (0.5 mL)" : "dosis";
  // COVID-19: las pediátricas (0.25 mL) cuentan media dosis, así que hay decimales; no se redondean a entero.
  const dd = cov ? 2 : 0;
  const t = INF_TONO[tonoTot];
  const color = cov ? { c: "#0e7490", bg: "#ecfeff", d: "#0b5566" } : { c: "#9F2241", bg: "#FFEFEF", d: "#633E55" };

  // Tablero de la temporada: una sola pieza (avance a la izquierda, cuatro cifras a la derecha), sin tarjetas de colores.
  const stat = (etiqueta, valor, nota, tono) => `
      <div class="kpiCard tv-stat"${tono ? ` data-tono="${tono}"` : ""}>
        <div class="kpiCardLabel">${etiqueta}</div>
        <div class="kpiCardValue">${valor}</div>
        <div class="tv-stat__nota">${nota}</div>
      </div>`;
  const pctBarra = Math.max(0, Math.min(100, Number(pctTot) || 0));
  const pctEsp = Math.max(0, Math.min(100, Number(esperado) || 0));
  const sumaMarca = (arr, m, k) => arr.reduce((s, f) => s + f.marcas[m][k], 0);
  const notaMarcas = cov ? `<br>Moderna ${infFmt(sumaMarca(filas, "MODERNA", "frascos"), 0)} · Pfizer ${infFmt(sumaMarca(filas, "PFIZER", "frascos"), 0)}` : "";
  muniFrascosBox.innerHTML = `
    <div class="tv-cab">
      <span class="tv-vac" data-vac="${cov ? "covid" : "influenza"}">${cov ? "COVID-19" : "Influenza"}</span>
      <span class="tv-cab__txt">Resumen: ${amb.etiqueta}</span>
      <span class="tv-cab__rango">semanas del ${fechaDMA(minFecha)} al ${fechaDMA(maxFecha)}</span>
    </div>
    <div class="dashboardKpis tv-board w-full">
      <div class="kpiCard tv-main" data-tono="${tonoTot}">
        <div class="kpiCardLabel">Avance contra la meta</div>
        <div class="kpiCardValue">${metaTot > 0 ? infFmt(pctTot) + "%" : "—"}</div>
        <div class="tv-prog" role="img" aria-label="${metaTot > 0 ? `Avance ${infFmt(pctTot)}%, esperado a hoy ${infFmt(esperado)}%` : "Sin meta"}">
          <i style="width:${pctBarra}%"></i>${metaTot > 0 ? `<b style="left:${pctEsp}%" title="Esperado a hoy: ${infFmt(esperado)}%"></b>` : ""}
        </div>
        <div class="tv-stat__nota">${infFmt(acumTot, dd)} de ${infFmt(metaTot, dd)} ${eq}${metaTot > 0 ? " · esperado a hoy " + infFmt(esperado) + "%" : ""}</div>
      </div>
      ${stat("Dosis aplicadas (rango)", infFmt(rangoTot, dd), `${infFmt(rangoFr, 2)} frascos equiv.`)}
      ${stat("Frascos entregados", infFmt(frascosTot, 0), `${infFmt(dosisFrascosTot, dd)} ${eq}${notaMarcas}`)}
      ${stat("Diferencia en resguardo", infFmt(resguardoFr, 2), `${infFmt(resguardoDosis, dd)} ${eq}${desTot ? ` · ${infFmt(desTot, 2)} desechadas` : ""}${resguardoDosis < 0 ? " · aplicó más de lo entregado" : ""}`, resguardoDosis < 0 ? "bad" : "")}
      ${stat("Unidades con reporte", `${conReporte}<span class="tv-stat__de"> / ${unidadesConMeta.length}</span>`, sinReporte > 0 ? `${sinReporte} sin ningún reporte` : "Todas ya reportaron", sinReporte > 0 ? "warn" : "ok")}
    </div>`;
  if (cov) {
    muniFrascosBox.insertAdjacentHTML("beforeend", covidPorMarcaHtml(amb, minFecha, maxFecha));
    const selMes = document.getElementById("covMesSel");
    if (selMes) selMes.onchange = () => { _covMesSel = selMes.value; renderAvancesAndConcentrados(); };
  }

  // Tabla: por unidad; en Jurisdicción, agrupada por municipio con su subtotal.
  // COVID-19 abre las dos columnas de frascos en seis: entregados, aplicadas y resguardo de cada marca.
  const thead = muniTbody.closest("table")?.querySelector("thead");
  if (thead) {
    if (thead.dataset.inf === undefined) thead.dataset.inf = thead.innerHTML;   // la de Influenza viene de index.html
    thead.innerHTML = cov ? covidTheadAvances() : thead.dataset.inf;
  }
  const celdasFrascos = (arr, peso) => {
    if (!cov) {
      const fr = suma(arr, "frascos"), df = suma(arr, "dosisFrascos");
      return `<td class="p-3 text-center text-xs ${peso} text-slate-700">${fr ? infFmt(fr, 0) : ""}</td>
      <td class="p-3 text-center text-xs ${peso} text-slate-500">${df ? infFmt(df, 0) : ""}</td>`;
    }
    return ["MODERNA", "PFIZER"].map(m => covidCeldasAvance(sumaMarca(arr, m, "frascos"), sumaMarca(arr, m, "dosis"), sumaMarca(arr, m, "apl"), peso, sumaMarca(arr, m, "des"))).join("");
  };
  const pad = cov ? "p-2" : "p-3";   // con las dos marcas hay 11 columnas
  const filaHtml = (f) => {
    const pct = f.meta > 0 ? f.acum * 100 / f.meta : 0;
    const tono = infTonoAvanceAmbito(f.meta, pct, esperado);
    return `<tr class="border-b border-slate-100 hover:bg-slate-50" data-clues="${f.u.clues}" style="${cov ? "" : "cursor:pointer"}">
      <td class="${pad} text-xs font-semibold text-slate-700">${f.u.unidad}${f.meta > 0 && !f.ultima ? ` <span style="margin-left:6px">${infPill("bad", "Sin reportes")}</span>` : ""}</td>
      <td class="${pad} text-xs text-slate-500 font-mono">${f.u.clues}</td>
      <td class="${pad} text-center text-xs font-bold text-slate-600">${f.meta > 0 ? infFmt(f.meta, 0) : '<span style="color:#64748b">sin meta</span>'}</td>
      <td class="${pad} text-center text-xs font-bold text-violet-950">${infFmt(f.acum, dd)}</td>
      <td class="${pad} text-center text-xs font-bold">${f.meta > 0 ? infBarraPct(pct, tono) : "—"}</td>
      ${celdasFrascos([f], "font-bold")}
    </tr>`;
  };
  const totalHtml = (txt, arr, estilo) => {
    const m = suma(arr, "meta"), a = suma(arr, "acum");
    const pct = m > 0 ? a * 100 / m : 0;
    return `<tr style="${estilo}">
      <td class="${pad} text-xs font-black" colspan="2">${txt}</td>
      <td class="${pad} text-center text-xs font-black">${infFmt(m, 0)}</td>
      <td class="${pad} text-center text-xs font-black">${infFmt(a, dd)}</td>
      <td class="${pad} text-center text-xs font-black">${m > 0 ? infBarraPct(pct, infTonoAvanceAmbito(m, pct, esperado)) : "—"}</td>
      ${celdasFrascos(arr, "font-black")}
    </tr>`;
  };
  // Dentro de cada municipio (o de la unidad del ámbito municipal) el orden es por CLUES, no por nombre.
  const ordenar = (arr) => arr.slice().sort((a, b) => String(a.u.clues).localeCompare(String(b.u.clues), "es", { numeric: true }));
  let html = "";
  if (amb.juris) {
    const MUNIS = ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"];
    MUNIS.forEach(m => {
      const grupo = ordenar(filas.filter(f => String(f.u.municipio).toUpperCase() === m && !infEsHospital(f.u)));
      if (!grupo.length) return;
      html += totalHtml(`${infMuniEtiqueta(m)} · subtotal`, grupo, "background:#f5f3ff;border-top:2px solid #ddd6fe;color:#3b0764");
      html += grupo.map(filaHtml).join("");
    });
    // Cada hospital es un destino aparte, con su propio subtotal (la Jurisdicción son 4 municipios + los hospitales)
    FRASCO_DESTINOS.filter(d => d.hospital).forEach(d => {
      const grupo = filas.filter(f => f.u.clues === d.clues);
      if (!grupo.length) return;
      html += totalHtml(`${d.label} · hospital`, grupo, "background:#fff1f2;border-top:2px solid #fecdd3;color:#881337");
      html += grupo.map(filaHtml).join("");
    });
    const otras = ordenar(filas.filter(f => !MUNIS.includes(String(f.u.municipio).toUpperCase()) && !infEsHospital(f.u)));
    if (otras.length) html += otras.map(filaHtml).join("");
    html += totalHtml("TOTAL JURISDICCIÓN", filas, "background:#ede9fe;border-top:2px solid #7c3aed;color:#3b0764");
  } else {
    html = ordenar(filas).map(filaHtml).join("") + totalHtml(`TOTAL ${amb.etiqueta.toUpperCase()}`, filas, "background:#f5f3ff;border-top:2px solid #7c3aed;color:#3b0764");
  }
  muniTbody.innerHTML = html;
  if (!cov) {
    muniTbody.querySelectorAll("tr[data-clues]").forEach(tr => {
      tr.onclick = () => {
        const u = _allUnidades.find(x => x.clues === tr.dataset.clues);
        if (u) renderUnitDetail(u.clues, u.unidad, minFecha, maxFecha);
      };
    });
  }
}

/** Cabecera del Concentrado en COVID-19: cada marca por separado (la de Influenza vive en index.html). */
function covidTheadAvances() {
  const th = (t, extra) => `<th scope="col" class="p-2 text-xs font-black text-slate-500 uppercase tracking-wider text-center" ${extra || ""}>${t}</th>`;
  const grupo = (t, color) => `<th scope="colgroup" colspan="3" class="p-2 text-xs font-black uppercase tracking-wider text-center" style="color:${color};border-left:2px solid #e2e8f0">${t}</th>`;
  const sub = () => th("Frascos", 'style="border-left:2px solid #e2e8f0"') + th("Aplicadas<br>(dosis)") + th("Quedan<br>(dosis)");
  const fija = 'rowspan="2"';
  return `<tr class="bg-slate-50 border-b border-slate-200">${th("Unidad", fija)}${th("CLUES", fija)}${th("Meta anual (dosis)", fija)}${th("Acumulado aplicado", fija)}${th("Meta logro %", fija)}${grupo("Moderna · 5 por frasco", "#0e7490")}${grupo("Pfizer · 6 por frasco", "#115e59")}</tr>
    <tr class="bg-slate-50 border-b border-slate-200">${sub()}${sub()}</tr>`;
}

/** Entregados / aplicadas / quedan de una marca. Rojo: aplicó de más. Ámbar: ya no le queda ni el 10 % de lo entregado. */
function covidCeldasAvance(frascos, dosis, aplicadas, peso, desechadas = 0) {
  const quedan = dosis - aplicadas - desechadas;
  const estado = quedan < 0 ? "excede" : (dosis > 0 && quedan <= dosis * 0.1 ? "poco" : "");
  const estilo = estado === "excede" ? "color:#b91c1c;background:#fef2f2" : (estado === "poco" ? "color:#92400e;background:#fffbeb" : "");
  const nota = estado === "excede" ? "aplicó de más" : (estado === "poco" ? (quedan === 0 ? "agotado" : "por agotarse") : "");
  const vacio = !dosis && !aplicadas && !desechadas;
  return `<td class="p-2 text-center text-xs ${peso} text-slate-700" style="border-left:2px solid #e2e8f0">${frascos ? infFmt(frascos, 0) : ""}</td>
      <td class="p-2 text-center text-xs ${peso} text-slate-700">${vacio ? "" : infFmt(aplicadas, 2)}</td>
      <td class="p-2 text-center text-xs ${peso}" style="${estilo}"${estado ? ` data-abasto="${estado}"` : ""}>${vacio ? "" : infFmt(quedan, 2)}${nota ? `<br><small>${nota}</small>` : ""}${desechadas && !vacio ? `<br><small>${infFmt(desechadas, 2)} desechadas</small>` : ""}</td>`;
}


// ─── COVID-19 por marca (Moderna / Pfizer): aplicado del mes y acumulado de la temporada, sin redondear ────────────
let _covMesSel = null;   // "AAAA-MM" elegido en el selector del Concentrado de Avances (null = mes de la semana fin)
const COV_RUBRO_TXT = {
  c1: "6 a 59 meses · 1ª dosis (0.25 mL)", c2: "6 a 59 meses · 2ª dosis (0.25 mL)",
  c3: "5 a 59 años con factores de riesgo", c4: "60 años y más", c5: "Personas embarazadas", c6: "Personal de salud"
};

const covidMesDe = (d) => `${d.anio}-${String(d.mes).padStart(2, "0")}`;

function covidPorMarcaDatos(caps, frascos, mes) {
  const RUB = CovidFrascos.RUBROS.map(r => r.id);
  const out = {};
  ["MODERNA", "PFIZER"].forEach(m => {
    const o = { mes: {}, acum: {}, frascos: 0 };
    RUB.forEach(r => { o.mes[r] = 0; o.acum[r] = 0; });
    caps.forEach(c => {
      const v = c.valores && c.valores[m];
      if (!v || c.fecha.slice(0, 7) > mes) return;
      RUB.forEach(r => {
        const n = Number(v[r] || 0);
        o.acum[r] += n;
        if (c.fecha.slice(0, 7) === mes) o.mes[r] += n;
      });
    });
    o.frascos = frascos.filter(d => d.marca === m).reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
    o.dpf = CovidFrascos.dosisPorFrasco(m);
    out[m] = o;
  });
  return { marcas: out, rubros: RUB };
}

/** Panel admin / municipal / jurisdiccional: la sección por marca de las unidades del ámbito. */
function covidPorMarcaHtml(amb, minFecha, maxFecha) {
  const set = new Set(infUnidadesAmbito(amb).map(u => u.clues));
  return covidSeccionMarcas({
    caps: (_covidCapturasAll || []).filter(c => set.has(c.clues)),
    frascos: (_covidFrascosAll || []).filter(d => set.has(d.clues)),
    desechadas: _covidDesechadasAll.filter(d => set.has(d.clues)),
    mesSel: _covMesSel, finRango: maxFecha, etiqueta: amb.etiqueta, selId: "covMesSel"
  });
}

/** Sección «COVID-19 por marca»: aplicado del mes y acumulado de Moderna y Pfizer, sin redondear. La usan el panel de
 *  administración (unidades del ámbito) y la unidad (sus propios reportes y sus frascos repartidos). */
function covidSeccionMarcas({ caps, frascos, desechadas = [], mesSel, finRango, etiqueta, selId, plano }) {
  const meses = [...new Set(generateCampaignWeeks().map(w => w.fecha.slice(0, 7)))];
  if (!meses.length) return "";
  const hoyMes = (typeof influenzaHoy === "function" ? influenzaHoy() : (typeof todayYmdLocal === "function" ? todayYmdLocal() : new Date().toISOString().slice(0, 10))).slice(0, 7);
  // La semana final del filtro suele ser la última de la campaña: no se abre en un mes que aún no llega
  const base = finRango && String(finRango).slice(0, 7) < hoyMes ? String(finRango).slice(0, 7) : hoyMes;
  const porDefecto = meses.includes(base) ? base : (meses.includes(hoyMes) ? hoyMes : meses[meses.length - 1]);
  const mes = meses.includes(mesSel) ? mesSel : porDefecto;
  const nomMes = (m) => { const [y, n] = m.split("-").map(Number); return `${INF_MESES_LARGOS[n - 1]} ${y}`; };
  const { marcas, rubros } = covidPorMarcaDatos(caps, frascos, mes);
  const f2 = (n) => infFmt(n, 2);
  // Equivalencia a 0.5 mL: las pediátricas (c1, c2) valen media dosis. Propio de COVID-19, no depende de la vacuna activa del panel.
  const pesoCov = (r) => (r === "c1" || r === "c2") ? 0.5 : 1;
  const eqTot = (o, k) => rubros.reduce((s, r) => s + (Number(o[k][r]) || 0) * pesoCov(r), 0);
  const rawTot = (o, k) => rubros.reduce((s, r) => s + (Number(o[k][r]) || 0), 0);
  const COL = { MODERNA: { c: "#0e7490", bg: "#ecfeff", d: "#155e75", t: "Moderna" }, PFIZER: { c: "#0f766e", bg: "#f0fdfa", d: "#115e59", t: "Pfizer" } };

  // Una fila por marca (antes: dos tarjetas de 4 filas con sublíneas + una tabla que repetía los mismos totales).
  const filaMarca = (m) => {
    const o = marcas[m], k = COL[m];
    const mesEq = eqTot(o, "mes"), acEq = eqTot(o, "acum");
    const entregadas = o.frascos * o.dpf;
    const des = (desechadas || []).filter(d => d.marca === m && covidMesDe(d) <= mes).reduce((s, d) => s + (Number(d.dosis) || 0), 0);
    const resguardo = entregadas - acEq - des;
    const dato = (v, sub) => `<td class="c"><b>${v}</b>${sub ? `<small>${sub}</small>` : ""}</td>`;
    return `<tr class="cvm-fila-marca" style="--cvm-c:${k.c}">
      <th scope="row"><i aria-hidden="true"></i>${k.t}</th>
      ${dato(f2(rawTot(o, "mes")), `${f2(mesEq)} eq.`)}
      ${dato(f2(rawTot(o, "acum")), `${f2(acEq)} eq.`)}
      ${dato(f2(o.frascos), `${f2(entregadas)} dosis`)}
      ${dato(f2(des), "según Movimiento")}
      <td class="c${resguardo < 0 ? " cvm-neg" : ""}"><b>${f2(resguardo)}</b><small>${f2(resguardo / o.dpf)} frascos${resguardo < 0 ? " · aplicó de más" : ""}</small></td>
    </tr>`;
  };

  const M = marcas.MODERNA, P = marcas.PFIZER;
  const filasRubro = rubros.map(r => {
    const pf = r === "c1" || r === "c2";
    const t = (M.acum[r] || 0) + (P.acum[r] || 0);
    return `<tr>
      <td>${COV_RUBRO_TXT[r] || r}</td>
      <td class="c">${infFmt(M.mes[r], 0)}</td><td class="c">${infFmt(M.acum[r], 0)}</td>
      <td class="c">${pf ? "—" : infFmt(P.mes[r], 0)}</td><td class="c">${pf ? "—" : infFmt(P.acum[r], 0)}</td>
      <td class="c"><b>${infFmt(t, 0)}</b></td>
    </tr>`;
  }).join("");

  // plano = dentro de una tarjeta que ya trae su título (resumen de la unidad): sin caja ni título repetidos
  return `<section class="cvm${plano ? " cvm--plano" : ""}" aria-label="COVID-19 por marca">
    <div class="cvm-head">
      ${plano ? "<span></span>" : `<div class="cvm-titulo"><span class="material-symbols-rounded" aria-hidden="true">coronavirus</span>COVID-19 por marca · ${etiqueta}</div>`}
      <label class="cvm-mes">Mes
        <select id="${selId}" aria-label="Mes de COVID-19">${meses.map(m => `<option value="${m}" ${m === mes ? "selected" : ""}>${nomMes(m)}</option>`).join("")}</select>
      </label>
    </div>
    <div class="cvm-tabla"><table class="cvm-res">
      <caption class="sr-only">Dosis de COVID-19 por marca</caption>
      <thead><tr><th scope="col">Marca</th><th scope="col" class="c">Aplicadas en ${nomMes(mes)}</th><th scope="col" class="c">Acumulado</th><th scope="col" class="c">Frascos entregados</th><th scope="col" class="c">Desechadas (dosis)</th><th scope="col" class="c">En resguardo (dosis)</th></tr></thead>
      <tbody>${filaMarca("MODERNA")}${filaMarca("PFIZER")}</tbody>
    </table></div>
    <p class="cvm-nota">Dosis tal como se capturan; «eq.» son dosis de 0.5 mL (las pediátricas de 0.25 mL cuentan la mitad). Sin redondear.</p>
    <details class="cvm-det"><summary>Ver por grupo de población</summary>
      <div class="cvm-tabla"><table class="cvm-grp">
        <thead><tr><th scope="col">Grupo</th><th scope="col" class="c" colspan="2" style="color:#0e7490">Moderna</th><th scope="col" class="c" colspan="2" style="color:#0f766e">Pfizer</th><th scope="col" class="c">Total</th></tr>
        <tr class="sub"><th></th><th class="c">${nomMes(mes)}</th><th class="c">Acum.</th><th class="c">${nomMes(mes)}</th><th class="c">Acum.</th><th class="c">Acum.</th></tr></thead>
        <tbody>${filasRubro}</tbody></table></div>
    </details>
  </section>`;
}

function updateInfluenzaDashboardVisuals(amb, minFecha, maxFecha) {
  const projCard = document.getElementById("influenzaProjectionCard");
  const topGrid = document.getElementById("influenzaTopGrid");
  const trendContainer = document.getElementById("influenzaTrendContainer");
  const cov = esCovid();

  if (topGrid) {
    topGrid.classList.remove("hidden");
    topGrid.style.setProperty("display", "grid", "important");
    topGrid.style.setProperty("grid-template-columns", "1fr 1fr", "important");
    topGrid.style.setProperty("gap", "24px", "important");
  }
  if (trendContainer) {
    trendContainer.classList.remove("hidden");
    trendContainer.style.setProperty("display", "block", "important");
  }

  const campaignWeeks = generateCampaignWeeks();
  const weeksSorted = campaignWeeks.map(w => w.fecha).sort();
  const totalWeeks = weeksSorted.length;
  // Días de campaña (inclusive) hasta una fecha: base única del esperado, el ritmo y la proyección
  const msDia = 86400000;
  const t0 = Date.parse((_campaignConfig.fecha_inicio || "") + "T12:00:00");
  const t1 = Date.parse((_campaignConfig.fecha_fin || "") + "T12:00:00");
  const diasTotalCampana = (t1 > t0) ? Math.round((t1 - t0) / msDia) : Math.max(1, totalWeeks * 7);
  const diasCampana = (f) => Math.max(0, Math.min(diasTotalCampana, Math.round((Date.parse(f + "T12:00:00") - t0) / msDia)));

  const units = infUnidadesAmbito(amb);
  const cluesSet = new Set(units.map(u => u.clues));
  const capturas = infCapturasVista().filter(c => cluesSet.has(c.clues));
  const reportsInRange = capturas.filter(r => r.fecha >= minFecha && r.fecha <= maxFecha);
  const municipalMetaTotal = units.reduce((s, u) => s + infMetaUnidad(u), 0);

  let runningCumulative = 0;
  const trendLabels = [];
  const actualTrend = [];
  const expectedTrend = [];

  // Semanas transcurridas: las que ya abrieron hasta hoy (sin pasar de la «Semana fin» elegida).
  const hoyStr = influenzaHoy();
  const semanasAbiertas = weeksSorted.filter(f => influenzaSemanaAbre(f) <= hoyStr).length;
  const currentWeekIndex = Math.max(1, Math.min(weeksSorted.indexOf(maxFecha) + 1 || totalWeeks, semanasAbiertas || 1));

  weeksSorted.forEach((wFecha, idx) => {
    const cw = campaignWeeks.find(x => x.fecha === wFecha);
    trendLabels.push(`Sem. ${cw?.semana || "N/A"}${cw?.corte ? " (corte)" : ""}`);
    const weekDoses = capturas.filter(c => c.fecha === wFecha).reduce((s, c) => s + infDosisReporte(c), 0);
    runningCumulative += weekDoses;
    actualTrend.push(Math.round(runningCumulative * 10) / 10);
    // Meta lineal por TIEMPO (días de campaña), la misma base que el «esperado a hoy» del tablero: las semanas
    // «de corte» (fin de mes) son tramos cortos y no deben pesar como una semana completa.
    expectedTrend.push(municipalMetaTotal > 0 ? Math.round(municipalMetaTotal * diasCampana(wFecha) / diasTotalCampana) : 0);
  });

  const accumulatedUpToMax = actualTrend[currentWeekIndex - 1] || 0;
  // Ritmo y proyección también por tiempo: días transcurridos hasta la «Semana fin» (sin pasar de hoy)
  const corteFecha = (maxFecha && maxFecha < hoyStr) ? maxFecha : hoyStr;
  const diasTrans = Math.min(diasTotalCampana, Math.max(1, diasCampana(corteFecha)));
  const velocity = accumulatedUpToMax / (diasTrans / 7);
  const projectedEndValue = Math.round(accumulatedUpToMax * diasTotalCampana / diasTrans);
  const projectedPct = municipalMetaTotal > 0 ? Math.round((projectedEndValue / municipalMetaTotal) * 100) : 0;

  let statusText, statusBadgeClass, statusDesc;
  if (municipalMetaTotal <= 0) {
    statusText = "⚪ Sin meta";
    statusBadgeClass = "bg-slate-100 text-slate-700 border-slate-300";
    statusDesc = "Este ámbito no tiene meta asignada, así que no se puede proyectar el cierre.";
  } else if (diasTrans < 28) {
    statusText = "⚪ Preliminar";
    statusBadgeClass = "bg-slate-100 text-slate-700 border-slate-300";
    statusDesc = `Solo van ${diasTrans} días de campaña: la proyección (${projectedPct}% de la meta) se estabiliza a partir de la 4.ª semana.`;
  } else if (projectedPct >= 95) {
    statusText = "🟢 Óptimo";
    statusBadgeClass = "bg-emerald-100 text-emerald-800 border-emerald-300";
    statusDesc = "El ritmo actual de aplicación es excelente. Se proyecta cumplir o superar la meta anual de vacunación al finalizar la campaña invernal.";
  } else if (projectedPct >= 80) {
    statusText = "🟡 En Riesgo";
    statusBadgeClass = "bg-amber-100 text-amber-800 border-amber-300";
    statusDesc = "Se proyecta un avance del " + projectedPct + "%. Aunque hay progreso constante, se recomienda reforzar las brigadas semanales para consolidar la meta.";
  } else {
    statusText = "🔴 Crítico";
    statusBadgeClass = "bg-rose-100 text-rose-800 border-rose-300";
    statusDesc = "¡Alerta! Al ritmo semanal promedio de " + Math.round(velocity) + " dosis, se proyecta cubrir únicamente el " + projectedPct + "% de la meta anual. Se requiere intervención y abasto inmediato.";
  }

  if (projCard) {
    projCard.innerHTML = `
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-violet-100 pb-3">
        <div>
          <div class="text-[10px] font-black text-violet-600 uppercase tracking-widest">Predicción y Proyecciones de Cierre · ${cov ? "COVID-19" : "Influenza"}</div>
          <h3 class="text-xs font-black text-slate-800 mt-1">Análisis de Cumplimiento: ${amb.etiqueta}</h3>
        </div>
        <span class="px-3 py-1 rounded-full text-[9px] font-black border ${statusBadgeClass} transition-all">${statusText}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 flex-grow">
        <div class="bg-white/60 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
          <div class="text-[9px] font-bold text-slate-450 uppercase leading-none">Velocidad Promedio</div>
          <div class="text-base font-extrabold text-violet-950 mt-1.5 leading-none">${Math.round(velocity).toLocaleString('es-MX')} <span class="text-xs font-bold text-slate-500">d/sem</span></div>
          <div class="text-[10px] text-slate-500 mt-1.5 leading-none">Día ${diasTrans} de ${diasTotalCampana} de la campaña (${Math.round(diasTrans * 100 / diasTotalCampana)}%)</div>
        </div>
        <div class="bg-white/60 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
          <div class="text-[9px] font-bold text-slate-450 uppercase leading-none">Meta Asignada</div>
          <div class="text-base font-extrabold text-slate-700 mt-1.5 leading-none">${Math.round(municipalMetaTotal).toLocaleString('es-MX')} <span class="text-xs font-bold text-slate-500">dosis</span></div>
          <div class="text-[10px] text-slate-500 mt-1.5 leading-none">Avance: ${accumulatedUpToMax.toLocaleString('es-MX', { maximumFractionDigits: 1 })} (${municipalMetaTotal > 0 ? Math.round(accumulatedUpToMax / municipalMetaTotal * 100) : 0}%)</div>
        </div>
        <div class="bg-white/60 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
          <div class="text-[9px] font-bold text-slate-450 uppercase leading-none">Proyección de Cierre</div>
          <div class="text-base font-extrabold text-slate-800 mt-1.5 leading-none">${projectedEndValue.toLocaleString('es-MX')} <span class="text-xs font-bold text-slate-500">dosis</span></div>
          <div class="text-[10px] text-slate-500 mt-1.5 leading-none">Cumplimiento: <b>${projectedPct}%</b></div>
        </div>
        <div class="bg-white/60 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
          <div class="text-[10px] font-semibold text-slate-650 leading-relaxed">${statusDesc}</div>
        </div>
      </div>
    `;
  }

  // Tendencia
  const ctxTrend = document.getElementById("adminInfluenzaTrendChart");
  if (ctxTrend && typeof echarts !== 'undefined') {
    if (_adminInfluenzaTrendChart) _adminInfluenzaTrendChart.dispose();
    _adminInfluenzaTrendChart = echarts.init(ctxTrend);
    const colorLinea = cov ? "#0e7490" : "#6d28d9";
    const rgb = cov ? "14, 116, 144" : "109, 40, 217";
    const visibleActual = actualTrend.slice(0, currentWeekIndex);
    _adminInfluenzaTrendChart.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
      legend: { data: ['Avance Real Acumulado', 'Meta Lineal Sugerida'], bottom: 0, textStyle: { fontSize: 9, fontWeight: 'bold' } },
      grid: { left: '3%', right: '4%', top: '8%', bottom: '15%', containLabel: true },
      xAxis: { type: 'category', boundaryGap: false, data: trendLabels, axisLabel: { fontSize: 8 } },
      yAxis: { type: 'value', axisLabel: { fontSize: 8 } },
      series: [
        {
          name: 'Avance Real Acumulado', type: 'line', smooth: true, data: visibleActual,
          itemStyle: { color: colorLinea }, lineStyle: { width: 3 },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: `rgba(${rgb}, 0.2)` }, { offset: 1, color: `rgba(${rgb}, 0)` }]) }
        },
        { name: 'Meta Lineal Sugerida', type: 'line', smooth: true, data: expectedTrend, itemStyle: { color: '#94a3b8' }, lineStyle: { type: 'dashed', width: 2 } }
      ]
    });
  }

  // Distribución por grupo
  const ctxBreakdown = document.getElementById("adminInfluenzaBreakdownChart");
  if (ctxBreakdown && typeof echarts !== 'undefined') {
    if (_adminInfluenzaBreakdownChart) _adminInfluenzaBreakdownChart.dispose();
    _adminInfluenzaBreakdownChart = echarts.init(ctxBreakdown);

    let pieData;
    if (cov) {
      // COVID-19: en dosis de 0.5 mL (las pediátricas valen la mitad), para que el centro cuadre con las tarjetas
      const porRubro = {};
      reportsInRange.forEach(r => {
        const t = window.CovidCaptura ? window.CovidCaptura.porRubro(r.valores) : {};
        CovidFrascos.RUBROS.forEach(rb => { porRubro[rb.id] = (porRubro[rb.id] || 0) + Number(t[rb.id] || 0) * metaPesoRubro(rb.id); });
      });
      const nombre = { c1: "Niñas y niños 6-59 m · 1ª", c2: "Niñas y niños 6-59 m · 2ª", c3: "5-59 años con riesgo", c4: "60 años y más", c5: "Embarazadas", c6: "Personal de salud" };
      pieData = CovidFrascos.RUBROS.map(rb => ({ value: porRubro[rb.id] || 0, name: nombre[rb.id] })).filter(i => i.value > 0);
    } else {
      let primDosis = 0, segDosis = 0, revac = 0, riskGroups = 0, comorbidities = 0;
      reportsInRange.forEach(r => {
        INFLUENZA_RUBROS.forEach(rb => {
          const val = Number(r.valores[rb.id] || 0);
          if (rb.grupo === "Primera dosis") primDosis += val;
          else if (rb.grupo === "Segunda dosis") segDosis += val;
          else if (rb.grupo === "Revacunación") revac += val;
          else if (rb.grupo === "Grupos de riesgo") riskGroups += val;
          else comorbidities += val;
        });
      });
      pieData = [
        { value: primDosis, name: 'Primera dosis' }, { value: segDosis, name: 'Segunda dosis' }, { value: revac, name: 'Revacunación' },
        { value: riskGroups, name: 'Grupos de riesgo' }, { value: comorbidities, name: 'Comorbilidades' }
      ].filter(item => item.value > 0);
    }

    const totalDoses = pieData.reduce((sum, item) => sum + item.value, 0);
    const hasData = totalDoses > 0;
    const grad = (a, b) => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: a }, { offset: 1, color: b }]);
    const paleta = cov
      ? [grad('#22d3ee', '#0891b2'), grad('#67e8f9', '#06b6d4'), grad('#8b5cf6', '#6d28d9'), grad('#f59e0b', '#d97706'), grad('#ec4899', '#db2777'), grad('#14b8a6', '#0d9488')]
      : [grad('#8b5cf6', '#6d28d9'), grad('#14b8a6', '#0d9488'), grad('#ec4899', '#db2777'), grad('#f59e0b', '#d97706'), grad('#6366f1', '#4f46e5')];

    _adminInfluenzaBreakdownChart.setOption({
      tooltip: {
        trigger: 'item', formatter: '{b}: <b>{c}</b> ({d}%)', backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e2e8f0', borderWidth: 1, textStyle: { color: '#334155', fontSize: 11, fontWeight: 'bold' },
        shadowColor: 'rgba(0,0,0,0.05)', shadowBlur: 10
      },
      legend: { bottom: 0, itemWidth: 12, itemHeight: 12, itemGap: 12, textStyle: { fontSize: 9, fontWeight: 'bold', color: '#64748b' } },
      series: [{
        name: 'Población', type: 'pie', radius: ['52%', '72%'], avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2, shadowColor: 'rgba(0, 0, 0, 0.04)', shadowBlur: 8 },
        label: {
          show: hasData, position: 'center',
          formatter: '{total|' + totalDoses.toLocaleString('es-MX') + '}\n{label|' + (cov ? 'dosis 0.5 mL' : 'dosis') + '}',
          rich: {
            total: { fontSize: 16, fontWeight: '900', color: document.documentElement.classList.contains('dark') ? '#f1f5f9' : '#1e1b4b', lineHeight: 22 },
            label: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase' }
          }
        },
        emphasis: { itemStyle: { shadowBlur: 12, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.08)' } },
        labelLine: { show: false },
        color: paleta,
        data: hasData ? pieData : [{
          value: 1, name: 'Sin datos', itemStyle: { color: '#fbcfe8', borderRadius: 8 },
          label: {
            show: true, position: 'center', formatter: '{total|Sin Datos}\n{label|campaña}',
            rich: {
              total: { fontSize: 16, fontWeight: '900', color: '#db2777', lineHeight: 22 },
              label: { fontSize: 9, color: '#f472b6', fontWeight: 'bold', textTransform: 'uppercase' }
            }
          }
        }]
      }]
    });
  }

  if (!window._influenzaResizeListenerAttached) {
    window.addEventListener("resize", () => {
      if (_adminInfluenzaTrendChart) _adminInfluenzaTrendChart.resize();
      if (_adminInfluenzaBreakdownChart) _adminInfluenzaBreakdownChart.resize();
    });
    window._influenzaResizeListenerAttached = true;
  }
}

function renderUnitDetail(clues, unidadNombre, minFecha, maxFecha) {
  const detailContainer = document.getElementById("adminInfluenzaUnitDetailContainer");
  const detailTitle = document.getElementById("adminInfluenzaUnitDetailTitle");
  const detailCards = document.getElementById("adminInfluenzaUnitDetailCards");

  if (!detailContainer || !detailCards) return;

  detailContainer.classList.remove("hidden");
  detailTitle.textContent = `Detalle de Meta-Logro por Rubro: ${unidadNombre} (${clues})`;
  detailCards.innerHTML = "";

  // Poblar selector de meses para reporte mensual de esta unidad
  const mesSelect = document.getElementById("reporteSemanalMesSelect");
  if (mesSelect) {
    const startStr = _campaignConfig.fecha_inicio || "2025-10-03";
    const endStr   = _campaignConfig.fecha_fin    || "2026-04-25";
    const startDate = new Date(startStr + "T12:00:00");
    const endDate = new Date(endStr + "T12:00:00");
    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    const options = [];
    let current = new Date(startDate.getFullYear(), startDate.getMonth(), 1, 12, 0, 0);
    while (current <= endDate || (current.getMonth() === endDate.getMonth() && current.getFullYear() === endDate.getFullYear())) {
      const m = current.getMonth() + 1;
      const y = current.getFullYear();
      options.push({ value: `${m}|${y}`, label: `${monthNames[current.getMonth()]} ${y}` });
      current.setMonth(current.getMonth() + 1);
    }
    mesSelect.innerHTML = options.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
  }

  const exportWeeklyUnitBtn = document.getElementById("btnExportReporteSemanaUnit");
  if (exportWeeklyUnitBtn) {
    exportWeeklyUnitBtn.onclick = () => {
      const mesVal = document.getElementById("reporteSemanalMesSelect").value;
      exportWeeklyMonthlyUnitExcel(clues, unidadNombre, mesVal);
    };
  }

  const unitMetaRecord = _adminMetasArray.find(m => m.clues === clues);
  const metas = unitMetaRecord ? unitMetaRecord.metas : {};

  // Sumar dosis aplicadas en el rango seleccionado
  const acumuladoRango = {};
  INFLUENZA_RUBROS.forEach(rb => {
    acumuladoRango[rb.id] = 0;
    _adminCapturasArray.forEach(c => {
      if (c.clues === clues && c.fecha >= minFecha && c.fecha <= maxFecha) {
        acumuladoRango[rb.id] += Number(c.valores[rb.id] || 0);
      }
    });
  });

  // Agrupar por rubro
  const groups = {};
  INFLUENZA_RUBROS.forEach(rb => {
    const key = `${rb.categoria} - ${rb.grupo}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(rb);
  });

  const gruposSinMeta = [];
  Object.entries(groups).forEach(([groupTitle, rubros]) => {
    // Un grupo donde la unidad no tiene meta en ningún renglón no se captura: va en un solo aviso al final,
    // no como una tabla entera de guiones.
    if (rubros.every(rb => !Number(metas[rb.id] || 0))) {
      gruposSinMeta.push(groupTitle);
      return;
    }
    const card = document.createElement("div");
    card.className = "bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm flex flex-col gap-4";
    card.style.backgroundColor = "#ffffff";

    let rowsHtml = "";
    rubros.forEach(rb => {
      const meta = Number(metas[rb.id] || 0);
      const acum = acumuladoRango[rb.id];
      const pct = meta > 0 ? Math.round((acum / meta) * 100) : 0;

      let barColor;
      if (!meta) {
        barColor = '#cbd5e1';
      } else if (pct >= 85) {
        barColor = '#10b981';
      } else if (pct >= 50) {
        barColor = '#f59e0b';
      } else {
        barColor = '#ef4444';
      }

      rowsHtml += `
        <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50/50">
          <td class="p-3 font-semibold text-slate-700 text-xs">${rb.edad}</td>
          <td class="p-3 text-center text-xs font-bold text-slate-500">${meta || '—'}</td>
          <td class="p-3 text-center text-xs font-bold text-violet-950">${acum}</td>
          <td class="p-3" style="min-width: 120px;">
            <div class="flex flex-col gap-1">
              <div class="flex justify-between w-full text-[10px] font-black text-slate-500">
                <span>Avance</span>
                <span>${meta > 0 ? `${pct}%` : 'N/A'}</span>
              </div>
              <div style="width:100%; height:6px; background:#e2e8f0; border-radius:6px; overflow:hidden;">
                <div style="width:${Math.min(pct, 100)}%; height:100%; background:${barColor}; border-radius:6px; transition: width 0.3s ease;"></div>
              </div>
            </div>
          </td>
        </tr>
      `;
    });

    card.innerHTML = `
      <div class="pb-2 border-b border-slate-100 mb-2">
        <h4 class="text-xs font-black text-violet-950 uppercase tracking-wider m-0">${groupTitle}</h4>
      </div>
      <div class="tableWrap overflow-x-auto w-full rounded-xl border border-slate-200">
        <table class="w-full border-collapse text-left text-xs text-slate-700">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 font-bold text-slate-500">
              <th class="p-3">Edad</th>
              <th class="p-3 text-center">Meta Anual</th>
              <th class="p-3 text-center">Logrado</th>
              <th class="p-3">Progreso</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
    detailCards.appendChild(card);
  });
}

// 1.1 VALIDACIÓN Y EDICIÓN SUPERVISADA
let _currentValidationReport = null;

function initValidationTab() {
  const valSemanaSelect = document.getElementById("validationInfluenzaSemana");
  const searchInput = document.getElementById("validationUnitSearch");
  const backBtn = document.getElementById("btnBackToValidationList");

  if (!valSemanaSelect) return;

  // Las semanas se rearman si cambia la campaña (no solo la primera vez)
  const weeksKey = (_selectedCampaign?.nombre || "") + "|" + _campaignConfig.fecha_inicio + "|" + _campaignConfig.fecha_fin;
  if (!valSemanaSelect.innerHTML.trim() || valSemanaSelect.dataset.weeksKey !== weeksKey) {
    valSemanaSelect.dataset.weeksKey = weeksKey;
    const weeks = generateCampaignWeeks();
    valSemanaSelect.innerHTML = weeks.map(w => `<option value="${w.fecha}">${w.label}</option>`).join("");
    // Select last week by default or current week
    // Fecha LOCAL (toISOString usa UTC y de noche en México adelantaría un día).
    // La semana que corre (la más reciente ya abierta), igual que en el panel de la unidad.
    const predeterminada = influenzaSemanaPredeterminada(weeks);
    if (predeterminada) valSemanaSelect.value = predeterminada;
  }

  // Bind events
  if (!valSemanaSelect.dataset.listened) {
    valSemanaSelect.dataset.listened = "true";
    valSemanaSelect.addEventListener("change", () => {
      renderValidationDashboard();
    });
  }

  if (searchInput && !searchInput.dataset.listened) {
    searchInput.dataset.listened = "true";
    searchInput.addEventListener("input", () => {
      renderValidationDashboard();
    });
  }

  const estadoSelect = document.getElementById("validationEstadoFiltro");
  if (estadoSelect && !estadoSelect.dataset.listened) {
    estadoSelect.dataset.listened = "true";
    estadoSelect.addEventListener("change", () => renderValidationDashboard());
  }

  if (backBtn) {
    backBtn.onclick = () => volverAlListadoValidacion();
  }

  const selPag = document.getElementById("validationPorPagina");
  if (selPag && !selPag.dataset.listened) {
    selPag.dataset.listened = "1";
    selPag.value = String(_valPorPagina);
    selPag.addEventListener("change", () => {
      _valPorPagina = Number(selPag.value);
      try { localStorage.setItem("sirevaq_val_por_pagina", String(_valPorPagina)); } catch (_) { /* sin almacenamiento */ }
      renderValidationDashboard();
    });
  }
  infSincronizarMuniLocal("validationMuniSelect", () => {
    document.getElementById("validationReportContent")?.classList.add("hidden");
    document.getElementById("validationDashboard")?.classList.remove("hidden");
    renderValidationDashboard();
  });

  renderValidationDashboard();
}

// ─── Seguimiento de reportes semanales ──────────────────────────────────────────────────────────────────────
// El reporte de cada unidad ya se valida solo al capturar (meta, calendario y reglas por grupo), así que la
// supervisión NO tiene que validarlo: aquí se consulta quién reportó, quién falta y, si la unidad lo pide, se corrige.

const INF_ESC = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function infEsSinMov(report) {
  return !!report && (report.sin_movimiento === true || report.sin_movimiento === "SI");
}

function infTotalDosisReporte(report) {
  if (!report || !report.valores) return 0;
  if (esCovid() && window.CovidCaptura) return window.CovidCaptura.totalDosis(report.valores);
  return Object.values(report.valores).reduce((a, v) => a + Number(v || 0), 0);
}

/** Reportes semanales de la vacuna elegida (Influenza o COVID-19). */
function infCapturasVista() { return esCovid() ? _covidCapturasAll : _adminCapturasArray; }

/** true si la unidad no tiene meta en ningún rubro: solo puede reportar «Sin movimiento». */
function infUnidadSinMeta(clues) {
  const m = _adminMetasArray.find(r => r.clues === clues);
  return !m || !Object.values(m.metas || {}).some(v => Number(v) > 0);
}

/** Último día que cubre el reporte de `fecha`: el domingo de esa semana, o el mismo día si es corte de mes. */
function infFinPeriodo(fecha) {
  return influenzaEsCorte(fecha) ? fecha : influenzaSumaDias(fecha, 2);
}

/** Estado de la semana en el calendario: "futura" (aún no abre), "encurso" (abierta, aún en plazo) o "vencida". */
function infFaseSemana(fecha) {
  const hoy = influenzaHoy();
  if (hoy < influenzaSemanaAbre(fecha)) return "futura";
  return hoy <= infFinPeriodo(fecha) ? "encurso" : "vencida";
}

/** Municipios que puede ver este rol (copia de las opciones del selector general). */
function infSincronizarMuniLocal(selId, alCambiar) {
  const general = document.getElementById("adminInfluenzaMuni");
  const sel = document.getElementById(selId);
  if (!general || !sel) return;
  sel.innerHTML = general.innerHTML.replace(/<option value="__[^"]*"[^>]*>[^<]*<\/option>/g, "");   // sin «Todos» ni hospitales (solo de Avances)
  sel.value = general.value;
  const caja = sel.closest("[data-muni-box]");
  if (caja) caja.style.display = general.options.length > 1 ? "" : "none";
  sel.onchange = () => {
    general.value = sel.value;
    ["validationMuniSelect", "cobMuniSelect"].forEach(id => { const o = document.getElementById(id); if (o && o !== sel) o.value = sel.value; });
    alCambiar();
  };
}

// Estado del reporte de una unidad en la semana: "pendiente" | "reportado" | "sinmov" | "corregido"
function estadoValidacion(report) {
  if (!report) return "pendiente";
  if (report.editado_por !== "UNIDAD") return "corregido";
  return infEsSinMov(report) ? "sinmov" : "reportado";
}

function historialDeReporte(report) {
  try {
    const h = report && report.historial_ediciones;
    return Array.isArray(h) ? h : JSON.parse(h || "[]");
  } catch (_) { return []; }
}

// Reportes antiguos: la supervisión los marcó «validar sin cambios» cuando la validación era obligatoria.
function validadoSinCambios(report) {
  if (!report || report.editado_por === "UNIDAD") return false;
  const hist = historialDeReporte(report);
  const last = hist[hist.length - 1];
  return !!(last && last.sin_cambios);
}

// Nombre que firmó la última corrección (si el historial lo trae)
function firmaDeReporte(report) {
  const hist = historialDeReporte(report);
  const last = hist[hist.length - 1];
  return (last && last.firmado_por) || "";
}

// Valores tal como los capturó la unidad: lo que había antes de la primera edición de supervisión
// (el servidor guarda `valores_anteriores`; los reportes viejos pudieron traer `valores_previos`).
function valoresOriginalesUnidad(report) {
  const hist = historialDeReporte(report);
  const primera = hist.find(h => h && h.editado_por && h.editado_por !== "UNIDAD");
  if (primera) return primera.valores_anteriores || primera.valores_previos || null;
  return null;
}

let _valUltimaClues = null;
let _valPagina = 1, _valPagFirma = "", _valIrAClues = null;
// Filas por página que elige el usuario (0 = todas); se recuerda en este navegador.
let _valPorPagina = (() => { try { const v = Number(localStorage.getItem("sirevaq_val_por_pagina")); return [0, 10, 20, 30, 50, 100].includes(v) && localStorage.getItem("sirevaq_val_por_pagina") !== null ? v : 30; } catch (_) { return 30; } })();

// Texto legible de la semana seleccionada («Semana 42 (12 al 18 oct)») en vez de la fecha ISO.
function etiquetaSemanaValidacion(fecha) {
  const sel = document.getElementById("validationInfluenzaSemana");
  const opt = sel && [...sel.options].find(o => o.value === fecha);
  return opt ? opt.textContent.trim() : fecha;
}

function anunciarValidacion(msg) {
  const el = document.getElementById("validationStatsSummary");
  if (!el) return;
  let live = document.getElementById("validationLiveStatus");
  if (!live) {
    live = document.createElement("div");
    live.id = "validationLiveStatus";
    live.className = "vl-sr";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    el.parentElement.appendChild(live);
  }
  live.textContent = "";
  setTimeout(() => { live.textContent = msg; }, 50);
}

// Regresa al listado devolviendo el foco a la unidad que se estaba revisando.
/** Nombre del perfil que revisa, para que no tenga que escribirlo en cada corrección (se puede cambiar). */
function nombreSupervisor() {
  const n = String((typeof USER !== "undefined" && USER && USER.nombre) || "").trim();
  return n && !n.includes("_") ? n : "";
}

function volverAlListadoValidacion(mensaje) {
  document.getElementById("validationReportContent").classList.add("hidden");
  document.getElementById("validationDashboard").classList.remove("hidden");
  _valIrAClues = _valUltimaClues;
  renderValidationDashboard();
  const clues = _valUltimaClues;
  const btn = clues ? document.querySelector(`#validationUnitsGrid button[data-clues="${clues}"]`) : null;
  const destino = btn || document.getElementById("validationDashboardTitle");
  if (destino) {
    destino.focus({ preventScroll: false });
    if (destino.scrollIntoView) destino.scrollIntoView({ block: "center" });
  }
  if (mensaje) anunciarValidacion(mensaje);
}

/** Abre el reporte de una unidad y semana (lo usa la matriz de cobertura). */
function infAbrirReporteSemanal(clues, fecha) {
  document.getElementById("subtabInfluenzaValidacion")?.click();
  const sel = document.getElementById("validationInfluenzaSemana");
  if (sel) sel.value = fecha;
  renderValidationDashboard();
  _valUltimaClues = clues;
  document.getElementById("validationDashboard").classList.add("hidden");
  document.getElementById("validationReportContent").classList.remove("hidden");
  const cs = document.getElementById("validationInfluenzaClues");
  if (cs) cs.value = clues;
  renderValidacionEdicionGrid(clues, fecha);
  const titulo = document.getElementById("validationReportTitle");
  if (titulo) { titulo.focus(); titulo.scrollIntoView({ block: "start" }); }
}
window.infAbrirReporteSemanal = infAbrirReporteSemanal;

function infMuniEtiqueta(m) { return String(m).toUpperCase() === "MARQUES" ? "EL MARQUÉS" : m; }

/** Unidades del municipio elegido, con su reporte de la semana. */
function infFilasSemana(fecha) {
  const muni = String(document.getElementById("adminInfluenzaMuni")?.value || "").toUpperCase();
  return _allUnidades
    .filter(u => String(u.municipio || "").toUpperCase() === muni)
    .sort((a, b) => String(a.clues).localeCompare(String(b.clues), "es", { numeric: true }))
    .map(u => {
      const report = infCapturasVista().find(r => r.clues === u.clues && r.fecha === fecha) || null;
      return { u, report, estado: estadoValidacion(report), total: infTotalDosisReporte(report) };
    });
}

function infTarjetaKpi(icono, tono, etiqueta, valor, nota) {
  return `<div class="rs-kpi rs-kpi--${tono}">
    <span class="material-symbols-rounded rs-kpi__ico" aria-hidden="true">${icono}</span>
    <div><div class="rs-kpi__lbl">${etiqueta}</div><div class="rs-kpi__val">${valor}</div>${nota ? `<div class="rs-kpi__nota">${nota}</div>` : ""}</div>
  </div>`;
}

function renderValidationDashboard() {
  const grid = document.getElementById("validationUnitsGrid");
  const summary = document.getElementById("validationStatsSummary");
  const valSemanaSelect = document.getElementById("validationInfluenzaSemana");
  const searchInput = document.getElementById("validationUnitSearch");
  if (!grid || !valSemanaSelect) return;

  const selectedFecha = valSemanaSelect.value;
  const filterText = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const estadoFiltro = document.getElementById("validationEstadoFiltro")?.value || "todas";
  const esc = INF_ESC;

  // Las cifras son de TODO el municipio (no dependen de la búsqueda ni del filtro de estado)
  const filas = infFilasSemana(selectedFecha);
  const totalCount = filas.length;
  const reportedCount = filas.filter(f => f.report).length;
  const pendientes = filas.filter(f => !f.report);
  const fase = infFaseSemana(selectedFecha);

  const filtradas = filas.filter(f => {
    if (filterText && !(String(f.u.unidad).toLowerCase().includes(filterText) || String(f.u.clues).toLowerCase().includes(filterText))) return false;
    if (estadoFiltro !== "todas" && f.estado !== estadoFiltro) return false;
    return true;
  });

  // Paginación: 30 unidades por página. Al cambiar de semana, municipio, estado o búsqueda se vuelve a la primera;
  // al regresar del detalle se abre la página donde está la unidad que se revisaba.
  const POR_PAGINA = _valPorPagina > 0 ? _valPorPagina : Math.max(1, filtradas.length);
  const firma = `${_valPorPagina}|${selectedFecha}|${estadoFiltro}|${filterText}|${document.getElementById("adminInfluenzaMuni")?.value}`;
  if (_valPagFirma !== firma) { _valPagFirma = firma; _valPagina = 1; }
  if (_valIrAClues) {
    const pos = filtradas.findIndex(f => f.u.clues === _valIrAClues);
    if (pos >= 0) _valPagina = Math.floor(pos / POR_PAGINA) + 1;
    _valIrAClues = null;
  }
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  _valPagina = Math.min(Math.max(1, _valPagina), paginas);
  const desde = (_valPagina - 1) * POR_PAGINA;
  const pagina = filtradas.slice(desde, desde + POR_PAGINA);

  const badgeBase = "px-2.5 py-1 rounded-full text-[12px] font-black inline-flex items-center gap-1 border whitespace-nowrap";
  const filasHtml = pagina.map(({ u, report, estado, total }) => {
    let badge, accion, nota = "";
    if (estado === "corregido") {
      badge = `<span class="bg-violet-50 text-violet-900 border-violet-300 ${badgeBase}"><span class="material-symbols-rounded text-xs" aria-hidden="true">edit_note</span>${validadoSinCambios(report) ? "Revisado" : "Corregido"}</span>`;
      accion = "Ver reporte";
      const firmaTxt = firmaDeReporte(report);
      if (firmaTxt) nota = `Firmó: ${esc(firmaTxt)}`;
    } else if (estado === "sinmov") {
      badge = `<span class="bg-cyan-50 text-cyan-900 border-cyan-300 ${badgeBase}"><span class="material-symbols-rounded text-xs" aria-hidden="true">pause_circle</span>Sin movimiento</span>`;
      accion = "Ver reporte";
    } else if (estado === "reportado") {
      badge = `<span class="bg-emerald-50 text-emerald-900 border-emerald-300 ${badgeBase}"><span class="material-symbols-rounded text-xs" aria-hidden="true">check_circle</span>Reportado</span>`;
      accion = "Ver reporte";
    } else {
      const vencida = fase === "vencida";
      badge = `<span class="${vencida ? "bg-rose-50 text-rose-900 border-rose-300" : "bg-amber-50 text-amber-900 border-amber-300"} ${badgeBase}"><span class="material-symbols-rounded text-xs" aria-hidden="true">${vencida ? "error" : "schedule"}</span>${fase === "futura" ? "Aún no abre" : (vencida ? "Sin reporte" : "Pendiente")}</span>`;
      accion = "Capturar";
      if (infUnidadSinMeta(u.clues)) nota = "Sin meta asignada: solo «Sin movimiento»";
    }
    return `<tr class="rs-fila" data-clues="${esc(u.clues)}">
      <th scope="row" class="rs-celda-unidad"><span class="rs-unidad-n">${esc(u.unidad)}</span><span class="rs-unidad-c">${esc(u.clues)}</span>${nota ? `<span class="rs-unidad-nota">${nota}</span>` : ""}</th>
      <td>${badge}</td>
      <td class="rs-num">${report ? total : "—"}</td>
      <td class="rs-quien">${report ? esc(report.capturado_por || "—") : "—"}</td>
      <td class="rs-folio">${report ? esc(esCovid() ? covidFolio(report) : influenzaFolio(report)) : "—"}</td>
      <td class="rs-acc"><button type="button" class="rs-btn-oscuro rs-btn-fila" data-clues="${esc(u.clues)}" aria-label="${esc(accion)}: ${esc(u.unidad)}, ${esc(u.clues)}"><span class="material-symbols-rounded" aria-hidden="true">${accion === "Capturar" ? "edit_square" : "find_in_page"}</span><span>${esc(accion)}</span></button></td>
    </tr>`;
  }).join("");

  // Números de página: todos si son pocos; con muchos, primera, última y las vecinas de la actual.
  const numeros = [];
  for (let n = 1; n <= paginas; n++) {
    if (paginas <= 7 || n === 1 || n === paginas || Math.abs(n - _valPagina) <= 1) numeros.push(n);
    else if (numeros[numeros.length - 1] !== "…") numeros.push("…");
  }
  const pagBtn = (n, etq, icono, off) => `<button type="button" class="rs-pag__btn" data-pag="${n}"${off ? " disabled" : ""} aria-label="${etq}"><span class="material-symbols-rounded" aria-hidden="true">${icono}</span></button>`;
  const pagHtml = paginas > 1 ? `<nav class="rs-pag" aria-label="Páginas de unidades">
      ${pagBtn(_valPagina - 1, "Página anterior", "chevron_left", _valPagina === 1)}
      ${numeros.map(n => n === "…" ? `<span class="rs-pag__gap" aria-hidden="true">…</span>` : `<button type="button" class="rs-pag__n" data-pag="${n}" aria-label="Página ${n}"${n === _valPagina ? ' aria-current="page"' : ""}>${n}</button>`).join("")}
      ${pagBtn(_valPagina + 1, "Página siguiente", "chevron_right", _valPagina === paginas)}
    </nav>` : "";

  grid.innerHTML = filtradas.length === 0
    ? `<p class="rs-vacio">No hay unidades que coincidan con la búsqueda o el estado elegido.</p>`
    : `<div class="rs-tabla-wrap" tabindex="0" role="region" aria-label="Tabla de reportes de la semana; se desplaza horizontalmente en pantallas chicas">
        <table class="rs-tabla">
          <caption class="vl-sr">Reportes de ${esCovid() ? "COVID-19" : "influenza"} de la semana elegida, una fila por unidad</caption>
          <thead><tr>
            <th scope="col">Unidad</th><th scope="col">Estado</th><th scope="col" class="rs-num">Dosis</th>
            <th scope="col">Capturó</th><th scope="col">Folio</th><th scope="col"><span class="vl-sr">Acción</span></th>
          </tr></thead>
          <tbody>${filasHtml}</tbody>
        </table>
      </div>${pagHtml}`;

  const abrir = (clues) => {
    _valUltimaClues = clues;
    document.getElementById("validationDashboard").classList.add("hidden");
    document.getElementById("validationReportContent").classList.remove("hidden");
    const valCluesSelect = document.getElementById("validationInfluenzaClues");
    if (valCluesSelect) valCluesSelect.value = clues;
    renderValidacionEdicionGrid(clues, selectedFecha);
    const titulo = document.getElementById("validationReportTitle");
    if (titulo) { titulo.focus(); titulo.scrollIntoView({ block: "start" }); }
  };
  grid.querySelectorAll("tr.rs-fila").forEach(tr => {
    tr.onclick = (ev) => { if (!ev.target.closest("button")) abrir(tr.dataset.clues); };
    tr.querySelector("button").onclick = () => abrir(tr.dataset.clues);
  });
  grid.querySelectorAll("[data-pag]").forEach(b => {
    b.onclick = () => {
      _valPagina = Number(b.dataset.pag);
      renderValidationDashboard();
      grid.querySelector(`.rs-pag__n[data-pag="${_valPagina}"]`)?.focus();
      grid.scrollIntoView({ block: "start" });
    };
  });

  if (summary) {
    const rango = filtradas.length ? `${desde + 1}–${desde + pagina.length}` : "0";
    summary.textContent = `Mostrando ${rango} de ${filtradas.length}${filtradas.length !== totalCount ? ` (${totalCount} unidades en total)` : ""}`;
  }
  anunciarValidacion(`Mostrando ${filtradas.length ? `${desde + 1} a ${desde + pagina.length}` : "0"} de ${filtradas.length} unidades. ${reportedCount} reportaron, ${pendientes.length} sin reporte.`);
}

// Mensaje de error en línea (role="alert") + campos marcados; mueve el foco al primero con problema.
function mostrarErroresValidacion(items) {
  const box = document.getElementById("validationFormError");
  if (!box || !items.length) return;
  const esc = INF_ESC;
  box.innerHTML = `<strong>${items.length === 1 ? "Hay 1 problema" : `Hay ${items.length} problemas`} que corregir antes de guardar:</strong><ul>${items.map(i => `<li>${esc(i.msg)}</li>`).join("")}</ul>`;
  box.classList.remove("hidden");
  items.forEach(i => {
    if (!i.el) return;
    i.el.setAttribute("aria-invalid", "true");
    if (i.el.id === "validationNombreResponsable") document.getElementById("validationNombreGrupo")?.classList.add("vl-invalido");
  });
  const primero = items.find(i => i.el && !i.el.disabled)?.el || box;
  primero.focus();
  if (primero.scrollIntoView) primero.scrollIntoView({ block: "center" });
}

function limpiarErroresValidacion() {
  const box = document.getElementById("validationFormError");
  if (box) { box.classList.add("hidden"); box.innerHTML = ""; }
  document.getElementById("validationNombreGrupo")?.classList.remove("vl-invalido");
  document.querySelectorAll("#secInfluenzaValidacion [aria-invalid='true']").forEach(el => el.removeAttribute("aria-invalid"));
}

// Cambios del supervisor frente a lo que capturó la unidad (solo campos editables).
function contarCambiosValidacion() {
  const orig = _currentValidationReport?.valores || null;
  let n = 0;
  document.querySelectorAll("#validationCardsContainer input[data-rubro]:not([disabled])").forEach(inp => {
    const actual = parseInt(inp.value, 10) || 0;
    const previo = inp.dataset.marca
      ? Number(orig?.[inp.dataset.marca]?.[inp.dataset.rubro] || 0)   // COVID-19: valores por marca
      : (orig ? Number(orig[inp.dataset.rubro] || 0) : 0);
    if (actual !== previo) n++;
  });
  return n;
}

function actualizarResumenValidacion() {
  const resumen = document.getElementById("validationCambiosResumen");
  const btn = document.getElementById("btnSaveValidation");
  const n = contarCambiosValidacion();
  const hayReporte = !!_currentValidationReport;
  let texto, etiqueta;
  if (hayReporte && n === 0) {
    texto = "Sin cambios. El reporte ya cuenta tal como lo capturó la unidad; no necesita validación.";
    etiqueta = "Sin cambios que guardar";
  } else if (hayReporte) {
    texto = n === 1 ? "1 rubro modificado respecto a lo capturado por la unidad." : `${n} rubros modificados respecto a lo capturado por la unidad.`;
    etiqueta = "Guardar corrección";
  } else {
    texto = n === 0 ? "La unidad no tiene reporte esta semana. Captura las dosis para registrarlo." : `Se registrará un reporte nuevo con ${n} rubro${n === 1 ? "" : "s"} capturado${n === 1 ? "" : "s"} por supervisión.`;
    etiqueta = "Guardar captura";
  }
  if (resumen) {
    resumen.textContent = texto;
    resumen.classList.toggle("vl-hay-cambios", n > 0);
  }
  // Píldoras dinámicas: sin cambios no hay nada que firmar, descartar ni guardar, así que esas piezas no estorban;
  // aparecen al primer cambio y se van si el valor vuelve al original.
  const sucio = n > 0;
  const pie = document.getElementById("validationPie");
  if (pie) pie.dataset.sucio = sucio ? "1" : "0";
  const wrap = document.getElementById("validationNombreWrap");
  if (wrap) wrap.dataset.on = sucio ? "1" : "0";
  const btnDescartar = document.getElementById("btnCancelValidation");
  if (btnDescartar) btnDescartar.hidden = !sucio;
  if (btn) {
    btn.hidden = !sucio;
    btn.title = etiqueta;
    btn.setAttribute("aria-label", etiqueta);
  }
  return n;
}

function renderValidacionEdicionGrid(clues, fecha) {
  const content = document.getElementById("validationReportContent");
  const title = document.getElementById("validationReportTitle");
  const subtitle = document.getElementById("validationReportSubtitle");
  const badge = document.getElementById("validationReportEditBadge");
  const cardsContainer = document.getElementById("validationCardsContainer");
  const nombreInput = document.getElementById("validationNombreResponsable");

  if (!content || !cardsContainer) return;
  if (esCovid()) { renderValidacionEdicionGridCovid(clues, fecha); return; }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const report = _adminCapturasArray.find(r => r.clues === clues && r.fecha === fecha);
  _currentValidationReport = report;
  nombreInput.value = nombreSupervisor();
  limpiarErroresValidacion();

  content.classList.remove("hidden");

  const unitMeta = _adminMetasArray.find(r => r.clues === clues);
  const metas = unitMeta ? unitMeta.metas : {};

  const acumuladosPrevios = {};
  INFLUENZA_RUBROS.forEach(rb => {
    acumuladosPrevios[rb.id] = 0;
    _adminCapturasArray.forEach(r => {
      if (r.clues === clues && r.fecha !== fecha) {
        acumuladosPrevios[rb.id] += Number(r.valores[rb.id] || 0);
      }
    });
  });

  if (report) {
    title.textContent = `Reporte de ${report.unidad}`;
    subtitle.textContent = `${etiquetaSemanaValidacion(fecha)} · Capturado por: ${report.capturado_por}`;

    if (report.editado_por !== "UNIDAD") {
      badge.classList.remove("hidden");
      const firma = firmaDeReporte(report) || report.editado_por;
      badge.textContent = validadoSinCambios(report)
        ? `Revisado por ${firma}`
        : `Corregido por ${firma}`;
    } else {
      badge.classList.add("hidden");
    }
  } else {
    const unidad = _allUnidades.find(u => u.clues === clues);
    title.textContent = `Sin reporte: ${unidad ? unidad.unidad : clues}`;
    subtitle.textContent = `${etiquetaSemanaValidacion(fecha)} · La unidad aún no envía su reporte. Si se lo pide, puedes capturarlo por ella.`;
    badge.classList.add("hidden");
  }

  cardsContainer.innerHTML = "";
  const avisoValHtml = avisoReglasSemana(fecha);
  if (avisoValHtml) {
    const aviso = document.createElement("div");
    aviso.className = "flex flex-col gap-2";
    aviso.innerHTML = avisoValHtml;
    cardsContainer.appendChild(aviso);
  }

  const groups = {};
  INFLUENZA_RUBROS.forEach(rb => {
    const key = `${rb.categoria} - ${rb.grupo}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(rb);
  });

  const gruposSinMeta = [];
  Object.entries(groups).forEach(([groupTitle, rubros]) => {
    // Un grupo donde la unidad no tiene meta en ningún renglón no se captura: va plegado al final (con todos sus
    // renglones a la vista), no como una tabla entera de guiones. Si el reporte ya trae dosis en ese grupo se
    // muestra completo: si no, al guardar se perderían esas cifras.
    if (rubros.every(rb => !Number(metas[rb.id] || 0)) && !rubros.some(rb => Number(report?.valores?.[rb.id] || 0) > 0)) {
      gruposSinMeta.push({ titulo: groupTitle, rubros });
      return;
    }
    const card = document.createElement("div");
    card.className = "bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm flex flex-col gap-4";
    card.style.backgroundColor = "#ffffff";

    let rowsHtml = "";
    rubros.forEach(rb => {
      const meta = Number(metas[rb.id] || 0);
      const acum = acumuladosPrevios[rb.id];
      const val = report && report.valores[rb.id] !== undefined ? report.valores[rb.id] : "";
      const reglaCal = reglaDosisRubro(rb, fecha);
      const isLocked = meta === 0 || !!reglaCal;

      // Valor original capturado por la unidad: el primero del historial, o el actual si nunca se editó
      let originalVal = "—";
      if (report) {
        const orig = valoresOriginalesUnidad(report);
        originalVal = orig && orig[rb.id] !== undefined ? orig[rb.id] : (report.valores[rb.id] !== undefined ? report.valores[rb.id] : "0");
      }

      const currentVal = Number(val || 0);
      const pct = meta > 0 ? Math.round(((acum + currentVal) / meta) * 100) : 0;
      const cappedPct = Math.min(pct, 100);

      let barColor;
      if (!meta) barColor = '#94a3b8';
      else if (pct >= 85) barColor = '#047857';
      else if (pct >= 50) barColor = '#b45309';
      else barColor = '#b91c1c';

      const etiqueta = esc(`${rb.grupo || rb.categoria || ""} · ${rb.edad || ""}`);
      const motivoBloqueo = reglaCal
        ? `<span class="inf-pill-regla">${esc(reglaCal.etiqueta)}</span>`
        : (isLocked ? '<span class="ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-800">Sin meta</span>' : '');

      rowsHtml += `
        <tr class="border-b border-slate-100 last:border-0 ${isLocked ? 'vl-bloqueada' : ''}">
          <th scope="row" class="p-3 text-xs font-semibold text-slate-800 text-left">
            ${esc(rb.edad)}
            ${motivoBloqueo}
          </th>
          <td class="p-3 text-center text-xs font-bold text-slate-700">${meta ? meta.toLocaleString("es-MX") : '—'}</td>
          <td class="p-3 text-center text-xs font-bold text-slate-700">${Number(originalVal).toLocaleString("es-MX") === "NaN" ? originalVal : Number(originalVal).toLocaleString("es-MX")}</td>
          <td class="p-3 text-center text-xs font-bold text-violet-950">${acum.toLocaleString("es-MX")}</td>
          <td class="p-3 text-center">
            <input type="number" min="0" step="1" inputmode="numeric"
              id="val_input_inf_${rb.id}" data-rubro="${rb.id}"
              aria-label="${etiqueta}: valor de esta semana${isLocked ? (reglaCal ? ' (no disponible esta semana)' : ' (la unidad no tiene meta)') : ''}"
              aria-describedby="val_over_inf_${rb.id}"
              class="text-center font-bold bg-slate-50 border border-slate-400 rounded-lg outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-200 transition-all"
              value="${val}"
              ${isLocked ? 'disabled placeholder="—"' : 'placeholder="0"'}
            />
          </td>
          <td class="p-3" style="min-width: 130px;">
            <div class="flex flex-col gap-1">
              <div class="flex justify-between w-full text-[12px] font-black text-slate-700">
                <span>Avance</span>
                <span id="val_pct_inf_${rb.id}">${meta > 0 ? `${pct}%` : 'N/A'}</span>
              </div>
              <div aria-hidden="true" style="width:100%; height:8px; background:#e2e8f0; border-radius:6px; overflow:hidden;">
                <div id="val_bar_inf_${rb.id}" style="width:${cappedPct}%; height:100%; background:${barColor}; border-radius:6px; transition: width 0.3s ease;"></div>
              </div>
              <span id="val_over_inf_${rb.id}" class="vl-over" aria-live="polite">${meta > 0 && pct > 100 ? 'Supera la meta anual' : ''}</span>
            </div>
          </td>
        </tr>
      `;
    });

    const metaGrupo = rubros.reduce((s, rb) => s + Number(metas[rb.id] || 0), 0);
    const nCapturables = rubros.filter(rb => Number(metas[rb.id] || 0) > 0 && !reglaDosisRubro(rb, fecha)).length;
    card.innerHTML = `
      <div class="vl-grupo-cab">
        <h4 class="text-xs font-black text-violet-950 uppercase tracking-wider m-0">${esc(groupTitle)}</h4>
        <span class="vl-grupo-dato">Meta del grupo <b>${metaGrupo.toLocaleString("es-MX")}</b> · esta semana <b id="vl_gt_${esc(groupTitle).replace(/[^a-z0-9]+/gi, "_")}">0</b>${nCapturables < rubros.length ? ` · ${rubros.length - nCapturables} de ${rubros.length} renglones sin captura` : ""}</span>
      </div>
      <div class="tableWrap overflow-x-auto w-full rounded-xl border border-slate-200" tabindex="0" role="region" aria-label="Tabla: ${esc(groupTitle)}">
        <table class="w-full border-collapse text-left text-xs text-slate-700">
          <caption class="vl-sr">${esc(groupTitle)}: dosis por rango de edad, con meta, captura de la unidad, acumulado, valor de esta semana y avance.</caption>
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
              <th scope="col" class="p-3">Edad</th>
              <th scope="col" class="p-3 text-center">Meta anual</th>
              <th scope="col" class="p-3 text-center">Capturado por la unidad</th>
              <th scope="col" class="p-3 text-center">Acumulado otras semanas</th>
              <th scope="col" class="p-3 text-center">Valor de esta semana</th>
              <th scope="col" class="p-3">Avance con este valor</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;

    cardsContainer.appendChild(card);
  });

  if (gruposSinMeta.length) {
    const sinMeta = document.createElement("div");
    // Todos los rubros se ven: los grupos sin meta van plegados, con sus renglones, para que no estorben.
    const nReng = gruposSinMeta.reduce((s, g) => s + g.rubros.length, 0);
    const sinMetaEl = document.createElement("details");
    sinMetaEl.className = "vl-sinmeta";
    sinMetaEl.innerHTML = `<summary><span class="material-symbols-rounded" aria-hidden="true">lock</span>
        <span><b>${nReng} renglones sin meta</b> para esta unidad, en ${gruposSinMeta.length} grupo${gruposSinMeta.length === 1 ? "" : "s"} <span class="vl-sinmeta__no">(no se capturan)</span></span></summary>
      ${gruposSinMeta.map(g => `<div class="vl-sinmeta__grupo"><h5>${esc(g.titulo)}</h5><p>${g.rubros.map(rb => `<span class="vl-chip">${esc(rb.edad)}</span>`).join("")}</p></div>`).join("")}`;
    cardsContainer.appendChild(sinMetaEl);
  }
  // Franja de resumen: lo que lleva la unidad con lo que está escrito (se actualiza al teclear)
  const franja = document.createElement("section");
  franja.className = "vl-franja";
  franja.setAttribute("aria-label", "Resumen del reporte");
  cardsContainer.insertBefore(franja, cardsContainer.firstChild);
  const pintarFranja = () => {
    let esta = 0, metaT = 0, acumT = 0, conMeta = 0;
    const porGrupo = {};
    INFLUENZA_RUBROS.forEach(rb => {
      const m = Number(metas[rb.id] || 0);
      const inp = document.getElementById(`val_input_inf_${rb.id}`);
      const v = inp ? (parseInt(inp.value, 10) || 0) : 0;
      esta += v;
      if (m > 0) { metaT += m; acumT += acumuladosPrevios[rb.id]; conMeta++; }
      const k = `vl_gt_${esc(`${rb.categoria} - ${rb.grupo}`).replace(/[^a-z0-9]+/gi, "_")}`;
      porGrupo[k] = (porGrupo[k] || 0) + v;
    });
    Object.entries(porGrupo).forEach(([k, v]) => { const el = document.getElementById(k); if (el) el.textContent = v.toLocaleString("es-MX"); });
    const pct = metaT > 0 ? Math.round((acumT + esta) * 100 / metaT) : 0;
    franja.innerHTML = `
      <div><span>Dosis de esta semana</span><b>${esta.toLocaleString("es-MX")}</b></div>
      <div><span>Meta anual de la unidad</span><b>${metaT.toLocaleString("es-MX")}</b></div>
      <div><span>Avance con este valor</span><b>${metaT > 0 ? pct + "%" : "—"}</b></div>
      <div><span>Renglones con meta</span><b>${conMeta}<small> de ${INFLUENZA_RUBROS.length}</small></b></div>`;
  };
  pintarFranja();

  // Un solo manejador para todos los campos: porcentaje, aviso de meta rebasada y resumen de cambios
  cardsContainer.oninput = (ev) => {
    const input = ev.target;
    if (!input || !input.matches || !input.matches("input[data-rubro]")) return;
    const id = input.dataset.rubro;
    const meta = Number(metas[id] || 0);
    const val = parseInt(input.value, 10) || 0;
    const pct = meta > 0 ? Math.round(((acumuladosPrevios[id] + val) / meta) * 100) : 0;
    const pctEl = document.getElementById(`val_pct_inf_${id}`);
    const barEl = document.getElementById(`val_bar_inf_${id}`);
    const overEl = document.getElementById(`val_over_inf_${id}`);
    if (pctEl) pctEl.textContent = meta > 0 ? `${pct}%` : "N/A";
    if (barEl) {
      barEl.style.width = `${Math.min(pct, 100)}%`;
      barEl.style.background = pct >= 85 ? "#047857" : pct >= 50 ? "#b45309" : "#b91c1c";
    }
    const rebasa = meta > 0 && pct > 100;
    if (overEl) overEl.textContent = rebasa ? "Supera la meta anual" : "";
    if (rebasa) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    pintarFranja();
    actualizarResumenValidacion();
  };
  nombreInput.oninput = () => {
    nombreInput.removeAttribute("aria-invalid");
    document.getElementById("validationNombreGrupo")?.classList.remove("vl-invalido");
  };

  actualizarResumenValidacion();

  document.getElementById("btnCancelValidation").onclick = async () => {
    const sucio = contarCambiosValidacion() > 0 || nombreInput.value.trim() !== nombreSupervisor();
    if (sucio && !(await window.confirmarSirevaq("Tienes cambios sin guardar. ¿Descartarlos y volver al listado?", { aceptar: "Descartar", cancelar: "Seguir editando" }))) return;
    volverAlListadoValidacion();
  };

  document.getElementById("btnSaveValidation").onclick = () => {
    if (_currentValidationReport && contarCambiosValidacion() === 0) {
      showToast("No hay cambios que guardar: el reporte ya cuenta como lo capturó la unidad.", true, "info");
      return;
    }
    if (!_currentValidationReport && contarCambiosValidacion() === 0) {
      showToast("Captura al menos una dosis para registrar el reporte.", false, "warn");
      return;
    }
    saveValidationReport(clues, fecha);
  };
  prepararEliminarValidacion(clues, fecha);
}

/**
 * «Eliminar reporte» de la revisión (municipal/jurisdicción): borra el reporte semanal de la unidad para que pueda
 * capturarlo de nuevo. Solo aparece si ya existe reporte; la base de datos (RLS) limita al municipal a sus municipios
 * y la auditoría del SIS registra quién lo eliminó.
 */
function prepararEliminarValidacion(clues, fecha) {
  const btn = document.getElementById("btnDeleteValidation");
  if (!btn) return;
  const hay = !!_currentValidationReport;
  btn.hidden = !hay;
  btn.disabled = false;
  btn.onclick = () => eliminarReporteValidacion(clues, fecha, btn);
}

async function eliminarReporteValidacion(clues, fecha, btn) {
  const r = _currentValidationReport;
  if (!r) return;
  const esCov = esCovid();
  const nombre = esCov ? "COVID-19" : "Influenza";
  const u = _allUnidades.find(x => x.clues === clues);
  const unidad = u ? u.unidad : clues;
  const semana = generateCampaignWeeks().find(w => w.fecha === fecha);
  const dosis = esCov ? _covTotales(r).total : infTotalDosisReporte(r);
  const folio = esCov ? covidFolio(r) : influenzaFolio(r);
  const ok = await window.confirmarSirevaq(`¿Eliminar el reporte de ${nombre} de ${unidad}${semana ? ` (semana ${semana.semana})` : ""}?\n\nFolio ${folio} · ${Number(dosis || 0).toLocaleString("es-MX")} dosis.\n\nEsta acción no se puede deshacer. La unidad podrá capturar esa semana de nuevo.`);
  if (!ok) return;
  if (btn) btn.disabled = true;
  try {
    await AppService.call(esCov ? "deletecovid_captura" : "deleteinfluenza_captura", { clues, fecha });
    if (esCov) await loadCovidAdminData(document.getElementById("metaCampaignSelect").value);
    else await loadInfluenzaAdminData();
    showToast(`Reporte de ${nombre} de ${unidad} eliminado.`, true, "info");
    volverAlListadoValidacion(`Reporte de ${nombre} de ${unidad} eliminado.`);
  } catch (e) {
    if (btn) btn.disabled = false;
    showToast(String(e?.message || e || "No se pudo eliminar el reporte."), false, "bad");
  }
}

/** Meta anual de COVID-19 de una unidad: la de su destino si es hospital (HENM/NHG), si no la propia (igual que la captura de la unidad). */
function covidMetasDeUnidad(clues) {
  const X = window.CovidMetasExport;
  const destino = X ? Object.keys(X.CLUES_HOSPITALES).find(k => X.CLUES_HOSPITALES[k] === clues) : null;
  const delDestino = destino ? _covidMetasArray.find(r => !r.clues && String(r.municipio).toUpperCase() === destino) : null;
  const propia = _covidMetasArray.find(r => r.clues === clues);
  return (delDestino && delDestino.metas) || (propia && propia.metas) || {};
}

/** Acumulado por rubro (Moderna + Pfizer) de las demás semanas de la unidad, y por marca en dosis de 0.5 mL. */
function covidAcumOtras(clues, fecha) {
  const C = window.CovidCaptura;
  const acum = {}; C.RUBROS.forEach(r => { acum[r] = 0; });
  _covidCapturasAll.forEach(r => {
    if (r.clues !== clues || r.fecha === fecha) return;
    const t = C.porRubro(r.valores);
    C.RUBROS.forEach(rb => { acum[rb] += t[rb]; });
  });
  return acum;
}

/** Edición supervisada de un reporte semanal de COVID-19: una fila por grupo y marca (Pfizer solo adultos). */
function renderValidacionEdicionGridCovid(clues, fecha) {
  const C = window.CovidCaptura;
  const content = document.getElementById("validationReportContent");
  const title = document.getElementById("validationReportTitle");
  const subtitle = document.getElementById("validationReportSubtitle");
  const badge = document.getElementById("validationReportEditBadge");
  const cardsContainer = document.getElementById("validationCardsContainer");
  const nombreInput = document.getElementById("validationNombreResponsable");
  const esc = INF_ESC;
  const report = _covidCapturasAll.find(r => r.clues === clues && r.fecha === fecha);
  _currentValidationReport = report;
  nombreInput.value = nombreSupervisor();
  limpiarErroresValidacion();
  content.classList.remove("hidden");

  const metas = covidMetasDeUnidad(clues);
  const acum = covidAcumOtras(clues, fecha);
  const orig = report ? (valoresOriginalesUnidad(report) || report.valores) : null;
  const nombreMarca = (m) => (m === "PFIZER" ? "Pfizer" : "Moderna");

  if (report) {
    title.textContent = `Reporte de COVID-19 de ${report.unidad}`;
    subtitle.textContent = `${etiquetaSemanaValidacion(fecha)} · Capturado por: ${report.capturado_por}`;
    if (report.editado_por !== "UNIDAD") {
      badge.classList.remove("hidden");
      badge.textContent = `Corregido por ${firmaDeReporte(report) || report.editado_por}`;
    } else badge.classList.add("hidden");
  } else {
    const unidad = _allUnidades.find(u => u.clues === clues);
    title.textContent = `Sin reporte de COVID-19: ${unidad ? unidad.unidad : clues}`;
    subtitle.textContent = `${etiquetaSemanaValidacion(fecha)} · La unidad aún no envía su reporte. Si se lo pide, puedes capturarlo por ella.`;
    badge.classList.add("hidden");
  }

  const fmt = (x) => Number(x || 0).toLocaleString("es-MX");
  const editado = !!report && report.editado_por !== "UNIDAD";
  // Acumulado de la campaña por marca (otras semanas), para la franja de resumen
  const acumMarca = { MODERNA: 0, PFIZER: 0 };
  _covidCapturasAll.forEach(r => {
    if (r.clues !== clues || r.fecha === fecha) return;
    const t = C.totalPorMarca(r.valores);
    acumMarca.MODERNA += t.MODERNA; acumMarca.PFIZER += t.PFIZER;
  });
  const celdaMarca = (m, r, bloqueado, regla) => {
    if (!C.RUBROS_MARCA[m].includes(r)) return '<td class="vl-cov-na"><span>No aplica</span></td>';
    const val = report && report.valores?.[m]?.[r] !== undefined ? report.valores[m][r] : "";
    const original = report ? Number(orig?.[m]?.[r] || 0) : null;
    const cambio = editado && original !== null && original !== Number(val || 0);
    return '<td class="vl-cov-in"><input type="number" min="0" step="1" inputmode="numeric" id="val_input_cov_' + m + '_' + r + '" data-rubro="' + r + '" data-marca="' + m + '"' +
      ' aria-label="' + esc(C.ETIQUETA[r]) + ' · ' + nombreMarca(m) + ': valor de esta semana' + (bloqueado ? (regla ? " (no disponible esta semana)" : " (la unidad no tiene meta)") : "") + '"' +
      ' value="' + val + '" ' + (bloqueado ? 'disabled placeholder="—"' : 'placeholder="0"') + ' />' +
      (cambio ? '<small class="vl-cov-orig">Unidad: ' + fmt(original) + '</small>' : "") + '</td>';
  };
  let filas = "";
  C.RUBROS.forEach(r => {
    const meta = Number(metas[r] || 0);
    const regla = C.reglaRubro(r, fecha, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin);
    const bloqueado = meta === 0 || !!regla;
    const aviso = regla ? '<span class="inf-pill-regla">' + esc(regla.etiqueta) + '</span>' : (meta === 0 ? '<span class="vl-cov-sinmeta">Sin meta</span>' : "");
    filas += '<tr class="' + (bloqueado ? "vl-bloqueada" : "") + '" data-rubro="' + r + '">' +
      '<th scope="row" class="vl-cov-grupo">' + esc(C.ETIQUETA[r]) + aviso + '</th>' +
      '<td class="vl-cov-num">' + (meta ? fmt(meta) : "—") + '</td>' +
      '<td class="vl-cov-num">' + fmt(acum[r]) + '</td>' +
      celdaMarca("MODERNA", r, bloqueado, regla) + celdaMarca("PFIZER", r, bloqueado, regla) +
      '<td class="vl-cov-num vl-cov-tot" id="val_tot_cov_' + r + '">0</td>' +
      '<td class="vl-cov-av"><span id="val_pct_cov_' + r + '">' + (meta ? "0%" : "—") + '</span>' +
      '<i aria-hidden="true"><b id="val_bar_cov_' + r + '"></b></i><em id="val_over_cov_' + r + '" class="vl-over" aria-live="polite"></em></td></tr>';
  });
  cardsContainer.innerHTML = '<section class="vl-franja" id="vl_cov_franja" aria-label="Resumen del reporte de COVID-19"></section>' +
    '<div class="vl-cov-card"><div class="vl-cov-cab"><h4>COVID-19 · Moderna y Pfizer</h4>' +
    '<span>Las dosis de 6 a 59 meses son de 0.25 mL · Pfizer solo se aplica a personas de 5 años en adelante</span></div>' +
    '<div class="tableWrap overflow-x-auto w-full" tabindex="0" role="region" aria-label="Tabla de dosis de COVID-19 por grupo y marca">' +
    '<table class="vl-cov-tabla"><caption class="vl-sr">COVID-19: dosis de esta semana por grupo y marca, con meta anual, acumulado de otras semanas, total y avance.</caption>' +
    '<thead><tr><th scope="col">Grupo</th><th scope="col" class="vl-cov-num">Meta anual</th><th scope="col" class="vl-cov-num">Otras semanas</th>' +
    '<th scope="col" class="vl-cov-marca vl-cov-mod">Moderna<span class="vl-sr"> de esta semana</span></th><th scope="col" class="vl-cov-marca vl-cov-pfi">Pfizer<span class="vl-sr"> de esta semana</span></th>' +
    '<th scope="col" class="vl-cov-num">Total semana</th><th scope="col">Avance anual</th></tr></thead><tbody>' + filas + '</tbody></table></div></div>';

  // Resumen y totales en vivo: lo que se teclea cambia la franja, el total y el avance de cada fila
  const pintarCovid = () => {
    const por = { MODERNA: 0, PFIZER: 0 }; let metaT = 0, acumT = 0;
    C.RUBROS.forEach(r => {
      let tot = 0;
      C.MARCAS.forEach(m => { const inp = document.getElementById('val_input_cov_' + m + '_' + r); const v = inp ? (parseInt(inp.value, 10) || 0) : 0; tot += v; por[m] += v; });
      const meta = Number(metas[r] || 0);
      if (meta > 0) { metaT += meta; acumT += acum[r]; }
      const pct = meta > 0 ? Math.round((acum[r] + tot) * 100 / meta) : 0;
      const set = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
      set('val_tot_cov_' + r, el => { el.textContent = fmt(tot); });
      set('val_pct_cov_' + r, el => { el.textContent = meta > 0 ? pct + "%" : "—"; });
      set('val_bar_cov_' + r, el => { el.style.width = Math.min(pct, 100) + "%"; el.style.background = pct >= 85 ? "#047857" : pct >= 50 ? "#b45309" : "#b91c1c"; });
      set('val_over_cov_' + r, el => { el.textContent = meta > 0 && pct > 100 ? "Rebasa la meta" : ""; });
    });
    const total = por.MODERNA + por.PFIZER;
    const pctT = metaT > 0 ? Math.round((acumT + total) * 100 / metaT) : 0;
    const fr = document.getElementById("vl_cov_franja");
    if (fr) fr.innerHTML =
      '<div><span>Dosis de esta semana</span><b>' + fmt(total) + '</b></div>' +
      '<div class="vl-cov-f-mod"><span>Moderna</span><b>' + fmt(por.MODERNA) + '</b><small>' + fmt(acumMarca.MODERNA + por.MODERNA) + ' en la campaña</small></div>' +
      '<div class="vl-cov-f-pfi"><span>Pfizer</span><b>' + fmt(por.PFIZER) + '</b><small>' + fmt(acumMarca.PFIZER + por.PFIZER) + ' en la campaña</small></div>' +
      '<div><span>Avance anual de la unidad</span><b>' + (metaT > 0 ? pctT + "%" : "—") + '</b><small>meta ' + fmt(metaT) + ' dosis</small></div>';
  };
  pintarCovid();

  cardsContainer.oninput = (ev) => { if (ev.target?.matches?.("input[data-rubro]")) { pintarCovid(); actualizarResumenValidacion(); } };
  nombreInput.oninput = () => {
    nombreInput.removeAttribute("aria-invalid");
    document.getElementById("validationNombreGrupo")?.classList.remove("vl-invalido");
  };
  actualizarResumenValidacion();

  document.getElementById("btnCancelValidation").onclick = async () => {
    const sucio = contarCambiosValidacion() > 0 || nombreInput.value.trim() !== nombreSupervisor();
    if (sucio && !(await window.confirmarSirevaq("Tienes cambios sin guardar. ¿Descartarlos y volver al listado?", { aceptar: "Descartar", cancelar: "Seguir editando" }))) return;
    volverAlListadoValidacion();
  };
  document.getElementById("btnSaveValidation").onclick = () => {
    if (contarCambiosValidacion() === 0) {
      showToast(_currentValidationReport ? "No hay cambios que guardar: el reporte ya cuenta como lo capturó la unidad." : "Captura al menos una dosis para registrar el reporte.", !_currentValidationReport ? false : true, _currentValidationReport ? "info" : "warn");
      return;
    }
    saveValidationReportCovid(clues, fecha);
  };
  prepararEliminarValidacion(clues, fecha);
}

async function saveValidationReportCovid(clues, fecha) {
  const C = window.CovidCaptura;
  const nombreInput = document.getElementById("validationNombreResponsable");
  const nombre = nombreInput ? nombreInput.value.trim() : "";
  limpiarErroresValidacion();
  const errores = [];
  if (!nombre) errores.push({ msg: "Escribe el nombre de quien realiza la corrección; queda firmado en el historial.", el: nombreInput });

  const crudo = { MODERNA: {}, PFIZER: {} };
  document.querySelectorAll("#validationCardsContainer input[data-marca]").forEach(inp => {
    const raw = String(inp.value).trim();
    if (!inp.disabled && raw !== "" && !/^\d+$/.test(raw)) errores.push({ msg: `${C.ETIQUETA[inp.dataset.rubro]}: escribe un número entero de 0 en adelante.`, el: inp });
    crudo[inp.dataset.marca][inp.dataset.rubro] = parseInt(inp.value, 10) || 0;
  });
  const valores = C.limpiar(crudo);
  const metas = covidMetasDeUnidad(clues);
  const reglas = {};
  C.RUBROS.forEach(r => { reglas[r] = C.reglaRubro(r, fecha, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin); });
  const v = C.validar(valores, metas, covidAcumOtras(clues, fecha), _currentValidationReport?.valores, reglas);
  if (v.error) errores.push({ msg: v.error, el: document.querySelector("#validationCardsContainer input[data-marca]:not([disabled])") });
  if (errores.length) { mostrarErroresValidacion(errores); return; }

  const unitData = _allUnidades.find(u => u.clues === clues);
  const unidadNombre = unitData ? unitData.unidad : "Unidad Médica";
  const payload = {
    clues, unidad: unidadNombre, municipio: unitData ? unitData.municipio : USER.municipio, fecha, valores,
    anio_campana: document.getElementById("metaCampaignSelect").value,
    capturado_por: _currentValidationReport ? _currentValidationReport.capturado_por : nombre,
    editado_por: USER.rol.toUpperCase(),
    firmado_por: nombre,
    sin_movimiento: C.totalDosis(valores) === 0
  };
  await AppService.runCapture({
    btnId: "btnSaveValidation",
    title: "Guardando corrección",
    msg: "Registrando la corrección de COVID-19 firmada por supervisión...",
    successMsg: "Corrección guardada.",
    eventTitle: "COVID-19",
    eventMsg: `Corrección del reporte de COVID-19 de ${unidadNombre} por ${nombre}`,
    action: async () => {
      const res = await AppService.call("savecovid_captura", payload);
      await loadCovidAdminData(payload.anio_campana);
      volverAlListadoValidacion(`Corrección de COVID-19 de ${unidadNombre} guardada.`);
      return res;
    }
  });
}

async function saveValidationReport(clues, fecha) {
  if (esCovid()) return saveValidationReportCovid(clues, fecha);
  const nombreInput = document.getElementById("validationNombreResponsable");
  const nombre = nombreInput ? nombreInput.value.trim() : "";

  limpiarErroresValidacion();
  const errores = [];

  if (!nombre) {
    errores.push({ msg: "Escribe el nombre de quien realiza la corrección; queda firmado en el historial.", el: nombreInput });
  }

  const unitMeta = _adminMetasArray.find(r => r.clues === clues);
  const metas = unitMeta ? unitMeta.metas : {};

  const acumuladosPrevios = {};
  INFLUENZA_RUBROS.forEach(rb => {
    acumuladosPrevios[rb.id] = 0;
    _adminCapturasArray.forEach(r => {
      if (r.clues === clues && r.fecha !== fecha) {
        acumuladosPrevios[rb.id] += Number(r.valores[rb.id] || 0);
      }
    });
  });

  const valores = {};

  for (const rb of INFLUENZA_RUBROS) {
    const input = document.getElementById(`val_input_inf_${rb.id}`);
    const nombreRubro = `${rb.grupo || rb.categoria} · ${rb.edad}`;
    const raw = input ? String(input.value).trim() : "";
    if (input && !input.disabled && raw !== "" && !/^\d+$/.test(raw)) {
      errores.push({ msg: `${nombreRubro}: escribe un número entero de 0 en adelante.`, el: input });
    }
    const val = input ? parseInt(input.value, 10) || 0 : 0;
    valores[rb.id] = val;

    const meta = Number(metas[rb.id] || 0);
    const previo = Number(_currentValidationReport?.valores?.[rb.id] || 0);
    if (val > previo) {
      if (!meta) errores.push({ msg: `${nombreRubro}: la unidad no tiene meta asignada en este rubro.`, el: input });
      const cal = reglaDosisRubro(rb, fecha);
      if (cal) errores.push({ msg: `${nombreRubro}: ${cal.texto}`, el: input });
    }
    const acum = acumuladosPrevios[rb.id];
    if (meta > 0 && (acum + val) > meta) {
      errores.push({ msg: `${nombreRubro}: con ${val} dosis el acumulado (${acum + val}) supera la meta anual de ${meta}. Máximo para esta semana: ${Math.max(0, meta - acum)}.`, el: input });
    }
  }

  if (errores.length) {
    mostrarErroresValidacion(errores);
    return;
  }

  // Lo que no cambió ya cuenta tal como lo capturó la unidad: no hay nada que validar ni guardar.
  const todoCero = Object.values(valores).every(v => v === 0);

  const unitData = _allUnidades.find(u => u.clues === clues);
  const unidadNombre = unitData ? unitData.unidad : "Unidad Médica";
  const municipio = unitData ? unitData.municipio : USER.municipio;

  // El historial lo arma el servidor (saveinfluenza_captura): aquí solo se manda quién firma y si fue sin cambios.
  const payload = {
    clues,
    unidad: unidadNombre,
    municipio,
    fecha,
    valores,
    anio_campana: document.getElementById("metaCampaignSelect").value,
    capturado_por: _currentValidationReport ? _currentValidationReport.capturado_por : nombre,
    editado_por: USER.rol.toUpperCase(),
    firmado_por: nombre,
    // Todo en ceros = reporte «sin movimiento»; con dosis se quita esa marca si la unidad la había puesto.
    sin_movimiento: todoCero
  };

  await AppService.runCapture({
    btnId: "btnSaveValidation",
    title: "Guardando corrección",
    msg: "Registrando la corrección firmada por supervisión...",
    successMsg: "Corrección guardada.",
    eventTitle: "Influenza",
    eventMsg: `Corrección del reporte de ${unidadNombre} por ${nombre}`,
    action: async () => {
      const res = await AppService.call("saveinfluenza_captura", payload);
      await loadInfluenzaAdminData();
      volverAlListadoValidacion(`Corrección de ${unidadNombre} guardada.`);
      return res;
    }
  });
}

// ─── Cobertura por semanas ──────────────────────────────────────────────────────────────────────────────────
// Matriz unidades × semanas de la campaña: de un vistazo quién reportó, quién está en ceros y quién lleva atraso.
// Reemplaza la antigua «Conciliación vs CSV»: el CSV ya sale directo de lo que capturan las unidades.

const COB_ESTADOS = {
  rep:   { icono: "check_circle", txt: "Reportado" },
  sinmov:{ icono: "pause_circle", txt: "Sin movimiento" },
  corr:  { icono: "edit_note",    txt: "Corregido por supervisión" },
  curso: { icono: "schedule",     txt: "Pendiente, aún en plazo" },
  falta: { icono: "error",        txt: "Sin reporte, fuera de plazo" },
  fut:   { icono: "remove",       txt: "Aún no abre" }
};


function infEstadoCelda(report, fecha) {
  if (report) {
    if (report.editado_por !== "UNIDAD") return "corr";
    return infEsSinMov(report) ? "sinmov" : "rep";
  }
  const fase = infFaseSemana(fecha);
  return fase === "futura" ? "fut" : (fase === "encurso" ? "curso" : "falta");
}

let _cobDatos = null;

function infCalcularCobertura(muniParam) {
  const weeks = generateCampaignWeeks();
  const muni = String(muniParam || document.getElementById("adminInfluenzaMuni")?.value || "").toUpperCase();
  let unidades = _allUnidades.filter(u => String(u.municipio || "").toUpperCase() === muni);
  // COVID-19 solo se espera de las unidades con meta asignada (Influenza sí a todas, aunque sea «Sin movimiento»)
  if (esCovid()) unidades = unidades.filter(u => infMetaUnidad(u) > 0);
  const porClave = new Map();
  infCapturasVista().forEach(r => porClave.set(`${r.clues}|${r.fecha}`, r));

  const filas = unidades.map(u => {
    const celdas = weeks.map(w => {
      const report = porClave.get(`${u.clues}|${w.fecha}`) || null;
      return { w, report, k: infEstadoCelda(report, w.fecha), total: infTotalDosisReporte(report) };
    });
    const atrasos = celdas.filter(c => c.k === "falta");
    return {
      u, celdas,
      recibidos: celdas.filter(c => c.report).length,
      sinMov: celdas.filter(c => c.k === "sinmov").length,
      atrasos,
      dosis: celdas.reduce((a, c) => a + c.total, 0)
    };
  });
  const vencidas = weeks.filter(w => infFaseSemana(w.fecha) === "vencida").length;
  return { weeks, filas, vencidas };
}

function renderCobertura() {
  const cont = document.getElementById("cobMatriz");
  if (!cont) return;
  infSincronizarMuniLocal("cobMuniSelect", renderCobertura);
  const esc = INF_ESC;
  const nota = document.getElementById("cobVacunaNota");
  if (nota) nota.hidden = !esCovid();

  const datos = infCalcularCobertura();
  _cobDatos = datos;
  const buscar = (document.getElementById("cobBuscar")?.value || "").toLowerCase().trim();
  const soloAtraso = !!document.getElementById("cobSoloAtraso")?.checked;
  const orden = document.getElementById("cobOrden")?.value || "clues";

  let filas = datos.filas.slice();
  if (buscar) filas = filas.filter(f => String(f.u.unidad).toLowerCase().includes(buscar) || String(f.u.clues).toLowerCase().includes(buscar));
  if (soloAtraso) filas = filas.filter(f => f.atrasos.length);
  const porClues = (a, b) => String(a.u.clues).localeCompare(String(b.u.clues));
  filas.sort((a, b) => {
    if (orden === "nombre") return String(a.u.unidad).localeCompare(String(b.u.unidad), "es") || porClues(a, b);
    if (orden === "atraso" && b.atrasos.length !== a.atrasos.length) return b.atrasos.length - a.atrasos.length;
    return porClues(a, b);
  });

  // Resumen del municipio completo (no depende de la búsqueda)
  const todas = datos.filas;
  const semanasAbiertas = datos.weeks.filter(w => infFaseSemana(w.fecha) !== "futura").length;
  const esperados = todas.length * semanasAbiertas;
  const recibidosVencidas = todas.reduce((a, f) => a + f.celdas.filter(c => c.report && infFaseSemana(c.w.fecha) !== "futura").length, 0);
  const pct = esperados ? Math.round((recibidosVencidas / esperados) * 100) : 100;
  const conAtraso = todas.filter(f => f.atrasos.length).length;
  const totalAtrasos = todas.reduce((a, f) => a + f.atrasos.length, 0);
  const sinMovTotal = todas.reduce((a, f) => a + f.sinMov, 0);
  const kpis = document.getElementById("cobKpis");
  if (kpis) {
    kpis.innerHTML =
      infTarjetaKpi("percent", pct >= 95 ? "ok" : (pct >= 80 ? "aviso" : "mal"), "Cobertura a la fecha", `${pct}%`, `${recibidosVencidas} de ${esperados} reportes esperados`) +
      infTarjetaKpi("task_alt", conAtraso ? "aviso" : "ok", "Unidades al corriente", `${todas.length - conAtraso}<small> de ${todas.length}</small>`, conAtraso ? `${conAtraso} con atraso` : "ninguna con atraso") +
      infTarjetaKpi("error", totalAtrasos ? "mal" : "ok", "Semanas atrasadas", String(totalAtrasos), totalAtrasos ? "reportes fuera de plazo" : "sin atrasos") +
      infTarjetaKpi("pause_circle", "cian", "Reportes sin movimiento", String(sinMovTotal), "en ceros durante la campaña");
  }


  if (!datos.weeks.length || !todas.length) {
    cont.innerHTML = `<p class="rs-vacio">No hay unidades o semanas para mostrar en esta campaña.</p>`;
    return;
  }

  const encabezados = datos.weeks.map(w => `<th scope="col" class="cob-th${w.corte ? " cob-th--corte" : ""}" title="${esc(w.label)}">
      <span class="cob-th__s">S${w.semana}${w.corte ? "<sup>corte</sup>" : ""}</span><span class="cob-th__f">${esc(influenzaFechaCorta(w.fecha))}</span></th>`).join("");

  const cuerpo = filas.map(f => {
    const celdas = f.celdas.map(c => {
      const e = COB_ESTADOS[c.k];
      const dosis = c.report && c.k !== "sinmov" ? `, ${c.total} dosis` : "";
      const aria = `${f.u.unidad}, ${c.w.label}: ${e.txt}${dosis}`;
      const interior = `<span class="material-symbols-rounded" aria-hidden="true">${e.icono}</span>`;
      return (c.k === "fut" || esCovid())
        ? `<td class="cob-td"><span class="cob-c cob-c--${c.k}" role="img" aria-label="${esc(aria)}" title="${esc(e.txt + dosis)}">${interior}</span></td>`
        : `<td class="cob-td"><button type="button" class="cob-c cob-c--${c.k}" data-pd="fuera" data-clues="${esc(f.u.clues)}" data-fecha="${c.w.fecha}" aria-label="${esc(aria)}" title="${esc(e.txt + dosis)}">${interior}</button></td>`;
    }).join("");
    const nAtr = f.atrasos.length;
    return `<tr>
      <th scope="row" class="cob-unidad"><span class="cob-unidad__n">${esc(f.u.unidad)}</span><span class="cob-unidad__c">${esc(f.u.clues)}</span></th>
      ${celdas}
      <td class="cob-tot"><b>${f.recibidos}</b><small> reportes</small></td>
      <td class="cob-tot ${nAtr ? "cob-tot--mal" : "cob-tot--ok"}"><b>${nAtr}</b><small> atraso${nAtr === 1 ? "" : "s"}</small></td>
    </tr>`;
  }).join("");

  cont.innerHTML = filas.length ? `
    <div class="cob-scroll" tabindex="0" role="region" aria-label="Matriz de unidades por semana; se desplaza horizontalmente">
      <table class="cob-tabla">
        <caption class="vl-sr">Estado del reporte de influenza de cada unidad en cada semana de la campaña. Cada celda es un botón que abre el reporte.</caption>
        <thead><tr><th scope="col" class="cob-unidad cob-unidad--th">Unidad</th>${encabezados}<th scope="col" class="cob-tot-th">Recibidos</th><th scope="col" class="cob-tot-th">Atrasos</th></tr></thead>
        <tbody>${cuerpo}</tbody>
      </table>
    </div>` : `<p class="rs-vacio">Ninguna unidad coincide con la búsqueda o el filtro.</p>`;

  cont.querySelectorAll("button.cob-c").forEach(b => {
    b.onclick = () => infAbrirReporteSemanal(b.dataset.clues, b.dataset.fecha);
  });
  const live = document.getElementById("cobLive");
  if (live) live.textContent = `Mostrando ${filas.length} de ${todas.length} unidades. Cobertura ${pct}%.`;
}

function initCoberturaTab() {
  const ligar = (id, ev) => {
    const el = document.getElementById(id);
    if (el && !el.dataset.listened) { el.dataset.listened = "1"; el.addEventListener(ev, renderCobertura); }
  };
  ligar("cobBuscar", "input"); ligar("cobSoloAtraso", "change"); ligar("cobOrden", "change");
  const ex = document.getElementById("btnCobExportar");
  if (ex && !ex.dataset.listened) { ex.dataset.listened = "1"; ex.onclick = infExportarCobertura; }
  renderCobertura();
}

/**
 * Excel de cobertura con analítica (todos los municipios que puede ver el rol): Resumen con KPIs y semáforo por
 * municipio, cobertura por semana, matriz unidades × semanas a color y lista de atrasos priorizada.
 */
async function infExportarCobertura() {
  if (typeof ExcelJS === "undefined") { showToast("No se pudo cargar el generador de Excel.", false, "bad"); return; }
  const btn = document.getElementById("btnCobExportar");
  if (btn) btn.disabled = true;
  try {
    const munis = [...(document.getElementById("adminInfluenzaMuni")?.options || [])].map(o => ({ id: o.value, label: o.textContent.trim() }));
    const porMuni = munis.map(m => ({ ...m, datos: infCalcularCobertura(m.id) })).filter(m => m.datos.filas.length);
    if (!porMuni.length) { showToast("No hay unidades para exportar.", false, "warn"); return; }
    const weeks = porMuni[0].datos.weeks;
    const vacuna = esCovid() ? "COVID-19" : "Influenza";
    const temporada = campaignSeasonLabel();
    const hoy = influenzaHoy();
    const abiertas = weeks.filter(w => infFaseSemana(w.fecha) !== "futura");

    const C = { morado: "FF1E1B4B", gris: "FFF1F5F9", borde: "FFCBD5E1", blanco: "FFFFFFFF" };
    const estilos = {
      rep:    { fill: "FFD1FAE5", font: "FF065F46" },
      sinmov: { fill: "FFCFFAFE", font: "FF155E75" },
      corr:   { fill: "FFEDE9FE", font: "FF5B21B6" },
      curso:  { fill: "FFFEF3C7", font: "FF92400E" },
      falta:  { fill: "FFFFE4E6", font: "FF9F1239" },
      fut:    { fill: "FFF1F5F9", font: "FF64748B" }
    };
    // Sin semanas vencidas (p. ej. la campaña acaba de abrir) no hay atraso posible: «En curso», no un semáforo rojo.
    const semaforo = (pct) => pct === null ? { t: "En curso", f: "FFE0F2FE", c: "FF075985" } : pct >= 95 ? { t: "Al corriente", f: "FFD1FAE5", c: "FF065F46" }
      : (pct >= 80 ? { t: "En riesgo", f: "FFFEF3C7", c: "FF92400E" } : { t: "Crítico", f: "FFFFE4E6", c: "FF9F1239" });
    const barra = (pct) => { const n = Math.max(0, Math.min(10, Math.round(pct / 10))); return "█".repeat(n) + "░".repeat(10 - n); };
    const lado = { style: "thin", color: { argb: C.borde } };
    const bordes = { top: lado, left: lado, bottom: lado, right: lado };
    const cabecera = (row) => {
      row.eachCell(c => {
        c.font = { bold: true, color: { argb: C.blanco }, size: 10 };
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.morado } };
        c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        c.border = bordes;
      });
      row.height = 32;
    };
    const celda = (c, o = {}) => {
      c.border = bordes;
      c.alignment = { horizontal: o.izq ? "left" : "center", vertical: "middle", wrapText: !!o.wrap };
      if (o.fill) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: o.fill } };
      c.font = { size: 10, bold: !!o.bold, color: o.color ? { argb: o.color } : undefined };
    };
    const titulo = (ws, texto, sub, cols) => {
      ws.mergeCells(1, 1, 1, cols);
      ws.getCell(1, 1).value = texto;
      ws.getCell(1, 1).font = { bold: true, size: 15, color: { argb: C.morado } };
      ws.mergeCells(2, 1, 2, cols);
      ws.getCell(2, 1).value = sub;
      ws.getCell(2, 1).font = { size: 10, italic: true, color: { argb: "FF475569" } };
      ws.getRow(1).height = 26;
    };
    const subtitulo = `Corte al ${hoy.split("-").reverse().join("/")} · ${abiertas.length} de ${weeks.length} semanas ya abiertas · Temporada ${temporada}`;

    const wb = new ExcelJS.Workbook();
    wb.creator = "SIREVAQ";

    // ── Estadísticas por municipio y totales ──
    const stats = porMuni.map(m => {
      const filas = m.datos.filas;
      const esperados = filas.length * abiertas.length;
      const recibidos = filas.reduce((a, f) => a + f.celdas.filter(c => c.report && infFaseSemana(c.w.fecha) !== "futura").length, 0);
      const venc = weeks.filter(w => infFaseSemana(w.fecha) === "vencida");
      const esperadosV = filas.length * venc.length;
      const recibidosV = filas.reduce((a, f) => a + f.celdas.filter(c => c.report && infFaseSemana(c.w.fecha) === "vencida").length, 0);
      return {
        etq: m.label, unidades: filas.length, esperados, recibidos,
        pct: esperados ? Math.round(recibidos * 100 / esperados) : 100,
        pctV: esperadosV ? Math.round(recibidosV * 100 / esperadosV) : null, esperadosV, recibidosV,
        conAtraso: filas.filter(f => f.atrasos.length).length,
        atrasos: filas.reduce((a, f) => a + f.atrasos.length, 0),
        sinMov: filas.reduce((a, f) => a + f.sinMov, 0),
        dosis: filas.reduce((a, f) => a + f.dosis, 0)
      };
    });
    const T = stats.reduce((a, s) => ({ unidades: a.unidades + s.unidades, esperados: a.esperados + s.esperados, recibidos: a.recibidos + s.recibidos, esperadosV: a.esperadosV + s.esperadosV, recibidosV: a.recibidosV + s.recibidosV, conAtraso: a.conAtraso + s.conAtraso, atrasos: a.atrasos + s.atrasos, sinMov: a.sinMov + s.sinMov, dosis: a.dosis + s.dosis }),
      { unidades: 0, esperados: 0, recibidos: 0, esperadosV: 0, recibidosV: 0, conAtraso: 0, atrasos: 0, sinMov: 0, dosis: 0 });
    T.pct = T.esperados ? Math.round(T.recibidos * 100 / T.esperados) : 100;
    T.pctV = T.esperadosV ? Math.round(T.recibidosV * 100 / T.esperadosV) : null;

    // ── Hoja 1: Resumen ──
    const ws1 = wb.addWorksheet("Resumen", { views: [{ showGridLines: false }] });
    titulo(ws1, `Cobertura de reportes semanales · ${vacuna}`, subtitulo, 11);
    const kpis = [
      ["Cobertura a la fecha (incluye la semana en curso)", `${T.pct}%`, semaforo(T.pctV)],
      ["Reportes recibidos / esperados", `${T.recibidos.toLocaleString("es-MX")} de ${T.esperados.toLocaleString("es-MX")}`, null],
      ["Unidades al corriente", `${T.unidades - T.conAtraso} de ${T.unidades}`, T.conAtraso ? semaforo(80) : semaforo(100)],
      ["Semanas atrasadas (fuera de plazo)", String(T.atrasos), T.atrasos ? semaforo(0) : semaforo(100)],
      ["Reportes sin movimiento", String(T.sinMov), null],
      ["Dosis reportadas", T.dosis.toLocaleString("es-MX"), null]
    ];
    kpis.forEach((k, i) => {
      const r = 4 + i;
      ws1.mergeCells(r, 1, r, 3);
      ws1.getCell(r, 1).value = k[0];
      celda(ws1.getCell(r, 1), { izq: true, bold: true, fill: C.gris });
      ws1.mergeCells(r, 4, r, 5);
      ws1.getCell(r, 4).value = k[1];
      celda(ws1.getCell(r, 4), { bold: true, fill: k[2] ? k[2].f : undefined, color: k[2] ? k[2].c : undefined });
      ws1.getCell(r, 4).font = { size: 12, bold: true, color: k[2] ? { argb: k[2].c } : undefined };
    });
    const h1 = 12;
    ws1.getRow(h1 - 1).getCell(1).value = "Cobertura por municipio";
    ws1.getRow(h1 - 1).getCell(1).font = { bold: true, size: 12, color: { argb: C.morado } };
    ws1.getRow(h1).values = ["Municipio", "Unidades", "Reportes esperados", "Reportes recibidos", "Cobertura", "Avance", "Semáforo", "Unidades con atraso", "Semanas atrasadas", "Sin movimiento", "Dosis reportadas"];
    cabecera(ws1.getRow(h1));
    [...stats, { etq: "TOTAL JURISDICCIÓN", ...T, total: true }].forEach((s, i) => {
      const row = ws1.getRow(h1 + 1 + i);
      const sem = semaforo(s.pctV);
      row.values = [s.etq, s.unidades, s.esperados, s.recibidos, s.pct / 100, barra(s.pct), sem.t, s.conAtraso, s.atrasos, s.sinMov, s.dosis];
      row.eachCell(c => celda(c, { bold: !!s.total, fill: s.total ? C.gris : undefined }));
      row.getCell(1).alignment = { horizontal: "left", vertical: "middle" };
      row.getCell(5).numFmt = "0%";
      row.getCell(6).font = { name: "Consolas", size: 10, color: { argb: sem.c } };
      row.getCell(7).fill = { type: "pattern", pattern: "solid", fgColor: { argb: sem.f } };
      row.getCell(7).font = { size: 10, bold: true, color: { argb: sem.c } };
      [3, 4, 11].forEach(n => { row.getCell(n).numFmt = "#,##0"; });
    });
    [26, 12, 14, 14, 12, 14, 14, 14, 14, 14, 16].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });
    const nota = h1 + stats.length + 3;
    ws1.mergeCells(nota, 1, nota, 11);
    ws1.getCell(nota, 1).value = "Semáforo (sobre las semanas ya vencidas): 95% o más = Al corriente · 80% a 94% = En riesgo · menos de 80% = Crítico; «En curso» mientras no venza ninguna semana. «Atraso» = semana cuyo plazo (domingo, o el último día del mes en un corte) ya venció sin reporte.";
    ws1.getCell(nota, 1).font = { size: 9, italic: true, color: { argb: "FF475569" } };
    ws1.getCell(nota, 1).alignment = { wrapText: true, vertical: "top" };
    ws1.getRow(nota).height = 28;

    // ── Hoja 2: Por semana ──
    const ws2 = wb.addWorksheet("Por semana", { views: [{ state: "frozen", ySplit: 3, showGridLines: false }] });
    titulo(ws2, `Cobertura por semana · ${vacuna}`, subtitulo, 12);
    ws2.getRow(3).values = ["Semana", "Fecha", "Periodo", "Plazo", "Unidades", "Reportaron", "Sin movimiento", "Corregidos", "Pendientes", "Cobertura", "Avance", "Dosis"];
    cabecera(ws2.getRow(3));
    weeks.forEach((w, i) => {
      const fase = infFaseSemana(w.fecha);
      const celdasSem = porMuni.flatMap(m => m.datos.filas.map(f => f.celdas[i]));
      const unidades = celdasSem.length;
      const rep = celdasSem.filter(c => c.report).length;
      const sm = celdasSem.filter(c => c.k === "sinmov").length;
      const co = celdasSem.filter(c => c.k === "corr").length;
      const pen = unidades - rep;
      const pct = unidades ? Math.round(rep * 100 / unidades) : 0;
      const dosis = celdasSem.reduce((a, c) => a + c.total, 0);
      const row = ws2.getRow(4 + i);
      const futura = fase === "futura";
      row.values = [`S${w.semana}${w.corte ? " (corte)" : ""}`, w.fecha, influenzaRangoTexto(w.fecha), futura ? "Aún no abre" : (fase === "encurso" ? "En curso" : "Vencida"),
        unidades, futura ? "" : rep, futura ? "" : sm, futura ? "" : co, futura ? "" : pen, futura ? "" : pct / 100, futura ? "" : barra(pct), futura ? "" : dosis];
      row.eachCell(c => celda(c, { fill: futura ? estilos.fut.fill : undefined, color: futura ? estilos.fut.font : undefined }));
      if (!futura) {
        const sem = semaforo(pct);
        row.getCell(10).numFmt = "0%";
        row.getCell(10).fill = { type: "pattern", pattern: "solid", fgColor: { argb: sem.f } };
        row.getCell(10).font = { size: 10, bold: true, color: { argb: sem.c } };
        row.getCell(11).font = { name: "Consolas", size: 10, color: { argb: sem.c } };
        row.getCell(12).numFmt = "#,##0";
        if (pen && fase === "vencida") row.getCell(9).font = { size: 10, bold: true, color: { argb: "FF9F1239" } };
      }
    });
    [12, 12, 18, 13, 11, 12, 15, 12, 12, 12, 14, 12].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });

    // ── Hoja 3: Matriz ──
    const ws3 = wb.addWorksheet("Matriz", { views: [{ state: "frozen", xSplit: 3, ySplit: 3, showGridLines: false }] });
    const nCols = 3 + weeks.length + 3;
    titulo(ws3, `Matriz de reportes por unidad y semana · ${vacuna}`, "Número = dosis reportadas · S/M = sin movimiento · ✎ = corregido por supervisión · ATRASO = fuera de plazo · pend. = en plazo · · = aún no abre", nCols);
    ws3.getRow(3).values = ["Municipio", "CLUES", "Unidad", ...weeks.map(w => `S${w.semana}${w.corte ? "c" : ""}\n${influenzaFechaCorta(w.fecha)}`), "Recibidos", "Atrasos", "Dosis"];
    cabecera(ws3.getRow(3));
    let r3 = 4;
    porMuni.forEach(m => {
      m.datos.filas.slice().sort((a, b) => String(a.u.clues || a.u.unidad).localeCompare(String(b.u.clues || b.u.unidad))).forEach(f => {
        const row = ws3.getRow(r3++);
        row.values = [m.label, f.u.clues, f.u.unidad, ...f.celdas.map(c => c.k === "sinmov" ? "S/M" : (c.k === "falta" ? "ATRASO" : (c.k === "curso" ? "pend." : (c.k === "fut" ? "·" : (c.k === "corr" ? `${c.total} ✎` : c.total))))), f.recibidos, f.atrasos.length, f.dosis];
        row.eachCell((c, n) => {
          celda(c, { izq: n <= 3, bold: n > 3 + weeks.length });
          const k = n > 3 && n <= 3 + weeks.length ? f.celdas[n - 4].k : null;
          if (k) { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: estilos[k].fill } }; c.font = { size: 9, bold: k === "falta", color: { argb: estilos[k].font } }; }
        });
        if (f.atrasos.length) row.getCell(3 + weeks.length + 2).font = { size: 10, bold: true, color: { argb: "FF9F1239" } };
      });
    });
    ws3.autoFilter = { from: { row: 3, column: 1 }, to: { row: Math.max(3, r3 - 1), column: nCols } };
    ws3.getColumn(1).width = 14; ws3.getColumn(2).width = 14; ws3.getColumn(3).width = 38;
    weeks.forEach((w, i) => { ws3.getColumn(4 + i).width = 9; });
    [11, 9, 10].forEach((w, i) => { ws3.getColumn(4 + weeks.length + i).width = w; });
    ws3.getRow(3).height = 34;

    // ── Hoja 4: Atrasos ──
    const ws4 = wb.addWorksheet("Atrasos", { views: [{ state: "frozen", ySplit: 3, showGridLines: false }] });
    titulo(ws4, `Unidades con semanas atrasadas · ${vacuna}`, subtitulo, 7);
    ws4.getRow(3).values = ["Municipio", "CLUES", "Unidad", "Semanas atrasadas", "Cuáles", "Último reporte", "Dosis reportadas"];
    cabecera(ws4.getRow(3));
    const atrasadas = porMuni.flatMap(m => m.datos.filas.filter(f => f.atrasos.length).map(f => ({ m, f })))
      .sort((a, b) => String(a.f.u.clues || a.f.u.unidad).localeCompare(String(b.f.u.clues || b.f.u.unidad)));
    if (!atrasadas.length) {
      ws4.mergeCells(4, 1, 4, 7);
      ws4.getCell(4, 1).value = "Ninguna unidad tiene semanas atrasadas.";
      celda(ws4.getCell(4, 1), { fill: estilos.rep.fill, color: estilos.rep.font, bold: true });
    }
    atrasadas.forEach(({ m, f }, i) => {
      const ult = f.celdas.filter(c => c.report).map(c => c.w.fecha).pop();
      const row = ws4.getRow(4 + i);
      row.values = [m.label, f.u.clues, f.u.unidad, f.atrasos.length, f.atrasos.map(c => "S" + c.w.semana + (c.w.corte ? " (corte)" : "")).join(", "), ult ? ult.split("-").reverse().join("/") : "Nunca", f.dosis];
      row.eachCell((c, n) => celda(c, { izq: n <= 3 || n === 5, wrap: n === 5 }));
      const grave = f.atrasos.length >= 3 ? semaforo(0) : semaforo(85);
      row.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: grave.f } };
      row.getCell(4).font = { size: 11, bold: true, color: { argb: grave.c } };
      row.getCell(7).numFmt = "#,##0";
    });
    [14, 14, 40, 12, 44, 14, 14].forEach((w, i) => { ws4.getColumn(i + 1).width = w; });

    [ws1, ws2, ws3, ws4].forEach(ws => { ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 }; });

    const buffer = await wb.xlsx.writeBuffer();
    metaDescargar(buffer, `Cobertura_${esCovid() ? "COVID19" : "Influenza"}_${temporada}_${hoy}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    showToast("Cobertura descargada en Excel.", true, "good");
  } catch (err) {
    console.error("Error al exportar la cobertura:", err);
    showToast("No se pudo generar el Excel de cobertura.", false, "bad");
  } finally {
    if (btn) btn.disabled = false;
  }
}

// --- FUNCIONES PREMIUM DE EXPORTACIÓN A EXCEL (CON EXCELJS) ---

function applyPremiumStyles(cell, options = {}) {
  cell.font = {
    name: 'Montserrat',
    family: 4,
    size: options.size || 9,
    bold: !!options.bold,
    italic: !!options.italic,
    color: options.color
  };
  if (options.align) {
    cell.alignment = { horizontal: options.align, vertical: 'middle' };
  }
}

function copyColumnStyle(ws, srcColIndex, destColIndex) {
  for (let row = 10; row <= 59; row++) {
    const srcCell = ws.getCell(row, srcColIndex);
    const destCell = ws.getCell(row, destColIndex);
    
    // Estilo propio por celda: las de la plantilla comparten objeto y el formato de un total se pegaba a las unidades
    destCell.style = JSON.parse(JSON.stringify(srcCell.style || {}));
  }
}

function centerHeadersAcrossColumns(ws, lastColIndex) {
  const lastColLetter = ws.getColumn(lastColIndex).letter;
  for (let row = 1; row <= 5; row++) {
    try {
      ws.unmergeCells(`A${row}:L${row}`);
    } catch(e) {}
    try {
      ws.unmergeCells(`A${row}:I${row}`);
    } catch(e) {}
    try {
      ws.mergeCells(`A${row}:${lastColLetter}${row}`);
      ws.getCell(`A${row}`).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      applyPremiumStyles(ws.getCell(`A${row}`), { bold: row === 5 ? false : true, size: row === 1 ? 14 : row === 5 ? 10 : 11 });
    } catch(e) {}
  }
}

// La plantilla trae dos grupos de ejemplo (G:I y J:L, con su rótulo «UNIDAD/MUNICIPIO N»). Lo que no se llenó
// se limpia (valores, fusión, relleno y bordes) para que no salgan celdas vacías con el rótulo de ejemplo.
function limpiarColumnasSobrantes(ws, primeraColLibre) {
  for (let c = primeraColLibre; c <= 18; c++) {
    for (let r = 10; r <= 59; r++) {
      const cell = ws.getCell(r, c);
      try { cell.unmerge(); } catch (e) {}
      cell.value = null;
      cell.style = {};
    }
  }
}

function applyPremiumFooterAndPageSetup(ws, activeCampana, ultimaCol) {
  ws.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0
  };
  if (ultimaCol) ws.pageSetup.printArea = `A1:${ws.getColumn(ultimaCol).letter}59`;
  ws.headerFooter = {
    oddFooter: `&L&"Montserrat,Regular"&8Campaña: ${activeCampana} &C&"Montserrat,Regular"&8Fecha de Reporte: ${new Date().toLocaleDateString()} &R&"Montserrat,Regular"&8Página &P de &N`
  };
}

// 1. PLANTILLA 1: Reporte mensual por unidad separado por semanas
async function exportWeeklyMonthlyUnitExcel(clues, unidadNombre, mesAnio) {
  try {
    showToast("Generando reporte mensual por semanas...", true, "info");
    
    const [mes, anio] = mesAnio.split("|").map(Number);
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const mesNombre = monthNames[mes - 1];
    
    const response = await fetch(encodeURI("./Formatos/PLANTILLA REPORTE POR SEMANA.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de reporte semanal.");
    const arrayBuffer = await response.arrayBuffer();
    
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];
    
    // Escribir cabecera
    const cellUnit = ws.getCell('B6');
    cellUnit.value = `UNIDAD DE SALUD: ${unidadNombre.toUpperCase()} (${clues})`;
    applyPremiumStyles(cellUnit, { bold: true, size: 10 });
    
    const cellMonth = ws.getCell('I6');
    cellMonth.value = `MES: ${mesNombre.toUpperCase()} ${anio}`;
    applyPremiumStyles(cellMonth, { bold: true, size: 10 });
    
    // Limpiar cuadrícula de semanas (Semana 1 a 5 = Columnas G a K / 7 a 11)
    for (let r = 9; r <= 54; r++) {
      for (let c = 7; c <= 11; c++) {
        ws.getCell(r, c).value = null;
      }
    }
    
    // Obtener capturas del mes y unidad
    const campana = campaignSeasonLabel();
    const unitCaptures = _adminCapturasArray.filter(c => c.clues === clues);
    
    unitCaptures.forEach(cap => {
      const capDate = new Date(cap.fecha + "T12:00:00");
      if (capDate.getMonth() + 1 === mes && capDate.getFullYear() === anio) {
        const { weekNumInMonth } = mapDateToMonthAndWeek(cap.fecha);
        INFLUENZA_RUBROS.forEach((rb, idx) => {
          const row = 9 + idx;
          const col = 7 + (weekNumInMonth - 1);
          const val = Number(cap.valores[rb.id] || 0);
          
          ws.getCell(row, col).value = (ws.getCell(row, col).value || 0) + val;
        });
      }
    });
    
    // Aplicar fuentes y formatos en las celdas semanales
    for (let r = 9; r <= 54; r++) {
      for (let c = 7; c <= 12; c++) {
        const cell = ws.getCell(r, c);
        applyPremiumStyles(cell, { size: 9, bold: r === 54 });
        if (cell.value !== null && typeof cell.value === 'number') {
          cell.numFmt = '#,##0';
        }
      }
    }
    
    applyPremiumFooterAndPageSetup(ws, campana);
    
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Reporte_Semanal_Mensual_${unidadNombre.replace(/ /g, "_")}_${mesNombre}_${anio}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Reporte mensual descargado exitosamente.", true, "good");
  } catch (err) {
    console.error("Error al exportar reporte semanal:", err);
    showToast("Error al generar el archivo Excel.", false, "bad");
  }
}

// ─── COVID-19: los mismos tres exportes del Concentrado de Avances (simple, con unidades/municipios y por semana) ───
// Van sobre el formato oficial de Meta-Logro (Municipal/Jurisdiccional): un grupo LOGRO | META | % por entidad, con el
// mismo semáforo, y el total en dosis equivalentes de 0.5 mL (las pediátricas de 0.25 mL cuentan media dosis).
const COVID_PLANTILLA_URL = "./Formatos/PLANTILLA COVID 2026-2027.xlsx";

/** Meta COVID-19 de una unidad por rubro: la suya o, si es hospital, la de su destino (así la guarda Distribución de Metas). */
function covExportMetasUnidad(u) {
  const arr = _covidMetasArray;
  const rec = arr.find(m => m.clues === u.clues);
  if (rec) return rec.metas || {};
  const h = FRASCO_DESTINOS.find(d => d.hospital && d.clues === u.clues);
  const r = h ? arr.find(m => !m.clues && String(m.municipio).toUpperCase() === h.id) : null;
  return r ? (r.metas || {}) : {};
}

/** Una entidad del libro: metas y logros por rubro (c1..c6) y dosis equivalentes por marca, de las unidades y reportes dados. */
function covExportEntidad(nombre, units, enRango) {
  const ids = CovidFrascos.RUBROS.map(r => r.id);
  const metas = {}, logros = {}, marca = { MODERNA: 0, PFIZER: 0 };
  const marcaR = { MODERNA: {}, PFIZER: {} };   // dosis por marca y rubro tal como se aplicaron (niños c1/c2, adultos c3..c6)
  ids.forEach(r => { metas[r] = 0; logros[r] = 0; marcaR.MODERNA[r] = 0; marcaR.PFIZER[r] = 0; });
  const claves = new Set(units.map(u => u.clues));
  units.forEach(u => { const m = covExportMetasUnidad(u); ids.forEach(r => { metas[r] += Number(m[r] || 0); }); });
  _covidCapturasAll.forEach(c => {
    if (!claves.has(c.clues) || !enRango(c)) return;
    Object.keys(marca).forEach(mk => ids.forEach(r => {
      const v = Number(((c.valores || {})[mk] || {})[r] || 0);
      logros[r] += v; marca[mk] += v * metaPesoRubro(r); marcaR[mk][r] += v;
    }));
  });
  return { nombre, metas, logros, marca, marcaR };
}

/** Ámbitos a exportar según «Ámbito de concentrado» y el filtro Municipio (igual que en Influenza). null = falta elegir. */
function covExportAmbitos() {
  const rol = String(USER.rol || "").toUpperCase();
  const scope = (rol === "ADMIN" || rol === "JURISDICCIONAL") ? (document.getElementById("adminInfluenzaExportScope")?.value || "single") : "muni_selected";
  const sel = document.getElementById("adminInfluenzaMuni")?.value || USER.municipio;
  const delMuni = (m) => _allUnidades.filter(u => String(u.municipio).toUpperCase() === m && !infEsHospital(u));
  const nombreMuni = (m) => String(infMuniEtiqueta(m)).toUpperCase();
  if (scope === "single") return [{ nombre: "JURISDICCIÓN SANITARIA", juris: true, units: _allUnidades.slice() }];
  if (scope === "muni_4") return ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"].map(m => ({ nombre: nombreMuni(m), units: delMuni(m) }));
  const v = String(sel);
  if (v === "__JURIS__") return null;
  if (v.startsWith("__HOSP__")) {
    const h = FRASCO_DESTINOS.find(d => d.hospital && d.id === v.slice(8));
    return h ? [{ nombre: h.label + " (hospital)", units: _allUnidades.filter(u => u.clues === h.clues) }] : null;
  }
  return [{ nombre: nombreMuni(v.toUpperCase()), units: delMuni(v.toUpperCase()) }];
}

/** Entidades (columnas del libro) de un ámbito según el exporte. */
function covExportEntidades(tipo, amb, rango) {
  const enRango = (c) => c.fecha >= rango.min && c.fecha <= rango.max;
  if (tipo === "simple") return { entidades: [covExportEntidad(amb.nombre, amb.units, enRango)] };
  if (tipo === "unidades") {
    if (amb.juris) {
      return { entidades: FRASCO_DESTINOS.map(d => covExportEntidad(d.hospital ? d.label : String(d.label).toUpperCase(),
        d.hospital ? _allUnidades.filter(u => u.clues === d.clues) : _allUnidades.filter(u => String(u.municipio).toUpperCase() === d.id && !infEsHospital(u)), enRango)) };
    }
    const filas = [...amb.units].sort((a, b) => String(a.clues).localeCompare(String(b.clues)))
      .map(u => covExportEntidad(u.unidad, [u], enRango))
      .filter(e => Object.values(e.metas).some(v => v > 0) || Object.values(e.logros).some(v => v > 0));
    return { entidades: filas };
  }
  // por semana: una columna por semana del rango y el total del rango (la meta no se suma semana tras semana)
  const etq = (w) => (w.corte ? "Corte " : "Sem ") + w.semana;
  return {
    entidades: rango.semanas.map(w => covExportEntidad(etq(w), amb.units, (c) => c.fecha === w.fecha)),
    // con una sola semana el total del rango sería una copia idéntica de esa semana: no se duplica
    totalExplicito: rango.semanas.length === 1 ? undefined : covExportEntidad("TOTAL DEL RANGO", amb.units, enRango)
  };
}

async function exportConcentradoCovid(tipo) {
  const ambitos = covExportAmbitos();
  if (!ambitos) { showToast("Elige un municipio u hospital en el filtro para exportar «Municipio seleccionado».", false, "warn"); return; }
  const rango = infRangoExport();
  _exportRango = rango;
  try {
    showToast("Generando Excel de COVID-19...", true, "info");
    await window.ensureLibsLoaded("exceljs");
    const response = await fetch(encodeURI(COVID_PLANTILLA_URL));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de Excel.");
    const plantilla = await response.arrayBuffer();
    const temporada = campaignSeasonLabel();
    const limpio = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const que = { simple: "Concentrado_Totales", unidades: "Concentrado_con_Unidades", semana: "Concentrado_por_Semana" }[tipo];
    for (const amb of ambitos) {
      const { entidades, totalExplicito } = covExportEntidades(tipo, amb, rango);
      const wb = await window.InfluenzaMetaLogroExport.construirLibroCovid({
        ExcelJS, plantilla, rubros: CovidFrascos.RUBROS, entidades, totalExplicito,
        titulo: amb.nombre + textoRangoExport(), temporada,
        nombreTotal: amb.juris ? "TOTAL JURISDICCIÓN" : "TOTAL", nombreHoja: "META-LOGRO COVID-19"
      });
      descargarLibroXlsx(await wb.xlsx.writeBuffer(), `${que}_COVID19_${limpio(amb.nombre)}${sufijoRangoExport()}.xlsx`);
    }
    showToast("Excel de COVID-19 descargado.", true, "good");
  } catch (err) {
    console.error("Error al exportar el concentrado de COVID-19:", err);
    showToast("No se pudo generar el Excel de COVID-19.", false, "bad");
  }
}
window.exportConcentradoCovid = exportConcentradoCovid;

// Rango de semanas que el usuario eligió en el panel (Semana inicio / Semana fin). Antes los exportes sumaban TODA la
// temporada sin mirar esos filtros; ahora el «Logro» solo cuenta los reportes de las semanas elegidas.
let _exportRango = null;
function infRangoExport() {
  const a = document.getElementById("adminInfluenzaSemanaInicio")?.value || "";
  const b = document.getElementById("adminInfluenzaSemanaFin")?.value || "";
  const todas = generateCampaignWeeks();
  if (!a || !b || !todas.length) return { min: "0000-00-00", max: "9999-99-99", semanas: todas, completo: true, etiqueta: "", sufijo: "" };
  const min = a < b ? a : b, max = a < b ? b : a;
  const semanas = todas.filter(w => w.fecha >= min && w.fecha <= max);
  const completo = semanas.length === todas.length;
  const nom = (w) => (w.corte ? "Corte " : "Sem ") + w.semana;
  const etiqueta = semanas.length ? `SEMANAS: ${semanas[0].label.replace(/^Semana /, "").replace(/ \(.*$/, "")} A ${semanas[semanas.length - 1].label.replace(/^Semana /, "").replace(/ \(.*$/, "")}` : "";
  const sufijo = completo || !semanas.length ? "" : `_${nom(semanas[0]).replace(/ /g, "")}_a_${nom(semanas[semanas.length - 1]).replace(/ /g, "")}`;
  return { min, max, semanas, completo, etiqueta, sufijo };
}
let _exportSoloFecha = null; // exporte por semana: solo los reportes de esa fecha
function capEnRangoExport(cap) {
  if (_exportSoloFecha) return cap.fecha === _exportSoloFecha;
  return !_exportRango || (cap.fecha >= _exportRango.min && cap.fecha <= _exportRango.max);
}
function sufijoRangoExport() { return _exportRango ? _exportRango.sufijo : ""; }
function textoRangoExport() { return _exportRango && !_exportRango.completo && _exportRango.etiqueta ? ` · ${_exportRango.etiqueta}` : ""; }

// 2. PLANTILLA 2: Concentrado de totales (Simple)
async function exportConcentradoSimpleExcel() {
  if (esCovid()) return exportConcentradoCovid("simple");
  _exportRango = infRangoExport();
  const scope = document.getElementById("adminInfluenzaExportScope")?.value || "single";
  const selectMuni = document.getElementById("adminInfluenzaMuni")?.value || USER.municipio;
  if (String(selectMuni).startsWith("__") && scope === "muni_selected") { showToast("Elige un municipio en el filtro para exportar «Municipio seleccionado».", false, "warn"); return; }
  const role = USER.rol.toUpperCase();
  
  if (role === "ADMIN" || role === "JURISDICCIONAL") {
    if (scope === "muni_4") {
      const munis = ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"];
      for (const m of munis) {
        await generateConcentradoSimpleFile(m, "municipio");
      }
      return;
    } else if (scope === "single") {
      await generateConcentradoSimpleFile(null, "jurisdiccion");
      return;
    }
  }
  
  // Default o rol Municipal
  await generateConcentradoSimpleFile(selectMuni, "municipio");
}

async function generateConcentradoSimpleFile(muniName, type = "municipio") {
  try {
    const scopeLabel = type === "jurisdiccion" ? "JURISDICCION SANITARIA" : `MUNICIPIO DE ${muniName}`;
    showToast(`Generando Concentrado Simple para ${scopeLabel}...`, true, "info");
    
    const response = await fetch(encodeURI("./Formatos/PLANTILLA, CONCENTRADO DE INFLUENZA.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de concentrado.");
    const arrayBuffer = await response.arrayBuffer();
    
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];
    
    // Escribir cabecera
    const cellScope = ws.getCell('B8');
    cellScope.value = `ÁMBITO DE EXPORTACIÓN: ${scopeLabel}${textoRangoExport()}`;
    applyPremiumStyles(cellScope, { bold: true, size: 10 });
    
    // Obtener unidades
    let targetUnits = _allUnidades;
    if (type === "municipio") {
      targetUnits = _allUnidades.filter(u => u.municipio.toUpperCase() === muniName.toUpperCase());
    }
    const targetClues = targetUnits.map(u => u.clues);
    
    // Mapear Meta y Logro
    INFLUENZA_RUBROS.forEach((rb, idx) => {
      const row = 11 + idx;
      
      // Sumar metas
      let totalMeta = 0;
      targetClues.forEach(clues => {
        const mRecord = _adminMetasArray.find(m => m.clues === clues);
        totalMeta += mRecord ? Number(mRecord.metas[rb.id] || 0) : 0;
      });
      
      // Sumar logros (todas las semanas reportadas)
      let totalLogro = 0;
      _adminCapturasArray.forEach(cap => {
        if (targetClues.includes(cap.clues) && capEnRangoExport(cap)) {
          totalLogro += Number(cap.valores[rb.id] || 0);
        }
      });
      
      ws.getCell(row, 7).value = totalLogro; // Logro (G)
      ws.getCell(row, 8).value = totalMeta;  // Meta (H)
      ws.getCell(row, 9).value = { formula: `IFERROR(G${row}/H${row}," ")` }; // % (I)
    });
    
    // Aplicar fuentes y formatos Montserrat
    for (let r = 11; r <= 58; r++) {
      for (let c = 7; c <= 9; c++) {
        const cell = ws.getCell(r, c);
        // Renglón 57 = total de dosis, sobre el relleno oscuro de la plantilla: texto blanco
        applyPremiumStyles(cell, { size: 9, bold: r >= 57, color: r === 57 ? { argb: 'FFFFFFFF' } : undefined });
        if (c !== 9 && typeof cell.value === 'number') {
          cell.numFmt = '#,##0';
        } else if (c === 9) {
          cell.numFmt = '0.0%';
        }
      }
    }
    
    const campana = campaignSeasonLabel();
    applyPremiumFooterAndPageSetup(ws, campana);
    
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Concentrado_Totales_Influenza_${scopeLabel.replace(/ /g, "_")}${sufijoRangoExport()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Concentrado simple de ${type} descargado.`, true, "good");
  } catch (err) {
    console.error("Error al generar concentrado simple:", err);
    showToast("Error al generar el concentrado.", false, "bad");
  }
}

// 3. PLANTILLA 3: Concentrado Detallado con Unidades/Municipios
async function exportConcentradoDetalladoUnidadesExcel() {
  if (esCovid()) return exportConcentradoCovid("unidades");
  _exportRango = infRangoExport();
  const scope = document.getElementById("adminInfluenzaExportScope")?.value || "single";
  const selectMuni = document.getElementById("adminInfluenzaMuni")?.value || USER.municipio;
  if (String(selectMuni).startsWith("__") && scope === "muni_selected") { showToast("Elige un municipio en el filtro para exportar «Municipio seleccionado».", false, "warn"); return; }
  const role = USER.rol.toUpperCase();
  
  if (role === "ADMIN" || role === "JURISDICCIONAL") {
    if (scope === "muni_4") {
      const munis = ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"];
      for (const m of munis) {
        await generateConcentradoDetalladoFile(m, "municipio");
      }
      return;
    } else if (scope === "single") {
      await generateConcentradoDetalladoFile(null, "jurisdiccion");
      return;
    }
  }
  
  // Default o rol Municipal
  await generateConcentradoDetalladoFile(selectMuni, "municipio");
}

async function generateConcentradoDetalladoFile(muniName, type = "municipio") {
  try {
    const scopeLabel = type === "jurisdiccion" ? "CONSOLIDADO JURISDICCIONAL" : `MUNICIPIO: ${muniName}`;
    showToast(`Generando Concentrado Detallado para ${scopeLabel}...`, true, "info");
    
    const response = await fetch(encodeURI("./Formatos/PLANTILLA, CONCENTRADO DE INFLUENZA CON UNIDADES O MUNICIPIOS.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla detallada.");
    const arrayBuffer = await response.arrayBuffer();
    
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];
    
    // Cabecera
    const cellScope = ws.getCell('B8');
    cellScope.value = `ÁMBITO: ${scopeLabel}${textoRangoExport()}`;
    applyPremiumStyles(cellScope, { bold: true, size: 10 });
    
    let currentColumn = 7; // Empezar en Columna G (7)
    
    // Si es municipal, listamos las unidades de ese municipio
    if (type === "municipio") {
      const units = _allUnidades.filter(u => u.municipio.toUpperCase() === muniName.toUpperCase());
      
      // Asegurarse de ordenar por CLUES como se especificó
      units.sort((a, b) => a.clues.localeCompare(b.clues));
      
      units.forEach(u => {
        writeUnitDataColumns(ws, currentColumn, u.unidad, u.clues, [u.clues]);
        currentColumn += 3;
      });
      
      // Agregar columna de TOTAL MUNICIPAL
      writeUnitDataColumns(ws, currentColumn, `TOTAL ${muniName}`, "MUNICIPAL", units.map(u => u.clues), true);
      currentColumn += 3;
      
    } else {
      // Jurisdiccional consolidado en un solo archivo:
      // Agrupar unidades por municipio, ordenadas por CLUES
      const munis = ["CORREGIDORA", "HUIMILPAN", "MARQUES", "QUERETARO"];
      
      munis.forEach(m => {
        const unitsMuni = _allUnidades.filter(u => u.municipio.toUpperCase() === m.toUpperCase());
        unitsMuni.sort((a, b) => a.clues.localeCompare(b.clues));
        
        // Escribir las unidades de este municipio
        unitsMuni.forEach(u => {
          writeUnitDataColumns(ws, currentColumn, u.unidad, u.clues, [u.clues]);
          currentColumn += 3;
        });
        
        // Escribir Subtotal del municipio
        writeUnitDataColumns(ws, currentColumn, `TOTAL ${m}`, `SUBTOTAL ${m}`, unitsMuni.map(u => u.clues), true);
        currentColumn += 3;
      });
      
      // Al final, TOTAL JURISDICCIONAL
      writeUnitDataColumns(ws, currentColumn, "TOTAL JURISDICCIONAL", "JURISDICCIONAL", _allUnidades.map(u => u.clues), true);
      currentColumn += 3;
    }
    
    // Centrar logos y cabeceras de títulos de forma adaptativa
    centerHeadersAcrossColumns(ws, currentColumn - 1);
    
    // Formato de página y pie de página
    const campana = campaignSeasonLabel();
    applyPremiumFooterAndPageSetup(ws, campana);
    
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Concentrado_Detallado_Influenza_${scopeLabel.replace(/ /g, "_")}${sufijoRangoExport()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Concentrado con unidades de ${muniName || 'Jurisdicción'} descargado.`, true, "good");
  } catch (err) {
    console.error("Error al generar concentrado detallado:", err);
    showToast("Error al generar el concentrado detallado.", false, "bad");
  }
}


// 4. CONCENTRADO POR SEMANA CAPTURADA: una columna por semana del rango elegido (lo aplicado en ESA semana, no el acumulado).
async function exportConcentradoPorSemanaExcel() {
  if (esCovid()) return exportConcentradoCovid("semana");
  _exportRango = infRangoExport();
  const scope = document.getElementById("adminInfluenzaExportScope")?.value || "single";
  const selectMuni = document.getElementById("adminInfluenzaMuni")?.value || USER.municipio;
  if (String(selectMuni).startsWith("__") && scope === "muni_selected") { showToast("Elige un municipio en el filtro para exportar «Municipio seleccionado».", false, "warn"); return; }
  const role = USER.rol.toUpperCase();
  if (role === "ADMIN" || role === "JURISDICCIONAL") {
    if (scope === "muni_4") {
      for (const m of ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"]) await generateConcentradoPorSemanaFile(m, "municipio");
      return;
    }
    if (scope === "single") { await generateConcentradoPorSemanaFile(null, "jurisdiccion"); return; }
  }
  await generateConcentradoPorSemanaFile(selectMuni, "municipio");
}

async function generateConcentradoPorSemanaFile(muniName, type = "municipio") {
  try {
    const rango = _exportRango || infRangoExport();
    const semanas = rango.semanas;
    if (!semanas.length) { showToast("No hay semanas en el rango elegido.", false, "warn"); return; }
    const scopeLabel = type === "jurisdiccion" ? "CONSOLIDADO JURISDICCIONAL" : `MUNICIPIO: ${muniName}`;
    showToast(`Generando concentrado por semana de ${scopeLabel}...`, true, "info");

    // Misma plantilla oficial que «Concentrado con Unidades»: en lugar de una unidad por grupo de columnas (Logro, Meta, %),
    // cada grupo es una SEMANA capturada (su logro es solo lo aplicado en esa semana) y al final el total del rango.
    const response = await fetch(encodeURI("./Formatos/PLANTILLA, CONCENTRADO DE INFLUENZA CON UNIDADES O MUNICIPIOS.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla detallada.");
    const arrayBuffer = await response.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];

    const cellScope = ws.getCell('B8');
    cellScope.value = `ÁMBITO: ${scopeLabel}${textoRangoExport()} · POR SEMANA`;
    applyPremiumStyles(cellScope, { bold: true, size: 10 });

    const clues = (type === "municipio"
      ? _allUnidades.filter(u => String(u.municipio).toUpperCase() === String(muniName).toUpperCase())
      : _allUnidades).map(u => u.clues);

    let col = 7; // Columna G, como la plantilla
    try {
      semanas.forEach(w => {
        _exportSoloFecha = w.fecha;
        writeUnitDataColumns(ws, col, `${w.corte ? "CORTE" : "SEMANA"} ${w.semana}`, influenzaRangoTexto(w.fecha), clues, false);
        col += 3;
      });
    } finally { _exportSoloFecha = null; }
    if (semanas.length > 1) {
      writeUnitDataColumns(ws, col, "TOTAL DEL RANGO", rango.completo ? "TODA LA TEMPORADA" : (rango.etiqueta || "SEMANAS ELEGIDAS"), clues, true);
      col += 3;
    }

    limpiarColumnasSobrantes(ws, col);
    centerHeadersAcrossColumns(ws, col - 1);
    applyPremiumFooterAndPageSetup(ws, campaignSeasonLabel(), col - 1);

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Concentrado_Por_Semana_Influenza_${scopeLabel.replace(/[ :]+/g, "_")}${sufijoRangoExport()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Concentrado por semana de ${type === "municipio" ? muniName : "la Jurisdicción"} descargado.`, true, "good");
  } catch (err) {
    console.error("Error al generar concentrado por semana:", err);
    showToast("Error al generar el concentrado por semana.", false, "bad");
  }
}

// Helper para escribir un grupo de 3 columnas (Logro, Meta, %) para una unidad o totalizador
function writeUnitDataColumns(ws, startCol, headerName, clues, cluesArray, isTotal = false) {
  // Copiar estilos de columnas G, H, I (7, 8, 9)
  copyColumnStyle(ws, 7, startCol);
  copyColumnStyle(ws, 8, startCol + 1);
  copyColumnStyle(ws, 9, startCol + 2);
  
  const col1Letter = ws.getColumn(startCol).letter;
  const col2Letter = ws.getColumn(startCol + 1).letter;
  const col3Letter = ws.getColumn(startCol + 2).letter;
  
  // Fusionar fila 10 para el nombre de la unidad/municipio
  try {
    ws.mergeCells(`${col1Letter}10:${col3Letter}10`);
  } catch(e) {}
  
  const headerCell = ws.getCell(`${col1Letter}10`);
  headerCell.value = `${headerName.toUpperCase()}\n(${clues})`;
  applyPremiumStyles(headerCell, { bold: true, size: 11, color: { argb: 'FFFFFFFF' }, align: 'center' });
  headerCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  if (!ws.getRow(10).height || ws.getRow(10).height < 36) ws.getRow(10).height = 36;
  for (let c = 0; c < 3; c++) ws.getColumn(startCol + c).width = Math.max(ws.getColumn(startCol + c).width || 0, 11);

  // Rellenar subencabezados fila 11 (blanco y negrita sobre el relleno de la plantilla)
  [["LOGRO", col1Letter], ["META", col2Letter], ["%", col3Letter]].forEach(([txt, L]) => {
    const sc = ws.getCell(`${L}11`);
    sc.value = txt;
    applyPremiumStyles(sc, { bold: true, size: 11, color: { argb: 'FFFFFFFF' }, align: 'center' });
  });
  
  // Poblar rubros (Fila 12 a 57)
  INFLUENZA_RUBROS.forEach((rb, idx) => {
    const row = 12 + idx;
    
    // Metas
    let metaVal = 0;
    cluesArray.forEach(c => {
      const mRecord = _adminMetasArray.find(m => m.clues === c);
      metaVal += mRecord ? Number(mRecord.metas[rb.id] || 0) : 0;
    });
    
    // Logros
    let logroVal = 0;
    _adminCapturasArray.forEach(cap => {
      if (cluesArray.includes(cap.clues) && capEnRangoExport(cap)) {
        logroVal += Number(cap.valores[rb.id] || 0);
      }
    });
    
    const cellL = ws.getCell(row, startCol);
    const cellM = ws.getCell(row, startCol + 1);
    const cellP = ws.getCell(row, startCol + 2);
    
    cellL.value = logroVal;
    cellM.value = metaVal;
    cellP.value = { formula: `IFERROR(${col1Letter}${row}/${col2Letter}${row}," ")` };
    
    applyPremiumStyles(cellL, { size: 11, align: "center" });
    applyPremiumStyles(cellM, { size: 11, align: "center" });
    applyPremiumStyles(cellP, { size: 11, align: "center" });
    
    cellL.numFmt = '#,##0';
    cellM.numFmt = '#,##0';
    cellP.numFmt = '0.0%';
    
    if (isTotal) {
      cellL.fill = cellM.fill = cellP.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF5F3FF' } // Fondo violeta claro para subtotales/totales
      };
    }
  });
  
  // Fila 58: Total Dosis
  const cellTL = ws.getCell(58, startCol);
  const cellTM = ws.getCell(58, startCol + 1);
  const cellTP = ws.getCell(58, startCol + 2);
  
  cellTL.value = { formula: `SUM(${col1Letter}12:${col1Letter}57)` };
  cellTM.value = { formula: `SUM(${col2Letter}12:${col2Letter}57)` };
  cellTP.value = { formula: `IFERROR(${col1Letter}58/${col2Letter}58," ")` };
  
  const colorTotal = isTotal ? undefined : { argb: 'FFFFFFFF' };
  applyPremiumStyles(cellTL, { bold: true, size: 11, align: "center", color: colorTotal });
  applyPremiumStyles(cellTM, { bold: true, size: 11, align: "center", color: colorTotal });
  applyPremiumStyles(cellTP, { bold: true, size: 11, align: "center", color: colorTotal });
  
  cellTL.numFmt = '#,##0';
  cellTM.numFmt = '#,##0';
  cellTP.numFmt = '0.0%';
  
  // Fila 59: Frascos
  const cellFL = ws.getCell(59, startCol);
  const cellFM = ws.getCell(59, startCol + 1);
  const cellFP = ws.getCell(59, startCol + 2);
  
  cellFL.value = { formula: `IFERROR(${col1Letter}58/10," ")` };
  cellFM.value = { formula: `IFERROR(${col2Letter}58/10," ")` };
  cellFP.value = { formula: `IFERROR(${col2Letter}59/${col1Letter}59," ")` };
  
  applyPremiumStyles(cellFL, { bold: true, size: 11, align: "center" });
  applyPremiumStyles(cellFM, { bold: true, size: 11, align: "center" });
  applyPremiumStyles(cellFP, { bold: true, size: 11, align: "center" });
  
  cellFL.numFmt = '#,##0';
  cellFM.numFmt = '#,##0';
  cellFP.numFmt = '0.0%';
  
  if (isTotal) {
    [58, 59].forEach(r => {
      for (let c = startCol; c <= startCol + 2; c++) {
        ws.getCell(r, c).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0D7FF' } // Destacado más fuerte para totales finales
        };
      }
    });
  }
}


// 2. CONFIGURACIÓN DE METAS (ADMIN / MUNICIPAL)

// Captura numérica de metas: sin el "0" inicial pegado al teclear (se selecciona todo al entrar y se
// quitan ceros a la izquierda) y sin aceptar letras.
function metaEnlazarInputs(raiz, alCambiar) {
  raiz.querySelectorAll("input.meta-num").forEach(inp => {
    inp.addEventListener("focus", () => inp.select());
    inp.addEventListener("input", () => {
      const limpio = inp.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
      if (inp.value !== limpio) inp.value = limpio;
      if (alCambiar) alCambiar();
    });
    inp.addEventListener("blur", () => { if (inp.value === "") { inp.value = "0"; if (alCambiar) alCambiar(); } });
    // Pegado desde Excel: un bloque de celdas se reparte hacia la derecha y hacia abajo a partir del campo
    // activo. Un valor suelto se pega normal.
    inp.addEventListener("paste", (e) => {
      const texto = (e.clipboardData || window.clipboardData)?.getData("text") || "";
      if (!/[\t\r\n]/.test(texto.trim())) return;
      const filas = [...raiz.querySelectorAll("tr[data-rb]")];
      const r0 = filas.indexOf(inp.closest("tr"));
      if (r0 < 0) return;
      e.preventDefault();
      const c0 = [...inp.closest("tr").querySelectorAll("input.meta-num")].indexOf(inp);
      texto.replace(/\r/g, "").replace(/\n+$/, "").split("\n").forEach((linea, i) => {
        const campos = filas[r0 + i]?.querySelectorAll("input.meta-num");
        if (!campos) return;
        linea.split("\t").forEach((v, j) => {
          if (!campos[c0 + j]) return;
          campos[c0 + j].value = String(parseInt(v.replace(/[^\d]/g, ""), 10) || 0);
        });
      });
      if (alCambiar) alCambiar();
    });
    // Tab avanza a la derecha (Shift+Tab a la izquierda) y al terminar la fila salta a la siguiente;
    // Enter / flecha abajo bajan por la misma columna (Shift+Enter / flecha arriba suben) y al terminar
    // la columna pasan a la siguiente. Siempre con scroll automático hasta el campo.
    inp.addEventListener("keydown", (e) => {
      const k = e.key;
      if (!(k === "Tab" || k === "Enter" || k === "ArrowDown" || k === "ArrowUp")) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const filas = [...raiz.querySelectorAll("tr[data-rb]")];
      const fila = inp.closest("tr");
      const r = filas.indexOf(fila);
      if (r < 0) return;
      const campos = [...fila.querySelectorAll("input.meta-num")];
      const c = campos.indexOf(inp);
      const atras = k === "ArrowUp" || e.shiftKey;
      let nr = r, nc = c;
      if (k === "Tab") {
        nc = c + (atras ? -1 : 1);
        if (nc >= campos.length) { nr = r + 1; nc = 0; }
        else if (nc < 0) { nr = r - 1; nc = campos.length - 1; }
      } else {
        nr = r + (atras ? -1 : 1);
        if (nr >= filas.length) { nr = 0; nc = c + 1; }
        else if (nr < 0) { nr = filas.length - 1; nc = c - 1; }
      }
      const destino = filas[nr]?.querySelectorAll("input.meta-num")[nc];
      if (!destino) return;   // fuera de la tabla: el Tab normal sigue su camino
      e.preventDefault();
      destino.focus();
      destino.scrollIntoView({ block: "center", inline: "center" });
    });
  });
}

// Bloques de la tabla de metas (Primera dosis, Segunda dosis, Revacunación, Grupos de riesgo...): una franja
// de color con el nombre del bloque cada vez que cambia, y el mismo color como filete en sus renglones.
const META_COLORES_GRUPO = ["#7c3aed", "#0284c7", "#d97706", "#16a34a", "#db2777", "#0d9488", "#64748b"];
function metaGrupoKey(rb) { return `${rb.categoria}|${rb.grupo}`; }
function metaColorGrupo(rb) {
  const claves = [...new Set(rubrosMetas().map(metaGrupoKey))];
  return META_COLORES_GRUPO[claves.indexOf(metaGrupoKey(rb)) % META_COLORES_GRUPO.length];
}
// colspan = columnas antes de «Comparación» (que va aparte para seguir pegada a la derecha).
function metaAgregarFranja(tbody, previo, rb, colspan) {
  if (previo && metaGrupoKey(previo) === metaGrupoKey(rb)) return;
  const tr = document.createElement("tr");
  tr.className = "meta-grupo-row";
  tr.style.setProperty("--g", metaColorGrupo(rb));
  tr.innerHTML = `<td colspan="${colspan}"><span class="meta-grupo-txt"><span class="meta-grupo-cat">${rb.categoria}</span> <b>${rb.grupo}</b></span></td><td class="meta-cmp-cell meta-grupo-cmp"></td>`;
  tbody.appendChild(tr);
}

// Selector de municipio propio de la pestaña de metas (el de «Avances» queda oculto aquí). Solo aparece
// cuando el rol municipal atiende más de un municipio; comparte valor con el selector general.
function metaSincronizarSelectorMuni() {
  const general = document.getElementById("adminInfluenzaMuni");
  const sel = document.getElementById("metaMuniSelect");
  const lbl = document.getElementById("metaMuniLbl");
  if (!general || !sel || !lbl) return;
  const mostrar = USER.rol === "MUNICIPAL" && general.options.length > 1;
  sel.style.display = lbl.style.display = mostrar ? "" : "none";
  if (!mostrar) return;
  sel.innerHTML = general.innerHTML.replace(/<option value="__[^"]*"[^>]*>[^<]*<\/option>/g, "");   // sin «Todos» ni hospitales (solo de Avances)
  sel.value = general.value;
  sel.onchange = () => {
    general.value = sel.value;
    general.dispatchEvent(new Event("change"));
    renderMetasConfigurationGrid();
  };
}

// Un frasco rinde 10 dosis: la meta total de una unidad/destino debería cerrar en frascos completos. Solo
// avisa (no bloquea): Querétaro municipio puede tener una unidad con frasco abierto (p. ej. Pedro Escobedo);
// en los demás municipios y en los hospitales una meta abierta se marca en rojo.
// Regla: la meta de cada destino y unidad cierra en frascos completos; el único frasco que puede quedar abierto
// es el de Querétaro municipio y se le adjudica a la unidad Pedro Escobedo (QTSSA001863).
const CLUES_FRASCO_ABIERTO = "QTSSA001863";
function metaPintarFrascos(td, total, permiteAbierto, soloInformar) {
  if (!td) return "ok";
  if (esCovid()) {
    // COVID: frascos que se reciben por marca, con la pérdida. Moderna cubre a los niños (5 dosis) y Pfizer a los
    // adultos (6 dosis). Cerrado = frascos completos; el abierto solo lo admite Querétaro / Pedro Escobedo.
    const o = (total && typeof total === "object") ? total : { ped: 0, adulto: Number(total) || 0, razon: null };
    const mod = CovidFrascos.recibirDosis(o.ped, o.razon) / CovidFrascos.DPF_MODERNA;
    const pf = CovidFrascos.recibirDosis(o.adulto, o.razon) / CovidFrascos.DPF_PFIZER;
    const cerrado = Number.isInteger(mod) && Number.isInteger(pf);
    const fmt = (n) => n.toLocaleString("es-MX", Number.isInteger(n) ? {} : { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    let estado = "ok", color = "#166534";
    if (!cerrado) {
      if (soloInformar) { estado = "info"; color = "#64748b"; }
      else if (permiteAbierto) { estado = "aviso"; color = "#92400e"; }
      else { estado = "mal"; color = "#b91c1c"; }
    } else if (soloInformar) color = "#64748b";
    td.dataset.estado = estado;
    td.style.color = color;
    td.innerHTML = `Moderna ${fmt(mod)} fr.${Number.isInteger(mod) ? " ✓" : " abierto"}<br>Pfizer ${fmt(pf)} fr.${Number.isInteger(pf) ? " ✓" : " abierto"}`;
    return estado;
  }
  const resto = total % 10;
  const f = total / 10;
  let estado = "ok", color = "#166534", txt = `${f} fr. ✓`;
  if (resto) {
    txt = `${f.toFixed(1)} fr. abierto<br><span style="font-weight:600;font-size:10px">+${10 - resto} → ${Math.ceil(f)} · −${resto} → ${Math.floor(f)}</span>`;
    if (soloInformar) { estado = "info"; color = "#64748b"; }
    else if (permiteAbierto) { estado = "aviso"; color = "#92400e"; }
    else { estado = "mal"; color = "#b91c1c"; }
  } else if (soloInformar) color = "#64748b";
  td.dataset.estado = estado;
  td.style.color = color;
  td.innerHTML = txt;
  return estado;
}

// Deja fijos al desplazar: encabezado, franja del bloque, columnas Grupo/Edad y los renglones TOTAL/FRASCOS.
// Mide lo que el CSS no puede saber (alto del encabezado y ancho real de la primera columna).
function metaFijarFilas() {
  const thead = document.getElementById("influenzaMetasThead");
  const tbody = document.getElementById("influenzaMetasTbody");
  const wrap = thead && thead.closest(".tableWrap");
  if (!wrap || !tbody) return;
  const marcar = (celdas) => { if (celdas[0]) celdas[0].classList.add("meta-fx1"); if (celdas[1]) celdas[1].classList.add("meta-fx2"); };
  thead.querySelectorAll("tr").forEach(tr => marcar(tr.children));
  tbody.querySelectorAll("tr[data-rb]").forEach(tr => marcar(tr.children));
  tbody.querySelectorAll("tr.meta-total-row > td:first-child").forEach(td => td.classList.add("meta-fx-total"));
  const th1 = thead.querySelector("th");
  if (th1 && th1.offsetWidth) wrap.style.setProperty("--meta-c1w", `${th1.offsetWidth}px`);
  if (thead.offsetHeight) wrap.style.setProperty("--meta-th-h", `${thead.offsetHeight}px`);
}

// Exportar metas al formato oficial. Jurisdicción elige un municipio o «Todos» (un .zip con un archivo por
// municipio); el municipal exporta el municipio que tiene seleccionado. Usa lo último guardado.
const METAS_EXPORT_PLANTILLA = "./Formatos/Metas Influenza Querétaro 2025-2026.xlsx";

function metaSincronizarExportar() {
  const sel = document.getElementById("metaExportMuni");
  const lbl = document.getElementById("metaExportMuniLbl");
  if (!sel || !lbl) return;
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
  sel.style.display = lbl.style.display = esJuris ? "" : "none";
  if (!esJuris || sel.options.length) return;
  const M = (window.InfluenzaMetasExport || {}).MUNICIPIOS || {};
  sel.innerHTML = `<option value="TODOS">Todos (un archivo por municipio)</option>`
    + Object.keys(M).map(k => `<option value="${k}">${M[k].archivo}</option>`).join("");
}

function metaDescargar(contenido, nombre, tipo) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  link.download = nombre;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

const METAS_COVID_PLANTILLA = "./Formatos/Metas COVID-19 plantilla.xlsx";

// Excel de metas de COVID-19 (mismo reparto de archivos que influenza: un municipio, o «Todos» en un .zip).
async function exportCovidMetasExcel() {
  const btn = document.getElementById("btnExportInfluenzaMetas");
  const X = window.CovidMetasExport;
  if (!X) { showToast("No se cargó el exportador de metas de COVID-19. Recarga la página.", false, "bad"); return; }
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
  const eleccion = esJuris ? (document.getElementById("metaExportMuni")?.value || "TODOS")
    : String(document.getElementById("adminInfluenzaMuni")?.value || USER.municipio || "").toUpperCase();
  const munis = eleccion === "TODOS" ? Object.keys(X.MUNICIPIOS) : [eleccion];
  if (btn) btn.disabled = true;
  try {
    await window.ensureLibsLoaded("exceljs", "jszip");
    const resp = await fetch(encodeURI(METAS_COVID_PLANTILLA));
    if (!resp.ok) throw new Error(`No se pudo leer la plantilla (${resp.status})`);
    const plantilla = await resp.arrayBuffer();
    const campana = campaignSeasonLabel();
    const archivos = [];
    for (const muni of munis) {
      try {
        const wb = await X.construirLibroCovid({ ExcelJS, plantilla, muni, campana, metas: _covidMetasArray, unidades: _allUnidades });
        archivos.push({ nombre: X.nombreArchivo(muni, campana), datos: await X.escribirLibro(wb, window.JSZip) });
      } catch (e) {
        if (munis.length === 1) throw e;     // «Todos»: el municipio sin metas simplemente no genera archivo
      }
    }
    if (!archivos.length) { showToast("Aún no hay metas de COVID-19 capturadas para exportar.", false, "warn"); return; }
    const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (archivos.length === 1) {
      metaDescargar(archivos[0].datos, archivos[0].nombre, xlsx);
    } else {
      const zip = new window.JSZip();
      archivos.forEach(a => zip.file(a.nombre, a.datos));
      metaDescargar(await zip.generateAsync({ type: "uint8array" }), `Metas COVID-19 ${campana}.zip`, "application/zip");
    }
    showToast("Metas de COVID-19 exportadas con lo último guardado.", true, "good");
  } catch (err) {
    console.error("Error al exportar las metas de COVID-19:", err);
    const msg = String((err && err.message) || "");
    showToast(/No hay unidades|sin meta/.test(msg)
      ? "Este municipio aún no tiene metas de COVID-19 capturadas." : `No se pudo generar el Excel de metas de COVID-19${msg ? ": " + msg : "."}`, false, "bad");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function exportInfluenzaMetasExcel() {
  if (esCovid()) return exportCovidMetasExcel();
  const btn = document.getElementById("btnExportInfluenzaMetas");
  const X = window.InfluenzaMetasExport;
  if (!X) { showToast("No se cargó el exportador de metas. Recarga la página.", false, "bad"); return; }
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
  const eleccion = esJuris ? (document.getElementById("metaExportMuni")?.value || "TODOS")
    : String(document.getElementById("adminInfluenzaMuni")?.value || USER.municipio || "").toUpperCase();
  const munis = eleccion === "TODOS" ? Object.keys(X.MUNICIPIOS) : [eleccion];
  if (btn) btn.disabled = true;
  try {
    await window.ensureLibsLoaded("exceljs", "jszip");
    const resp = await fetch(encodeURI(METAS_EXPORT_PLANTILLA));
    if (!resp.ok) throw new Error(`No se pudo leer la plantilla (${resp.status})`);
    const plantilla = await resp.arrayBuffer();
    const campana = document.getElementById("metaCampaignSelect").value;
    const archivos = [];
    for (const muni of munis) {
      const wb = await X.construirLibroMetas({
        ExcelJS, plantilla, muni, campana, metas: metasVista(), unidades: _allUnidades,
        rubroIds: rubrosMetas().map(r => r.id)
      });
      archivos.push({ nombre: X.nombreArchivo(muni, campana), datos: await X.escribirLibro(wb, window.JSZip) });
    }
    const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (archivos.length === 1) {
      metaDescargar(archivos[0].datos, archivos[0].nombre, xlsx);
    } else {
      const zip = new window.JSZip();
      archivos.forEach(a => zip.file(a.nombre, a.datos));
      metaDescargar(await zip.generateAsync({ type: "uint8array" }), `Metas Influenza ${campana}.zip`, "application/zip");
    }
    showToast("Metas exportadas con lo último guardado.", true, "good");
  } catch (err) {
    console.error("Error al exportar las metas de Influenza:", err);
    showToast("No se pudo generar el Excel de metas" + (err && err.message ? ": " + err.message : ".") , false, "bad");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderMetasConfigurationGrid() {
  const isMuni = USER.rol === "MUNICIPAL";
  metaSincronizarSelectorMuni();
  const selectMuni = document.getElementById("adminInfluenzaMuni").value;
  const hints = document.getElementById("secInfluenzaMetasHint");
  const thead = document.getElementById("influenzaMetasThead");
  const tbody = document.getElementById("influenzaMetasTbody");

  tbody.innerHTML = "";

  // Sincronizar el indicador de las subpestañas
  if (typeof syncTabGroupIndicator === 'function') {
    syncTabGroupIndicator('#influenzaAdminTabsContainer');
  }

  const celdaGrupo = (rb) => `
        <td class="p-0 align-middle meta-g-marca" aria-hidden="true"></td>
        <td class="p-3 align-middle"><div style="width: 190px; min-width: 190px; max-width: 190px; word-break: break-word; white-space: normal; line-height: 1.25; font-size: 12.5px; font-weight: 600; color: #334155;" title="${rb.categoria} - ${rb.grupo}">${rb.edad}</div></td>`;
  const inputMeta = (extra, valor, clase) => `<input type="text" inputmode="numeric" autocomplete="off" class="meta-num ${clase} w-20 text-center font-bold bg-slate-50 border border-slate-300 rounded-xl px-2 py-1 focus:border-violet-500 outline-none" ${extra} value="${valor}">`;
  const leer = (el) => (el ? (parseInt(el.value, 10) || 0) : 0);

  if (!isMuni) {
    // Modo Jurisdiccional: metas de los 4 municipios y los 2 hospitales, contra el total jurisdiccional capturado
    hints.textContent = "Modo Jurisdiccional: Configura las metas anuales de los 4 municipios y de los hospitales HENM y NHGQ. En «Comparación» captura la meta total de la Jurisdicción: se pinta en verde si la suma de los 6 destinos coincide y en rojo si no.";

    const th = (t, w) => `<th class="p-3 text-center text-xs font-black text-slate-500 uppercase" style="width: ${w}; min-width: 96px;">${t}</th>`;
    thead.innerHTML = `
      <tr class="bg-slate-50 border-b border-slate-200">
        <th class="p-0 meta-g-marca" style="width: 10px; min-width: 10px; max-width: 10px;"><span class="vl-sr">Grupo</span></th>
        <th class="p-3 text-xs font-black text-slate-500 uppercase text-left" style="width: 190px; min-width: 190px; max-width: 190px;">Edad</th>
        ${th("Querétaro", "9%")}${th("Corregidora", "9%")}${th("El Marqués", "9%")}${th("Huimilpan", "9%")}${th("HENM", "9%")}${th("NHGQ", "9%")}
        <th class="p-3 text-center text-xs font-black text-slate-500 uppercase font-bold" style="width: 9%; min-width: 120px;">Total Jurisd.</th>
        <th class="meta-cmp-cell meta-cmp-th p-3 text-center text-xs font-black text-slate-500 uppercase">Comparación</th>
      </tr>
    `;

    const jurisRec = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
    const ids = FRASCO_DESTINOS.map(d => d.id);

    rubrosMetas().forEach(rb => {
      const metas = {};
      ids.forEach(id => { metas[id] = 0; });
      metasVista().forEach(m => {
        if (!m.clues) {
          const name = String(m.municipio).toUpperCase();
          if (metas[name] !== undefined) metas[name] = m.metas[rb.id] || 0;
        }
      });
      const jurisTotal = jurisRec ? Number(jurisRec.metas[rb.id] || 0) : 0;
      const totalJ = ids.reduce((x, id) => x + Number(metas[id] || 0), 0);

      metaAgregarFranja(tbody, rubrosMetas()[rubrosMetas().indexOf(rb) - 1], rb, 2 + ids.length + 1);
      const row = document.createElement("tr");
      row.className = "border-b border-slate-100 hover:bg-slate-50 meta-rubro-row";
      row.style.setProperty("--g", metaColorGrupo(rb));
      row.dataset.rb = rb.id;
      row.innerHTML = celdaGrupo(rb)
        + ids.map(id => `<td class="p-3 text-center">${inputMeta(`data-rb="${rb.id}" data-muni="${id}"`, metas[id], "meta-input")}</td>`).join("")
        + `<td class="p-3 text-center font-bold text-slate-800 text-xs align-middle" id="total_j_${rb.id}">${totalJ}</td>
        <td class="meta-cmp-cell p-3 text-center align-middle" id="cmp_${rb.id}">
          ${inputMeta(`data-rb="${rb.id}" data-juris="1" title="Meta total de la Jurisdicción para este rubro"`, jurisTotal, "meta-juris-input")}
          <div class="meta-cmp-msg"></div>
        </td>`;
      tbody.appendChild(row);
    });

    const pie = document.createElement("tr");
    pie.className = "meta-total-row";
    pie.innerHTML = `<td class="p-3 text-xs font-black" colspan="2" ${esCovid() ? 'title="Dosis equivalentes de 0.5 mL: las pediátricas (0.25 mL) valen la mitad"' : ""}>${esCovid() ? "TOTAL (dosis 0.5 mL)" : "TOTAL"}</td>`
      + ids.map(id => `<td class="p-3 text-center text-xs font-black" id="tot_${id}">0</td>`).join("")
      + `<td class="p-3 text-center text-xs font-black" id="tot_J">0</td>
         <td class="meta-cmp-cell p-3 text-center" id="cmp_TOTAL"><b id="tot_juris">0</b><div class="meta-cmp-msg"></div></td>`;
    tbody.appendChild(pie);

    const pieFr = document.createElement("tr");
    pieFr.className = "meta-total-row meta-frascos-row";
    pieFr.innerHTML = `<td class="p-3 text-xs font-black" colspan="2" title="${esCovid() ? "Frascos que se reciben con la pérdida: Moderna (niños, 5 dosis) y Pfizer (adultos, 6 dosis)" : "Un frasco = 10 dosis"}">${esCovid() ? 'FRASCOS (Moderna · Pfizer)<div style="font-size:10px;font-weight:600;text-transform:none">si Moderna cubre niños y Pfizer adultos</div>' : "FRASCOS"}</td>`
      + ids.map(id => `<td class="p-3 text-center text-[11px] font-black" id="frs_${id}"></td>`).join("")
      + `<td class="p-3 text-center text-[11px] font-black" id="frs_J"></td><td class="meta-cmp-cell p-3"></td>`;
    tbody.appendChild(pieFr);

    const pintar = (celda, ref, suma) => {
      const msg = celda.querySelector(".meta-cmp-msg");
      if (!ref && !suma) { celda.dataset.estado = "vacio"; msg.textContent = ""; return; }
      if (ref === suma) { celda.dataset.estado = "ok"; msg.textContent = "✓ Coincide"; return; }
      celda.dataset.estado = "mal";
      msg.textContent = suma > ref ? `Sobran ${suma - ref}` : `Faltan ${ref - suma}`;
    };
    const recalcular = () => {
      let granJ = 0, granRef = 0, granEq = 0, granPed = 0, granAd = 0, granRefEqJ = 0;
      _metaDesc = { hay: false, n: 0, falta: 0, sobra: 0 };
      const porDestino = {};
      const eqDestino = {};   // en dosis de 0.5 mL equivalentes (COVID: las pediátricas valen la mitad)
      const pedDestino = {}, adDestino = {};   // COVID: niños (c1+c2) y adultos (c3..c6) por destino
      ids.forEach(id => { porDestino[id] = 0; eqDestino[id] = 0; pedDestino[id] = 0; adDestino[id] = 0; });
      tbody.querySelectorAll("tr[data-rb]").forEach(tr => {
        let suma = 0;
        ids.forEach(id => {
          const v = leer(tr.querySelector(`input[data-muni="${id}"]`));
          suma += v;
          porDestino[id] += v;
          eqDestino[id] += v * metaPesoRubro(tr.dataset.rb);
          if (metaPesoRubro(tr.dataset.rb) === 0.5) pedDestino[id] += v; else adDestino[id] += v;
        });
        granEq += suma * metaPesoRubro(tr.dataset.rb);
        if (metaPesoRubro(tr.dataset.rb) === 0.5) granPed += suma; else granAd += suma;
        const ref = leer(tr.querySelector("input[data-juris]"));
        granRefEqJ += ref * metaPesoRubro(tr.dataset.rb);
        document.getElementById(`total_j_${tr.dataset.rb}`).textContent = suma.toLocaleString("es-MX");
        pintar(document.getElementById(`cmp_${tr.dataset.rb}`), ref, suma);
        metaDescAcum(ref, suma);
        granJ += suma;
        granRef += ref;
      });
      const razon = esCovid() ? covidRazonDeGrid(tbody, false) : null;
      ids.forEach(id => {
        document.getElementById(`tot_${id}`).textContent = esCovid() ? covidAvanceFmt(eqDestino[id]) : porDestino[id].toLocaleString("es-MX");
        const valor = esCovid() ? { ped: Math.ceil(pedDestino[id] / 2), adulto: adDestino[id], razon } : porDestino[id];
        metaPintarFrascos(document.getElementById(`frs_${id}`), valor, id === "QUERETARO");
      });
      document.getElementById("tot_J").textContent = esCovid() ? covidAvanceFmt(granEq) : granJ.toLocaleString("es-MX");
      metaPintarFrascos(document.getElementById("frs_J"),
        esCovid() ? { ped: Math.ceil(granPed / 2), adulto: granAd, razon } : granJ, true, true);
      document.getElementById("tot_juris").textContent = esCovid() ? covidAvanceFmt(granRefEqJ) : granRef.toLocaleString("es-MX");
      // COVID: el total se compara en dosis equivalentes de 0.5 mL (igual que el TOTAL de arriba y el formato)
      pintar(document.getElementById("cmp_TOTAL"), esCovid() ? granRefEqJ : granRef, esCovid() ? granEq : granJ);
      metaPintarPill();
    };
    metaEnlazarInputs(tbody, recalcular);
    _gridRecalcular = recalcular;
    recalcular();

  } else {
    // Modo MUNICIPAL: Desglosa metas municipales a nivel CLUES (el total viene de Jurisdicción)
    hints.textContent = `Modo Municipal (${selectMuni}): Desglosa tu meta municipal asignada entre las unidades (CLUES). La columna «Comparación» se pinta en verde cuando lo distribuido coincide con tu meta y en rojo si falta o sobra.`;

    const muniUnits = frascoUnidadesMunicipio(selectMuni);
    const muniMetaRec = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === selectMuni.toUpperCase());

    thead.innerHTML = `
      <tr class="bg-slate-50 border-b border-slate-200">
        <th class="p-0 meta-g-marca" style="width: 10px; min-width: 10px; max-width: 10px;"><span class="vl-sr">Grupo</span></th>
        <th class="p-3 text-xs font-black text-slate-500 uppercase text-left" style="width: 190px; min-width: 190px; max-width: 190px;">Edad</th>
        <th class="p-3 text-center text-xs font-black text-slate-500 uppercase font-bold" style="width: 10%;">Meta Muni</th>
        ${muniUnits.map(u => `<th class="meta-th-unidad p-3 text-center text-[10px] font-black text-slate-500 uppercase" title="${u.unidad}">${u.unidad}</th>`).join("")}
        <th class="meta-cmp-cell meta-cmp-th p-3 text-center text-xs font-black text-slate-500 uppercase">Comparación</th>
      </tr>
    `;

    rubrosMetas().forEach(rb => {
      const muniMeta = muniMetaRec ? Number(muniMetaRec.metas[rb.id] || 0) : 0;
      metaAgregarFranja(tbody, rubrosMetas()[rubrosMetas().indexOf(rb) - 1], rb, 3 + muniUnits.length);
      const row = document.createElement("tr");
      row.className = "border-b border-slate-100 hover:bg-slate-50 meta-rubro-row";
      row.style.setProperty("--g", metaColorGrupo(rb));
      row.dataset.rb = rb.id;
      row.dataset.meta = muniMeta;
      row.innerHTML = celdaGrupo(rb)
        + `<td class="p-3 text-center font-bold text-violet-900 text-xs align-middle">${muniMeta}</td>`
        + muniUnits.map(u => {
          const rec = metasVista().find(m => m.clues === u.clues);
          const v = rec ? Number(rec.metas[rb.id] || 0) : 0;
          return `<td class="p-2 text-center">${inputMeta(`data-rb="${rb.id}" data-clues="${u.clues}"`, v, "clues-meta-input")}</td>`;
        }).join("")
        + `<td class="meta-cmp-cell p-3 text-center align-middle" id="cmp_${rb.id}"><b class="meta-cmp-num"></b><div class="meta-cmp-msg"></div>
          <span class="meta-split-btn material-symbols-rounded" role="button" tabindex="0" aria-label="Repartir la meta de este renglón en partes iguales entre las unidades" title="Repartir la meta de este renglón en partes iguales entre las unidades" style="font-size:18px;cursor:pointer;color:#7c3aed;user-select:none">call_split</span></td>`;
      tbody.appendChild(row);
    });

    const pie = document.createElement("tr");
    pie.className = "meta-total-row";
    pie.innerHTML = `<td class="p-3 text-xs font-black" colspan="2" ${esCovid() ? 'title="Dosis equivalentes de 0.5 mL: las pediátricas (0.25 mL) valen la mitad"' : ""}>${esCovid() ? "TOTAL (dosis 0.5 mL)" : "TOTAL"}</td><td class="p-3 text-center text-xs font-black" id="tot_meta">0</td>`
      + muniUnits.map(u => `<td class="p-3 text-center text-xs font-black" id="tot_${u.clues}">0</td>`).join("")
      + `<td class="meta-cmp-cell p-3 text-center" id="cmp_TOTAL"><b class="meta-cmp-num"></b><div class="meta-cmp-msg"></div></td>`;
    tbody.appendChild(pie);

    // Querétaro municipio es el único que puede cerrar con frasco abierto (lo habitual: una sola unidad).
    const permiteAbierto = String(selectMuni).toUpperCase() === "QUERETARO";
    const pieFr = document.createElement("tr");
    pieFr.className = "meta-total-row meta-frascos-row";
    pieFr.innerHTML = `<td class="p-3 text-xs font-black" colspan="2" title="Un frasco = 10 dosis" id="frs_label">FRASCOS</td><td class="p-3 text-center text-[11px] font-black" id="frs_meta"></td>`
      + muniUnits.map(u => `<td class="p-3 text-center text-[11px] font-black" id="frs_${u.clues}"></td>`).join("")
      + `<td class="meta-cmp-cell p-3"></td>`;
    tbody.appendChild(pieFr);

    const pintar = (celda, ref, suma) => {
      celda.querySelector(".meta-cmp-num").textContent = `${suma} de ${ref}`;
      const msg = celda.querySelector(".meta-cmp-msg");
      if (!ref && !suma) { celda.dataset.estado = "vacio"; msg.textContent = ""; return; }
      if (ref === suma) { celda.dataset.estado = "ok"; msg.textContent = "✓ Completo"; return; }
      celda.dataset.estado = "mal";
      msg.textContent = suma > ref ? `Sobran ${suma - ref}` : `Faltan ${ref - suma}`;
    };
    const recalcular = () => {
      let granRef = 0, granSuma = 0, granRefEq = 0, refPed = 0, refAd = 0;
      _metaDesc = { hay: false, n: 0, falta: 0, sobra: 0 };
      const porUnidad = {};
      const eqUnidad = {};   // dosis de 0.5 mL equivalentes (COVID)
      const pedUnidad = {}, adUnidad = {};   // COVID: niños (c1+c2) y adultos (c3..c6) por unidad
      muniUnits.forEach(u => { porUnidad[u.clues] = 0; eqUnidad[u.clues] = 0; pedUnidad[u.clues] = 0; adUnidad[u.clues] = 0; });
      tbody.querySelectorAll("tr[data-rb]").forEach(tr => {
        let suma = 0;
        muniUnits.forEach(u => {
          const v = leer(tr.querySelector(`input[data-clues="${u.clues}"]`));
          suma += v;
          porUnidad[u.clues] += v;
          eqUnidad[u.clues] += v * metaPesoRubro(tr.dataset.rb);
          if (metaPesoRubro(tr.dataset.rb) === 0.5) pedUnidad[u.clues] += v; else adUnidad[u.clues] += v;
        });
        const ref = Number(tr.dataset.meta) || 0;
        granRefEq += ref * metaPesoRubro(tr.dataset.rb);
        if (metaPesoRubro(tr.dataset.rb) === 0.5) refPed += ref; else refAd += ref;
        pintar(document.getElementById(`cmp_${tr.dataset.rb}`), ref, suma);
        metaDescAcum(ref, suma);
        granRef += ref;
        granSuma += suma;
      });
      let abiertas = 0;
      const razonCovid = esCovid() ? covidRazonDeGrid(tbody, true) : null;
      muniUnits.forEach(u => {
        document.getElementById(`tot_${u.clues}`).textContent = esCovid() ? covidAvanceFmt(eqUnidad[u.clues]) : porUnidad[u.clues];
        const puedeAbrir = permiteAbierto && u.clues === CLUES_FRASCO_ABIERTO;
        const valor = esCovid() ? { ped: Math.ceil(pedUnidad[u.clues] / 2), adulto: adUnidad[u.clues], razon: razonCovid } : porUnidad[u.clues];
        if (metaPintarFrascos(document.getElementById(`frs_${u.clues}`), valor, puedeAbrir) !== "ok" && !puedeAbrir) abiertas++;
      });
      if (esCovid()) document.getElementById("frs_label").innerHTML = (permiteAbierto && abiertas > 0)
        ? `FRASCOS (Moderna · Pfizer)<div style="font-size:10px;font-weight:600;color:#dc2626;text-transform:none">${abiertas} ${abiertas === 1 ? "unidad" : "unidades"} con frasco abierto: solo Pedro Escobedo puede quedar abierta</div>` : 'FRASCOS (Moderna · Pfizer)<div style="font-size:10px;font-weight:600;text-transform:none">si Moderna cubre niños y Pfizer adultos</div>';
      else document.getElementById("frs_label").innerHTML = (permiteAbierto && abiertas > 0)
        ? `FRASCOS<div style="font-size:10px;font-weight:600;color:#dc2626;text-transform:none">${abiertas} ${abiertas === 1 ? "unidad" : "unidades"} con frasco abierto: solo Pedro Escobedo puede quedar abierta</div>` : "FRASCOS";
      metaPintarFrascos(document.getElementById("frs_meta"),
        esCovid() ? { ped: Math.ceil(refPed / 2), adulto: refAd, razon: razonCovid } : granRef, permiteAbierto, true);
      document.getElementById("tot_meta").textContent = esCovid() ? covidAvanceFmt(granRefEq) : granRef;
      const sumaEq = Object.values(eqUnidad).reduce((a, v) => a + v, 0);
      pintar(document.getElementById("cmp_TOTAL"), esCovid() ? granRefEq : granRef, esCovid() ? sumaEq : granSuma);
      metaPintarPill();
    };
    metaEnlazarInputs(tbody, recalcular);
    _gridRecalcular = recalcular;
    // Repartir en partes iguales la meta del renglón (el residuo va a las primeras unidades).
    const repartirParejo = (tr) => {
      const campos = [...tr.querySelectorAll("input.clues-meta-input")];
      if (!campos.length) return;
      const meta = Number(tr.dataset.meta) || 0;
      const base = Math.floor(meta / campos.length), resto = meta % campos.length;
      campos.forEach((c, i) => { c.value = String(base + (i < resto ? 1 : 0)); });
      recalcular();
    };
    tbody.onclick = (e) => {
      const b = e.target.closest(".meta-split-btn");
      if (b) repartirParejo(b.closest("tr"));
    };
    tbody.onkeydown = (e) => {
      const b = e.target.closest?.(".meta-split-btn");
      if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); repartirParejo(b.closest("tr")); }
    };
    recalcular();
  }

  metaFijarFilas();
  metaSincronizarExportar();
  const btnExp = document.getElementById("btnExportInfluenzaMetas");
  if (btnExp) btnExp.onclick = exportInfluenzaMetasExcel;
  // El mismo botón exporta el Excel oficial de la vacuna elegida (influenza o COVID-19).
  const grupoExp = document.querySelector("#secInfluenzaMetas .meta-exp-grupo");
  if (grupoExp) grupoExp.style.display = "";
  vacunaPintarSelectores();
  if (esCovid() && hints && !hints.textContent.startsWith("COVID-19")) hints.textContent = `COVID-19 · ${hints.textContent}`;
  covidPintarPerdida();
  const btnPre = document.getElementById("btnCovidPredistribuir");
  if (btnPre) {
    btnPre.style.display = esCovid() ? "" : "none";
    btnPre.onclick = covidPredistribuir;
    // Jerarquía: Jurisdicción reparte entre municipios y hospitales; el municipal, entre sus unidades.
    btnPre.title = USER.rol === "MUNICIPAL"
      ? "Reparte la meta COVID-19 de tu municipio entre tus unidades con los porcentajes de la meta de influenza de cada una. No guarda hasta que presiones Guardar."
      : "Reparte la meta COVID-19 de la Jurisdicción entre los municipios y hospitales con los porcentajes de influenza (HENM y NHGQ solo adultos/personal). No guarda hasta que presiones Guardar.";
  }

  // Enlazar guardado
  document.getElementById("btnSaveInfluenzaMetas").onclick = async () => {
    await saveInfluenzaMetasConfig();
  };
}

// Razón de pérdida con la que se evalúa el cierre de frascos en la cuadrícula: Jurisdicción usa lo que está
// capturando (Comparación + pérdida); el municipal, lo guardado en la fila JURISDICCION.
let _gridRecalcular = null;
function covidRazonDeGrid(tbody, esMunicipal) {
  const rec = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
  const juris = {};
  CovidFrascos.RUBROS.forEach(r => {
    if (!esMunicipal) {
      const c = tbody && tbody.querySelector(`input[data-rb="${r.id}"][data-juris]`);
      juris[r.id] = c ? (parseInt(c.value, 10) || 0) : 0;
    } else {
      juris[r.id] = Number(rec && rec.metas[r.id]) || 0;
    }
  });
  const p = esMunicipal
    ? (Number(rec && rec.metas.perdida) || 0)
    : (parseInt((document.getElementById("covidPerdidaInput") || {}).value, 10) || 0);
  return CovidFrascos.razonPerdida(CovidFrascos.factorPerdida({ ...juris, perdida: p }));
}

// ─── Avance de COVID-19: dosis aplicadas (SIS, validadas) contra la meta ────────────────────────────────
// Las dosis salen de los reportes semanales (covid_capturas), como Influenza; la meta, de covid_metas. Jurisdicción ve
// la Jurisdicción, cada municipio/hospital y sus unidades; el municipal, sus municipios y sus unidades.
let _covidAvance = { filas: [], ult: null, hasta: null, cargado: false };

const COVID_MESES_NOMBRE = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Meses de la campaña (de su inicio a su fin), como [{ valor: "2026-10", etiqueta: "Octubre 2026" }].
function covidAvanceMeses() {
  const ini = _campaignConfig && _campaignConfig.fecha_inicio;
  const fin = _campaignConfig && _campaignConfig.fecha_fin;
  if (!ini || !fin) return [];
  const out = [];
  const d = new Date(ini + "T12:00:00");
  const tope = new Date(fin + "T12:00:00");
  let y = d.getFullYear(), m = d.getMonth();
  while (y < tope.getFullYear() || (y === tope.getFullYear() && m <= tope.getMonth())) {
    out.push({ valor: `${y}-${String(m + 1).padStart(2, "0")}`, etiqueta: `${COVID_MESES_NOMBRE[m]} ${y}` });
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return out;
}

function covidAvanceAmbitos() {
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL" || USER.rol === "VISUALIZADOR_JURISDICCIONAL";
  if (esJuris) return [{ id: "JURIS", label: "Jurisdicción" }, ...FRASCO_DESTINOS.map(d => ({ id: d.id, label: d.label + (d.hospital ? " (hospital)" : "") }))];
  const general = document.getElementById("adminInfluenzaMuni");
  const munis = general ? [...general.options].map(o => String(o.value).toUpperCase()).filter(Boolean) : [String(USER.municipio || "").toUpperCase()];
  return [...new Set(munis)].map(m => ({ id: m, label: (FRASCO_DESTINOS.find(d => d.id === m) || { label: m }).label }));
}

async function covidAvanceCargar() {
  const ini = _campaignConfig && _campaignConfig.fecha_inicio;
  const corte = document.getElementById("cavCorte");
  const mes = corte && corte.value ? corte.value : null;
  if (!ini || !mes) { _covidAvance = { filas: [], ult: null, hasta: mes, cargado: true }; return; }
  const [y, m] = mes.split("-").map(Number);
  const hasta = `${y}-${String(m).padStart(2, "0")}-01`;
  const finMes = `${y}-${String(m).padStart(2, "0")}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
  try {
    // Igual que Influenza: el avance sale de los reportes SEMANALES que capturan las unidades (no espera al
    // cierre del mes ni a la validación del SIS). El servidor ya limita por rol (municipal/unidad).
    const camp = document.getElementById("metaCampaignSelect")?.value || "";
    const res = await AppService.call("getcovid_capturas", camp ? { anio_campana: camp } : {}, { silent: true });
    const acum = {};   // clues -> { variable_sis -> dosis }
    let ult = null;
    ((res && res.data) || []).forEach(c => {
      if (!c.fecha || c.fecha > finMes) return;
      const t = window.CovidCaptura.porRubro(c.valores);
      let hay = false;
      Object.keys(t).forEach(r => {
        const v = Number(t[r]) || 0;
        if (!v) return;
        hay = true;
        const vs = CovidFrascos.VARIABLE_SIS[r];
        (acum[c.clues] = acum[c.clues] || {})[vs] = ((acum[c.clues] || {})[vs] || 0) + v;
      });
      if (hay && (!ult || c.fecha > ult)) ult = c.fecha;
    });
    const filas = [];
    Object.keys(acum).forEach(cl => Object.keys(acum[cl]).forEach(vs => filas.push({ clues: cl, variable_sis: vs, dosis: acum[cl][vs], ult })));
    _covidAvance = { filas, ult, hasta, cargado: true };
  } catch (err) {
    console.error("Error al cargar el avance de COVID-19:", err);
    _covidAvance = { filas: [], ult: null, hasta, cargado: true, error: true };
  }
}

// Dosis aplicadas por CLUES y rubro: { clues: { c1..c6 } }
function covidAvanceAplicadasPorClues() {
  const inversa = {};
  Object.keys(CovidFrascos.VARIABLE_SIS).forEach(r => { inversa[CovidFrascos.VARIABLE_SIS[r]] = r; });
  const out = {};
  _covidAvance.filas.forEach(f => {
    const r = inversa[f.variable_sis];
    if (!r) return;
    (out[f.clues] = out[f.clues] || {})[r] = (out[f.clues][r] || 0) + Number(f.dosis || 0);
  });
  return out;
}

function covidAvanceSumar(lista) {
  const t = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0, c6: 0 };
  lista.forEach(x => Object.keys(t).forEach(r => { t[r] += Number((x || {})[r]) || 0; }));
  return t;
}

// Resultado del ámbito elegido: { titulo, nombreCol, filas:[{ nombre, sub, meta, apl, calc }], total }
function covidAvanceCalcular(ambito) {
  const aplPorClues = covidAvanceAplicadasPorClues();
  const metaDestino = (id) => {
    const rec = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === id);
    return (rec && rec.metas) || {};
  };
  const metaUnidad = (clues) => {
    const rec = _covidMetasArray.find(m => m.clues === clues);
    return rec ? rec.metas : null;
  };
  const unidadesDe = (id) => {
    const hosp = FRASCO_DESTINOS.find(d => d.id === id && d.hospital);
    if (hosp) return _allUnidades.filter(u => u.clues === hosp.clues);
    return frascoUnidadesMunicipio(id);
  };
  const aplDestino = (id) => covidAvanceSumar(unidadesDe(id).map(u => aplPorClues[u.clues]));
  const fila = (nombre, sub, metas, apl) => ({ nombre, sub, metas, apl, calc: CovidFrascos.avanceRubros(metas || {}, apl) });

  if (ambito === "JURIS") {
    // Un destino sin meta de COVID-19 se dice «sin meta» (no «0 / 0 por aplicar»); si aun así aplicó, se señala.
    const filas = FRASCO_DESTINOS.map(d => {
      const f = fila(d.label, d.hospital ? "hospital" : "municipio", metaDestino(d.id), aplDestino(d.id));
      return { ...f, sinMeta: f.calc.metaEq === 0 };
    });
    const metas = covidAvanceSumar(FRASCO_DESTINOS.map(d => metaDestino(d.id)));
    const apl = covidAvanceSumar(FRASCO_DESTINOS.map(d => aplDestino(d.id)));
    return { titulo: "Avance por municipio y hospital", nombreCol: "Municipio / hospital", filas, total: fila("Jurisdicción", "", metas, apl) };
  }
  const unidades = unidadesDe(ambito);
  // Un hospital es su propio destino y una sola unidad: su meta vive en el destino, no por CLUES.
  const esHospital = FRASCO_DESTINOS.some(d => d.id === ambito && d.hospital);
  const filas = unidades.map(u => {
    const m = metaUnidad(u.clues) || (esHospital && Object.keys(metaDestino(ambito)).length ? metaDestino(ambito) : null);
    return { ...fila(u.unidad, u.clues, m || {}, aplPorClues[u.clues] || {}), sinMeta: !m, clues: u.clues };
  }).sort((a, b) => String(a.clues).localeCompare(String(b.clues)));
  const nombre = (FRASCO_DESTINOS.find(d => d.id === ambito) || { label: ambito }).label;
  return { titulo: `Avance por unidad · ${nombre}`, nombreCol: "Unidad", filas,
    total: fila(nombre, "", metaDestino(ambito), aplDestino(ambito)) };
}

function covidAvanceFmt(n) {
  const v = Math.round(Number(n) * 10) / 10;
  return Number.isInteger(v) ? v.toLocaleString("es-MX") : v.toLocaleString("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function covidAvanceBarra(pct) {
  if (pct === null || pct === undefined) return '<span class="frs-muted">sin meta</span>';
  const w = Math.max(0, Math.min(100, pct));
  return `<div class="cav-barra${pct >= 100 ? " cav-completo" : ""}"><i style="width:${w}%"></i></div><span class="cav-pct">${pct.toFixed(1)} %</span>`;
}

async function renderCovidAvance() {
  const sel = document.getElementById("cavAmbito");
  const corte = document.getElementById("cavCorte");
  if (!sel || !corte) return;

  // Selectores (se conservan al volver a pintar)
  const ambitos = covidAvanceAmbitos();
  const previoAmb = sel.value;
  sel.innerHTML = ambitos.map(a => `<option value="${a.id}">${a.label}</option>`).join("");
  if (ambitos.some(a => a.id === previoAmb)) sel.value = previoAmb;
  else if (!ambitos.some(a => a.id === "JURIS")) {
    // Municipal: arranca en el municipio que ya tiene elegido en el resto del panel (Jurisdicción arranca en JURIS)
    const general = document.getElementById("adminInfluenzaMuni");
    const actual = general ? String(general.value || "").toUpperCase() : "";
    if (ambitos.some(a => a.id === actual)) sel.value = actual;
  }
  // Con un solo ámbito (municipal de un municipio) el selector sobra: se oculta para no dejar hueco.
  const unico = ambitos.length <= 1;
  sel.style.display = unico ? "none" : "";
  const lblAmb = document.getElementById("cavAmbitoLbl");
  if (lblAmb) lblAmb.style.display = unico ? "none" : "";
  const meses = covidAvanceMeses();
  const previoMes = corte.value;
  corte.innerHTML = meses.map(m => `<option value="${m.valor}">${m.etiqueta}</option>`).join("");
  if (previoMes && meses.some(m => m.valor === previoMes)) corte.value = previoMes;
  else {
    // por omisión: el mes en curso o, si la campaña ya terminó / aún no empieza, el más cercano
    const hoy = new Date();
    const claveHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
    corte.value = meses.some(m => m.valor === claveHoy) ? claveHoy : (meses.length ? meses[meses.length - 1].valor : "");
  }
  if (!sel.dataset.bound) {
    sel.dataset.bound = "1";
    sel.addEventListener("change", () => renderCovidAvance());
    corte.addEventListener("change", () => { _covidAvance.cargado = false; renderCovidAvance(); });
  }

  if (!_covidAvance.cargado || _covidAvance.hasta !== `${corte.value}-01`) {
    document.getElementById("cavTbody").innerHTML = '<tr><td colspan="5" class="cav-vacio">Calculando avance…</td></tr>';
    await covidAvanceCargar();
  }

  const r = covidAvanceCalcular(sel.value || "JURIS");
  document.getElementById("cavTituloAmbito").textContent = r.titulo;
  document.getElementById("cavThNombre").textContent = r.nombreCol;

  const T = r.total.calc;
  const hayDatos = _covidAvance.filas.length > 0;
  const fuente = document.getElementById("cavFuente");
  if (_covidAvance.error) fuente.textContent = "No se pudieron leer los reportes; intenta con Actualizar.";
  else if (!hayDatos) fuente.textContent = "Aún no hay dosis de COVID-19 reportadas por las unidades en este periodo.";
  else fuente.textContent = `Fuente: reportes semanales de las unidades · último reporte con dosis: ${_covidAvance.ult ? Number(String(_covidAvance.ult).slice(8, 10)) + " " + COVID_MESES_NOMBRE[Number(String(_covidAvance.ult).slice(5, 7)) - 1].slice(0, 3).toLowerCase() + " " + String(_covidAvance.ult).slice(0, 4) : "—"}`;

  document.getElementById("cavKpis").innerHTML = `
    <div class="cav-kpi cav-kpi--main"><span class="cav-kpi-lbl">Avance</span><b>${T.pct === null ? "—" : T.pct.toFixed(1) + " %"}</b><small>${covidAvanceFmt(T.aplEq)} de ${covidAvanceFmt(T.metaEq)} dosis (0.5 mL)</small></div>
    <div class="cav-kpi"><span class="cav-kpi-lbl">Meta</span><b>${covidAvanceFmt(T.metaEq)}</b><small>dosis equivalentes de 0.5 mL</small></div>
    <div class="cav-kpi"><span class="cav-kpi-lbl">Aplicadas</span><b>${covidAvanceFmt(T.aplEq)}</b><small>según reportes semanales</small></div>
    <div class="cav-kpi"><span class="cav-kpi-lbl">Por aplicar</span><b>${covidAvanceFmt(T.pendienteEq)}</b><small>para cubrir la meta</small></div>`;

  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const filaHtml = (f, total) => `<tr class="${total ? "cav-total" : ""}${f.sinMeta && f.calc.aplEq > 0 ? " cav-fila-alerta" : ""}">
      <td><b>${esc(f.nombre)}</b>${f.sub ? `<span class="cav-sub">${esc(f.sub)}</span>` : ""}</td>
      <td class="c">${f.sinMeta ? (f.calc.aplEq > 0 ? '<span class="cav-sinmeta" title="Esta unidad aplicó dosis pero no tiene meta de COVID-19 asignada: esas dosis cuentan en el total del municipio">sin meta · con dosis</span>' : '<span class="frs-muted">sin meta</span>') : covidAvanceFmt(f.calc.metaEq)}</td>
      <td class="c">${covidAvanceFmt(f.calc.aplEq)}</td>
      <td class="c">${covidAvanceBarra(f.calc.pct)}</td>
      <td class="c">${f.sinMeta ? "—" : covidAvanceFmt(f.calc.pendienteEq)}</td></tr>`;
  document.getElementById("cavTbody").innerHTML = r.filas.length
    ? r.filas.map(f => filaHtml(f, false)).join("") + filaHtml(r.total, true)
    : '<tr><td colspan="5" class="cav-vacio">No hay unidades para este ámbito.</td></tr>';

  document.getElementById("cavRubros").innerHTML = T.rubros.map(x => {
    const rb = CovidFrascos.RUBROS.find(q => q.id === x.id);
    return `<tr><td><b>${esc(rb.grupo)}</b><span class="cav-sub">${esc(rb.edad)}</span></td>
      <td class="c">${covidAvanceFmt(x.meta)}</td><td class="c">${covidAvanceFmt(x.aplicadas)}</td>
      <td class="c">${covidAvanceBarra(x.pct)}</td><td class="c">${covidAvanceFmt(x.pendiente)}</td></tr>`;
  }).join("");
}

// Verificador de Distribución de Metas: resume si todos los grupos cuadran contra la meta de arriba (Jurisdicción
// para los destinos; el municipio para sus unidades). Se alimenta desde recalcular() de la cuadrícula.
let _metaDesc = { hay: false, n: 0, falta: 0, sobra: 0 };
function metaDescAcum(ref, suma) {
  if (ref || suma) _metaDesc.hay = true;
  if (ref === suma) return;
  _metaDesc.n += 1;
  if (suma > ref) _metaDesc.sobra += suma - ref; else _metaDesc.falta += ref - suma;
}
function metaPintarPill() {
  const el = document.getElementById("metasHubEstado");
  if (!el) return;
  const d = _metaDesc;
  const fmt = (n) => Number(n).toLocaleString("es-MX");
  let estado, icono, valor, etiqueta, completo;
  if (!d.hay) {
    estado = "vacio"; icono = "rule"; valor = "—"; etiqueta = "sin metas";
    completo = "Aún no hay metas capturadas";
  } else if (d.n === 0) {
    estado = "ok"; icono = "check_circle"; valor = ""; etiqueta = "cuadra";
    completo = "Las metas cuadran en todos los grupos";
  } else {
    estado = d.sobra > 0 ? "excede" : "falta"; icono = "rule"; valor = fmt(d.falta + d.sobra); etiqueta = "diferencia";
    completo = `${d.n} ${d.n === 1 ? "grupo no cuadra" : "grupos no cuadran"}: faltan ${fmt(d.falta)} y sobran ${fmt(d.sobra)} dosis`;
  }
  el.dataset.estado = estado;
  el.setAttribute("aria-label", completo);
  el.title = completo;
  el.innerHTML = estado === "ok" || estado === "vacio"
    ? `<span class="material-symbols-rounded" aria-hidden="true">${icono}</span><small>${etiqueta}</small>`
    : `<b>${valor}</b><small>${etiqueta}</small>`;
}

// Meta equivalente (dosis de 0.5 mL) de la Jurisdicción tal como está en pantalla (Comparación) o, en municipal,
// la guardada: sirve para convertir el factor de pérdida de % a dosis.
function covidMetaEquivalenteJuris() {
  const tbody = document.getElementById("influenzaMetasTbody");
  const rec = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
  const juris = {};
  CovidFrascos.RUBROS.forEach(r => {
    const c = tbody && tbody.querySelector(`input[data-rb="${r.id}"][data-juris]`);
    juris[r.id] = c ? (parseInt(c.value, 10) || 0) : (Number(rec && rec.metas[r.id]) || 0);
  });
  return CovidFrascos.metaEquivalente(juris);
}

// Caja «Factor de pérdida»: Jurisdicción la captura (dosis de 0.5 mL) y el municipal solo la ve. Muestra el %
// y lo que se debe recibir (meta + pérdida); los topes de frascos usan ese total.
function covidPintarPerdida() {
  const caja = document.getElementById("covidPerdidaBox");
  if (!caja) return;
  caja.style.display = esCovid() ? "" : "none";
  if (!esCovid()) return;
  const isMuni = USER.rol === "MUNICIPAL";
  const inp = document.getElementById("covidPerdidaInput");
  const txt = document.getElementById("covidPerdidaTxt");
  const tbody = document.getElementById("influenzaMetasTbody");
  inp.disabled = isMuni;
  if (tbody && !tbody.dataset.perdidaBound) {
    // Al cambiar la meta de Jurisdicción se recalcula el % y el total a recibir.
    tbody.dataset.perdidaBound = "1";
    tbody.addEventListener("input", (e) => { if (e.target.matches("input[data-juris]")) { covidPintarPerdida(); if (typeof _gridRecalcular === "function") _gridRecalcular(); } });
  }
  const pctInp = document.getElementById("covidPerdidaPct");
  if (pctInp) pctInp.disabled = isMuni;
  if (!inp.dataset.bound) {
    inp.dataset.bound = "1";
    inp.addEventListener("input", () => {
      const limpio = inp.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
      if (inp.value !== limpio) inp.value = limpio;
      inp.dataset.sucio = "1";
      covidPintarPerdida();
      if (typeof _gridRecalcular === "function") _gridRecalcular();   // los frascos cerrados dependen de la pérdida
    });
  }
  if (pctInp && !pctInp.dataset.bound) {
    pctInp.dataset.bound = "1";
    pctInp.addEventListener("input", () => {
      // porcentaje con hasta 2 decimales (acepta coma); las dosis salen de la meta equivalente de la Jurisdicción
      const limpio = pctInp.value.replace(",", ".").replace(/[^0-9.]/g, "").replace(/^(\d*\.\d{0,2}).*$/, "$1");
      if (pctInp.value !== limpio) pctInp.value = limpio;
      const eqJ = covidMetaEquivalenteJuris();
      const pct = parseFloat(limpio);
      if (eqJ > 0 && Number.isFinite(pct)) {
        inp.value = String(Math.round(eqJ * pct / 100));
        inp.dataset.sucio = "1";
        covidPintarPerdida();
        if (typeof _gridRecalcular === "function") _gridRecalcular();
      }
    });
  }
  const rec = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
  const guardada = Number(rec && rec.metas.perdida) || 0;
  if (!inp.dataset.sucio) inp.value = String(guardada);
  const juris = {};
  CovidFrascos.RUBROS.forEach(r => {
    if (!isMuni) {
      const c = tbody && tbody.querySelector(`input[data-rb="${r.id}"][data-juris]`);
      juris[r.id] = c ? (parseInt(c.value, 10) || 0) : 0;
    } else {
      juris[r.id] = Number(rec && rec.metas[r.id]) || 0;
    }
  });
  const p = isMuni ? guardada : (parseInt(inp.value, 10) || 0);
  const eq = CovidFrascos.metaEquivalente(juris);
  // El porcentaje se actualiza solo (salvo mientras se está tecleando en él)
  if (pctInp && document.activeElement !== pctInp) pctInp.value = eq > 0 && p > 0 ? (p * 100 / eq).toFixed(2) : (p > 0 ? "" : "0");
  txt.textContent = eq > 0
    ? `Meta ${eq.toLocaleString("es-MX")} + pérdida ${p.toLocaleString("es-MX")} = total a recibir ${(eq + p).toLocaleString("es-MX")} dosis de 0.5 mL`
    : "Captura la meta de la Jurisdicción para ver el total a recibir.";
}

// Predistribucion de la meta COVID-19 con los porcentajes de la meta de influenza de la misma campana.
// Jurisdiccion: reparte lo capturado en "Comparacion" entre los 4 municipios y los hospitales (NHGQ solo adultos).
// Municipal: reparte la meta COVID de su municipio entre sus unidades. Solo llena los campos: guarda quien presione Guardar.
// Rubros de COVID que recibe cada hospital en la predistribucion (los demas destinos reciben todos).
// HENM: adultos (5-59 con riesgo, 60+) y personal de salud. NHGQ: 60+, 5-59 con riesgo y personal de salud.
const COVID_RUBROS_HOSPITAL = { HENM: ["c3", "c4", "c6"], NHG: ["c3", "c4", "c6"] };

function covidPredistribuir() {
  if (!esCovid() || !window.CovidFrascos) return false;
  const isMuni = USER.rol === "MUNICIPAL";
  const tbody = document.getElementById("influenzaMetasTbody");
  const ids = CovidFrascos.RUBROS.map(r => r.id);
  const metasInf = (fn) => {
    const rec = _adminMetasArray.find(fn);   // metas de INFLUENZA (la vista activa es COVID)
    return (rec && rec.metas) || {};
  };
  const totales = {};
  let items, selector;

  if (!isMuni) {
    ids.forEach(id => {
      const inp = tbody.querySelector(`input[data-rb="${id}"][data-juris]`);
      totales[id] = inp ? (parseInt(inp.value, 10) || 0) : 0;
    });
    items = FRASCO_DESTINOS.map(d => ({
      id: d.id,
      metas: metasInf(m => !m.clues && String(m.municipio).toUpperCase() === d.id),
      permitidos: COVID_RUBROS_HOSPITAL[d.id]
    }));
    selector = (rb, id) => `input[data-rb="${rb}"][data-muni="${id}"]`;
  } else {
    const muni = document.getElementById("adminInfluenzaMuni").value;
    const rec = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === String(muni).toUpperCase());
    ids.forEach(id => { totales[id] = Number(rec && rec.metas[id]) || 0; });
    items = frascoUnidadesMunicipio(muni).map(u => ({ id: u.clues, metas: metasInf(m => m.clues === u.clues) }));
    selector = (rb, id) => `input[data-rb="${rb}"][data-clues="${id}"]`;
  }

  if (!ids.some(id => totales[id] > 0)) {
    showToast(isMuni
      ? "Jurisdicción todavía no asigna meta de COVID-19 a tu municipio."
      : "Captura primero la meta de la Jurisdicción en la columna «Comparación».", false, "bad");
    return false;
  }
  if (!items.length) { showToast("No hay unidades para predistribuir.", false, "bad"); return false; }
  const sinInfluenza = items.every(it => !Object.keys(it.metas).length);
  // Frascos cerrados con la pérdida incluida: Moderna (niños, 5) y Pfizer (adultos, 6). El sobrante abierto se lo
  // queda Querétaro (Jurisdicción) o la unidad Pedro Escobedo (municipal de Querétaro).
  const recJuris = _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === "JURISDICCION");
  const perdida = isMuni
    ? (Number(recJuris && recJuris.metas.perdida) || 0)
    : (parseInt((document.getElementById("covidPerdidaInput") || {}).value, 10) || 0);
  const jurisTotales = {};
  CovidFrascos.RUBROS.forEach(r => {
    jurisTotales[r.id] = isMuni ? (Number(recJuris && recJuris.metas[r.id]) || 0) : totales[r.id];
  });
  const muniActual = isMuni ? String(document.getElementById("adminInfluenzaMuni").value).toUpperCase() : "";
  const absorbedor = isMuni
    ? (muniActual === "QUERETARO" && items.some(it => it.id === CLUES_FRASCO_ABIERTO) ? CLUES_FRASCO_ABIERTO : null)
    : "QUERETARO";
  const cerrado = CovidFrascos.predistribuirCerrado(totales, items, { perdida, absorbedor, jurisTotales });
  const res = cerrado.valores;
  items.forEach(it => ids.forEach(rb => {
    const inp = tbody.querySelector(selector(rb, it.id));
    if (inp) { inp.value = String(res[it.id][rb] || 0); inp.dispatchEvent(new Event("input", { bubbles: true })); }
  }));
  if (cerrado.abiertos.length) {
    const nombre = (id) => (FRASCO_DESTINOS.find(d => d.id === id) || {}).label || frascoEtiquetaUnidad(id);
    showToast(`Predistribuido, pero no se pudo cerrar en frascos completos: ${cerrado.abiertos.map(nombre).join(", ")}. Ajusta a mano.`, false, "warn");
  } else {
    const eqJ = CovidFrascos.metaEquivalente(jurisTotales);
    const usada = perdida > 0
      ? `con la pérdida de ${perdida.toLocaleString("es-MX")} dosis${eqJ > 0 ? ` (${(perdida * 100 / eqJ).toFixed(2)} %)` : ""}`
      : "SIN factor de pérdida (captúralo arriba si quieres incluirlo y vuelve a predistribuir)";
    showToast((sinInfluenza
      ? "Predistribuido parejo (no hay metas de influenza para tomar porcentajes) en frascos cerrados, "
      : "Predistribuido con los porcentajes de influenza en frascos cerrados, ") + usada + ". Revisa y presiona Guardar.", true, perdida > 0 ? "good" : "warn");
  }
  return true;
}

// Rubros donde la suma de las unidades no coincide con la meta municipal.
// sobran / faltan: [{ id, dif }] con dif > 0.
function metaDescuadreRubros(metasMunicipio, sumasUnidades) {
  const sobran = [], faltan = [];
  rubrosMetas().forEach(rb => {
    const ref = Number(metasMunicipio[rb.id]) || 0;
    const suma = Number(sumasUnidades[rb.id]) || 0;
    if (suma > ref) sobran.push({ id: rb.id, dif: suma - ref });
    else if (suma < ref) faltan.push({ id: rb.id, dif: ref - suma });
  });
  return { sobran, faltan };
}

function metaListaRubros(lista) {
  const etq = (it) => {
    const rb = rubrosMetas().find(r => r.id === it.id);
    return `${rb.grupo} ${rb.edad} (${it.dif})`;
  };
  const mostrar = lista.slice(0, 3).map(etq).join(", ");
  return lista.length > 3 ? `${mostrar} y ${lista.length - 3} más` : mostrar;
}

async function saveInfluenzaMetasConfig() {
  const isMuni = USER.rol === "MUNICIPAL";
  let avisoFaltantes = "";
  const selectMuni = document.getElementById("adminInfluenzaMuni").value;
  const campana = document.getElementById("metaCampaignSelect").value;

  const rows = [];

  if (!isMuni) {
    // Guardar para los 4 municipios y los 2 hospitales
    const munis = FRASCO_DESTINOS.map(d => d.id);
    // Meta total de la Jurisdicción (columna «Comparación»): solo sirve de referencia para cuadrar.
    const jurisMetas = {};
    rubrosMetas().forEach(rb => {
      const input = document.querySelector(`input[data-rb="${rb.id}"][data-juris]`);
      jurisMetas[rb.id] = input ? (parseInt(input.value, 10) || 0) : 0;
    });
    if (esCovid()) {
      const pi = document.getElementById("covidPerdidaInput");
      jurisMetas.perdida = pi ? (parseInt(pi.value, 10) || 0) : 0;   // dosis de 0.5 mL; no es parte de la meta
    }
    rows.push({ anio_campana: campana, municipio: "JURISDICCION", clues: null, metas: jurisMetas, modificado_por: USER.usuario });
    munis.forEach(m => {
      const metasObj = {};
      rubrosMetas().forEach(rb => {
        const input = document.querySelector(`input[data-rb="${rb.id}"][data-muni="${m}"]`);
        metasObj[rb.id] = input ? (parseInt(input.value) || 0) : 0;
      });

      rows.push({
        anio_campana: campana,
        municipio: m,
        clues: null,
        metas: metasObj,
        modificado_por: USER.usuario
      });
      // El hospital es un solo destino y una sola unidad: su CLUES lleva la misma meta.
      const hosp = FRASCO_DESTINOS.find(d => d.id === m && d.hospital);
      if (hosp) {
        rows.push({
          anio_campana: campana,
          municipio: m,
          clues: hosp.clues,
          metas: metasObj,
          modificado_por: USER.usuario
        });
      }
    });

    // Si Jurisdicción cambia la meta de un municipio y las metas por unidad ya capturadas dejan de
    // sumarla exacta, se guarda igual pero se avisa (el municipal es quien debe reajustar sus unidades).
    const descuadrados = [];
    ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN"].forEach(m => {
      const unidades = metasVista().filter(r =>
        r.clues && !FRASCO_CLUES_HOSPITAL.has(r.clues) && String(r.municipio).toUpperCase() === m);
      if (!unidades.length) return;   // el municipal aún no reparte entre sus unidades
      const sumas = {};
      rubrosMetas().forEach(rb => {
        sumas[rb.id] = unidades.reduce((s, r) => s + (Number((r.metas || {})[rb.id]) || 0), 0);
      });
      const nuevaMeta = rows.find(r => r.municipio === m && !r.clues).metas;
      const d = metaDescuadreRubros(nuevaMeta, sumas);
      const n = d.sobran.length + d.faltan.length;
      if (n) descuadrados.push(`${FRASCO_DESTINOS.find(x => x.id === m).label} (${n} rubro${n > 1 ? "s" : ""})`);
    });
    if (descuadrados.length) {
      avisoFaltantes = `Guardado, pero las metas por unidad ya no suman la meta municipal en: ${descuadrados.join(", ")}. Avisa al municipal para que las ajuste.`;
    }
  } else {
    // Guardar desglose de las CLUES del municipio (sin hospitales: su meta viene de Jurisdicción)
    const muniUnits = frascoUnidadesMunicipio(selectMuni);
    
    // Validación previa: las unidades no pueden pasarse de la meta municipal en ningún rubro
    // (bloquea) y deberían sumarla exacta (si faltan, guarda pero avisa cuáles rubros).
    const muniMetaRec = metasVista().find(m => !m.clues && m.municipio.toUpperCase() === selectMuni.toUpperCase());
    const sumasUnidades = {};
    rubrosMetas().forEach(rb => {
      let sum = 0;
      muniUnits.forEach(u => {
        const input = document.querySelector(`input[data-rb="${rb.id}"][data-clues="${u.clues}"]`);
        sum += input ? (parseInt(input.value) || 0) : 0;
      });
      sumasUnidades[rb.id] = sum;
    });
    const descuadre = metaDescuadreRubros((muniMetaRec && muniMetaRec.metas) || {}, sumasUnidades);
    if (descuadre.sobran.length) {
      showToast(`Error de validación. Las unidades suman más que la meta municipal en ${metaListaRubros(descuadre.sobran)}.`, false, "bad");
      return;
    }
    avisoFaltantes = descuadre.faltan.length
      ? `Guardado, pero las unidades suman menos que la meta municipal en ${metaListaRubros(descuadre.faltan)}.`
      : "";

    muniUnits.forEach(u => {
      const metasObj = {};
      rubrosMetas().forEach(rb => {
        const input = document.querySelector(`input[data-rb="${rb.id}"][data-clues="${u.clues}"]`);
        metasObj[rb.id] = input ? (parseInt(input.value) || 0) : 0;
      });

      rows.push({
        anio_campana: campana,
        municipio: selectMuni,
        clues: u.clues,
        metas: metasObj,
        modificado_por: USER.usuario
      });
    });
  }

  await AppService.runCapture({
    btnId: "btnSaveInfluenzaMetas",
    title: "Guardando metas",
    msg: `Registrando metas de ${esCovid() ? "COVID-19" : "Influenza"} en la base de datos...`,
    successMsg: "Configuración de metas guardada correctamente",
    eventTitle: "Influenza",
    eventMsg: "Actualización de catálogo de metas anuales",
    action: async () => {
      const res = await AppService.call(esCovid() ? "savecovid_metas" : "saveinfluenza_metas", { rows });
      const perdidaInp = document.getElementById("covidPerdidaInput");
      if (perdidaInp) delete perdidaInp.dataset.sucio;
      await loadInfluenzaAdminData();
      renderMetasConfigurationGrid();
      if (avisoFaltantes) showToast(avisoFaltantes, false, "warn");
      const sinMovimientoVisual = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (typeof confetti === 'function' && !sinMovimientoVisual) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
      }
      return res;
    }
  });
}


// 3. CONTROL DE FRASCOS (MUNICIPAL / ADMIN)

function updateFlaskCalculationMuni() {
  const selectMuni = document.getElementById("adminInfluenzaMuni")?.value;
  if (!selectMuni) return;
  const marcasHero = document.getElementById("covidHeroMarcas");
  if (marcasHero) marcasHero.style.display = esCovid() ? "" : "none";
  if (esCovid()) return covidPintarHero(USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL", selectMuni);

  // ADMIN/JURISDICCIONAL ven la jurisdicción completa (4 municipios + 2 hospitales);
  // MUNICIPAL ve su municipio (los hospitales cuentan aparte, aunque sean unidades de QUERETARO).
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";

  // 1. Dosis aplicadas (acumuladas de todas las capturas del ámbito)
  let totalDosis = 0;
  if (esJuris) {
    FRASCO_DESTINOS.forEach(d => { totalDosis += frascoDosisAplicadas(d.id); });
  } else {
    totalDosis = frascoDosisAplicadas(selectMuni.toUpperCase());
  }

  const frascosAplicados = totalDosis / dosisFrasco();

  // 2. Frascos entregados
  let totalFrascosEntregados = 0;
  if (esJuris) {
    remesasVista().forEach(r => {
      totalFrascosEntregados += FRASCO_DESTINOS.reduce((x, d) => x + Number((r.asignacion || {})[d.id] || 0), 0);
    });
  } else {
    // Lo que Jurisdicción asignó al municipio (existe desde que reparte la entrega, aunque el municipio
    // todavía no lo baje a sus unidades); el detalle por unidad está en «Reparto vs. captura semanal».
    remesasVista().forEach(r => {
      totalFrascosEntregados += Number((r.asignacion || {})[selectMuni.toUpperCase()] || 0);
    });
  }

  const dif = totalFrascosEntregados - frascosAplicados;

  const entregadosEl = document.getElementById("muniFrascosEntregados");
  const reportadosEl = document.getElementById("muniFrascosReportados");
  const diferenciaEl = document.getElementById("muniFrascosDiferencia");
  const warningBox = document.getElementById("muniFrascosWarningBox");

  // Cifras con separador de miles y sin ruido de coma flotante (igual que el resto del panel)
  const fF = (n) => frascoFmt(Math.round(n * 100) / 100);
  if (entregadosEl) entregadosEl.textContent = fF(totalFrascosEntregados);
  if (reportadosEl) reportadosEl.textContent = `${fF(frascosAplicados)} frascos (${fF(totalDosis)} dosis)`;
  if (diferenciaEl) diferenciaEl.textContent = `${fF(dif)} frascos`;

  // Concentrado (nivel 1): el mismo dato en frascos y en dosis, y cuánto de lo entregado ya se aplicó
  const dpf = dosisFrasco();
  const ponTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  ponTxt("frsHeroAmbito", esJuris ? "Jurisdicción Sanitaria" : (typeof infMuniEtiqueta === "function" ? infMuniEtiqueta(String(selectMuni).toUpperCase()) : selectMuni));
  ponTxt("frsEntregadosDosis", frascoFmt(totalFrascosEntregados * dpf));
  ponTxt("frsAplicadasDosis", frascoFmt(totalDosis));
  ponTxt("frsResguardoDosis", frascoFmt(dif * dpf));
  const aprovHero = totalFrascosEntregados > 0 ? totalDosis * 100 / (totalFrascosEntregados * dpf) : null;
  ponTxt("frsAprovPct", aprovHero == null ? "—" : aprovHero.toFixed(1) + "%");
  const barraAp = document.getElementById("frsBarraAp");
  if (barraAp) barraAp.style.width = (aprovHero == null ? 0 : Math.min(100, aprovHero)) + "%";
  const barraBox = document.getElementById("frsBarra");
  if (barraBox) {
    barraBox.setAttribute("aria-label", aprovHero == null ? "Sin frascos entregados"
      : `${aprovHero.toFixed(1)}% de las dosis entregadas ya se aplicaron`);
    barraBox.dataset.estado = aprovHero == null ? "vacio" : (aprovHero > 100 ? "excede" : "ok");
  }

  if (warningBox) {
    if (totalFrascosEntregados > 0) {
      warningBox.className = "mb-4 p-4 rounded-xl border-2 block text-xs font-semibold ";
      if (dif < 0) {
        warningBox.classList.add("bg-rose-50", "border-rose-200", "text-rose-950");
        warningBox.innerHTML = `⚠️ <b>Inconsistencia:</b> Se han reportado más dosis aplicadas ${esJuris ? "en la Jurisdicción" : "en el municipio"} (${fF(totalDosis)} dosis = ${fF(frascosAplicados)} frascos) que el total de frascos entregados (${fF(totalFrascosEntregados)} frascos).`;
      } else if (dif > 0 && dif >= (totalFrascosEntregados * 0.5)) {
        warningBox.classList.add("bg-amber-50", "border-amber-200", "text-amber-950");
        warningBox.innerHTML = `⚠️ <b>Observación:</b> Se han entregado ${fF(totalFrascosEntregados)} frascos, pero las unidades solo han reportado aplicar ${fF(totalDosis)} dosis (${fF(frascosAplicados)} frascos). Hay un resguardo del ${Math.round((dif/totalFrascosEntregados)*100)}% sin aplicar ${esJuris ? "en la Jurisdicción" : "en el municipio"}.`;
      } else {
        warningBox.classList.add("bg-emerald-50", "border-emerald-200", "text-emerald-950");
        warningBox.innerHTML = `✅ <b>Balance Logístico:</b> Balance correcto. Frascos en resguardo estimado ${esJuris ? "de la Jurisdicción" : "municipal"}: ${fF(dif)} frascos (${fF(dif * dpf)} dosis).`;
      }
    } else {
      warningBox.className = "hidden";
    }
  }
}

// ─── Aprovechamiento de COVID-19: lo entregado (frascos de cada marca) contra lo aplicado en las capturas ──────
// Todo en dosis de 0.5 mL: Moderna 5 por frasco, Pfizer 6; las dosis pediátricas (0.25 mL) cuentan la mitad.
// covid_capturas.valores = { MODERNA:{c1..c6}, PFIZER:{...} }. Devuelve una forma parecida a frascoBalance().
function covidAplicadasEq(pred) {
  const r = { M: 0, P: 0, ultima: "" };
  (_covidCapturasAll || []).forEach(c => {
    if (!pred(c)) return;
    CovidFrascos.RUBROS.forEach(rb => {
      const w = metaPesoRubro(rb.id);
      r.M += Number(((c.valores || {}).MODERNA || {})[rb.id] || 0) * w;
      r.P += Number(((c.valores || {}).PFIZER || {})[rb.id] || 0) * w;
    });
    if (c.fecha && c.fecha > r.ultima) r.ultima = c.fecha;
  });
  return r;
}

/** Dosis de 0.5 mL desechadas según el Movimiento, por marca, de las unidades que cumplan «pred». */
function covidDesechadasEq(pred, lista = _covidDesechadasAll) {
  const r = { M: 0, P: 0 };
  (lista || []).forEach(d => { if (pred(d)) r[d.marca === "PFIZER" ? "P" : "M"] += Number(d.dosis) || 0; });
  return r;
}

function covidBalanceDe(fM, fP, ap, des = { M: 0, P: 0 }) {
  const dM = CovidFrascos.dosisPorFrasco("MODERNA"), dP = CovidFrascos.dosisPorFrasco("PFIZER");
  const entM = fM * dM, entP = fP * dP;
  const recibidos = fM + fP, dosisRecibidas = entM + entP, aplicadas = Math.round(ap.M + ap.P);
  const existencia = Math.round(dosisRecibidas - ap.M - ap.P - des.M - des.P);
  const exceso = Math.round(Math.max(0, ap.M - entM) + Math.max(0, ap.P - entP));
  let estado = "ok";
  if (exceso > 0) estado = "excede";
  else if (!recibidos && !aplicadas) estado = "vacio";
  else if (recibidos && existencia <= 0) estado = "agotado";
  const marca = (fr, ent, a, x, d) => ({ fr, ent, ap: a, des: x, existencia: ent - a - x, res: (ent - a - x) / d, aprov: ent > 0 ? a * 100 / ent : null });
  return { recibidos, fM, fP, dosisRecibidas, aplicadas, existencia, exceso, ultima: ap.ultima, estado,
    m: marca(fM, entM, ap.M, des.M, dM), p: marca(fP, entP, ap.P, des.P, dP), desechadas: des.M + des.P,
    resguardoFrascos: (entM - ap.M - des.M) / dM + (entP - ap.P - des.P) / dP,
    aprov: dosisRecibidas > 0 ? (ap.M + ap.P) * 100 / dosisRecibidas : null };
}

// Un destino (municipio u hospital): lo que Jurisdicción le asignó en las entregas contra lo que sus unidades aplicaron.
function covidBalanceDestino(destId) {
  const asig = (marca) => _covidRemesasAll.filter(r => r.marca === marca).reduce((s, r) => s + Number((r.asignacion || {})[destId] || 0), 0);
  const enDestino = (clues) => {
    const u = (_allUnidades || []).find(x => x.clues === clues);
    return !!u && frascoDestinoDeClues(u.clues, u.municipio) === destId;
  };
  return covidBalanceDe(asig("MODERNA"), asig("PFIZER"), covidAplicadasEq(c => frascoDestinoDeClues(c.clues, c.municipio) === destId),
    covidDesechadasEq(d => enDestino(d.clues)));
}

// Una unidad: lo que se le repartió (covid_distribucion) contra lo que ella capturó.
function covidBalanceUnidad(clues) {
  const fr = (marca) => _covidFrascosAll.filter(d => d.marca === marca && d.clues === clues).reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
  return covidBalanceDe(fr("MODERNA"), fr("PFIZER"), covidAplicadasEq(c => c.clues === clues), covidDesechadasEq(d => d.clues === clues));
}

// Cabecera propia de COVID en las tablas del Resumen (se guarda la de Influenza para restaurarla al cambiar de vacuna).
function covidAlternarCabecera(thead, html) {
  if (!thead) return;
  if (thead.dataset.inf === undefined) thead.dataset.inf = thead.innerHTML;
  thead.innerHTML = html == null ? thead.dataset.inf : html;
}
const frascoHasta1 = (n) => (Number(n) || 0).toLocaleString("es-MX", { maximumFractionDigits: 1 });
const covPct = (n) => n == null ? "—" : n.toFixed(1) + "%";
// Cinco columnas por marca: frascos entregados, dosis aplicadas, desechadas (del Movimiento) y el resguardo (frascos y dosis).
function covidGrupoCab(cls) {
  return `<th class="c ${cls}" scope="col">Entregados<small>frascos</small></th><th class="c ${cls}" scope="col">Aplicadas<small>dosis</small></th><th class="c ${cls}" scope="col">Desechadas<small>dosis</small></th><th class="c ${cls}" scope="col">Resguardo<small>frascos</small></th><th class="c ${cls}" scope="col">Resguardo<small>dosis</small></th>`;
}
function covidCeldasMarca(x, cls) {
  const neg = x.existencia < 0 ? " frs-neg" : "";
  return `<td class="c ${cls}">${frascoFmt(x.fr)}</td><td class="c ${cls}"><b>${frascoFmt(Math.round(x.ap))}</b></td><td class="c ${cls}">${frascoHasta1(x.des)}</td>` +
    `<td class="c ${cls}${neg}"><b>${frascoFmt1(x.res)}</b></td><td class="c ${cls}${neg}">${frascoFmt(Math.round(x.existencia))}</td>`;
}
function covidAprovCelda(b, conBarra) {
  const n = b.aprov;
  const sub = `<span class="frs-sub">Moderna ${covPct(b.m.aprov)} · Pfizer ${covPct(b.p.aprov)}</span>`;
  if (!conBarra) return `<td class="c"><b>${covPct(n)}</b><br>${sub}</td>`;
  return `<td><div class="frs-aprov"><span class="frs-aprov__n">${n == null ? "—" : n.toFixed(1) + "%"}</span><span class="frs-aprov__bar${n > 100 ? " frs-aprov__bar--excede" : ""}"><i style="width:${Math.min(100, n || 0)}%"></i></span></div>${sub}</td>`;
}
// Suma de balances (para los totales): vuelve a armar el objeto con la misma forma.
function covidSumaBalances(lista) {
  const dM = CovidFrascos.dosisPorFrasco("MODERNA"), dP = CovidFrascos.dosisPorFrasco("PFIZER");
  const z = () => ({ fr: 0, ent: 0, ap: 0, des: 0 });
  const M = z(), P = z();
  lista.forEach(b => { M.fr += b.m.fr; M.ent += b.m.ent; M.ap += b.m.ap; M.des += b.m.des; P.fr += b.p.fr; P.ent += b.p.ent; P.ap += b.p.ap; P.des += b.p.des; });
  const fin = (x, d) => ({ ...x, existencia: x.ent - x.ap - x.des, res: (x.ent - x.ap - x.des) / d, aprov: x.ent > 0 ? x.ap * 100 / x.ent : null });
  const m = fin(M, dM), p = fin(P, dP);
  const ent = m.ent + p.ent, ap = m.ap + p.ap;
  return { m, p, aprov: ent > 0 ? ap * 100 / ent : null };
}

function covidTheadDestinos() {
  return `<tr><th rowspan="2" scope="col">Destino</th>
    <th colspan="5" scope="colgroup" class="c frs-gm">Moderna · 5 dosis por frasco</th>
    <th colspan="5" scope="colgroup" class="c frs-gp">Pfizer · 6 dosis por frasco</th>
    <th rowspan="2" scope="col" class="frs-th-aprov">Aprovechamiento (dosis aplicadas / entregadas)</th></tr>
    <tr>${covidGrupoCab("frs-gm")}${covidGrupoCab("frs-gp")}</tr>`;
}
function covidTheadUnidades() {
  return `<tr><th rowspan="2" scope="col">Unidad / CLUES</th>
    <th colspan="5" scope="colgroup" class="c frs-gm">Moderna · 5 dosis por frasco</th>
    <th colspan="5" scope="colgroup" class="c frs-gp">Pfizer · 6 dosis por frasco</th>
    <th rowspan="2" scope="col" class="c">Aprovechamiento</th>
    <th rowspan="2" scope="col" class="c">Última captura</th>
    <th rowspan="2" scope="col" class="c">Estado</th></tr>
    <tr>${covidGrupoCab("frs-gm")}${covidGrupoCab("frs-gp")}</tr>`;
}

// Nivel 2 (Jurisdicción): una fila por municipio/hospital con cada marca por separado. Devuelve las filas del CSV.
function covidRenderDestinos(tbody, tfoot) {
  const csv = [["Destino",
    "Moderna frascos entregados", "Moderna dosis aplicadas", "Moderna dosis desechadas", "Moderna resguardo (frascos)", "Moderna resguardo (dosis)", "Moderna aprovechamiento %",
    "Pfizer frascos entregados", "Pfizer dosis aplicadas", "Pfizer dosis desechadas", "Pfizer resguardo (frascos)", "Pfizer resguardo (dosis)", "Pfizer aprovechamiento %",
    "Aprovechamiento total %"]];
  const fila = (nombre, b) => [nombre,
    b.m.fr, Math.round(b.m.ap), b.m.des, b.m.res.toFixed(1), Math.round(b.m.existencia), covPct(b.m.aprov),
    b.p.fr, Math.round(b.p.ap), b.p.des, b.p.res.toFixed(1), Math.round(b.p.existencia), covPct(b.p.aprov), covPct(b.aprov)];
  const todos = [];
  FRASCO_DESTINOS.forEach(d => {
    const b = covidBalanceDestino(d.id);
    todos.push(b);
    const tr = document.createElement("tr");
    tr.className = "frs-lvl-row";
    tr.innerHTML = `<th scope="row" class="frs-lvl-dest">${d.label}${d.hospital ? " <small>hospital</small>" : ""}</th>${covidCeldasMarca(b.m, "frs-cm")}${covidCeldasMarca(b.p, "frs-cp")}${covidAprovCelda(b, true)}`;
    tbody.appendChild(tr);
    csv.push(fila(d.label, b));
  });
  const T = covidSumaBalances(todos);
  if (tfoot) tfoot.innerHTML = `<tr class="frs-lvl-total"><th scope="row" class="frs-lvl-dest">Total Jurisdicción</th>${covidCeldasMarca(T.m, "frs-cm")}${covidCeldasMarca(T.p, "frs-cp")}${covidAprovCelda(T, true)}</tr>`;
  csv.push(fila("TOTAL JURISDICCIÓN", T));
  return csv;
}

// Nivel 3: una fila por unidad con cada marca por separado.
function covidRenderUnidades(esJuris, filas) {
  const tbody = document.getElementById("frascosBalanceTbody");
  tbody.innerHTML = filas.length ? filas.map(({ u, destino, b }) => {
    const dest = FRASCO_DESTINOS.find(d => d.id === destino);
    return `<tr class="frs-row" data-estado="${b.estado}">
      <td><b>${covidEsc(u.unidad)}</b><br><span class="frs-sub">${covidEsc(u.clues)}${esJuris ? " · " + covidEsc(dest ? dest.label : destino) : ""}</span></td>
      ${covidCeldasMarca(b.m, "frs-cm")}${covidCeldasMarca(b.p, "frs-cp")}${covidAprovCelda(b, false)}
      <td class="c frs-muted">${frascoFechaCorta(b.ultima)}</td>
      <td class="c">${frascoEstadoBalanceHtml(b)}</td></tr>`;
  }).join("") : `<tr><td colspan="14" class="frs-muted" style="padding:18px;text-align:center">Todavía no hay frascos repartidos ni capturas semanales.</td></tr>`;
  const T = covidSumaBalances(filas.map(f => f.b));
  const pie = document.getElementById("frascosBalanceTfoot");
  if (pie) pie.innerHTML = `<tr class="frs-total" data-estado="${filas.some(f => f.b.estado === "excede") ? "excede" : "ok"}"><td>TOTAL</td>${covidCeldasMarca(T.m, "frs-cm")}${covidCeldasMarca(T.p, "frs-cp")}${covidAprovCelda(T, false)}<td></td><td></td></tr>`;
}

// Resumen por marca bajo el concentrado (nivel 1).
function covidPintarMarcasHero(bs) {
  const box = document.getElementById("covidHeroMarcas");
  if (!box) return;
  const T = covidSumaBalances(bs);
  const tarjeta = (nombre, dosisFrasco, x, cls) => {
    const neg = x.existencia < 0 ? " frs-neg" : "";
    return `<div class="frs-marca ${cls}"><h5>${nombre} <small>${dosisFrasco} dosis por frasco</small></h5>
      <dl><div><dt>Entregados</dt><dd>${frascoFmt(x.fr)} frascos<small>${frascoFmt(x.ent)} dosis</small></dd></div>
      <div><dt>Aplicadas</dt><dd>${frascoHasta1(x.ap)} dosis<small>${frascoFmt1(x.ap / dosisFrasco)} frascos</small></dd></div>
      <div><dt>Desechadas</dt><dd>${frascoHasta1(x.des)} dosis<small>según el Movimiento</small></dd></div>
      <div><dt>En resguardo</dt><dd class="${neg.trim()}">${frascoFmt1(x.res)} frascos<small>${frascoFmt(Math.round(x.existencia))} dosis</small></dd></div>
      <div><dt>Aprovechamiento</dt><dd>${covPct(x.aprov)}<small>aplicadas / entregadas</small></dd></div></dl></div>`;
  };
  box.innerHTML = tarjeta("Moderna", CovidFrascos.dosisPorFrasco("MODERNA"), T.m, "frs-marca--m") + tarjeta("Pfizer", CovidFrascos.dosisPorFrasco("PFIZER"), T.p, "frs-marca--p");
}

// Concentrado (nivel 1) de COVID-19: mismos elementos que Influenza.
function covidPintarHero(esJuris, selectMuni) {
  const ids = esJuris ? FRASCO_DESTINOS.map(d => d.id) : [String(selectMuni).toUpperCase()];
  const bs = ids.map(covidBalanceDestino);
  const S = bs.reduce((a, b) => ({ fr: a.fr + b.recibidos, ent: a.ent + b.dosisRecibidas, ap: a.ap + b.aplicadas, res: a.res + b.resguardoFrascos, exc: a.exc + b.exceso }), { fr: 0, ent: 0, ap: 0, res: 0, exc: 0 });
  const ponTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  ponTxt("frsHeroAmbito", esJuris ? "Jurisdicción Sanitaria" : (typeof infMuniEtiqueta === "function" ? infMuniEtiqueta(String(selectMuni).toUpperCase()) : selectMuni));
  ponTxt("muniFrascosEntregados", frascoFmt(S.fr));
  ponTxt("frsEntregadosDosis", frascoFmt(S.ent));
  // Sin redondear (una pediátrica vale media dosis) y frascos marca por marca, igual que el Concentrado de Avances
  const aplM = bs.reduce((s, b) => s + b.m.ap, 0), aplP = bs.reduce((s, b) => s + b.p.ap, 0);
  const aplDosis = aplM + aplP;
  const aplFr = aplM / CovidFrascos.dosisPorFrasco("MODERNA") + aplP / CovidFrascos.dosisPorFrasco("PFIZER");
  ponTxt("frsAplicadasDosis", frascoHasta1(aplDosis));
  ponTxt("muniFrascosReportados", `${frascoFmt1(aplFr)} frascos (${frascoHasta1(aplDosis)} dosis)`);
  ponTxt("muniFrascosDiferencia", `${frascoFmt1(S.res)} frascos`);
  const desDosis = bs.reduce((s, b) => s + b.desechadas, 0);
  const quedanDosis = S.ent - aplDosis - desDosis;
  ponTxt("frsResguardoDosis", frascoHasta1(quedanDosis));
  const aprov = S.ent > 0 ? S.ap * 100 / S.ent : null;
  ponTxt("frsAprovPct", aprov == null ? "—" : aprov.toFixed(1) + "%");
  const barraAp = document.getElementById("frsBarraAp");
  if (barraAp) barraAp.style.width = (aprov == null ? 0 : Math.min(100, aprov)) + "%";
  const barraBox = document.getElementById("frsBarra");
  if (barraBox) {
    barraBox.setAttribute("aria-label", aprov == null ? "Sin frascos entregados" : `${aprov.toFixed(1)}% de las dosis entregadas ya se aplicaron`);
    barraBox.dataset.estado = aprov == null ? "vacio" : (S.exc > 0 ? "excede" : "ok");
  }
  covidPintarMarcasHero(bs);
  const warningBox = document.getElementById("muniFrascosWarningBox");
  if (warningBox) {
    if (S.fr > 0) {
      warningBox.className = "mb-4 p-4 rounded-xl border-2 block text-xs font-semibold ";
      if (S.exc > 0) {
        warningBox.classList.add("bg-rose-50", "border-rose-200", "text-rose-950");
        warningBox.innerHTML = `⚠️ <b>Inconsistencia:</b> hay unidades que reportan ${frascoFmt(S.exc)} dosis aplicadas de más de una marca respecto a lo que se les entregó de ella.`;
      } else if (S.ent > 0 && S.ap < S.ent * 0.5) {
        warningBox.classList.add("bg-amber-50", "border-amber-200", "text-amber-950");
        warningBox.innerHTML = `⚠️ <b>Observación:</b> se han entregado ${frascoFmt(S.fr)} frascos (${frascoFmt(S.ent)} dosis) y solo se reportan ${frascoFmt(S.ap)} dosis aplicadas: hay un resguardo del ${Math.round(quedanDosis * 100 / S.ent)}% sin aplicar.`;
      } else {
        warningBox.classList.add("bg-emerald-50", "border-emerald-200", "text-emerald-950");
        warningBox.innerHTML = `✅ <b>Balance logístico:</b> balance correcto. Frascos en resguardo estimado: ${frascoFmt1(S.res)} (${frascoHasta1(quedanDosis)} dosis), ya descontadas ${frascoHasta1(desDosis)} desechadas.`;
      }
    } else warningBox.className = "hidden";
  }
}

// Un frasco de influenza rinde 10 dosis.
const DOSIS_POR_FRASCO = 10;

// Destinos del reparto jurisdiccional. Querétaro va primero: a igualdad de
// residuo es quien se queda con el frasco sobrante (ver influenza_reparto.js).
// Los hospitales son unidades de QUERETARO en el catálogo, pero aquí son
// destinos aparte con su propia meta y su propio renglón.
const FRASCO_DESTINOS = [
  { id: "QUERETARO", label: "Querétaro" },
  { id: "CORREGIDORA", label: "Corregidora" },
  { id: "MARQUES", label: "El Marqués" },
  { id: "HUIMILPAN", label: "Huimilpan" },
  { id: "HENM", label: "HENM", clues: "QTSSA001740", hospital: true },
  { id: "NHG", label: "NHGQ", clues: "QTSSA002901", hospital: true }
];
const FRASCO_CLUES_HOSPITAL = new Set(FRASCO_DESTINOS.filter(d => d.hospital).map(d => d.clues));

let _adminRemesasArray = [];
// fijos: frascos que NO se recalculan (editados a mano, o cargados de una entrega guardada).
// editados: los que el usuario tocó de verdad (se guardan como "manual").
// tocados: los renglones que el usuario escribió en esta sesión (se marcan en rojo/ámbar si el total no cuadra).
let _remesaState = { numero: null, fijos: {}, editados: new Set(), tocados: new Set() };
let _muniRepartoState = { numero: null, fijos: {}, editados: new Set(), tocados: new Set() };

function frascoSumaMetas(metas) {
  if (esCovid()) return CovidFrascos.metaMarcaConPerdida(metas, _marcaCovid, covidFactor());
  return Object.values(metas || {}).reduce((a, v) => a + (Number(v) || 0), 0);
}

function frascoMetaDestino(id) {
  const rec = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === id);
  return rec ? frascoSumaMetas(rec.metas) : 0;
}

function frascoMetaUnidad(clues) {
  const rec = metasVista().find(m => m.clues === clues);
  return rec ? frascoSumaMetas(rec.metas) : 0;
}

// Tope duro del reparto: lo recibido en TODAS las entregas de la campaña no puede rebasar la meta en frascos
// (meta en dosis / 10, hacia arriba porque el último frasco puede quedar abierto). El servidor lo impone igual
// (influenza_remesas_tope_meta.sql); aquí solo se anticipa para mostrarlo y bloquear antes de guardar.
function frascoTopeMeta(metaDosis) {
  return Math.ceil((Number(metaDosis) || 0) / dosisFrasco());
}

function frascoRecibidoOtrasDestino(id, numero) {
  return remesasVista()
    .filter(r => r.numero_entrega !== numero)
    .reduce((s, r) => s + Number((r.asignacion || {})[id] || 0), 0);
}

function frascoRecibidoOtrasUnidad(clues, numero) {
  return frascosVista()
    .filter(d => d.clues === clues && d.numero_entrega !== numero)
    .reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
}

// Agrega `tope` (lo que aún le cabe al renglón en esta entrega) y `otras` (lo ya recibido). Sin ninguna meta
// capturada no hay tope: ese caso ya lo bloquea el aviso «sin meta».
// nivel: "destino" (remesa de Jurisdicción) o "unidad" (reparto municipal); en COVID el tope también descuenta
// lo entregado de la OTRA marca (todo cuenta contra la misma meta en dosis de 0.5 mL).
function frascoConTope(items, otrasFn, nivel) {
  const hayMetas = items.some(i => i.meta > 0);
  return items.map(i => {
    const otras = otrasFn(i.id);
    if (!esCovid()) {
      return { ...i, otras, metaFrascos: frascoTopeMeta(i.meta), tope: hayMetas ? Math.max(0, frascoTopeMeta(i.meta) - otras) : undefined };
    }
    const rec = metasVista().find(m => nivel === "unidad"
      ? m.clues === i.id
      : !m.clues && String(m.municipio).toUpperCase() === i.id);
    const metas = (rec && rec.metas) || {};
    const otraMarca = nivel === "unidad"
      ? _covidFrascosAll.filter(d => d.marca !== _marcaCovid && d.clues === i.id)
          .reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0)
      : _covidRemesasAll.filter(r => r.marca !== _marcaCovid)
          .reduce((s, r) => s + Number((r.asignacion || {})[i.id] || 0), 0);
    const sinNinosMeta = CovidFrascos.sinNinos(metas, covidFactor()).sinNinos;
    // La meta es solo referencia (restantes): la federación entrega como quiere. Único tope duro: sin niños no hay Moderna.
    const restantes = CovidFrascos.frascosRestantes({
      total: CovidFrascos.metaMarcaConPerdida(metas, "MODERNA", covidFactor()),
      adulto: CovidFrascos.metaMarcaConPerdida(metas, "PFIZER", covidFactor()),
      marca: _marcaCovid, propiasOtras: otras, otraMarca
    });
    const tope = CovidFrascos.topeFrascos({ marca: _marcaCovid, sinNinos: sinNinosMeta });
    const sinNinos = sinNinosMeta && _marcaCovid === "MODERNA";
    return { ...i, otras, otraMarca, sinNinos, metaFrascos: frascoTopeMeta(i.meta), tope, restantes: hayMetas ? restantes : undefined };
  });
}

// Cifra que se muestra y suma en «Faltan por recibir»: el tope duro, o en COVID (sin tope) lo que falta para la meta.
function frascoCifraRef(it) {
  return it.tope !== undefined && it.tope !== null ? it.tope : it.restantes;
}

function frascoTextoExceso(excesos, etiquetaFn, items) {
  const por = {};
  items.forEach(i => { por[i.id] = i; });
  const lista = excesos.map(e => {
    const it = por[e.id] || {};
    const ya = esCovid() && it.otraMarca ? `, ya recibió ${frascoFmt(it.otras || 0)} de esta marca y ${frascoFmt(it.otraMarca)} de la otra` : `, ya recibió ${frascoFmt(it.otras || 0)}`;
    if (it.sinNinos) return `${etiquetaFn(e.id)}: no tiene meta de niños, no recibe Moderna (su meta se cubre al 100 % con Pfizer)`;
    return `${etiquetaFn(e.id)}: ${frascoFmt(e.valor)} frascos y solo le caben ${frascoFmt(e.tope)} (meta ${frascoFmt(it.metaFrascos != null ? it.metaFrascos : frascoTopeMeta(it.meta))}${ya})`;
  });
  return lista.join("; ");
}

// Unidades que reparten frascos dentro de un municipio (sin los hospitales, que son destino propio).
function frascoUnidadesMunicipio(muni) {
  return _allUnidades.filter(u =>
    String(u.municipio).toUpperCase() === String(muni).toUpperCase() && !FRASCO_CLUES_HOSPITAL.has(u.clues))
    .sort((a, b) => String(a.clues).localeCompare(String(b.clues), "es", { numeric: true }));   // siempre por CLUES
}

// Municipal que atiende más de un municipio (p. ej. Corregidora y Huimilpan): selector propio en Control de
// frascos, igual que en Distribución de Metas; comparte valor con el selector general de la pestaña Avances.
function frascoSincronizarSelectorMuni() {
  const general = document.getElementById("adminInfluenzaMuni");
  const sel = document.getElementById("frascoMuniSelect");
  const col = document.getElementById("frascoMuniCol");
  if (!general || !sel || !col) return;
  const mostrar = USER.rol === "MUNICIPAL" && general.options.length > 1;
  col.style.display = mostrar ? "" : "none";
  if (!mostrar) return;
  sel.innerHTML = general.innerHTML.replace(/<option value="__[^"]*"[^>]*>[^<]*<\/option>/g, "");   // sin «Todos» ni hospitales (solo de Avances)
  sel.value = general.value;
  sel.onchange = () => {
    general.value = sel.value;
    general.dispatchEvent(new Event("change"));
    renderFrascosDistribution();
  };
}

function frascoEntero(v) {
  return parseInt(String(v == null ? "" : v).replace(/[^\d]/g, ""), 10) || 0;
}

function frascoOrdinal(n) {
  return `${n}ª entrega`;
}

function frascoFmt(n) {
  return Number(n || 0).toLocaleString("es-MX");
}

function frascoPintarResumen(el, tono, html) {
  if (!el) return;
  el.className = `frs-box frs-box--${tono}`;
  el.innerHTML = html;
}

// "% real": qué parte de los frascos recibidos se asignó de verdad a este renglón.
// Junto al % de la meta permite ver de un vistazo cuánto se desvió una edición manual
// (se marca en ámbar cuando la diferencia pasa de medio punto porcentual).
function frascoPintarPctReal(el, frascos, total, metaPct) {
  if (!el) return;
  if (!total) { el.className = "c frs-real frs-muted"; el.textContent = "—"; return; }
  const real = frascos * 100 / total;
  const dif = metaPct == null ? 0 : real - metaPct;
  const desv = Math.abs(dif) > 0.5;
  el.className = "c frs-real" + (desv ? " frs-real--desv" : "");
  el.innerHTML = `${real.toFixed(2)}%` + (desv ? `<small title="Diferencia contra el % de la meta">${dif > 0 ? "+" : ""}${dif.toFixed(2)} pts</small>` : "");
}

const FRASCO_MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
function frascoMmmAa(fechaIso) {
  const m = /^(\d{4})-(\d{2})/.exec(String(fechaIso || ""));
  return m ? `${FRASCO_MESES[Number(m[2]) - 1]}-${m[1].slice(2)}` : "";
}

// Lotes de una unidad en una entrega, tal como están en Requisiciones.
function frascoLotesDe(numero, clues) {
  return lotesVista().filter(l => Number(l.numero_entrega) === Number(numero) && l.clues === clues);
}

// Lote y nombres los escriben las personas: se pintan como texto.
function frascoTexto(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Celda de lote (solo lectura): "Pendiente" si aún no llega, o lote(s) con caducidad.
function frascoLoteHtml(numero, clues) {
  const lotes = frascoLotesDe(numero, clues);
  if (!lotes.length) return '<span class="frs-muted" title="Aún no está en Requisiciones">—</span>';
  return lotes.map(l => l.lote === "POR DEFINIR"
    ? '<span class="frs-lote frs-lote--pend" title="El lote se asigna en Requisiciones cuando llegue la entrega">Pendiente</span>'
    : `<span class="frs-lote" title="${frascoTexto(l.cantidad)} frascos">${frascoTexto(l.lote)}${l.caducidad ? ` <small>${frascoMmmAa(l.caducidad)}</small>` : ""}</span>`).join(" ");
}

// Resumen para la barra de la entrega: cuántos frascos ya tienen lote real.
function frascoEstadoLotes(numero, units) {
  const claves = new Set(units.map(u => u.clues));
  const filas = lotesVista().filter(l => Number(l.numero_entrega) === Number(numero) && claves.has(l.clues));
  if (!filas.length) return { tono: "info", html: '<span class="material-symbols-rounded">inventory_2</span> Los lotes se asignan en <b>Requisiciones</b> cuando llegue la entrega.' };
  const total = filas.reduce((s, l) => s + Number(l.cantidad || 0), 0);
  const conLote = filas.filter(l => l.lote !== "POR DEFINIR").reduce((s, l) => s + Number(l.cantidad || 0), 0);
  if (conLote >= total) return { tono: "good", html: `<span class="material-symbols-rounded">check_circle</span> Lotes asignados en Requisiciones (${frascoFmt(conLote)} frascos).` };
  return { tono: "warn", html: `<span class="material-symbols-rounded">pending</span> ${frascoFmt(conLote)} de ${frascoFmt(total)} frascos ya tienen lote en Requisiciones.` };
}

// Marca de un renglón editado a mano: dice cuánto le tocaría por meta, para que una edición
// vieja (se conserva al guardar) no pase como un error del cálculo.
function frascoMarcaEditado(editado, proporcional) {
  return editado ? `editado · por meta: ${frascoFmt(proporcional)}` : "";
}

function frascoResumenReparto(el, total, res, tieneMeta) {
  if (!total) {
    frascoPintarResumen(el, "info", "Captura el total de frascos recibidos para calcular el reparto.");
  } else if (res.porAsignar < 0) {
    frascoPintarResumen(el, "bad", `⚠️ <b>${frascoFmt(res.asignado)} frascos repartidos de ${frascoFmt(total)}</b>: te pasaste por <b>${frascoFmt(-res.porAsignar)}</b>. Baja lo que cambiaste (marcado en rojo) o usa «Cuadrar con las demás».`);
  } else if (res.porAsignar > 0) {
    frascoPintarResumen(el, "warn", `<b>${frascoFmt(res.asignado)} frascos repartidos de ${frascoFmt(total)}</b>: faltan <b>${frascoFmt(res.porAsignar)}</b> por repartir${tieneMeta ? ". Sube alguna cantidad o usa «Cuadrar con las demás»" : " (ninguna unidad tiene meta capturada)"}.`);
  } else {
    frascoPintarResumen(el, "good", `✅ Reparto completo: ${frascoFmt(res.asignado)} de ${frascoFmt(total)} frascos (${frascoFmt(res.asignado * dosisFrasco())} dosis).`);
  }
}

// Guardar un reparto exige que sume EXACTO lo asignado: si se pasa o falta no se guarda, se dice cuánto
// y se sacude el recuadro correspondiente para que no pase desapercibido.
function frascoBloquearGuardado(porAsignar, sinMeta, ids) {
  const regla = "El reparto debe sumar exactamente los frascos asignados.";
  const msg = sinMeta
    ? "No se puede guardar: ninguna unidad tiene meta capturada, así que no hay con qué repartir los frascos."
    : porAsignar < 0
      ? `No se puede guardar: te pasaste por ${frascoFmt(-porAsignar)} frascos. ${regla}`
      : `No se puede guardar: faltan ${frascoFmt(porAsignar)} frascos por repartir. ${regla}`;
  showToast(msg, false, "bad");
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("frs-shake");
    void el.offsetWidth;
    el.classList.add("frs-shake");
  });
  return msg;
}

// Pinta el bloqueo por tope de meta sobre lo ya pintado: renglones que rebasan en rojo (con su motivo) y el
// resumen. Devuelve los excesos (vacío si todo cabe) para que el guardado se bloquee con la misma lista.
function frascoAplicarTope(items, res, total, resumenEl, prefInput, prefMark, etiquetaFn) {
  const excesos = InfluenzaReparto.excedenTope(items, res.frascos);
  const ids = new Set(excesos.map(e => e.id));
  items.forEach(it => {
    const inp = document.getElementById(`${prefInput}${it.id}`);
    if (inp && ids.has(it.id)) inp.classList.add("frs-num--excede");
    const mk = document.getElementById(`${prefMark}${it.id}`);
    if (mk && ids.has(it.id) && it.sinNinos) mk.textContent = "sin meta de niños: no recibe Moderna, usa Pfizer";
    else if (mk && ids.has(it.id)) mk.textContent = `rebasa su meta: tope ${frascoFmt(it.tope)} (ya recibió ${frascoFmt(it.otras || 0)} en otras entregas)`;
  });
  if (excesos.length) {
    frascoPintarResumen(resumenEl, "bad",
      `⛔ <b>Rebasa la meta de frascos de la campaña</b> y no se puede guardar. ${frascoTextoExceso(excesos, etiquetaFn, items)}. Baja esas cantidades.`);
  } else if (total > 0 && res.porAsignar > 0 && items.length && items.every(i => i.tope !== undefined)) {
    const cabe = items.reduce((s, i) => s + i.tope, 0);
    if (total > cabe) {
      frascoPintarResumen(resumenEl, "bad",
        `⛔ <b>Estos ${frascoFmt(total)} frascos ya no caben en la meta de la campaña</b>: solo hay lugar para ${frascoFmt(cabe)}. No se puede guardar; revisa el total capturado.`);
    }
  }
  return excesos;
}

// Marca en rojo (se pasa) o ámbar (falta) SOLO los renglones que el usuario tocó; no mueve ningún otro.
function frascoMarcarInputs(ids, prefijo, res, total, tocados) {
  const exceso = res.porAsignar < 0;
  const falta = res.porAsignar > 0 && total > 0;
  ids.forEach(id => {
    const inp = document.getElementById(`${prefijo}${id}`);
    if (!inp) return;
    inp.classList.toggle("frs-num--excede", exceso && tocados.has(id));
    inp.classList.toggle("frs-num--falta", falta && tocados.has(id));
  });
}

// «Cuadrar con las demás»: acción explícita que reparte lo que falta (o quita lo que sobra) entre los renglones
// que NO se tocaron, proporcional a su meta. Los que se tocaron no se mueven.
function frascoCuadrar(total, items, state) {
  const tocados = {};
  items.forEach(it => { if (state.tocados.has(it.id) && it.id in state.fijos) tocados[it.id] = state.fijos[it.id]; });
  const r = InfluenzaReparto.cuadrarResto(total, items, tocados);
  if (!r.ok) {
    const motivos = {
      "no-hay-libres": "No hay otros renglones que ajustar: todos los tocaste.",
      "tocados-se-pasan": `Lo que cambiaste ya suma ${frascoFmt(r.sumaTocados)}, más que los ${frascoFmt(total)} asignados: baja esas cantidades primero.`,
      "sin-meta": "Los demás renglones no tienen meta capturada, no hay con qué cuadrarlos."
    };
    showToast(motivos[r.motivo] || "No se pudo cuadrar.", false, "bad");
    return false;
  }
  r.libres.forEach(id => { state.fijos[id] = r.frascos[id]; });
  return true;
}

// Al cambiar el total recibido (Jurisdicción) se sueltan los renglones que no editó el usuario para recalcularlos por meta.
function frascoSoltarCargados(state) {
  const nuevos = {};
  state.editados.forEach(id => { if (id in state.fijos) nuevos[id] = state.fijos[id]; });
  state.fijos = nuevos;
}

// ─── Reparto jurisdiccional (ADMIN / JURISDICCIONAL) ───────────────────────

// Meta en FRASCOS de una unidad/destino por marca (si toda su meta se cubriera con esa marca): Moderna cubre
// niños y adultos (5 dosis); Pfizer, solo la meta adulta (6 dosis). Es la meta compartida: lo que recibe una marca
// descuenta de la otra, por eso aquí se muestran como topes alternos, no sumables.
function covidMetaFrascosDe(metas) {
  const f = covidFactor();
  return {
    MODERNA: Math.ceil(CovidFrascos.metaMarcaConPerdida(metas || {}, "MODERNA", f) / CovidFrascos.dosisPorFrasco("MODERNA")),
    PFIZER: Math.ceil(CovidFrascos.metaMarcaConPerdida(metas || {}, "PFIZER", f) / CovidFrascos.dosisPorFrasco("PFIZER"))
  };
}

// Celda «Faltan por recibir»: lo que todavía puede recibir en esta marca/entrega antes de llegar a su meta. Se ve ANTES de capturar.
// COVID: los niños de 6 a 59 meses solo reciben Moderna; debajo del tope se ve cuántos frascos de Moderna lleva
// el renglón (con lo que se está capturando) contra el mínimo para cubrir a sus niños.
function covidNinosHtml(it, metasRec, v) {
  if (!esCovid() || !metasRec) return "";
  const sn = CovidFrascos.sinNinos(metasRec, covidFactor());
  if (sn.sinNinos) {
    const pfz = _marcaCovid === "PFIZER" ? (it.otras || 0) + (Number(v) || 0) : (it.otraMarca || 0);
    const moderna = _marcaCovid === "MODERNA" ? (Number(v) || 0) + (it.otras || 0) : (it.otraMarca || 0);
    const cubre = `Se cubre al 100 % con Pfizer: ${frascoFmt(sn.pfizerFrascos)} frascos (lleva ${frascoFmt(pfz)}).`;
    const mal = moderna > 0 ? ` Ya lleva ${frascoFmt(moderna)} de Moderna: conviene pasarlos a un renglón con niños.` : "";
    return `<span class="frs-tope-sub" style="color:#b45309;font-weight:800" title="Moderna se reserva para los niños de 6 a 59 meses; una meta solo de adultos se cubre completa con Pfizer (6 dosis por frasco, 12 años en adelante).">Sin meta de niños: no recibe Moderna. ${cubre}${mal}</span>`;
  }
  const moderna = _marcaCovid === "MODERNA" ? (it.otras || 0) + (Number(v) || 0) : (it.otraMarca || 0);
  const c = CovidFrascos.coberturaNinos(metasRec, covidFactor(), moderna);
  if (!c.minimo) return "";
  const txt = c.cubierto
    ? `Niños: Moderna ${frascoFmt(c.moderna)} de ${frascoFmt(c.minimo)} mín.`
    : `Niños: Moderna ${frascoFmt(c.moderna)} de ${frascoFmt(c.minimo)} mín. · faltan ${frascoFmt(c.faltan)}`;
  return `<span class="frs-tope-sub" style="${c.cubierto ? "" : "color:#b45309;font-weight:800"}" title="Los niños de 6 a 59 meses solo se vacunan con Moderna: este renglón necesita al menos ${frascoFmt(c.minimo)} frascos de Moderna (meta de niños con pérdida ÷ 5). Pfizer no los cubre.">${txt}</span>`;
}

// Suma de la cobertura de niños de todos los renglones (destinos o unidades) de la tabla.
function covidNinosTotalHtml(filas) {
  if (!esCovid()) return "";
  let minimo = 0, moderna = 0, faltan = 0;
  filas.forEach(f => {
    if (!f.metas) return;
    const mod = _marcaCovid === "MODERNA" ? (f.it.otras || 0) + (Number(f.v) || 0) : (f.it.otraMarca || 0);
    const c = CovidFrascos.coberturaNinos(f.metas, covidFactor(), mod);
    minimo += c.minimo; moderna += c.moderna; faltan += c.faltan;
  });
  if (!minimo) return "";
  return `<span class="frs-tope-sub" style="${faltan ? "color:#b45309;font-weight:800" : ""}" title="Suma de lo que cada renglón necesita de Moderna para sus niños (cada renglón redondea hacia arriba)">Niños: Moderna ${frascoFmt(moderna)} de ${frascoFmt(minimo)} mín.${faltan ? ` · faltan ${frascoFmt(faltan)}` : ""}</span>`;
}

function frascoTopeCeldaHtml(it, metasRec, v) {
  // COVID: sin tope duro, se muestra lo que falta para la meta solo como referencia (puede pasarse; no bloquea).
  if (esCovid() && (it.tope === undefined || it.tope === null)) {
    if (it.restantes === undefined) return `<span class="frs-muted">sin meta</span>${covidNinosHtml(it, metasRec, v)}`;
    const pasado = (Number(v) || 0) > it.restantes;
    return `<span class="frs-tope${it.restantes <= 0 ? " frs-tope--cero" : ""}" title="Referencia: faltan ${frascoFmt(it.restantes)} frascos para llegar a su meta (descontadas las dos marcas). No bloquea: la federación entrega como quiere.">${frascoFmt(it.restantes)}</span>${pasado ? '<span class="frs-tope-sub">rebasa la meta (se permite)</span>' : ""}${covidNinosHtml(it, metasRec, v)}`;
  }
  if (it.tope === undefined || it.tope === null) return '<span class="frs-muted">sin meta</span>';
  const cero = it.tope <= 0;
  const sub = esCovid()
    ? ``
    : `ya recibió ${frascoFmt(it.otras || 0)}`;
  return `<span class="frs-tope${cero ? " frs-tope--cero" : ""}" title="Faltan por recibir ${frascoFmt(it.tope)} frascos para llegar a su meta (descontadas las dos marcas)">${frascoFmt(it.tope)}</span>${sub ? `<span class="frs-tope-sub">${sub}</span>` : ""}${covidNinosHtml(it, metasRec, v)}`;
}

// Celdas «Meta (frascos)» / «Meta Moderna» / «Meta Pfizer»: la meta de cada renglón en frascos, bien visible.
function frascoPintarMetaFr(pref, id, metas, it) {
  const set = (suf, n) => {
    const el = document.getElementById(`${pref}_${suf}_${id}`);
    if (el) el.innerHTML = `<span class="frs-metafr">${frascoFmt(n)}</span><span class="frs-metafr-u">frascos</span>`;
  };
  if (esCovid()) {
    const m = covidMetaFrascosDe(metas);
    set("mmod", m.MODERNA);
    set("mpfz", m.PFIZER);
  } else {
    set("mfr", (it && it.metaFrascos) || 0);
  }
}

function frascoPintarMetaFrTotales(pref, lista) {
  const set = (suf, n) => {
    const el = document.getElementById(`${pref}_${suf}_T`);
    if (el) el.innerHTML = `<span class="frs-metafr">${frascoFmt(n)}</span>`;
  };
  if (esCovid()) {
    set("mmod", lista.reduce((a, x) => a + covidMetaFrascosDe(x.metas).MODERNA, 0));
    set("mpfz", lista.reduce((a, x) => a + covidMetaFrascosDe(x.metas).PFIZER, 0));
  } else {
    set("mfr", lista.reduce((a, x) => a + ((x.it && x.it.metaFrascos) || 0), 0));
  }
}

// Estado del reparto en una píldora compacta («faltan N» / «te pasaste N» / «completo»): se pinta en todos los
// elementos dados (sobre el command hub, en línea en pantallas chicas o junto a «Guardar» en Jurisdicción).
function frascoPintarPill(ids, { total, asignado, porAsignar }) {
  const marca = esCovid() ? `${_marcaCovid === "PFIZER" ? "Pfizer" : "Moderna"} · ` : "";
  let estado, icono, valor, etiqueta, completo;
  if (!total && !asignado) {
    estado = "vacio"; icono = "inventory_2"; valor = "—"; etiqueta = "sin frascos";
    completo = `Sin frascos por repartir en esta entrega${marca ? ` · ${marca.replace(" · ", "")}` : ""}`;
  } else {
    estado = porAsignar === 0 ? "ok" : porAsignar > 0 ? "falta" : "excede";
    const abs = Math.abs(porAsignar);
    const plural = abs === 1 ? "frasco" : "frascos";
    icono = estado === "ok" ? "check_circle" : estado === "falta" ? "hourglass_top" : "error";
    valor = estado === "ok" ? "OK" : frascoFmt(abs);
    etiqueta = estado === "ok" ? "completo" : estado === "falta" ? "faltan" : "de más";
    completo = (estado === "ok" ? "Reparto completo"
      : estado === "falta" ? `Faltan ${frascoFmt(abs)} ${plural} por repartir`
        : `Te pasaste por ${frascoFmt(abs)} ${plural}`)
      + ` · ${marca}${frascoFmt(asignado)} de ${frascoFmt(total)} frascos repartidos`;
  }
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.dataset.estado = estado;
    el.setAttribute("aria-label", completo);
    el.title = completo;
    if (el.classList.contains("frs-pill--inline")) {
      // En línea (Jurisdicción / pantallas chicas): una sola frase corta
      el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">${icono}</span><b>${completo.split(" · ")[0]}</b>`;
    } else if (estado === "ok") {
      el.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">${icono}</span><small>${etiqueta}</small>`;
    } else {
      // Círculo del hub: el número es lo importante; con 4+ dígitos se achica para que quepa
      const chico = String(valor).length >= 4 ? ' style="font-size:13px"' : "";
      el.innerHTML = `<b${chico}>${valor}</b><small>${etiqueta}</small>`;
    }
  });
}

function renderRemesaPanel() {
  const sel = document.getElementById("remesaNumeroSelect");
  if (!sel) return;
  const nums = remesasVista().map(r => r.numero_entrega);
  const siguiente = (nums.length ? Math.max(...nums) : 0) + 1;
  if (_remesaState.numero == null || (!nums.includes(_remesaState.numero) && _remesaState.numero !== siguiente)) {
    _remesaState.numero = siguiente;
  }
  sel.innerHTML = nums.map(n => `<option value="${n}">${frascoOrdinal(n)} (guardada)</option>`).join("")
    + `<option value="${siguiente}">${frascoOrdinal(siguiente)} (nueva)</option>`;
  sel.value = String(_remesaState.numero);

  if (!sel.dataset.bound) {
    sel.dataset.bound = "1";
    sel.addEventListener("change", () => { _remesaState.numero = parseInt(sel.value, 10); cargarRemesaSeleccionada(); });
    document.getElementById("remesaTotalInput").addEventListener("input", () => {
      frascoSoltarCargados(_remesaState);
      refreshRemesa();
    });
    document.getElementById("btnRemesaReset").addEventListener("click", () => {
      _remesaState.fijos = {};
      _remesaState.editados = new Set();
      _remesaState.tocados = new Set();
      refreshRemesa();
    });
    document.getElementById("btnRemesaCuadrar").addEventListener("click", () => {
      const { total, items } = calcularRemesa();
      if (!total) { showToast("Captura primero el total de frascos recibidos.", false, "bad"); return; }
      if (frascoCuadrar(total, items, _remesaState)) refreshRemesa();
    });
    document.getElementById("btnSaveRemesa").addEventListener("click", saveRemesa);
  }
  cargarRemesaSeleccionada();
}

function cargarRemesaSeleccionada() {
  const r = remesasVista().find(x => x.numero_entrega === _remesaState.numero);
  document.getElementById("remesaTotalInput").value = r ? String(r.total_frascos) : "";
  document.getElementById("remesaFechaInput").value = r ? r.fecha : new Date().toISOString().split("T")[0];
  _remesaState.fijos = r ? { ...r.asignacion } : {};
  _remesaState.editados = new Set(r ? (r.manual || []) : []);
  _remesaState.tocados = new Set();

  const tbody = document.getElementById("remesaTbody");
  tbody.innerHTML = "";
  FRASCO_DESTINOS.forEach(d => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>${d.label}</b>${d.hospital ? ' <span class="frs-sub">hospital</span>' : ""}</td>
      <td class="c" id="rem_meta_${d.id}"></td>
      <td class="c frs-muted" id="rem_pct_${d.id}"></td>
      <td class="c col-inf" id="rem_mfr_${d.id}"></td>
      <td class="c col-mod" id="rem_mmod_${d.id}"></td>
      <td class="c col-pfz" id="rem_mpfz_${d.id}"></td>
      <td class="c" id="rem_tope_${d.id}"></td>
      <td class="c">
        <input type="text" inputmode="numeric" autocomplete="off" id="rem_inp_${d.id}" class="frs-num" aria-describedby="rem_tope_${d.id}">
        <div class="frs-mark" id="rem_mark_${d.id}"></div>
      </td>
      <td class="c frs-real" id="rem_real_${d.id}"></td>
      <td class="c frs-muted" id="rem_dos_${d.id}"></td>`;
    tbody.appendChild(tr);
    // Tocar un destino SOLO cambia ese destino: los demás se quedan como estaban.
    tr.querySelector("input").addEventListener("input", (e) => {
      if (e.target.value.trim() === "") {
        delete _remesaState.fijos[d.id];
        _remesaState.editados.delete(d.id);
        _remesaState.tocados.delete(d.id);
      } else {
        _remesaState.fijos[d.id] = frascoEntero(e.target.value);
        _remesaState.editados.add(d.id);
        _remesaState.tocados.add(d.id);
      }
      refreshRemesa(e.target);
    });
    tr.querySelector("input").addEventListener("focus", (e) => e.target.select());   // escribir 0 reemplaza la cantidad
    // Dejar la celda vacía y salir de ella cuenta como 0 (si no, volvía a la cantidad por meta al tocar otra celda).
    tr.querySelector("input").addEventListener("blur", (e) => {
      if (e.target.value.trim() !== "") return;
      _remesaState.fijos[d.id] = 0;
      _remesaState.editados.add(d.id);
      _remesaState.tocados.add(d.id);
      refreshRemesa();
    });
  });
  const tf = document.createElement("tr");
  tf.className = "frs-total";
  tf.innerHTML = `<td>TOTAL</td><td class="c" id="rem_meta_T"></td>
    <td class="c" id="rem_pct_T"></td><td class="c col-inf" id="rem_mfr_T"></td><td class="c col-mod" id="rem_mmod_T"></td><td class="c col-pfz" id="rem_mpfz_T"></td><td class="c" id="rem_tope_T"></td><td class="c" id="rem_inp_T"></td>
    <td class="c" id="rem_real_T"></td><td class="c" id="rem_dos_T"></td>`;
  tbody.appendChild(tf);
  refreshRemesa();
}

function calcularRemesa() {
  const total = frascoEntero(document.getElementById("remesaTotalInput").value);
  const items = frascoConTope(
    FRASCO_DESTINOS.map(d => ({ id: d.id, meta: frascoMetaDestino(d.id) })),
    id => frascoRecibidoOtrasDestino(id, _remesaState.numero), "destino");
  const res = InfluenzaReparto.repartoLibre(total, items, _remesaState.fijos);
  const porMeta = res.base;
  return { total, items, res, porMeta, sumaMeta: items.reduce((s, i) => s + i.meta, 0) };
}

// Renglones del reparto municipal (una por unidad) con su tope por meta de la campaña.
function frascoItemsMunicipal(muni) {
  const numero = _muniRepartoState.numero;
  return frascoConTope(
    frascoUnidadesMunicipio(muni).map(u => ({ id: u.clues, meta: frascoMetaUnidad(u.clues) })),
    clues => frascoRecibidoOtrasUnidad(clues, numero), "unidad");
}

function frascoEtiquetaUnidad(clues) {
  const u = _allUnidades.find(x => x.clues === clues);
  return u ? u.unidad : clues;
}

function frascoEtiquetaDestino(id) {
  return (FRASCO_DESTINOS.find(d => d.id === id) || { label: id }).label;
}

function refreshRemesa(enfocado) {
  const { total, items, res, porMeta, sumaMeta } = calcularRemesa();
  items.forEach(it => {
    const v = res.frascos[it.id] || 0;
    document.getElementById(`rem_meta_${it.id}`).textContent = frascoFmt(it.meta);
    document.getElementById(`rem_pct_${it.id}`).textContent = sumaMeta ? `${(it.meta * 100 / sumaMeta).toFixed(2)}%` : "—";
    const recDest = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === it.id);
    document.getElementById(`rem_tope_${it.id}`).innerHTML = frascoTopeCeldaHtml(it, recDest && recDest.metas, v);
    frascoPintarMetaFr("rem", it.id, recDest && recDest.metas, it);
    const inp = document.getElementById(`rem_inp_${it.id}`);
    if (inp !== enfocado) inp.value = total || v ? String(v) : "";
    document.getElementById(`rem_mark_${it.id}`).textContent = frascoMarcaEditado(_remesaState.editados.has(it.id), porMeta[it.id]);
    document.getElementById(`rem_dos_${it.id}`).textContent = frascoFmt(v * dosisFrasco());
    frascoPintarPctReal(document.getElementById(`rem_real_${it.id}`), v, total, sumaMeta ? it.meta * 100 / sumaMeta : null);
  });
  frascoPintarPctReal(document.getElementById("rem_real_T"), res.asignado, total, 100);
  document.getElementById("rem_meta_T").textContent = frascoFmt(sumaMeta);
  document.getElementById("rem_pct_T").textContent = sumaMeta ? "100%" : "—";
  document.getElementById("rem_inp_T").textContent = total ? `${frascoFmt(res.asignado)} de ${frascoFmt(total)}` : frascoFmt(res.asignado);
  frascoPintarMetaFrTotales("rem", items.map(i => {
    const r = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === i.id);
    return { metas: r && r.metas, it: i };
  }));
  const sumaTope = items.reduce((a, i) => a + (frascoCifraRef(i) || 0), 0);
  document.getElementById("rem_tope_T").innerHTML = items.some(i => frascoCifraRef(i) !== undefined) ? `<span class="frs-tope">${frascoFmt(sumaTope)}</span>${covidNinosTotalHtml(items.map(i => {
    const r = metasVista().find(m => !m.clues && String(m.municipio).toUpperCase() === i.id);
    return { metas: r && r.metas, it: i, v: res.frascos[i.id] || 0 };
  }))}` : "";
  frascoPintarPill(["remesaPill"], { total, asignado: res.asignado, porAsignar: res.porAsignar });
  // Sin frascos por repartir no hay nada que guardar: el botón se apaga (antes se veía activo junto al aviso «Sin frascos…»)
  const btnGuardar = document.getElementById("btnSaveRemesa");
  if (btnGuardar) {
    const nada = !total && !res.asignado;
    btnGuardar.disabled = nada;
    btnGuardar.title = nada ? "Captura el total de frascos recibidos para poder guardar el reparto" : "";
  }
  document.getElementById("rem_dos_T").textContent = frascoFmt(res.asignado * dosisFrasco());
  const filaTotal = document.getElementById("rem_inp_T").closest("tr");
  if (filaTotal) filaTotal.dataset.estado = !total ? "" : res.porAsignar === 0 ? "ok" : res.porAsignar > 0 ? "falta" : "excede";
  frascoMarcarInputs(items.map(i => i.id), "rem_inp_", res, total, _remesaState.tocados);
  frascoResumenReparto(document.getElementById("remesaResumen"), total, res, sumaMeta > 0);
  frascoAplicarTope(items, res, total, document.getElementById("remesaResumen"), "rem_inp_", "rem_mark_", frascoEtiquetaDestino);
}

async function saveRemesa() {
  const fecha = document.getElementById("remesaFechaInput").value;
  const { total, res, items } = calcularRemesa();
  const numero = _remesaState.numero;
  if (!total || !fecha) {
    showToast("Captura la fecha y el total de frascos recibidos.", false, "bad");
    return;
  }
  const excesos = InfluenzaReparto.excedenTope(items, res.frascos);
  if (excesos.length) {
    showToast(`No se puede guardar: rebasa la meta de frascos de la campaña. ${frascoTextoExceso(excesos, frascoEtiquetaDestino, items)}.`, false, "bad");
    const caja = document.getElementById("remesaResumen");
    if (caja) { caja.classList.remove("frs-shake"); void caja.offsetWidth; caja.classList.add("frs-shake"); }
    return;
  }
  if (res.porAsignar !== 0) {
    frascoBloquearGuardado(res.porAsignar, items.every(i => !i.meta), ["remesaResumen"]);
    return;
  }
  const campana = document.getElementById("metaCampaignSelect").value;
  await AppService.runCapture({
    btnId: "btnSaveRemesa",
    title: "Guardando reparto",
    msg: `Guardando el reparto de la ${frascoOrdinal(numero)}...`,
    successMsg: "Reparto de la entrega guardado correctamente",
    eventTitle: esCovid() ? "COVID-19" : "Influenza",
    eventMsg: `Reparto de la ${frascoOrdinal(numero)} de frascos${esCovid() ? ` (${vacunaEtiqueta()})` : ""}`,
    action: async () => {
      await AppService.call(esCovid() ? "savecovid_remesa" : "saveinfluenza_remesa", {
        anio_campana: campana,
        ...(esCovid() ? { marca: _marcaCovid } : {}),
        numero_entrega: numero,
        fecha,
        total_frascos: total,
        asignacion: res.frascos,
        manual: [..._remesaState.editados]
      });
      // Los hospitales son su propio destino (una sola unidad): su entrega queda registrada de una vez.
      for (const d of FRASCO_DESTINOS.filter(x => x.hospital)) {
        await AppService.call(esCovid() ? "guardarcovid_reparto" : "guardarinfluenza_reparto", {
          anio_campana: campana,
          ...(esCovid() ? { marca: _marcaCovid } : {}),
          municipio: d.id,
          numero_entrega: numero,
          fecha,
          rows: [{ clues: d.clues, cantidad_frascos: res.frascos[d.id] || 0 }]
        });
      }
      await loadInfluenzaAdminData();
      renderFrascosDistribution();
      return { ok: true };
    }
  });
}

// ─── Reparto municipal entre unidades ──────────────────────────────────────

// COVID: el tope de una unidad cuenta lo recibido de las DOS marcas contra la misma meta; en «Otras entregas» se
// ve lo de la marca elegida y, debajo, lo ya recibido de la otra marca (para que el tope no sorprenda).
function frascoOtraMarcaHtml(clues) {
  if (!esCovid()) return "";
  const otra = _marcaCovid === "MODERNA" ? "PFIZER" : "MODERNA";
  const n = _covidFrascosAll.filter(d => d.marca === otra && d.clues === clues)
    .reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
  return n ? `<span class="frs-sub" style="display:block">${otra === "PFIZER" ? "Pfizer" : "Moderna"}: ${frascoFmt(n)}</span>` : "";
}

function frascosRecibidosMunicipio(muni, numero) {
  const r = remesasVista().find(x => x.numero_entrega === numero);
  return r ? Number((r.asignacion || {})[muni] || 0) : 0;
}

function renderFrascosMunicipal(muni) {
  const sel = document.getElementById("frascoEntregaInput");
  const tbody = document.getElementById("frascosBatchTbody");
  const resumen = document.getElementById("frascosMuniResumen");
  const remesas = remesasVista().filter(r => Number((r.asignacion || {})[muni] || 0) > 0);

  if (!remesas.length) {
    sel.innerHTML = "";
    tbody.innerHTML = "";
    const deMarca = esCovid() ? ` de ${_marcaCovid === "PFIZER" ? "Pfizer" : "Moderna"}` : "";
    frascoPintarResumen(resumen, "info", `La Jurisdicción todavía no asigna frascos${deMarca} a este municipio. Cuando reparta una entrega${deMarca} aparecerá aquí.`
      + (esCovid() ? " Puedes cambiar de marca arriba." : ""));
    ["frascosHubEstado", "frascosEstadoInline"].forEach(id => { const p = document.getElementById(id); if (p) p.innerHTML = ""; });
    const kpisVacio = document.getElementById("frascosMuniKpis");
    if (kpisVacio) kpisVacio.style.display = "none";
    return;
  }

  const nums = remesas.map(r => r.numero_entrega);
  if (!nums.includes(_muniRepartoState.numero)) _muniRepartoState.numero = nums[nums.length - 1];
  sel.innerHTML = remesas.map(r =>
    `<option value="${r.numero_entrega}">${frascoOrdinal(r.numero_entrega)} — ${frascoFmt(r.asignacion[muni])} frascos</option>`).join("");
  sel.value = String(_muniRepartoState.numero);

  if (!sel.dataset.bound) {
    sel.dataset.bound = "1";
    sel.addEventListener("change", () => {
      _muniRepartoState.numero = parseInt(sel.value, 10);
      renderFrascosMunicipal(document.getElementById("adminInfluenzaMuni").value);
    });
  }

  const numero = _muniRepartoState.numero;
  const units = frascoUnidadesMunicipio(muni);
  const previas = frascosVista().filter(d => d.municipio.toUpperCase() === muni.toUpperCase() && d.numero_entrega === numero);

  // Cada vez que se abre una entrega se parte de lo ya guardado (todo fijo) o de cero.
  _muniRepartoState.fijos = {};
  _muniRepartoState.editados = new Set();
  _muniRepartoState.tocados = new Set();
  if (previas.length) {
    units.forEach(u => {
      _muniRepartoState.fijos[u.clues] = previas.filter(p => p.clues === u.clues).reduce((s, p) => s + Number(p.cantidad_frascos || 0), 0);
    });
    // Lo guardado que no coincide con el reparto por meta se marca como editado (y se conserva):
    // así una edición anterior no pasa por un error del cálculo.
    const porMetaGuardado = InfluenzaReparto.repartirFrascos(
      frascosRecibidosMunicipio(muni, numero), units.map(u => ({ id: u.clues, meta: frascoMetaUnidad(u.clues) })), {}).frascos;
    units.forEach(u => {
      if (_muniRepartoState.fijos[u.clues] !== (porMetaGuardado[u.clues] || 0)) _muniRepartoState.editados.add(u.clues);
    });
    frascoSoltarCargados(_muniRepartoState);
  }
  document.getElementById("frascoFechaInput").value = previas[0]?.fecha_entrega
    || remesas.find(r => r.numero_entrega === numero)?.fecha || new Date().toISOString().split("T")[0];
  const estadoLotes = frascoEstadoLotes(numero, units);
  const cajaLotes = document.getElementById("frascosLotesEstado");
  cajaLotes.className = `frs-lotesestado frs-lotesestado--${estadoLotes.tono}`;
  cajaLotes.innerHTML = estadoLotes.html;

  tbody.innerHTML = "";
  units.forEach(u => {
    const otras = frascosVista()
      .filter(d => d.clues === u.clues && d.numero_entrega !== numero)
      .reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
    const tr = document.createElement("tr");
    tr.className = "frs-row";
    tr.innerHTML = `
      <td><b>${u.unidad}</b><br><span class="frs-sub">${u.clues}</span><br><span id="mr_exi_${u.clues}"></span></td>
      <td class="c" id="mr_meta_${u.clues}"></td>
      <td class="c frs-muted col-pct" id="mr_pct_${u.clues}"></td>
      <td class="c frs-muted">${frascoFmt(otras)}${frascoOtraMarcaHtml(u.clues)}</td>
      <td class="c col-inf" id="mr_mfr_${u.clues}"></td>
      <td class="c col-mod" id="mr_mmod_${u.clues}"></td>
      <td class="c col-pfz" id="mr_mpfz_${u.clues}"></td>
      <td class="c" id="mr_tope_${u.clues}"></td>
      <td class="c">
        <input type="text" inputmode="numeric" autocomplete="off" id="batch_frascos_${u.clues}" class="frs-num" aria-describedby="mr_tope_${u.clues}">
        <div class="frs-mark" id="mr_mark_${u.clues}"></div>
      </td>
      <td class="c frs-real" id="mr_real_${u.clues}"></td>
      <td class="c">${frascoLoteHtml(numero, u.clues)}</td>`;
    tbody.appendChild(tr);
    // Tocar una unidad SOLO cambia esa unidad: las demás se quedan como estaban y el total se ajusta a la suma real.
    tr.querySelector("input").addEventListener("input", (e) => {
      if (e.target.value.trim() === "") {
        delete _muniRepartoState.fijos[u.clues];
        _muniRepartoState.editados.delete(u.clues);
        _muniRepartoState.tocados.delete(u.clues);
      } else {
        _muniRepartoState.fijos[u.clues] = frascoEntero(e.target.value);
        _muniRepartoState.editados.add(u.clues);
        _muniRepartoState.tocados.add(u.clues);
      }
      refreshRepartoMunicipal(muni, e.target);
    });
    tr.querySelector("input").addEventListener("focus", (e) => e.target.select());
    // Celda vacía al salir = 0 (antes volvía a la cantidad por meta al tocar otra celda).
    tr.querySelector("input").addEventListener("blur", (e) => {
      if (e.target.value.trim() !== "") return;
      _muniRepartoState.fijos[u.clues] = 0;
      _muniRepartoState.editados.add(u.clues);
      _muniRepartoState.tocados.add(u.clues);
      refreshRepartoMunicipal(muni);
    });
  });

  const btnCuadrar = document.getElementById("btnMuniCuadrar");
  const btnReset = document.getElementById("btnMuniReset");
  if (btnCuadrar && !btnCuadrar.dataset.bound) {
    btnCuadrar.dataset.bound = "1";
    btnCuadrar.addEventListener("click", () => {
      const m = document.getElementById("adminInfluenzaMuni").value;
      const tot = frascosRecibidosMunicipio(m, _muniRepartoState.numero);
      const its = frascoItemsMunicipal(m);
      if (frascoCuadrar(tot, its, _muniRepartoState)) refreshRepartoMunicipal(m);
    });
    btnReset.addEventListener("click", () => {
      _muniRepartoState.fijos = {};
      _muniRepartoState.editados = new Set();
      _muniRepartoState.tocados = new Set();
      refreshRepartoMunicipal(document.getElementById("adminInfluenzaMuni").value);
    });
  }
  const btnPri = document.getElementById("btnMuniPriorizar");
  if (btnPri && !btnPri.dataset.bound) {
    btnPri.dataset.bound = "1";
    btnPri.addEventListener("click", () => frascoPriorizarSinVacuna(document.getElementById("adminInfluenzaMuni").value));
  }
  refreshRepartoMunicipal(muni);
  frascoActualizarExistencia(units);
  frascoCandadoRequisicion(muni);
}

// Una entrega que ya está en Requisiciones se corrige ahí (la base la sincroniza a este reparto y rechaza los cambios
// del municipio: supabase/requi_sync_frascos.sql). Aquí queda en solo lectura, con el aviso.
function frascoSoloLectura(requi) {
  ["btnMuniCuadrar", "btnMuniReset", "btnMuniPriorizar", "btnSaveFrascoEntrega"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = !!requi;
  });
  document.querySelectorAll("#frascosBatchTbody input, #frascosBatchTbody select, #frascoFechaInput").forEach(el => { el.disabled = !!requi; });
  let aviso = document.getElementById("frascosRequiAviso");
  if (!aviso) {
    const resumen = document.getElementById("frascosMuniResumen");
    if (!resumen) return;
    aviso = document.createElement("div");
    aviso.id = "frascosRequiAviso";
    aviso.setAttribute("role", "status");
    aviso.className = "frs-box frs-box--warn";
    resumen.before(aviso);
  }
  aviso.style.display = requi ? "" : "none";
  aviso.textContent = requi
    ? `Solo lectura: esta entrega ya está en Requisiciones (${requi}). Si hay que cambiar cantidades, pídelo a la Jurisdicción; lo que corrija ahí se actualiza aquí.`
    : "";
}

async function frascoCandadoRequisicion(muni) {
  frascoSoloLectura(null);
  if (String(USER.rol || "").toUpperCase() !== "MUNICIPAL" || !window.supabase?.rpc) return;
  const numero = _muniRepartoState.numero;
  const marca = esCovid() ? _marcaCovid : "INFLUENZA";
  try {
    const { data, error } = await window.supabase.rpc("frascos_en_requisicion", {
      p_marca: marca, p_campana: document.getElementById("metaCampaignSelect").value, p_numero: numero, p_destino: muni
    });
    if (error) throw error;
    // Si mientras tanto cambiaron de entrega, marca o municipio, esta respuesta ya no aplica.
    if (numero !== _muniRepartoState.numero || marca !== (esCovid() ? _marcaCovid : "INFLUENZA")
      || document.getElementById("adminInfluenzaMuni").value !== muni) return;
    if (data) frascoSoloLectura(data);
  } catch (err) {
    console.warn("No se pudo saber si la entrega ya está en Requisiciones:", err);   // el servidor lo impide de todos modos
  }
}

// ─── Existencia semanal de la unidad (solo reparto municipal) ───────────────
// Fuente: la última captura semanal de existencia de biológico (biologicos_existencia, columnas influenza / covid_19,
// en frascos). Es más reciente y completa que el Movimiento BIOVAC (que solo cubre el mes). En COVID la captura
// semanal no distingue marca: es el total de frascos de COVID-19.
let _frascoExistencia = {};          // clues -> { fecha, frascos }
let _frascoExistenciaLlave = "";
const FRASCO_EXI_POCA = 5;           // frascos o menos = «poca»
const FRASCO_EXI_MUCHA = 20;         // frascos o más = «mucha»
// Peso del reparto según su existencia: quien no tiene recibe su parte completa; quien tiene mucha, poco.
const FRASCO_EXI_PESO = { sin: 1, poca: 0.75, normal: 0.5, mucha: 0.15, nodato: 0.75 };

function frascoExistenciaNivel(clues) {
  const e = _frascoExistencia[clues];
  if (!e) return "nodato";
  if (e.frascos <= 0) return "sin";
  if (e.frascos <= FRASCO_EXI_POCA) return "poca";
  if (e.frascos >= FRASCO_EXI_MUCHA) return "mucha";
  return "normal";
}

async function frascoCargarExistencia(units) {
  const claves = units.map(u => u.clues).sort();
  const llave = `${claves.join(",")}|${esCovid() ? "c" : "i"}`;
  if (llave === _frascoExistenciaLlave) return;
  const col = esCovid() ? "covid_19" : "influenza";
  const desde = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
  const { data, error } = await window.supabase.from("biologicos_existencia")
    .select(`clues, fecha, ${col}`).in("clues", claves).gte("fecha", desde)
    .order("fecha", { ascending: false }).order("timestamp", { ascending: false, nullsFirst: false }).limit(3000);
  if (error) throw error;
  const out = {};
  (data || []).forEach(r => {
    if (out[r.clues]) return;   // la primera es la más reciente
    const v = parseFloat(String(r[col] ?? "").replace(",", "."));
    if (Number.isFinite(v)) out[r.clues] = { fecha: r.fecha, frascos: v };
  });
  _frascoExistencia = out;
  _frascoExistenciaLlave = llave;
}

function frascoPintarExistencia(units) {
  const rol = String(USER.rol || "").toUpperCase();
  const btn = document.getElementById("btnMuniPriorizar");
  const nota = document.getElementById("frascosExistenciaNota");
  const grupos = { sin: [], poca: [], nodato: [] };
  units.forEach(u => {
    const el = document.getElementById(`mr_exi_${u.clues}`);
    const nivel = frascoExistenciaNivel(u.clues);
    const e = _frascoExistencia[u.clues];
    if (grupos[nivel]) grupos[nivel].push(u.unidad);
    if (!el) return;
    const txt = {
      sin: "Sin vacuna", poca: `Poca: ${frascoFmt(e && e.frascos)} fr.`, normal: `Tiene ${frascoFmt(e && e.frascos)} fr.`,
      mucha: `Mucha: ${frascoFmt(e && e.frascos)} fr.`, nodato: "Sin captura reciente"
    }[nivel];
    el.className = `frs-exi frs-exi--${nivel}`;
    el.title = e ? `Existencia según su captura semanal del ${frascoFechaCorta(e.fecha)}` : "No hay captura semanal de existencia en los últimos 45 días";
    el.textContent = e ? `${txt} · ${frascoFechaCorta(e.fecha)}` : txt;
  });
  if (btn) btn.style.display = rol === "MUNICIPAL" ? "" : "none";
  if (!nota) return;
  const vac = esCovid() ? "COVID-19" : "influenza";
  const partes = [];
  if (grupos.sin.length) partes.push(`<b>Sin vacuna de ${vac}:</b> ${grupos.sin.join(", ")}`);
  if (grupos.poca.length) partes.push(`<b>Con muy poca (${FRASCO_EXI_POCA} frascos o menos):</b> ${grupos.poca.join(", ")}`);
  if (grupos.nodato.length) partes.push(`<b>Sin captura semanal reciente:</b> ${grupos.nodato.join(", ")}`);
  nota.style.display = partes.length && rol === "MUNICIPAL" ? "" : "none";
  nota.innerHTML = partes.join("<br>") + (partes.length ? `<br><span class="frs-sub">Existencia de su última captura semanal.${esCovid() ? " En COVID-19 es el total de las dos marcas." : ""} Usa «Priorizar a quien no tiene» para repartir más a estas unidades.</span>` : "");
}

async function frascoActualizarExistencia(units) {
  if (String(USER.rol || "").toUpperCase() !== "MUNICIPAL") return;
  try {
    await frascoCargarExistencia(units);
  } catch (err) {
    console.warn("No se pudo leer la existencia semanal:", err);
    _frascoExistencia = {};
  }
  frascoPintarExistencia(units);
}

function frascoPriorizarSinVacuna(muni) {
  const total = frascosRecibidosMunicipio(muni, _muniRepartoState.numero);
  const items = frascoItemsMunicipal(muni);
  const pesados = items.map(it => ({ ...it, meta: Math.round(it.meta * FRASCO_EXI_PESO[frascoExistenciaNivel(it.id)]) }));
  if (!pesados.some(i => i.meta > 0)) {
    showToast("Las unidades no tienen meta capturada: no hay con qué priorizar.", false, "bad");
    return;
  }
  const r = InfluenzaReparto.repartirFrascos(total, pesados, {});
  _muniRepartoState.fijos = {};
  _muniRepartoState.editados = new Set();
  _muniRepartoState.tocados = new Set();
  items.forEach(it => { _muniRepartoState.fijos[it.id] = r.frascos[it.id] || 0; _muniRepartoState.editados.add(it.id); });
  refreshRepartoMunicipal(muni);
  showToast(r.porAsignar ? `Priorizado; ${frascoFmt(r.porAsignar)} frascos no caben por el tope de las unidades.` : "Reparto priorizado por existencia. Revísalo y guarda.", !r.porAsignar, r.porAsignar ? "bad" : "good");
}

function refreshRepartoMunicipal(muni, enfocado) {
  const numero = _muniRepartoState.numero;
  const total = frascosRecibidosMunicipio(muni, numero);
  const units = frascoUnidadesMunicipio(muni);
  const items = frascoItemsMunicipal(muni);
  const sumaMeta = items.reduce((s, i) => s + i.meta, 0);
  const res = InfluenzaReparto.repartoLibre(total, items, _muniRepartoState.fijos);
  const porMeta = res.base;
  items.forEach(it => {
    document.getElementById(`mr_meta_${it.id}`).innerHTML = `${frascoFmt(it.meta)}<span class="frs-meta-pct">${sumaMeta ? (it.meta * 100 / sumaMeta).toFixed(1) : "—"} % del municipio</span>`;
    document.getElementById(`mr_pct_${it.id}`).textContent = sumaMeta ? `${(it.meta * 100 / sumaMeta).toFixed(2)}%` : "—";
    const recUni = metasVista().find(m => m.clues === it.id);
    document.getElementById(`mr_tope_${it.id}`).innerHTML = frascoTopeCeldaHtml(it, recUni && recUni.metas, res.frascos[it.id] || 0);
    frascoPintarMetaFr("mr", it.id, recUni && recUni.metas, it);
    const inp = document.getElementById(`batch_frascos_${it.id}`);
    if (inp !== enfocado) inp.value = String(res.frascos[it.id] || 0);
    document.getElementById(`mr_mark_${it.id}`).textContent = frascoMarcaEditado(_muniRepartoState.editados.has(it.id), porMeta[it.id]);
    frascoPintarPctReal(document.getElementById(`mr_real_${it.id}`), res.frascos[it.id] || 0, total, sumaMeta ? it.meta * 100 / sumaMeta : null);
  });
  frascoResumenReparto(document.getElementById("frascosMuniResumen"), total, res, sumaMeta > 0);
  frascoMarcarInputs(items.map(i => i.id), "batch_frascos_", res, total, _muniRepartoState.tocados);
  frascoAplicarTope(items, res, total, document.getElementById("frascosMuniResumen"), "batch_frascos_", "mr_mark_", frascoEtiquetaUnidad);

  // Renglón TOTAL de la tabla: lo repartido contra lo asignado, con el color del estado.
  const sumaOtras = units.reduce((s, u) => s + frascosVista()
    .filter(d => d.clues === u.clues && d.numero_entrega !== numero).reduce((a, d) => a + Number(d.cantidad_frascos || 0), 0), 0);
  const estadoTot = res.porAsignar === 0 ? "ok" : res.porAsignar > 0 ? "falta" : "excede";
  const filaTot = document.getElementById("mr_total_row");
  if (filaTot) {
    filaTot.dataset.estado = estadoTot;
    document.getElementById("mr_meta_T").textContent = frascoFmt(sumaMeta);
    document.getElementById("mr_pct_T").textContent = sumaMeta ? "100%" : "—";
    document.getElementById("mr_otras_T").textContent = frascoFmt(sumaOtras);
    frascoPintarMetaFrTotales("mr", items.map(i => {
      const r = metasVista().find(m => m.clues === i.id);
      return { metas: r && r.metas, it: i };
    }));
    const sumaTopeM = items.reduce((a, i) => a + (frascoCifraRef(i) || 0), 0);
    document.getElementById("mr_tope_T").innerHTML = items.some(i => frascoCifraRef(i) !== undefined) ? `<span class="frs-tope">${frascoFmt(sumaTopeM)}</span>${covidNinosTotalHtml(items.map(i => {
      const r = metasVista().find(m => m.clues === i.id);
      return { metas: r && r.metas, it: i, v: res.frascos[i.id] || 0 };
    }))}` : "";
    frascoPintarPill(["frascosHubEstado", "frascosEstadoInline"], { total, asignado: res.asignado, porAsignar: res.porAsignar });
    document.getElementById("mr_inp_T").textContent = `${frascoFmt(res.asignado)} de ${frascoFmt(total)}`;
    frascoPintarPctReal(document.getElementById("mr_real_T"), res.asignado, total, 100);
  }

  // Cifras grandes: lo asignado al municipio, lo ya repartido a sus unidades y lo que falta.
  const kpis = document.getElementById("frascosMuniKpis");
  if (kpis) {
    kpis.style.display = "";
    document.getElementById("kpiTotal").textContent = frascoFmt(total);
    document.getElementById("kpiDosis").textContent = `${(FRASCO_DESTINOS.find(d => d.id === String(muni).toUpperCase()) || { label: muni }).label} · ${frascoOrdinal(numero)} · ${frascoFmt(total * dosisFrasco())} dosis`;
    document.getElementById("kpiAsignado").textContent = frascoFmt(res.asignado);
    document.getElementById("kpiAsignadoDe").textContent = `de ${frascoFmt(total)} asignados`;
    document.getElementById("kpiRepBox").dataset.estado = estadoTot;
    document.getElementById("kpiPor").textContent = frascoFmt(Math.abs(res.porAsignar));
    const caja = document.getElementById("kpiPorBox");
    caja.dataset.estado = estadoTot;
    caja.querySelector(".frs-kpi-lbl").textContent = res.porAsignar < 0 ? "Te pasaste por" : "Por repartir";
  }
}

async function saveFrascosDelivery() {
  const muni = document.getElementById("adminInfluenzaMuni").value;
  const numero = _muniRepartoState.numero;
  const fecha = document.getElementById("frascoFechaInput").value;
  if (!numero || !fecha) {
    showToast("Elige la entrega y la fecha.", false, "bad");
    return;
  }
  const total = frascosRecibidosMunicipio(muni, numero);
  const units = frascoUnidadesMunicipio(muni);
  const items = frascoItemsMunicipal(muni);
  const res = InfluenzaReparto.repartoLibre(total, items, _muniRepartoState.fijos);
  const excesos = InfluenzaReparto.excedenTope(items, res.frascos);
  if (excesos.length) {
    showToast(`No se puede guardar: rebasa la meta de frascos de la campaña. ${frascoTextoExceso(excesos, frascoEtiquetaUnidad, items)}.`, false, "bad");
    ["kpiRepBox", "kpiPorBox", "frascosMuniResumen"].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.remove("frs-shake"); void el.offsetWidth; el.classList.add("frs-shake"); }
    });
    return;
  }
  if (res.porAsignar !== 0) {
    frascoBloquearGuardado(res.porAsignar, units.every(u => !frascoMetaUnidad(u.clues)), ["kpiRepBox", "kpiPorBox", "frascosMuniResumen"]);
    document.getElementById("frascosMuniKpis")?.scrollIntoView({ block: "center", behavior: "smooth" });
    return;
  }
  const rows = units.map(u => ({ clues: u.clues, cantidad_frascos: res.frascos[u.clues] || 0 }));
  const campana = document.getElementById("metaCampaignSelect").value;

  await AppService.runCapture({
    btnId: "btnSaveFrascoEntrega",
    title: "Guardando reparto",
    msg: `Guardando el reparto de la ${frascoOrdinal(numero)} entre las unidades...`,
    successMsg: "Reparto guardado correctamente",
    eventTitle: esCovid() ? "COVID-19" : "Influenza",
    eventMsg: `Reparto municipal de la ${frascoOrdinal(numero)} de frascos${esCovid() ? ` (${vacunaEtiqueta()})` : ""}`,
    action: async () => {
      await AppService.call(esCovid() ? "guardarcovid_reparto" : "guardarinfluenza_reparto", {
        anio_campana: campana, ...(esCovid() ? { marca: _marcaCovid } : {}), municipio: muni, numero_entrega: numero, fecha, rows
      });
      await loadInfluenzaAdminData();
      renderFrascosDistribution();
      return { ok: true };
    }
  });
}

// ─── Concentrado estilo plantilla (entregas x destinos o unidades) ─────────

// ambito: "JURIS" (6 destinos) o un municipio (sus unidades).
function frascoMatrizDatos(ambito) {
  let columnas, valor, meta, numeros;
  if (ambito === "JURIS") {
    columnas = FRASCO_DESTINOS.map(d => ({ key: d.id, label: d.label }));
    valor = (n, k) => {
      const r = remesasVista().find(x => x.numero_entrega === n);
      return r ? Number((r.asignacion || {})[k] || 0) : 0;
    };
    meta = k => frascoMetaDestino(k);
    numeros = remesasVista().map(r => r.numero_entrega);
  } else {
    const units = frascoUnidadesMunicipio(ambito);
    columnas = units.map(u => ({ key: u.clues, label: u.unidad }));
    const filas = frascosVista().filter(d => d.municipio.toUpperCase() === ambito.toUpperCase());
    valor = (n, k) => filas.filter(d => d.clues === k && d.numero_entrega === n)
      .reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
    meta = k => frascoMetaUnidad(k);
    numeros = filas.map(d => d.numero_entrega);
  }
  const max = Math.max(4, ...numeros);
  return { columnas, valor, meta, numeros: Array.from({ length: max }, (_, i) => i + 1) };
}

// Semáforo de entrega: dosis equivalentes de los frascos entregados contra la meta del destino/unidad.
// El avance de la entrega se juzga contra el tiempo de la campaña (lo esperado a hoy), no contra el 100 %: a mitad
// de campaña un 45 % entregado es normal y no debe salir en rojo.
function frascoUmbrales() {
  const esp = Math.max(0, Math.min(100, Math.round(typeof infEsperadoPct === "function" ? infEsperadoPct() : 0)));
  return { esp, med: Math.round(esp * 0.7) };
}
function frascoSemaforoTabla() {
  const u = frascoUmbrales();
  return [
    { tono: "ok", icono: "check_circle", rango: `${u.esp}% o más`, texto: "Entrega al ritmo de la campaña", min: u.esp },
    { tono: "med", icono: "warning", rango: `${u.med}% a ${Math.max(u.med, u.esp - 1)}%`, texto: "Entrega por debajo del ritmo", min: u.med },
    { tono: "bajo", icono: "error", rango: `Menos de ${u.med}%`, texto: "Entrega rezagada", min: 0 }
  ];
}
function frascoSemaforo(pct) {
  const t = frascoSemaforoTabla();
  return t.find(x => pct >= x.min) || t[t.length - 1];
}

// Jurisdicción y admin eligen cómo ver «Entregas»: por municipio y hospital, o por unidad de un municipio.
let _frascoMatrizAmbito = "JURIS";
function renderFrascosMatrixAmbito(esJuris) {
  const caja = document.getElementById("frascosMatrixAmbito");
  if (!caja) return;
  caja.hidden = !esJuris;
  if (!esJuris) return;
  const munis = FRASCO_DESTINOS.filter(d => !d.hospital);
  if (_frascoMatrizAmbito !== "JURIS" && !munis.some(d => d.id === _frascoMatrizAmbito)) _frascoMatrizAmbito = "JURIS";
  const porUnidad = _frascoMatrizAmbito !== "JURIS";
  const btn = (id, txt, activo) => `<button type="button" class="frs-ambito-btn" data-ambito="${id}" aria-pressed="${activo}">${txt}</button>`;
  caja.innerHTML = `<div class="frs-ambito-seg" role="group" aria-label="Ver entregas">
      ${btn("JURIS", "Por municipio", !porUnidad)}${btn(porUnidad ? _frascoMatrizAmbito : munis[0].id, "Por unidad", porUnidad)}
    </div>` + (porUnidad ? `<div class="frs-ambito-seg" role="group" aria-label="Municipio de las unidades">
      ${munis.map(d => btn(d.id, d.label, d.id === _frascoMatrizAmbito)).join("")}
    </div>` : "");
  caja.onclick = (e) => {
    const b = e.target.closest(".frs-ambito-btn");
    if (!b || b.dataset.ambito === _frascoMatrizAmbito) return;
    const grupo = b.parentElement.getAttribute("aria-label");
    _frascoMatrizAmbito = b.dataset.ambito;
    renderFrascosMatrixAmbito(true);
    renderFrascosMatrix(_frascoMatrizAmbito);
    const igual = [...caja.querySelectorAll(`[aria-label="${grupo}"] .frs-ambito-btn[aria-pressed="true"]`)][0];
    if (igual) igual.focus();
  };
}

function renderFrascosMatrix(ambito) {
  const table = document.getElementById("frascosMatrixTable");
  if (!table) return;
  const titulo = document.getElementById("frascosMatrixTitle");
  if (titulo) titulo.textContent = (ambito === "JURIS" ? "Entregas por municipio y hospital (frascos)" : "Entregas por unidad (frascos)")
    + (esCovid() ? ` · ${vacunaEtiqueta()}` : "");
  const { columnas, valor, meta, numeros } = frascoMatrizDatos(ambito);
  const cab = columnas.map(c => `<th class="c">${c.label}</th>`).join("");
  const fila = (etq, fn, bold) => `<tr class="${bold ? "frs-bold" : ""}"><th class="frs-rowlbl">${etq}</th>`
    + columnas.map(c => `<td class="c">${fn(c.key)}</td>`).join("")
    + `<td class="c frs-bold">${fn(null)}</td></tr>`;
  const suma = (fn) => columnas.reduce((s, c) => s + fn(c.key), 0);
  const cuerpo = numeros.map(n => fila(frascoOrdinal(n), k => {
    const v = k === null ? suma(kk => valor(n, kk)) : valor(n, k);
    return v ? frascoFmt(v) : "";
  })).join("");
  const entregado = k => numeros.reduce((s, n) => s + (k === null ? suma(kk => valor(n, kk)) : valor(n, k)), 0);
  const metaFr = k => frascoTopeMeta(meta(k));
  const claves = [...columnas.map(c => c.key), null];
  // COVID-19: mismas cuentas que «Control por marca»
  const control = esCovid() ? covidControlFilas(ambito === "JURIS", ambito) : null;
  const deControl = (k, campo) => control.filter(f => k === null || f.key === k).reduce((s, f) => s + f[campo], 0);
  const otraMarca = _marcaCovid === "PFIZER" ? "Moderna" : "Pfizer";
  const otros = k => deControl(k, _marcaCovid === "PFIZER" ? "fM" : "fP");
  const faltanFr = k => control ? deControl(k, _marcaCovid === "PFIZER" ? "faltaP" : "faltaM")
    : Math.max(0, (k === null ? suma(metaFr) : metaFr(k)) - entregado(k));
  const pctDe = k => {
    if (control) { const m = deControl(k, "meta"); return m ? Math.round(deControl(k, "eq") * 100 / m) : null; }
    const m = k === null ? suma(meta) : meta(k);
    return m ? Math.round(entregado(k) * dosisFrasco() * 100 / m) : null;
  };
  const etiqueta = k => (k === null ? "TOTAL" : columnas.find(c => c.key === k).label);
  const pill = (pct) => {
    if (pct === null) return "—";
    const t = frascoSemaforo(pct);
    return `<span class="frs-sem frs-sem--${t.tono}" title="${t.texto}"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${pct}%<span class="vl-sr"> · ${t.texto}</span></span>`;
  };
  const fmtFr = k => frascoFmt(k === null ? suma(metaFr) : metaFr(k));
  table.innerHTML = `<thead><tr><th></th>${cab}<th class="c">TOTAL</th></tr></thead>
    <tbody>${cuerpo}
    <tr class="frs-cmp frs-cmp--ini"><th class="frs-rowlbl">META (frascos)</th>${claves.map(k => `<td class="c">${fmtFr(k)}</td>`).join("")}</tr>
    <tr class="frs-cmp"><th class="frs-rowlbl">FRASCOS ENTREGADOS</th>${claves.map(k => { const v = entregado(k); return `<td class="c">${v ? frascoFmt(v) : "0"}</td>`; }).join("")}</tr>
    ${control ? `<tr class="frs-cmp"><th class="frs-rowlbl">FRASCOS DE ${otraMarca.toUpperCase()} (misma meta)</th>${claves.map(k => `<td class="c">${frascoFmt(otros(k))}</td>`).join("")}</tr>` : ""}
    <tr class="frs-cmp"><th class="frs-rowlbl">FALTAN POR RECIBIR${control ? ` (si es ${_marcaCovid === "PFIZER" ? "Pfizer" : "Moderna"})` : ""}</th>${claves.map(k => { const f = faltanFr(k); return `<td class="c">${f ? frascoFmt(f) : "0"}</td>`; }).join("")}</tr>
    <tr class="frs-cmp frs-cmp--fin"><th class="frs-rowlbl">AVANCE DE LA ENTREGA</th>${claves.map(k => `<td class="c">${pill(pctDe(k))}</td>`).join("")}</tr>
    ${fila(esCovid() ? "Meta + pérdida (dosis)" : "Meta (dosis)", k => frascoFmt(k === null ? suma(meta) : meta(k)), false).replace('<tr class="">', '<tr class="frs-ref">')}
    ${fila(control ? "Dosis equivalentes entregadas (ambas marcas)" : "Dosis equivalentes entregadas", k => frascoFmt(control ? deControl(k, "eq") : entregado(k) * dosisFrasco()), false).replace('<tr class="">', '<tr class="frs-ref">')}</tbody>`;
  // Comparación visual: frascos entregados contra la meta en frascos, por destino y total
  const cmp = document.getElementById("frascosCompara");
  if (cmp) {
    cmp.innerHTML = [null, ...claves.slice(0, -1)].map(k => {
      const mf = k === null ? suma(metaFr) : metaFr(k), ent = entregado(k);
      const pct = pctDe(k), t = pct === null ? null : frascoSemaforo(pct);
      return `<li class="frs-cmp-item${k === null ? " frs-cmp-item--tot" : ""}">
        <div class="frs-cmp-cab"><b>${etiqueta(k)}</b>${t ? `<span class="frs-sem frs-sem--${t.tono}"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${pct}%<span class="vl-sr"> · ${t.texto}</span></span>` : ""}</div>
        <div class="frs-cmp-barra" role="img" aria-label="${etiqueta(k)}: ${frascoFmt(ent)} de ${frascoFmt(mf)} frascos"><span class="frs-cmp-fill frs-cmp-fill--${t ? t.tono : "bajo"}" style="width:${Math.min(100, pct || 0)}%"></span></div>
        <div class="frs-cmp-num"><span><b>${frascoFmt(ent)}</b> entregados</span><span>de <b>${frascoFmt(mf)}</b> frascos de meta</span>${control ? `<span>${otraMarca}: <b>${frascoFmt(otros(k))}</b></span>` : ""}<span>faltan <b>${frascoFmt(faltanFr(k))}</b></span></div>
      </li>`;
    }).join("");
  }
  const leyenda = document.getElementById("frascosMatrixLegend");
  if (leyenda) {
    leyenda.innerHTML = frascoSemaforoTabla().map(t => `<li><span class="frs-sem frs-sem--${t.tono}"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${t.rango}</span> ${t.texto}</li>`).join("");
  }
}

async function exportFrascosExcel() {
  try {
    const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
    const ambitos = esJuris
      ? [["JURIS", "Jurisdicción"], ...FRASCO_DESTINOS.filter(d => !d.hospital).map(d => [d.id, d.label])]
      : (() => { const m = document.getElementById("adminInfluenzaMuni").value; return [[m, m]]; })();
    const wb = new ExcelJS.Workbook();
    const campana = document.getElementById("metaCampaignSelect").value;
    const fuente = { name: "Arial Nova", size: 12 };
    const borde = { style: "thin", color: { argb: "FF888888" } };
    const bordes = { top: borde, left: borde, bottom: borde, right: borde };

    ambitos.forEach(([ambito, nombre]) => {
      const { columnas, valor, meta, numeros } = frascoMatrizDatos(ambito);
      if (!columnas.length) return;
      const ws = wb.addWorksheet(nombre.substring(0, 31));
      const nCol = columnas.length + 2;
      const letra = (i) => ws.getColumn(i).letter;
      ws.getCell(1, 1).value = `Distribución de frascos de ${vacunaEtiqueta()} ${campana} — ${ambito === "JURIS" ? "Jurisdicción Sanitaria 1" : nombre}`;
      ws.getCell(1, 1).font = { ...fuente, bold: true, size: 14 };
      ws.getColumn(1).width = 26;

      const hRow = 3;
      columnas.forEach((c, i) => { ws.getCell(hRow, i + 2).value = c.label; });
      ws.getCell(hRow, nCol).value = "TOTAL";
      for (let c = 2; c <= nCol; c++) {
        const cell = ws.getCell(hRow, c);
        cell.font = { ...fuente, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF633E55" } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = bordes;
        ws.getColumn(c).width = c === nCol ? 12 : 14;
      }
      ws.getRow(hRow).height = 48;

      const etiqueta = (r, txt) => {
        const cell = ws.getCell(r, 1);
        cell.value = txt;
        cell.font = { ...fuente, bold: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3C3C3" } };
        cell.border = bordes;
      };
      const primera = hRow + 1;
      numeros.forEach((n, idx) => {
        const r = primera + idx;
        etiqueta(r, frascoOrdinal(n));
        columnas.forEach((c, i) => {
          const cell = ws.getCell(r, i + 2);
          const v = valor(n, c.key);
          cell.value = v || null;
          cell.font = fuente;
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB88EA8" } };
          cell.border = bordes;
          cell.alignment = { horizontal: "center" };
        });
        const tot = ws.getCell(r, nCol);
        tot.value = { formula: `SUM(B${r}:${letra(nCol - 1)}${r})` };
        tot.font = { ...fuente, bold: true };
        tot.border = bordes;
        tot.alignment = { horizontal: "center" };
      });
      const ultima = primera + numeros.length - 1;
      const rMeta = ultima + 1;
      const rMetaF = ultima + 2;
      const rTot = ultima + 3;
      etiqueta(rMeta, esCovid() ? "META + PÉRDIDA (dosis 0.5 mL)" : "META (dosis)");
      etiqueta(rMetaF, "META (frascos)");
      etiqueta(rTot, "TOTAL ENTREGADO");
      columnas.forEach((c, i) => {
        const col = letra(i + 2);
        const m = ws.getCell(rMeta, i + 2);
        m.value = meta(c.key) || null;
        // Meta en frascos = dosis / 10 hacia arriba (el último frasco puede quedar abierto); es la que se compara.
        const mf = ws.getCell(rMetaF, i + 2);
        mf.value = { formula: `IF(${col}${rMeta}>0,ROUNDUP(${col}${rMeta}/${dosisFrasco()},0),"")` };
        const t = ws.getCell(rTot, i + 2);
        t.value = { formula: `IF(SUM(${col}${primera}:${col}${ultima})=0,"-",SUM(${col}${primera}:${col}${ultima}))` };
      });
      const cl = letra(nCol);
      const ultCol = letra(nCol - 1);
      ws.getCell(rMeta, nCol).value = { formula: `SUM(B${rMeta}:${ultCol}${rMeta})` };
      ws.getCell(rMetaF, nCol).value = { formula: `SUM(B${rMetaF}:${ultCol}${rMetaF})` };
      ws.getCell(rTot, nCol).value = { formula: `SUM(${cl}${primera}:${cl}${ultima})` };
      [rMeta, rMetaF, rTot].forEach(r => {
        for (let c = 2; c <= nCol; c++) {
          const cell = ws.getCell(r, c);
          cell.font = { ...fuente, bold: true };
          cell.border = bordes;
          cell.alignment = { horizontal: "center" };
        }
      });
      // Formato condicional del TOTAL ENTREGADO contra la META (frascos): verde = meta cubierta al 100 %,
      // rojo = rebasa la meta, ámbar = entrega en curso (aún no la cubre). Sin meta o sin entregas no se pinta.
      const verde = { type: "pattern", pattern: "solid", bgColor: { argb: "FFC6EFCE" } };
      const rojo = { type: "pattern", pattern: "solid", bgColor: { argb: "FFFFC7CE" } };
      const ambar = { type: "pattern", pattern: "solid", bgColor: { argb: "FFFFEB9C" } };
      const ref = `B${rTot}:${cl}${rTot}`;
      const ini = `B${rTot}`, mini = `B${rMetaF}`;
      ws.addConditionalFormatting({ ref, rules: [
        { type: "expression", priority: 1, formulae: [`AND(ISNUMBER(${ini}),N(${mini})>0,${ini}=${mini})`], style: { fill: verde, font: { bold: true, color: { argb: "FF006100" } } } },
        { type: "expression", priority: 2, formulae: [`AND(ISNUMBER(${ini}),N(${mini})>0,${ini}>${mini})`], style: { fill: rojo, font: { bold: true, color: { argb: "FF9C0006" } } } },
        { type: "expression", priority: 3, formulae: [`AND(ISNUMBER(${ini}),N(${mini})>0,${ini}<${mini})`], style: { fill: ambar, font: { bold: true, color: { argb: "FF9C5700" } } } }
      ] });
      // Leyenda para quien abre el archivo
      const ley = ws.getCell(rTot + 2, 1);
      ley.value = "Verde: meta cubierta al 100 % · Ámbar: entrega en curso · Rojo: rebasa la meta (frascos)";
      ley.font = { ...fuente, size: 10, italic: true, color: { argb: "FF555555" } };
      ws.views = [{ state: "frozen", xSplit: 1, ySplit: hRow }];
    });

    if (!wb.worksheets.length) {
      showToast("No hay unidades para exportar.", false, "bad");
      return;
    }
    const buffer = await wb.xlsx.writeBuffer();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    link.download = esCovid() ? `Distribucion_Frascos_COVID_${_marcaCovid}_${campana}.xlsx` : `Distribucion_Frascos_Influenza_${campana}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Excel de distribución descargado.", true, "good");
  } catch (err) {
    console.error("Error al exportar la distribución de frascos:", err);
    showToast("Error al generar el Excel de distribución.", false, "bad");
  }
}

// ─── Dosis aplicadas por destino (el hospital cuenta aparte de QUERETARO) ──

// Destino (municipio u hospital) de una CLUES. Se deduce de la unidad, no del municipio guardado en la
// captura, para comparar siempre contra el mismo reparto (que también va por CLUES).
function frascoDestinoDeClues(clues, municipioCaptura) {
  const hosp = FRASCO_DESTINOS.find(d => d.hospital && d.clues === clues);
  if (hosp) return hosp.id;
  const u = _allUnidades.find(x => x.clues === clues);
  return String((u && u.municipio) || municipioCaptura || "").toUpperCase();
}

// Dosis de una captura semanal: la misma suma de todos los rubros que usa Meta-Logro como «logro».
function frascoDosisDeCaptura(c) {
  return Object.values((c && c.valores) || {}).reduce((s, v) => s + Number(v || 0), 0);
}

function frascoDosisAplicadas(destId) {
  let total = 0;
  _adminCapturasArray.forEach(c => {
    if (frascoDestinoDeClues(c.clues, c.municipio) === destId) total += frascoDosisDeCaptura(c);
  });
  return total;
}

// Compara lo REPARTIDO a una unidad con lo que captura cada semana en Meta-Logro (dosis aplicadas).
// filasFrascos: sus renglones de reparto; capturas: sus capturas semanales de la campaña.
function frascoBalance(filasFrascos, capturas) {
  const recibidos = (filasFrascos || []).reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
  const dosisRecibidas = recibidos * DOSIS_POR_FRASCO;
  let aplicadas = 0, ultima = "";
  (capturas || []).forEach(c => {
    aplicadas += frascoDosisDeCaptura(c);
    if (c.fecha && c.fecha > ultima) ultima = c.fecha;
  });
  const existencia = dosisRecibidas - aplicadas;
  let estado = "ok";
  if (aplicadas > dosisRecibidas) estado = "excede";
  else if (!recibidos && !aplicadas) estado = "vacio";
  else if (recibidos && existencia === 0) estado = "agotado";
  return { recibidos, dosisRecibidas, aplicadas, existencia, ultima, estado,
    aprov: dosisRecibidas > 0 ? aplicadas * 100 / dosisRecibidas : null };
}

function frascoEstadoBalanceHtml(b) {
  if (b.estado === "excede") {
    const txt = b.recibidos ? `Aplicó ${frascoFmt(b.exceso != null ? b.exceso : b.aplicadas - b.dosisRecibidas)} dosis de más` : "Aplicó sin reparto";
    return `<span class="frs-estado frs-estado--excede" title="Capturó más dosis aplicadas de las que le repartieron">${txt}</span>`;
  }
  if (b.estado === "vacio") return '<span class="frs-estado frs-estado--vacio">Sin reparto ni captura</span>';
  if (b.estado === "agotado") return '<span class="frs-estado frs-estado--agotado">Sin existencia</span>';
  return '<span class="frs-estado frs-estado--ok">En orden</span>';
}

// Frascos con un decimal y separador de miles (1,877.0)
function frascoFmt1(n) { return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

function frascoFechaCorta(f) {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(f || ""));
  return m ? `${m[2]}/${m[1]}` : "—";
}

// Tabla «Reparto vs. captura semanal», por unidad. Municipal: las unidades de su municipio (todas);
// Jurisdicción: toda unidad que ya tenga reparto o captura.
function renderFrascosBalance() {
  const tbody = document.getElementById("frascosBalanceTbody");
  if (!tbody) return;
  const esJuris = ["ADMIN", "JURISDICCIONAL", "VISUALIZADOR_JURISDICCIONAL"].includes(String(USER.rol || "").toUpperCase());
  const muni = document.getElementById("adminInfluenzaMuni")?.value;
  const unidades = esJuris ? _allUnidades.slice() : frascoUnidadesMunicipio(muni || "");
  const orden = FRASCO_DESTINOS.map(d => d.id);
  let filas = unidades.map(u => {
    const destino = frascoDestinoDeClues(u.clues);
    const b = esCovid() ? covidBalanceUnidad(u.clues)
      : frascoBalance(_adminFrascosArray.filter(d => d.clues === u.clues), _adminCapturasArray.filter(c => c.clues === u.clues));
    return { u, destino, b };
  });
  if (esJuris) filas = filas.filter(f => f.b.recibidos || f.b.aplicadas);
  filas.sort((a, b) => (orden.indexOf(a.destino) - orden.indexOf(b.destino)) || String(a.u.clues).localeCompare(String(b.u.clues), "es", { numeric: true }));

  document.getElementById("frascosBalanceTable")?.classList.toggle("frs-covid", esCovid());
  covidAlternarCabecera(document.querySelector("#frascosBalanceTable thead"), esCovid() ? covidTheadUnidades() : null);
  const cab = document.querySelector("#frascosBalanceBox .frs-balance-cab p");
  if (cab) { if (!cab.dataset.inf) cab.dataset.inf = cab.innerHTML; cab.innerHTML = esCovid() ? "Frascos de <b>Moderna y Pfizer</b> repartidos a cada unidad contra las <b>dosis aplicadas</b> que la unidad captura cada semana, cada marca por separado (dosis de 0.5 mL: Moderna 5 por frasco, Pfizer 6; las pediátricas cuentan la mitad). El resguardo es lo entregado menos lo aplicado y menos las <b>dosis desechadas</b> del Movimiento de Biológico. En rojo, la unidad que ya aplicó de una marca más de lo que le repartieron." : cab.dataset.inf; }
  if (esCovid()) return covidRenderUnidades(esJuris, filas);
  const col = document.getElementById("frascosBalanceDestinoTh");
  if (col) col.style.display = esJuris ? "" : "none";
  tbody.innerHTML = filas.length ? filas.map(({ u, destino, b }) => {
    const dest = FRASCO_DESTINOS.find(d => d.id === destino);
    return `<tr class="frs-row" data-estado="${b.estado}">
      <td><b>${u.unidad}</b><br><span class="frs-sub">${u.clues}</span></td>
      <td class="c" style="${esJuris ? "" : "display:none"}">${dest ? dest.label : destino}</td>
      <td class="c">${frascoFmt(b.recibidos)}</td>
      <td class="c frs-muted">${frascoFmt(b.dosisRecibidas)}</td>
      <td class="c"><b>${frascoFmt(b.aplicadas)}</b></td>
      <td class="c ${b.existencia < 0 ? "frs-neg" : ""}">${frascoFmt(b.existencia)}</td>
      <td class="c frs-muted">${b.aprov == null ? "—" : b.aprov.toFixed(1) + "%"}</td>
      <td class="c frs-muted">${frascoFechaCorta(b.ultima)}</td>
      <td class="c">${frascoEstadoBalanceHtml(b)}</td>
    </tr>`;
  }).join("") : `<tr><td colspan="9" class="frs-muted" style="padding:18px;text-align:center">Todavía no hay frascos repartidos ni capturas semanales.</td></tr>`;

  const t = filas.reduce((a, { b }) => ({
    r: a.r + b.recibidos, dr: a.dr + b.dosisRecibidas, ap: a.ap + b.aplicadas }), { r: 0, dr: 0, ap: 0 });
  const tb = frascoBalance([{ cantidad_frascos: t.r }], [{ valores: { t: t.ap } }]);
  const pie = document.getElementById("frascosBalanceTfoot");
  if (pie) pie.innerHTML = `<tr class="frs-total" data-estado="${tb.estado === "excede" ? "excede" : "ok"}">
    <td>TOTAL</td><td class="c" style="${esJuris ? "" : "display:none"}"></td>
    <td class="c">${frascoFmt(t.r)}</td><td class="c">${frascoFmt(t.dr)}</td><td class="c">${frascoFmt(t.ap)}</td>
    <td class="c">${frascoFmt(t.dr - t.ap)}</td><td class="c">${tb.aprov == null ? "—" : tb.aprov.toFixed(1) + "%"}</td><td></td><td></td></tr>`;
}

// Vista de la UNIDAD: lo que le repartieron contra lo que ella misma ha capturado cada semana en Meta-Logro.
// De aquí sale también la existencia que usa el pronóstico de abasto (antes se usaba un valor fijo de 45).
function renderInfluenzaBalanceUnidad() {
  const b = frascoBalance(_influenzaDistribucionCache, _influenzaCapturasCache);
  const box = document.getElementById("influenzaBalanceUnidad");
  if (box) {
    if (!b.recibidos && !b.aplicadas) {
      box.innerHTML = '<div class="frs-balance-nota">Aún no te han repartido frascos de esta campaña. Cuando tu municipio registre la entrega, aquí verás cuánto te tocó y cuánto llevas aplicado.</div>';
    } else {
      const alerta = b.estado === "excede"
        ? `<div class="frs-balance-alerta">⚠️ Llevas <b>${frascoFmt(b.aplicadas)} dosis aplicadas</b> y solo te repartieron <b>${frascoFmt(b.dosisRecibidas)}</b>${b.recibidos ? "" : " (sin reparto registrado)"}. Avisa a tu municipio para revisar el reparto o la captura.</div>`
        : "";
      box.innerHTML = `<div class="frs-balance">
        <div><span>Frascos que te repartieron</span><b>${frascoFmt(b.recibidos)}</b><small>${frascoFmt(b.dosisRecibidas)} dosis</small></div>
        <div><span>Dosis aplicadas (tus capturas)</span><b>${frascoFmt(b.aplicadas)}</b><small>${b.aprov == null ? "" : b.aprov.toFixed(1) + "% de lo repartido"}</small></div>
        <div data-estado="${b.estado}"><span>Existencia estimada</span><b>${frascoFmt(Math.max(0, b.existencia))}</b><small>dosis${b.ultima ? " · última captura " + frascoFechaCorta(b.ultima) : ""}</small></div>
      </div>${alerta}`;
    }
  }
  return b;
}

// ─── Resumen de meta de la UNIDAD (pestaña «Resumen de meta» del panel de Influenza) ───────────────────────
// Todo se calcula con lo que ya se cargó (metas, capturas semanales, reparto de frascos): sin consultas nuevas.
function influenzaResumenCalcular() {
  const metas = _influenzaMetasCache || {};
  const hoy = (typeof todayYmdLocal === "function") ? todayYmdLocal() : new Date().toISOString().slice(0, 10);
  const logroPorRubro = {};
  INFLUENZA_RUBROS.forEach(r => { logroPorRubro[r.id] = 0; });
  const porSemana = {};
  _influenzaCapturasCache.forEach(c => {
    let dosis = 0;
    INFLUENZA_RUBROS.forEach(r => {
      const v = Number((c.valores || {})[r.id] || 0);
      logroPorRubro[r.id] += v;
      dosis += v;
    });
    porSemana[c.fecha] = (porSemana[c.fecha] || 0) + dosis;
  });
  const metaDe = (r) => Number(metas[r.id] || 0);
  const metaTotal = INFLUENZA_RUBROS.reduce((s, r) => s + metaDe(r), 0);
  const logro = INFLUENZA_RUBROS.reduce((s, r) => s + logroPorRubro[r.id], 0);
  const pendiente = Math.max(0, metaTotal - logro);
  const conMeta = INFLUENZA_RUBROS.filter(r => metaDe(r) > 0);
  const cumplidos = conMeta.filter(r => logroPorRubro[r.id] >= metaDe(r)).length;

  const semanas = generateCampaignWeeks();
  const reportadas = new Set(_influenzaCapturasCache.map(c => c.fecha));
  const reportadasN = semanas.filter(w => reportadas.has(w.fecha)).length;
  const atrasadas = semanas.filter(w => w.fecha < hoy && !reportadas.has(w.fecha)).length;
  const restantes = semanas.filter(w => w.fecha >= hoy && !reportadas.has(w.fecha)).length;

  const t0 = Date.parse((_campaignConfig.fecha_inicio || "") + "T12:00:00");
  const t1 = Date.parse((_campaignConfig.fecha_fin || "") + "T12:00:00");
  const t = Date.parse(hoy + "T12:00:00");
  const esperadoPct = (t1 > t0) ? Math.max(0, Math.min(100, (t - t0) * 100 / (t1 - t0))) : 0;
  const avancePct = metaTotal > 0 ? logro * 100 / metaTotal : 0;

  let mejor = null;
  Object.keys(porSemana).forEach(f => { if (!mejor || porSemana[f] > mejor.dosis) mejor = { fecha: f, dosis: porSemana[f] }; });
  const ultima = _influenzaCapturasCache.reduce((u, c) => (c.fecha > u ? c.fecha : u), "");

  return {
    metas, logroPorRubro, metaTotal, logro, pendiente, conMeta: conMeta.length, cumplidos,
    totalSemanas: semanas.length, reportadasN, atrasadas, restantes,
    esperadoPct, avancePct, mejor, ultima, hoy,
    ritmoProm: reportadasN ? Math.round(logro / reportadasN) : 0,
    ritmoNecesario: (pendiente > 0 && restantes > 0) ? Math.ceil(pendiente / restantes) : null
  };
}

function renderInfluenzaResumenUnidad() {
  const kpis = document.getElementById("influenzaResumenKpis");
  const grupos = document.getElementById("influenzaResumenGrupos");
  if (!kpis || !grupos) return;
  aplicarSelectorResumen();
  if (_resumenVacuna === "COVID" && _covidMetaUnidadCache && window.CovidCaptura) { renderCovidResumenUnidad(); return; }
  const sub = document.getElementById("influenzaResumenSub");
  const c = influenzaResumenCalcular();
  const pct = (n) => (Math.round(n * 10) / 10).toFixed(1) + "%";

  if (sub) sub.textContent = `Campaña ${campaignSeasonLabel()} · corte al ${influenzaFechaCorta(c.hoy)} · ${USER?.unidad || ""}`;

  if (!c.metaTotal) {
    kpis.innerHTML = '<div class="frs-balance-nota">Tu unidad aún no tiene meta asignada para esta campaña. Cuando tu municipio la registre, aquí verás tu avance, tu ritmo y el detalle por grupo.</div>';
    grupos.innerHTML = "";
    const t4 = document.getElementById("ipResS4Card");
    if (t4) t4.hidden = true;
    return;
  }

  const diff = c.avancePct - c.esperadoPct;
  const tono = diff >= -5 ? "good" : (diff >= -15 ? "warn" : "bad");
  const kpi = (label, valor, nota, data) => `<div class="ip-kpi"${data ? ` data-tone="${data}"` : ""}><span class="ip-kpi-l">${label}</span><b>${valor}</b><small>${nota || "&nbsp;"}</small></div>`;
  const semNota = c.atrasadas ? `${c.atrasadas} ${c.atrasadas === 1 ? "semana sin reporte" : "semanas sin reporte"}` : "Al corriente";
  const ritmoNota = c.ritmoNecesario != null
    ? `Para cumplir necesitas ${frascoFmt(c.ritmoNecesario)} dosis/sem`
    : (c.pendiente > 0 ? "La campaña ya no tiene semanas por reportar" : "Meta cumplida");

  kpis.innerHTML = `
    <div class="ip-kpis">
      ${kpi("Meta de la campaña", frascoFmt(c.metaTotal), `${c.conMeta} grupos con meta · ≈ ${frascoFmt(Math.ceil(c.metaTotal / DOSIS_POR_FRASCO))} frascos`)}
      ${kpi("Dosis aplicadas", frascoFmt(c.logro), c.ultima ? "Última captura: semana del " + influenzaRangoTexto(c.ultima) : "Aún sin capturas")}
      ${kpi("Avance de tu meta", pct(c.avancePct), `Esperado a hoy: ${pct(c.esperadoPct)}`, tono)}
      ${kpi("Meta pendiente", frascoFmt(c.pendiente), `≈ ${frascoFmt(Math.ceil(c.pendiente / DOSIS_POR_FRASCO))} frascos por aplicar`)}
      ${kpi("Semanas reportadas", `${c.reportadasN} de ${c.totalSemanas}`, semNota, c.atrasadas ? "warn" : "good")}
      ${kpi("Ritmo promedio", `${frascoFmt(c.ritmoProm)} <small class="ip-unit-inline">dosis/sem</small>`, ritmoNota)}
      ${kpi("Mejor semana", c.mejor ? frascoFmt(c.mejor.dosis) : "—", c.mejor ? "Semana del " + influenzaRangoTexto(c.mejor.fecha) : "Aún sin capturas")}
      ${kpi("Grupos con meta cumplida", `${c.cumplidos} de ${c.conMeta}`, c.cumplidos === c.conMeta && c.conMeta ? "Todos cumplidos" : "Grupos que ya alcanzaron su meta")}
    </div>
    <div class="ip-progress-wrap">
      <div class="ip-progress-top"><span>Avance real <b>${pct(c.avancePct)}</b></span><span>Esperado a hoy <b>${pct(c.esperadoPct)}</b></span></div>
      <div class="ip-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, c.avancePct))}" aria-label="Avance de tu meta">
        <div class="ip-progress-fill" data-tone="${tono}" style="width:${Math.min(100, c.avancePct).toFixed(1)}%"></div>
        <div class="ip-progress-mark" style="left:${Math.min(100, c.esperadoPct).toFixed(1)}%" title="Avance esperado a hoy"></div>
      </div>
    </div>`;

  // Avance por grupo (se suman las edades de cada grupo, en el orden de la plantilla oficial)
  const orden = [];
  const porGrupo = {};
  INFLUENZA_RUBROS.forEach(r => {
    if (!porGrupo[r.grupo]) { porGrupo[r.grupo] = { grupo: r.grupo, categoria: r.categoria, meta: 0, logro: 0 }; orden.push(r.grupo); }
    porGrupo[r.grupo].meta += Number(c.metas[r.id] || 0);
    porGrupo[r.grupo].logro += c.logroPorRubro[r.id];
  });
  const filas = orden.map(g => porGrupo[g]).filter(g => g.meta > 0 || g.logro > 0);
  const filaHtml = (g) => {
    const p = g.meta > 0 ? g.logro * 100 / g.meta : null;
    const tonoG = p == null ? "" : (p >= 100 ? "good" : (p >= c.esperadoPct - 5 ? "good" : (p >= c.esperadoPct - 15 ? "warn" : "bad")));
    return `<tr>
      <th scope="row"><span class="ip-g-n">${escapeHtml(g.grupo)}</span><span class="ip-g-c">${escapeHtml(g.categoria)}</span></th>
      <td class="c">${frascoFmt(g.meta)}</td>
      <td class="c"><b>${frascoFmt(g.logro)}</b></td>
      <td class="ip-g-bar"><div class="ip-bar-mini" aria-hidden="true"><i data-tone="${tonoG}" style="width:${p == null ? 0 : Math.min(100, p).toFixed(1)}%"></i></div><span>${p == null ? "Sin meta" : pct(p)}</span></td>
    </tr>`;
  };
  grupos.innerHTML = `<table class="ip-table">
    <caption class="sr-only">Meta y dosis aplicadas por grupo de población</caption>
    <thead><tr><th scope="col">Grupo</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col">Avance</th></tr></thead>
    <tbody>${filas.map(filaHtml).join("")}</tbody>
    <tfoot><tr><th scope="row">Total</th><td class="c">${frascoFmt(c.metaTotal)}</td><td class="c"><b>${frascoFmt(c.logro)}</b></td><td class="ip-g-bar"><span>${pct(c.avancePct)}</span></td></tr></tfoot>
  </table>`;
  pintarDetalleMensualUnidad("INFLUENZA");
}

// Meta de COVID-19 de la unidad (la lee de covid_metas; el hospital usa la de su destino). Si no tiene, el botón no sale.
let _covidMetaUnidadCache = null;
// Entregas de frascos de la unidad: "cargando" | "ok" | "error". Sin leerlas NO se muestra «0 recibidas».
let _covidDistEstado = "cargando";
let _covidDistClave = "";

async function covidCargarFrascosUnidad(campana) {
  const clave = `${campana}|${USER.clues}`;
  if (_covidDistClave !== clave) { _covidDistClave = clave; _covidDistUnidad = []; _covidDistEstado = "cargando"; }
  else if (_covidDistEstado === "error") _covidDistEstado = "cargando";
  try {
    const d = await AppService.call("getcovid_distribucion", { anio_campana: campana, clues: USER.clues }, { silent: true });
    if (!d || d.ok === false) throw new Error((d && d.error) || "sin respuesta");
    _covidDistUnidad = d.data || [];
    _covidDistEstado = "ok";
  } catch (e) {
    if (_covidDistEstado !== "ok") _covidDistEstado = "error";   // si ya se habían leído, se conservan
  }
}

async function covidReintentarFrascos(campana) {
  const lectura = covidCargarFrascosUnidad(campana);   // deja el estado en «cargando» antes de repintar
  renderCovidCaptura();
  await lectura;
  renderCovidCaptura();
  renderInfluenzaResumenUnidad();
}

async function covidCargarMetaUnidad(campana) {
  const btn = document.getElementById("btnExportMetaCovidUnidad");
  _covidMetaUnidadCache = null;
  if (btn) btn.style.display = "none";
  try {
    const res = await AppService.call("getcovid_metas", { anio_campana: campana }, { silent: true });
    const filas = (res && res.data) || [];
    const X = window.CovidMetasExport;
    const destino = X ? Object.keys(X.CLUES_HOSPITALES).find(k => X.CLUES_HOSPITALES[k] === USER.clues) : null;
    const propia = filas.find(r => r.clues === USER.clues);
    const delDestino = destino ? filas.find(r => !r.clues && String(r.municipio).toUpperCase() === destino) : null;
    const metas = (delDestino && delDestino.metas) || (propia && propia.metas) || null;
    if (metas && CovidFrascos.RUBROS.some(r => Number(metas[r.id] || 0) > 0)) {
      _covidMetaUnidadCache = { metas, registros: filas };
      if (btn) btn.style.display = "";
      await covidCargarFrascosUnidad(campana);
      try {
        const x = await AppService.call("getcovid_desechadas", { anio_campana: campana, clues: USER.clues }, { silent: true });
        _covidDesUnidad = (x && x.data) || [];
      } catch (e) { _covidDesUnidad = []; }
    }
  } catch (e) { /* sin meta de COVID-19 visible: el botón queda oculto */ }
  renderCovidCaptura();
  actualizarMenuExportMeta();
  renderInfluenzaResumenUnidad();
}

// ─── Reporte mensual por semana (meses ya cerrados): Influenza y COVID-19 en un mismo libro ─────────────
/** Meses de la campaña cuya última semana ya terminó, del más reciente al más antiguo: [{ mes:'2026-11', nombre, semanas }]. */
function mesesCerradosCampana() {
  const hoy = new Date().toLocaleDateString("en-CA");
  const R = window.InfluenzaReglas;
  const porMes = {};
  generateCampaignWeeks().forEach(w => { (porMes[w.fecha.slice(0, 7)] = porMes[w.fecha.slice(0, 7)] || []).push(w); });
  return Object.keys(porMes).sort().reverse().map(mes => {
    const semanas = porMes[mes].map(w => ({ fecha: w.fecha, semana: w.semana, corte: !!w.corte, rango: influenzaRangoTexto(w.fecha) }));
    const ultima = semanas[semanas.length - 1].fecha;
    const fin = R ? R.rangoSemana(ultima, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin).hasta : ultima;
    const [y, m] = mes.split("-").map(Number);
    return { mes, nombre: `${INF_MESES_LARGOS[m - 1]} ${y}`, semanas, fin };
  }).filter(x => x.fin < hoy);
}

/** Selector «Mes del reporte» del historial: conserva el mes elegido; por omisión, el último cerrado. */
function pintarSelectorMesReporte() {
  const sel = document.getElementById("repMesSelect");
  const btn = document.getElementById("btnRepMes");
  if (!sel || !btn) return;
  const meses = mesesCerradosCampana();
  const previo = sel.value;
  sel.innerHTML = meses.length
    ? meses.map(x => `<option value="${x.mes}">${x.nombre.charAt(0).toUpperCase() + x.nombre.slice(1)}</option>`).join("")
    : '<option value="">Aún no hay meses cerrados</option>';
  if (meses.some(x => x.mes === previo)) sel.value = previo;
  sel.disabled = btn.disabled = !meses.length;
  btn.onclick = async () => {
    btn.disabled = true;
    try { await exportReporteMensualUnidad(sel.value); } finally { btn.disabled = false; }
  };
}

async function exportReporteMensualUnidad(mes) {
  const x = mesesCerradosCampana().find(m => m.mes === mes);
  if (!x) { showToast("Ese mes todavía no está cerrado.", false, "warn"); return; }
  try {
    showToast(`Generando el reporte de ${x.nombre}...`, true, "info");
    await window.ensureLibsLoaded("exceljs");
    const response = await fetch(encodeURI("./Formatos/PLANTILLA REPORTE POR SEMANA.xlsx"));
    if (!response.ok) throw new Error("No se pudo cargar la plantilla de reporte semanal.");
    const covid = _covidCapturasCache || [];
    const conCovid = !!_covidMetaUnidadCache || covid.some(c => String(c.fecha).slice(0, 7) === mes);
    let plantillaCovid = null;
    if (conCovid) {
      const respCov = await fetch(encodeURI(COVID_PLANTILLA_URL));
      if (!respCov.ok) throw new Error("No se pudo cargar la plantilla de COVID-19.");
      plantillaCovid = await respCov.arrayBuffer();
    }
    const wb = await window.InfluenzaMetaLogroExport.construirLibroMensual({
      ExcelJS, plantillaCovid, plantilla: await response.arrayBuffer(), rubroIds: INFLUENZA_RUBROS.map(r => r.id),
      semanas: x.semanas, mes, influenza: _influenzaCapturasCache || [], covid: conCovid ? covid : null, covidRubros: CovidFrascos.RUBROS,
      unidad: USER.unidad, clues: USER.clues, mesNombre: x.nombre, temporada: campaignSeasonLabel()
    });
    descargarLibroXlsx(await hojasCarta(wb).xlsx.writeBuffer(), `Reporte_mensual_${mes}_${String(USER.unidad || "").replace(/[^\p{L}\p{N}]+/gu, "_")}_${USER.clues}.xlsx`);
    showToast(`Reporte de ${x.nombre} descargado.`, true, "good");
  } catch (err) {
    console.error("Error al exportar el reporte mensual:", err);
    showToast("No se pudo generar el reporte mensual.", false, "bad");
  }
}

// Todo libro sale listo para imprimir en carta: cada hoja ajustada a lo ancho (y a una hoja si la plantilla así lo pide)
function hojasCarta(wb) {
  wb.worksheets.forEach(ws => {
    const p = ws.pageSetup;
    p.paperSize = 1;
    if (!p.fitToPage) {
      p.fitToPage = true;
      p.fitToWidth = 1;
      p.fitToHeight = p.printArea ? 1 : 0;
    }
  });
  return wb;
}

function historialNombreArchivo(ext) {
  return `Mis_reportes_${String(USER.unidad || "").replace(/[^\p{L}\p{N}]+/gu, "_")}_${todayYmdLocal()}.${ext}`;
}

// Los reportes de la unidad por vacuna, del más antiguo al más reciente, según la ficha elegida en el historial
function historialPorVacuna() {
  const semanas = new Map(generateCampaignWeeks().map(w => [w.fecha, w]));
  const guardado = (r) => (r.updated_at ? new Date(r.updated_at).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : "");
  const base = (r, folio) => {
    const w = semanas.get(r.fecha);
    return [w ? `${w.semana}${w.corte ? " (corte)" : ""}` : "", influenzaRangoTexto(r.fecha), folio];
  };
  const orden = (lista) => [...(lista || [])].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const grupos = [];
  if (_histVacuna !== "COVID") {
    const filas = orden(_influenzaCapturasCache).map(r => [...base(r, influenzaFolio(r)), _infTotalDosis(r), r.capturado_por || "", guardado(r)]);
    if (filas.length) grupos.push({
      vacuna: "Influenza", cols: ["Semana", "Periodo", "Folio", "Dosis", "Capturó", "Guardado"], filas,
      total: ["Total", `${filas.length} reportes`, "", filas.reduce((s, x) => s + x[3], 0), "", ""]
    });
  }
  if (_histVacuna !== "INFLUENZA") {
    const filas = orden(_covidCapturasCache).map(r => {
      const t = _covTotales(r);
      return [...base(r, covidFolio(r)), t.total, t.moderna, t.pfizer, r.capturado_por || "", guardado(r)];
    });
    if (filas.length) grupos.push({
      vacuna: "COVID-19", cols: ["Semana", "Periodo", "Folio", "Dosis", "Moderna", "Pfizer", "Capturó", "Guardado"], filas,
      total: ["Total", `${filas.length} reportes`, "", ...[3, 4, 5].map(i => filas.reduce((s, x) => s + x[i], 0)), "", ""]
    });
  }
  return grupos;
}

async function historialPdfUnidad() {
  const grupos = historialPorVacuna();
  if (!grupos.length) { showToast("Todavía no hay reportes para exportar.", false, "warn"); return; }
  try {
    await window.ensureJsPdfLoaded();
    const miles = (v) => (typeof v === "number" ? v.toLocaleString("es-MX") : String(v));
    const pesos = { Semana: 0.8, Periodo: 1.5, Folio: 2, "Capturó": 2.4 };
    const doc = window.RdaPdf.reporte(window.jspdf.jsPDF, {
      ...(await window.RdaPdf.logos()),
      rotulo: "TEMPORADA INVERNAL",
      titulo: "Mis reportes semanales",
      subtitulo: `${USER.unidad}  |  ${USER.clues}  |  Campaña ${campaignSeasonLabel()}`,
      corte: new Date().toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }),
      corteRotulo: "GENERADO EL",
      tarjetas: grupos.flatMap(g => [
        { etiqueta: `Reportes de ${g.vacuna}`, valor: miles(g.filas.length) },
        { etiqueta: `Dosis de ${g.vacuna}`, valor: miles(g.total[3]) }
      ]),
      bloques: grupos.map(g => ({
        tipo: "tabla", titulo: g.vacuna,
        cols: g.cols.map(t => ({ t, peso: pesos[t] || 1, al: t === "Capturó" || t === "Folio" ? "izq" : "centro" })),
        filas: g.filas.map(x => ({ c: x.map(miles) })).concat({ c: g.total.map(miles), total: true })
      }))
    });
    doc.save(historialNombreArchivo("pdf"));
  } catch (err) {
    console.error("Error al exportar el historial en PDF:", err);
    showToast("No se pudo generar el PDF del historial.", false, "bad");
  }
}
window.historialPdfUnidad = historialPdfUnidad;

async function historialExcelUnidad() {
  const grupos = historialPorVacuna();
  if (!grupos.length) { showToast("Todavía no hay reportes para exportar.", false, "warn"); return; }
  try {
    await window.ensureLibsLoaded("exceljs");
    const wb = new ExcelJS.Workbook();
    grupos.forEach(g => {
      const ws = wb.addWorksheet(g.vacuna, {
        views: [{ state: "frozen", ySplit: 3 }],
        pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, printTitlesRow: "3:3" }
      });
      ws.addRow([`Mis reportes semanales de ${g.vacuna}`]).font = { bold: true, size: 14 };
      ws.addRow([`${USER.unidad}  |  ${USER.clues}  |  Campaña ${campaignSeasonLabel()}`]).font = { color: { argb: "FF64748B" } };
      const cab = ws.addRow(g.cols);
      const filas = g.filas.concat([g.total]).map(x => ws.addRow(x));
      const borde = { style: "thin", color: { argb: "FFE2E8F0" } };
      [cab, ...filas].forEach(row => row.eachCell({ includeEmpty: true }, c => {
        c.border = { top: borde, bottom: borde, left: borde, right: borde };
        c.alignment = { vertical: "middle", horizontal: "center" };
        if (typeof c.value === "number") c.numFmt = "#,##0";
      }));
      [cab, filas[filas.length - 1]].forEach(row => row.eachCell({ includeEmpty: true }, c => {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      }));
      g.cols.forEach((t, i) => { ws.getColumn(i + 1).width = { Semana: 12, Periodo: 18, Folio: 28, "Capturó": 36 }[t] || 12; });
    });
    descargarLibroXlsx(await hojasCarta(wb).xlsx.writeBuffer(), historialNombreArchivo("xlsx"));
  } catch (err) {
    console.error("Error al exportar la lista de reportes:", err);
    showToast("No se pudo generar la lista de reportes.", false, "bad");
  }
}
window.historialExcelUnidad = historialExcelUnidad;

// ─── Exportar del historial (menú único): lista o PDF ────────────────────────────────
function prepararMenuExportHistorial() {
  const wrap = document.getElementById("ipExpHist");
  if (!wrap || wrap.dataset.listo) return;
  wrap.dataset.listo = "1";
  const btn = wrap.querySelector("#btnExportHist");
  const menu = wrap.querySelector("#ipExpHistMenu");
  const cerrar = (foco) => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); if (foco) btn.focus(); };
  btn.addEventListener("click", () => {
    const abrir = menu.hidden;
    menu.hidden = !abrir;
    btn.setAttribute("aria-expanded", String(abrir));
    if (abrir) menu.querySelector("button").focus();
  });
  // En captura: se cierra antes de exportar, para que el menú no salga dentro del PDF del historial.
  menu.addEventListener("click", () => cerrar(true), true);
  wrap.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { e.stopPropagation(); cerrar(true); } });
  document.addEventListener("click", (e) => { if (!menu.hidden && !wrap.contains(e.target)) cerrar(false); });
}

// ─── Exportar metas (menú único): Influenza, COVID-19, ambas o Meta-Logro ─────────────────────────────────────────────
let _covidDistUnidad = [];
let _covidDesUnidad = [];

function actualizarMenuExportMeta() {
  const wrap = document.getElementById("ipExpMeta");
  if (!wrap) return;
  const conInf = INFLUENZA_RUBROS.some(r => Number((_influenzaMetasCache || {})[r.id] || 0) > 0);
  const conCov = !!_covidMetaUnidadCache;
  const vis = { INFLUENZA: true, COVID: conCov, AMBAS: conInf && conCov, LOGRO: true };   // Influenza siempre: sin meta, el aviso lo explica
  wrap.querySelectorAll("[data-exp]").forEach(b => { b.hidden = !vis[b.dataset.exp]; });
  if (!wrap.dataset.listo) {
    wrap.dataset.listo = "1";
    const btn = wrap.querySelector("#btnExportMeta");
    const menu = wrap.querySelector("#ipExpMetaMenu");
    const cerrar = (foco) => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); if (foco) btn.focus(); };
    btn.addEventListener("click", () => {
      const abrir = menu.hidden;
      menu.hidden = !abrir;
      btn.setAttribute("aria-expanded", String(abrir));
      if (abrir) { const p = menu.querySelector("[data-exp]:not([hidden])"); if (p) p.focus(); }
    });
    menu.addEventListener("click", async (e) => {
      const o = e.target.closest("[data-exp]");
      if (!o) return;
      cerrar(true);
      await exportarMetaUnidad(o.dataset.exp);
    });
    wrap.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { e.stopPropagation(); cerrar(true); } });
    document.addEventListener("click", (e) => { if (!menu.hidden && !wrap.contains(e.target)) cerrar(false); });
  }
}

async function exportarMetaUnidad(que) {
  if (que === "LOGRO") return exportInfluenzaExcelOficialUnidad();
  if (que === "INFLUENZA" || que === "AMBAS") await exportInfluenzaMetaUnidadExcel();
  if (que === "COVID" || que === "AMBAS") await exportCovidMetaUnidadExcel();
}

// ─── Resumen de meta de COVID-19 (misma pestaña, selector Influenza | COVID-19) ──────────────────────────
let _resumenVacuna = "INFLUENZA";

function covidResumenCalcular() {
  const metas = _covidMetaUnidadCache.metas;
  const C = window.CovidCaptura;
  const hoy = (typeof todayYmdLocal === "function") ? todayYmdLocal() : new Date().toISOString().slice(0, 10);
  const aplicadas = {};
  const porMarca = { MODERNA: 0, PFIZER: 0 };
  C.RUBROS.forEach(r => { aplicadas[r] = 0; });
  let ultima = "";
  _covidCapturasCache.forEach(c => {
    const t = C.porRubro(c.valores);
    C.RUBROS.forEach(r => { aplicadas[r] += t[r]; });
    C.MARCAS.forEach(m => {
      porMarca[m] += C.RUBROS.reduce((s, r) => s + (Number(c.valores?.[m]?.[r]) || 0) * ((r === "c1" || r === "c2") ? 0.5 : 1), 0);
    });
    if (c.fecha > ultima) ultima = c.fecha;
  });
  const av = CovidFrascos.avanceRubros(metas, aplicadas);
  const semanas = generateCampaignWeeks();
  const reportadas = new Set(_covidCapturasCache.map(c => c.fecha));
  const reportadasN = semanas.filter(w => reportadas.has(w.fecha)).length;
  const atrasadas = semanas.filter(w => w.fecha < hoy && !reportadas.has(w.fecha)).length;
  const t0 = Date.parse((_campaignConfig.fecha_inicio || "") + "T12:00:00");
  const t1 = Date.parse((_campaignConfig.fecha_fin || "") + "T12:00:00");
  const t = Date.parse(hoy + "T12:00:00");
  const esperadoPct = (t1 > t0) ? Math.max(0, Math.min(100, (t - t0) * 100 / (t1 - t0))) : 0;
  const conMeta = av.rubros.filter(r => r.meta > 0);
  return {
    av, aplicadas, porMarca, ultima, hoy, esperadoPct, reportadasN, atrasadas, totalSemanas: semanas.length,
    conMeta: conMeta.length, cumplidos: conMeta.filter(r => r.aplicadas >= r.meta).length
  };
}

function renderCovidResumenUnidad() {
  const kpis = document.getElementById("influenzaResumenKpis");
  const grupos = document.getElementById("influenzaResumenGrupos");
  const sub = document.getElementById("influenzaResumenSub");
  const c = covidResumenCalcular();
  const pct = (n) => (Math.round(n * 10) / 10).toFixed(1) + "%";
  // Las pediátricas (0.25 mL) cuentan media dosis: no se redondea a entero (50.5 se ve 50.5).
  const f = (n) => Number(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 2 });
  if (sub) sub.textContent = `COVID-19 · Campaña ${campaignSeasonLabel()} · corte al ${influenzaFechaCorta(c.hoy)} · ${USER?.unidad || ""}`;
  const avancePct = c.av.pct == null ? 0 : c.av.pct;
  const diff = avancePct - c.esperadoPct;
  const tono = diff >= -5 ? "good" : (diff >= -15 ? "warn" : "bad");
  const kpi = (label, valor, nota, data) => `<div class="ip-kpi"${data ? ` data-tone="${data}"` : ""}><span class="ip-kpi-l">${label}</span><b>${valor}</b><small>${nota || "&nbsp;"}</small></div>`;
  kpis.innerHTML = `
    <div class="ip-kpis">
      ${kpi("Meta de la campaña", f(c.av.metaEq), `${c.conMeta} grupos con meta · dosis equivalentes de 0.5 mL`)}
      ${kpi("Dosis aplicadas", f(c.av.aplEq), c.ultima ? "Última captura: semana del " + influenzaRangoTexto(c.ultima) : "Aún sin capturas")}
      ${kpi("Avance de tu meta", pct(avancePct), `Esperado a hoy: ${pct(c.esperadoPct)}`, tono)}
      ${kpi("Meta pendiente", f(c.av.pendienteEq), "dosis equivalentes por aplicar")}
      ${kpi("Semanas reportadas", `${c.reportadasN} de ${c.totalSemanas}`, c.atrasadas ? `${c.atrasadas} ${c.atrasadas === 1 ? "semana sin reporte" : "semanas sin reporte"}` : "Al corriente", c.atrasadas ? "warn" : "good")}
      ${kpi("Moderna", f(c.porMarca.MODERNA), "dosis equivalentes de 0.5 mL")}
      ${kpi("Pfizer", f(c.porMarca.PFIZER), "dosis de 0.5 mL")}
      ${kpi("Grupos con meta cumplida", `${c.cumplidos} de ${c.conMeta}`, c.cumplidos === c.conMeta && c.conMeta ? "Todos cumplidos" : "Grupos que ya alcanzaron su meta")}
    </div>
    <div class="ip-progress-wrap">
      <div class="ip-progress-top"><span>Avance real <b>${pct(avancePct)}</b></span><span>Esperado a hoy <b>${pct(c.esperadoPct)}</b></span></div>
      <div class="ip-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, avancePct))}" aria-label="Avance de tu meta de COVID-19">
        <div class="ip-progress-fill" data-tone="${tono}" style="width:${Math.min(100, avancePct).toFixed(1)}%"></div>
        <div class="ip-progress-mark" style="left:${Math.min(100, c.esperadoPct).toFixed(1)}%" title="Avance esperado a hoy"></div>
      </div>
    </div>`;

  // Abasto por marca: frascos repartidos (covid_distribucion_frascos) contra lo aplicado, en dosis equivalentes de 0.5 mL
  const balance = document.getElementById("influenzaBalanceUnidad");
  const pred = document.getElementById("influenzaStockPredictorContainer");
  if (pred) pred.innerHTML = "";
  if (balance) {
    const marcas = ["MODERNA", "PFIZER"].map(m => {
      const frascos = _covidDistUnidad.filter(d => d.marca === m).reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
      const dosis = frascos * CovidFrascos.dosisPorFrasco(m);
      const desechadas = covidDesechadasEq(d => d.marca === m, _covidDesUnidad)[m === "PFIZER" ? "P" : "M"];
      return { m, frascos, dosis, aplicadas: c.porMarca[m], desechadas, existencia: Math.max(0, dosis - c.porMarca[m] - desechadas) };
    });
    const tot = marcas.reduce((a, x) => ({ frascos: a.frascos + x.frascos, dosis: a.dosis + x.dosis, aplicadas: a.aplicadas + x.aplicadas, existencia: a.existencia + x.existencia }), { frascos: 0, dosis: 0, aplicadas: 0, existencia: 0 });
    if (_covidDistEstado !== "ok") {
      balance.innerHTML = `<div class="frs-balance-nota">${_covidDistEstado === "error" ? "No se pudieron consultar los frascos repartidos a tu unidad. Revisa tu conexión y vuelve a abrir esta pantalla." : "Consultando los frascos repartidos a tu unidad…"}</div>`;
    } else if (!tot.frascos && !tot.aplicadas) {
      balance.innerHTML = '<div class="frs-balance-nota">Aún no te han repartido frascos de COVID-19. Cuando tu municipio registre la entrega, aquí verás cuánto te tocó por marca y cuánto llevas aplicado.</div>';
    } else {
      const det = marcas.map(x => `${x.m === "PFIZER" ? "Pfizer" : "Moderna"}: ${f(x.frascos)} frascos`).join(" · ");
      const exceso = tot.aplicadas > tot.dosis;
      balance.innerHTML = `<div class="frs-balance">
        <div><span>Frascos que te repartieron</span><b>${f(tot.frascos)}</b><small>${det}</small></div>
        <div><span>Dosis aplicadas (tus capturas)</span><b>${f(tot.aplicadas)}</b><small>${tot.dosis ? pct(tot.aplicadas * 100 / tot.dosis) + " de lo repartido" : ""}</small></div>
        <div data-estado="${exceso ? "excede" : "ok"}"><span>Existencia estimada</span><b>${f(tot.existencia)}</b><small>dosis equivalentes de 0.5 mL${marcas.some(x => x.desechadas) ? ` · ya sin ${f(marcas.reduce((a, x) => a + x.desechadas, 0))} desechadas` : ""}</small></div>
      </div>${exceso ? `<div class="frs-balance-alerta">⚠️ Llevas más dosis aplicadas de COVID-19 que las repartidas. Avisa a tu municipio para revisar el reparto o la captura.</div>` : ""}`;
    }
  }

  const filas = c.av.rubros.filter(r => r.meta > 0 || r.aplicadas > 0).map(r => {
    const def = CovidFrascos.RUBROS.find(x => x.id === r.id);
    const p = r.pct;
    const tonoG = p == null ? "" : (p >= 100 ? "good" : (p >= c.esperadoPct - 5 ? "good" : (p >= c.esperadoPct - 15 ? "warn" : "bad")));
    return `<tr>
      <th scope="row"><span class="ip-g-n">${escapeHtml(def.grupo)}</span><span class="ip-g-c">${escapeHtml(def.edad)}</span></th>
      <td class="c">${f(r.meta)}</td>
      <td class="c"><b>${f(r.aplicadas)}</b></td>
      <td class="ip-g-bar"><div class="ip-bar-mini" aria-hidden="true"><i data-tone="${tonoG}" style="width:${p == null ? 0 : Math.min(100, p).toFixed(1)}%"></i></div><span>${p == null ? "Sin meta" : pct(p)}</span></td>
    </tr>`;
  });
  grupos.innerHTML = `<table class="ip-table">
    <caption class="sr-only">Meta y dosis aplicadas de COVID-19 por grupo de población</caption>
    <thead><tr><th scope="col">Grupo</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col">Avance</th></tr></thead>
    <tbody>${filas.join("")}</tbody>
    <tfoot><tr><th scope="row">Total (dosis equivalentes de 0.5 mL)</th><td class="c">${f(c.av.metaEq)}</td><td class="c"><b>${f(c.av.aplEq)}</b></td><td class="ip-g-bar"><span>${pct(avancePct)}</span></td></tr></tfoot>
  </table>`;
  pintarDetalleMensualUnidad("COVID");
}

// Cuarta tarjeta del resumen de la unidad: lo aplicado POR MES (Influenza) o por marca y por mes (COVID-19).
let _covMesUnidad = null;
function pintarDetalleMensualUnidad(vac) {
  const tarjeta = document.getElementById("ipResS4Card");
  const cont = document.getElementById("resumenDetalleMensual");
  const titulo = document.getElementById("ipResS4");
  const desc = document.getElementById("ipResS4Desc");
  if (!tarjeta || !cont) return;
  tarjeta.hidden = false;
  if (vac === "COVID") {
    if (titulo) titulo.textContent = "COVID-19 por marca y por mes";
    if (desc) desc.textContent = "Moderna y Pfizer separadas: lo del mes y el acumulado de la temporada.";
    cont.innerHTML = covidSeccionMarcas({
      caps: _covidCapturasCache || [], frascos: _covidDistUnidad || [], desechadas: _covidDesUnidad, mesSel: _covMesUnidad, finRango: null,
      etiqueta: USER?.unidad || "Tu unidad", selId: "covMesSelUnidad", plano: true
    });
    const sel = document.getElementById("covMesSelUnidad");
    if (sel) sel.onchange = () => { _covMesUnidad = sel.value; pintarDetalleMensualUnidad("COVID"); };
    return;
  }
  if (titulo) titulo.textContent = "Influenza por mes";
  if (desc) desc.textContent = "Lo que has aplicado cada mes y cómo va tu acumulado contra la meta.";
  const metaTot = INFLUENZA_RUBROS.reduce((a, r) => a + Number((_influenzaMetasCache || {})[r.id] || 0), 0);
  const semanas = generateCampaignWeeks();
  const hoyIso = (typeof todayYmdLocal === "function" ? todayYmdLocal() : new Date().toISOString().slice(0, 10));
  const abre = typeof influenzaSemanaAbre === "function" ? influenzaSemanaAbre : (x) => x;
  const todosMeses = [...new Set(semanas.map(w => w.fecha.slice(0, 7)))];
  // Solo los meses que ya empezaron (una semana abierta o con reporte): los futuros en ceros eran puro ruido.
  const meses = todosMeses.filter(m => semanas.some(w => w.fecha.slice(0, 7) === m && abre(w.fecha) <= hoyIso) || (_influenzaCapturasCache || []).some(cp => cp.fecha.slice(0, 7) === m));
  const porVenir = todosMeses.length - meses.length;
  const f = (n) => Number(n || 0).toLocaleString("es-MX");
  const nomMes = (m) => { const [y, n] = m.split("-").map(Number); return `${INF_MESES_LARGOS[n - 1]} ${y}`; };
  let acum = 0;
  const filas = meses.map(m => {
    const esp = semanas.filter(w => w.fecha.slice(0, 7) === m);
    const caps = (_influenzaCapturasCache || []).filter(cp => cp.fecha.slice(0, 7) === m);
    const dosis = caps.reduce((a, cp) => a + _infTotalDosis(cp), 0);
    acum += dosis;
    const pct = metaTot > 0 ? (acum * 100 / metaTot).toFixed(1) + "%" : "—";
    return `<tr><th scope="row" style="text-transform:capitalize">${nomMes(m)}</th><td class="c">${caps.length} de ${esp.length}</td><td class="c"><b>${f(dosis)}</b></td><td class="c">${f(acum)}</td><td class="c">${pct}</td></tr>`;
  });
  cont.innerHTML = `<div class="cp-tablewrap"><table class="ip-table">
    <caption class="sr-only">Dosis de Influenza aplicadas por mes</caption>
    <thead><tr><th scope="col">Mes</th><th scope="col" class="c">Reportes</th><th scope="col" class="c">Aplicadas en el mes</th><th scope="col" class="c">Acumulado</th><th scope="col" class="c">% de tu meta</th></tr></thead>
    <tbody>${filas.join("")}</tbody></table></div>${porVenir > 0 ? `<p class="cvm-nota">Los ${porVenir} meses siguientes aparecerán cuando abran sus semanas.</p>` : ""}`;
}

function aplicarSelectorResumen() {
  const sel = document.getElementById("resumenVacunaSel");
  if (!sel) return;
  const tiene = !!_covidMetaUnidadCache;
  if (!tiene) _resumenVacuna = "INFLUENZA";
  sel.hidden = !tiene;
  sel.querySelectorAll("[data-vac]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vac === _resumenVacuna)));
  if (!sel.dataset.listo) {
    sel.dataset.listo = "1";
    sel.addEventListener("click", (e) => {
      const b = e.target.closest("[data-vac]");
      if (!b) return;
      _resumenVacuna = b.dataset.vac === "COVID" ? "COVID" : "INFLUENZA";
      renderInfluenzaResumenUnidad();
      if (_resumenVacuna === "INFLUENZA") renderInfluenzaBalanceUnidad();
    });
  }
}

// ─── COVID-19: reporte semanal por marca (covid_captura.js / covid_captura_ui.js) ────────────────────────
let _covidCapturasCache = [];

let _capturaVacuna = "INFLUENZA";   // "INFLUENZA" | "COVID": cuál de las dos se muestra y guarda el botón azul
let _covidPanelListo = false;      // el panel de COVID-19 se pintó (la unidad tiene meta)

function aplicarVacunaCaptura() {
  const tiene = _covidPanelListo;
  if (!tiene) _capturaVacuna = "INFLUENZA";
  // Enlace directo desde el SINBA-SIS (?captura=COVID): se elige COVID-19 en cuanto el panel esté listo (una sola vez)
  const pend = window.__capturaVacunaPendiente;
  if (pend) {
    if (Date.now() > pend.hasta) window.__capturaVacunaPendiente = null;
    else if (tiene) { _capturaVacuna = pend.vac === "COVID" ? "COVID" : "INFLUENZA"; window.__capturaVacunaPendiente = null; }
  }
  const sel = document.getElementById("capVacunaSel");
  if (sel) {
    sel.hidden = !tiene;
    sel.querySelectorAll("[data-vac]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vac === _capturaVacuna)));
    // Estado de cada vacuna en la semana elegida: así se ve de un vistazo cuál falta por reportar
    const sem = document.getElementById("influenza_semana")?.value;
    const guardado = { INFLUENZA: (_influenzaCapturasCache || []).some(r => r.fecha === sem), COVID: (_covidCapturasCache || []).some(r => r.fecha === sem) };
    sel.querySelectorAll("[data-vac]").forEach(b => {
      const est = b.querySelector(".vx-estado");
      if (est) est.textContent = sem ? (guardado[b.dataset.vac] ? "✓ Guardado esta semana" : "Sin reportar esta semana") : "";
    });
  }
  const inf = document.getElementById("influenzaCaptureGroupsContainer");
  const cov = document.getElementById("covidCapturaContainer");
  if (inf) inf.hidden = _capturaVacuna === "COVID";
  if (cov) cov.hidden = _capturaVacuna !== "COVID" || !tiene;
  actualizarContadorDosisHub();
  updateInfluenzaSinMovimientoUI();
  capSincronizarNombre();
  renderAccionesReporte();
  if (typeof syncCommandHub === "function") syncCommandHub();
}

function elegirVacunaCaptura(vac) {
  const nueva = vac === "COVID" ? "COVID" : "INFLUENZA";
  if (nueva !== _capturaVacuna) { SIN_MOVIMIENTO_INF = false; _infSinMovReabierto = null; }
  _capturaVacuna = nueva;
  aplicarVacunaCaptura();
}

function renderCovidCaptura() {
  const cont = document.getElementById("covidCapturaContainer");
  if (!cont || !window.CovidCapturaUI) return;
  const sel = document.getElementById("capVacunaSel");
  if (sel && !sel.dataset.listo) {
    sel.dataset.listo = "1";
    sel.addEventListener("click", (e) => { const b = e.target.closest("[data-vac]"); if (b) elegirVacunaCaptura(b.dataset.vac); });
  }
  const fecha = document.getElementById("influenza_semana")?.value;
  if (!fecha) { _covidPanelListo = false; aplicarVacunaCaptura(); return; }
  const estado = influenzaEstadoCaptura(fecha);
  _covidPanelListo = window.CovidCapturaUI.render({
    container: cont,
    metas: _covidMetaUnidadCache ? _covidMetaUnidadCache.metas : null,
    // Frascos recibidos por marca en toda la campaña (sin reparto registrado = 0: no se puede reportar más de lo recibido)
    frascos: {
      MODERNA: (_covidDistUnidad || []).filter(d => d.marca === "MODERNA").reduce((t, d) => t + Number(d.cantidad_frascos || 0), 0),
      PFIZER: (_covidDistUnidad || []).filter(d => d.marca === "PFIZER").reduce((t, d) => t + Number(d.cantidad_frascos || 0), 0)
    },
    frascosEstado: _covidDistEstado === "ok" ? null : _covidDistEstado,
    reintentarFrascos: () => covidReintentarFrascos(document.getElementById("influenza_campana")?.value),
    // Desechadas según el Movimiento (dosis de 0.5 mL): ya no se pueden aplicar
    desechadas: {
      MODERNA: covidDesechadasEq(d => d.marca === "MODERNA", _covidDesUnidad).M,
      PFIZER: covidDesechadasEq(d => d.marca === "PFIZER", _covidDesUnidad).P
    },
    capturas: _covidCapturasCache,
    fecha,
    cerrada: !estado.abierta,
    bloqueada: capBloqueadaPorGuardado(fecha, "COVID"),
    motivo: estado.motivo,
    USER,
    alCambiar: actualizarContadorDosisHub,
    reglaRubro: (r) => window.CovidCaptura.reglaRubro(r, fecha, _campaignConfig.fecha_inicio, _campaignConfig.fecha_fin),
    censia: {
      url: CENSIA_URL,
      guia: censiaGuiaExtension,
      hoy: influenzaHoy,
      fechaAplicacion: (f) => censiaFechaAplicacion(f, influenzaHoy()),
      // Si esa semana había Influenza guardada, el paquete también la llevó: se marca para avisar si se vuelve a abrir CeNSIA
      marcarInfluenza: (hoyTxt) => {
        const f = document.getElementById("influenza_semana")?.value;
        if ((_influenzaCapturasCache || []).some((r) => r.fecha === f)) localStorage.setItem(`sirevaq_censia_${USER?.clues}_${f}`, hoyTxt);
      },
      enviarPaquete: (paquete) => {
        // Un solo paquete con COVID-19 + lo de Influenza guardado esa semana (si lo hay)
        const repInf = (_influenzaCapturasCache || []).find((r) => r.fecha === fecha) || null;
        paquete = { ...paquete, clues: censiaClues(paquete.clues), valores: censiaValoresSemana(fecha, repInf).valores };
        const token = btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, t: Date.now(), clues: paquete.clues, fecha: paquete.fecha, valores: paquete.valores }))));
        if (censiaExtInstalada()) censiaEntregarPaquete(paquete);
        try { navigator.clipboard?.writeText("SIREVAQ1:" + token).catch(() => { }); } catch (e) { /* sin portapapeles */ }
        return `${CENSIA_URL}#sirevaq=${encodeURIComponent(token)}`;
      }
    }
  });
  pintarAvisoSemanasCovid(cont, fecha);
  aplicarVacunaCaptura();
  influenzaAplicarSoloSinMov();
  // «Falta COVID-19 / Falta Influenza» en el selector de semanas depende de que el panel de COVID-19 ya esté listo.
  try { updateInfluenzaWeekBtnLabel(fecha); renderInfluenzaWeekPicker(); } catch (e) { /* selector aún no existe */ }
}

/** Igual que en Influenza: si hay semanas anteriores sin reporte de COVID-19, se avisa y se ofrece ir a esa semana (así no se captura en la semana equivocada). */
function pintarAvisoSemanasCovid(cont, fecha) {
  cont.querySelectorAll(".cov-pend-aviso").forEach((n) => n.remove());
  if (!_covidPanelListo) return;
  const hoy = influenzaHoy();
  const atrasadas = generateCampaignWeeks().filter(w => w.fecha < hoy && w.fecha !== fecha
    && !_covidCapturasCache.some(r => String(r.fecha).slice(0, 10) === w.fecha) && !influenzaVentanaError(w.fecha)
    && !influenzaMesCongelado(w.fecha)); // mes ya enviado/cerrado: ya no se puede capturar, no se avisa
  if (!atrasadas.length) return;
  const aviso = document.createElement("div");
  aviso.className = "inf-ctl-msg is-warn cov-pend-aviso";
  aviso.style.marginBottom = "12px";
  aviso.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">history</span><div>Tienes <b>${atrasadas.length === 1 ? "1 semana anterior" : atrasadas.length + " semanas anteriores"} sin reporte de COVID-19</b>. <button type="button" class="inf-ctl-link" data-fecha="${atrasadas[0].fecha}">Ir a la semana del ${influenzaRangoTexto(atrasadas[0].fecha)}</button></div>`;
  aviso.querySelector(".inf-ctl-link").addEventListener("click", (e) => {
    const sel = document.getElementById("influenza_semana");
    sel.value = e.currentTarget.dataset.fecha;
    sel.dispatchEvent(new Event("change"));
  });
  cont.insertBefore(aviso, cont.firstChild);
}

/** Botón azul de guardar con COVID-19 elegido: valida contra la meta y guarda el reporte de la semana. */
async function guardarCovidDesdePanel() {
  const fecha = document.getElementById("influenza_semana").value;
  const nombre = (document.getElementById("nombreINFLUENZA")?.value || "").trim();
  if (!nombre) { showToast("Por favor ingresa el nombre de quien reporta la captura.", false, "bad"); return; }
  const chkSM = document.getElementById("chkSinMovimientoINF");
  if (chkSM && chkSM.checked && !chkSM.disabled) covidAplicarSinMovimiento();   // todo en ceros
  const r = window.CovidCapturaUI.recoger();
  if (!r) { showToast("Tu unidad no tiene meta de COVID-19 asignada.", false, "bad"); return; }
  if (r.error) { showToast(r.error, false, "bad"); return; }
  await guardarCapturaCovid(fecha, { valores: r.valores, nombre, sin_movimiento: r.sin_movimiento });
}

async function guardarCapturaCovid(fecha, p) {
  const cierre = influenzaEstadoCaptura(fecha);
  if (!cierre.abierta) { showToast(cierre.motivo, false, "bad"); return; }
  if (capBloqueadaPorGuardado(fecha, "COVID")) { showToast("Este reporte ya está guardado. Presiona Editar si necesitas modificarlo.", false, "warn"); return; }
  if (cierre.soloSinMov && !p.sin_movimiento) { showToast("El SIS de ese mes ya se envió o está programado: esta semana solo se puede guardar «Sin movimiento».", false, "bad"); return; }
  const campana = document.getElementById("influenza_campana").value;
  const total = window.CovidCaptura.totalDosis(p.valores);
  await AppService.runCapture({
    btnId: "btnSaveINFLUENZA",
    title: "Guardando reporte",
    msg: "Registrando reporte semanal de COVID-19...",
    successMsg: `✅ Reporte de COVID-19 guardado · ${total} dosis esta semana`,
    eventTitle: "COVID-19",
    eventMsg: `Captura COVID-19 semana ${fecha}: ${total} dosis.`,
    action: async () => {
      const res = await AppService.call("savecovid_captura", {
        clues: USER.clues, unidad: USER.unidad, municipio: USER.municipio, fecha, anio_campana: campana,
        valores: p.valores, capturado_por: p.nombre, editado_por: "UNIDAD", sin_movimiento: p.sin_movimiento
      });
      const r = await AppService.call("getcovid_capturas", { clues: USER.clues, anio_campana: campana }, { silent: true });
      _covidCapturasCache = (r && r.data) || [];
      _capEdicion = null;
      renderCovidCaptura();
      updateInfluenzaWeekBtnLabel(fecha);
      renderInfluenzaWeekPicker();
      if (res && res.folio) showToast(`Folio del reporte de COVID-19: ${res.folio}`, true, "info");
      return res;
    }
  });
}

/** Aviso al guardar Influenza «Sin movimiento» cuando COVID-19 aún no se reporta esa semana.
 *  Devuelve "AMBAS" (COVID-19 también en ceros), "SOLO" (solo Influenza; COVID-19 queda pendiente) o null (cancelar). */
function preguntarSinMovimientoCovid() {
  return new Promise((resolve) => {
    const previo = document.activeElement;
    const ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    ov.innerHTML = `<div role="alertdialog" aria-modal="true" aria-labelledby="sinMovCovTit" aria-describedby="sinMovCovTxt" style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:inherit">
      <h3 id="sinMovCovTit" style="margin:0 0 8px;font-size:18px;font-weight:800;color:#0f172a">¿Y COVID-19 esta semana?</h3>
      <p id="sinMovCovTxt" style="margin:0 0 16px;font-size:14px;line-height:1.45;color:#475569">Vas a guardar Influenza en <b>Sin movimiento</b>. Aún no hay reporte de <b>COVID-19</b> de esta semana. Elige qué hacer con COVID-19:</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button type="button" data-r="AMBAS" style="padding:12px;border-radius:12px;border:0;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">También COVID-19 sin movimiento</button>
        <button type="button" data-r="SOLO" style="padding:12px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;cursor:pointer">Solo Influenza (capturaré COVID-19 después)</button>
        <button type="button" data-r="" style="padding:10px;border-radius:12px;border:0;background:transparent;color:#64748b;font-weight:600;cursor:pointer">Cancelar</button>
      </div></div>`;
    const cerrar = (v) => { ov.remove(); document.removeEventListener("keydown", onKey, true); try { previo && previo.focus && previo.focus(); } catch (e) { /* */ } resolve(v || null); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); cerrar(null); } };
    ov.addEventListener("click", (e) => { const b = e.target.closest("button[data-r]"); if (b) cerrar(b.dataset.r); else if (e.target === ov) cerrar(null); });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(ov);
    ov.querySelector('button[data-r="SOLO"]').focus();
  });
}

/** Guarda «Sin movimiento» de Influenza y de COVID-19 (las que aún no tengan reporte esa semana). */
async function guardarSinMovimientoAmbas() {
  const fecha = document.getElementById("influenza_semana")?.value;
  const nombre = (document.getElementById("nombreINFLUENZA")?.value || "").trim();
  if (!fecha) { showToast("Elige primero la semana a reportar.", false, "bad"); return; }
  if (!nombre) { showToast("Por favor ingresa el nombre de quien reporta la captura.", false, "bad"); return; }
  const cierre = influenzaEstadoCaptura(fecha);
  if (!cierre.abierta) { showToast(cierre.motivo, false, "bad"); return; }
  const errVentana = influenzaVentanaError(fecha);
  if (errVentana) { showToast(errVentana, false, "bad"); return; }
  const faltaInf = !capReporteGuardado(fecha, "INFLUENZA");
  const faltaCov = !capReporteGuardado(fecha, "COVID");
  if (!faltaInf && !faltaCov) { showToast("Las dos vacunas ya tienen reporte guardado esta semana. Para cambiarlas usa Editar.", false, "warn"); return; }
  const campana = document.getElementById("influenza_campana").value;
  await AppService.runCapture({
    btnId: "btnSaveINFLUENZA",
    title: "Guardando reportes",
    msg: "Registrando «Sin movimiento» de Influenza y COVID-19...",
    successMsg: "✅ Sin movimiento registrado en Influenza y COVID-19",
    eventTitle: "Temporada invernal",
    eventMsg: `Captura semana ${fecha} marcada Sin Movimiento (Influenza y COVID-19).`,
    action: async () => {
      const base = { clues: USER.clues, unidad: USER.unidad, municipio: USER.municipio, fecha, anio_campana: campana, capturado_por: nombre, editado_por: "UNIDAD", sin_movimiento: true };
      if (faltaInf) {
        const valores = {};
        INFLUENZA_RUBROS.forEach(rb => { valores[rb.id] = 0; });
        await AppService.call("saveinfluenza_captura", { ...base, valores });
      }
      if (faltaCov) {
        await AppService.call("savecovid_captura", { ...base, valores: { MODERNA: {}, PFIZER: {} } });
      }
      try { localStorage.setItem(`sirevaq_inf_nombre_${USER?.clues}`, nombre); } catch (e) { /* sin almacenamiento */ }
      _infSinMovReabierto = null;
      _capEdicion = null;
      await loadInfluenzaUnitData();
      const r = await AppService.call("getcovid_capturas", { clues: USER.clues, anio_campana: campana }, { silent: true });
      _covidCapturasCache = (r && r.data) || [];
      updateInfluenzaWeekBtnLabel(fecha);
      renderInfluenzaWeekPicker();
      capRepintar();
      loadInfluenzaHistoryList();
    }
  });
}

// Excel de la META de COVID-19 de la unidad (formato de la temporada invernal): solo su columna.
async function exportCovidMetaUnidadExcel() {
  const btn = document.getElementById("btnExportMetaCovidUnidad");
  const X = window.CovidMetasExport;
  if (!X) { showToast("No se cargó el exportador de metas de COVID-19. Recarga la página.", false, "bad"); return; }
  if (!_covidMetaUnidadCache) { showToast("Tu unidad aún no tiene meta de COVID-19 asignada.", false, "warn"); return; }
  if (btn) btn.disabled = true;
  try {
    await window.ensureLibsLoaded("exceljs", "jszip");
    const resp = await fetch(encodeURI(METAS_COVID_PLANTILLA));
    if (!resp.ok) throw new Error(`No se pudo leer la plantilla (${resp.status})`);
    const plantilla = await resp.arrayBuffer();
    const campana = campaignSeasonLabel();
    const hospital = Object.keys(X.CLUES_HOSPITALES).find(k => X.CLUES_HOSPITALES[k] === USER.clues);
    const muni = hospital ? "HOSPITALES" : String(USER.municipio || "").trim().toUpperCase();
    if (!X.MUNICIPIOS[muni]) throw new Error(`Municipio sin formato de metas: ${USER.municipio}`);
    const registros = (_covidMetaUnidadCache.registros || []).slice();
    if (!registros.some(r => r.clues === USER.clues)) registros.push({ clues: USER.clues, municipio: USER.municipio, metas: _covidMetaUnidadCache.metas });
    const wb = await X.construirLibroCovid({
      ExcelJS, plantilla, muni, campana, metas: registros,
      unidades: [{ clues: USER.clues, unidad: USER.unidad, municipio: USER.municipio }], soloClues: USER.clues,
      unidadEtiqueta: String(USER.unidad || "").toUpperCase()
    });
    metaDescargar(await X.escribirLibro(wb, window.JSZip), X.nombreArchivoUnidad(USER.unidad, campana), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    showToast("Meta de COVID-19 de tu unidad descargada.", true, "good");
  } catch (err) {
    console.error("Error al exportar la meta de COVID-19 de la unidad:", err);
    showToast("No se pudo generar el Excel de tu meta de COVID-19" + (err && err.message ? ": " + err.message : "."), false, "bad");
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.exportCovidMetaUnidadExcel = exportCovidMetaUnidadExcel;

// Excel de la META de la unidad con el formato oficial («Metas Influenza …»): solo su columna y su jeringa.
async function exportInfluenzaMetaUnidadExcel() {
  const btn = document.getElementById("btnExportMetaUnidad");
  const X = window.InfluenzaMetasExport;
  if (!X) { showToast("No se cargó el exportador de metas. Recarga la página.", false, "bad"); return; }
  const metas = _influenzaMetasCache || {};
  if (!INFLUENZA_RUBROS.some(r => Number(metas[r.id] || 0) > 0)) {
    showToast("Tu unidad aún no tiene meta asignada para esta campaña.", false, "warn");
    return;
  }
  if (btn) btn.disabled = true;
  try {
    await window.ensureLibsLoaded("exceljs", "jszip");
    const resp = await fetch(encodeURI(METAS_EXPORT_PLANTILLA));
    if (!resp.ok) throw new Error(`No se pudo leer la plantilla (${resp.status})`);
    const plantilla = await resp.arrayBuffer();
    const campana = campaignSeasonLabel();

    const hospital = Object.keys(X.CLUES_HOSPITALES).find(k => X.CLUES_HOSPITALES[k] === USER.clues);
    const muni = hospital ? "HOSPITALES" : String(USER.municipio || "").trim().toUpperCase();
    if (!X.MUNICIPIOS[muni]) throw new Error(`Municipio sin formato de metas: ${USER.municipio}`);
    // Los hospitales toman la meta de su destino; las demás unidades, la de su CLUES.
    const registros = [{ clues: USER.clues, municipio: USER.municipio, metas }];
    if (hospital) registros.push({ clues: null, municipio: hospital, metas });

    const wb = await X.construirLibroMetas({
      ExcelJS, plantilla, muni, campana, metas: registros,
      unidades: [{ clues: USER.clues, unidad: USER.unidad, municipio: USER.municipio }],
      rubroIds: INFLUENZA_RUBROS.map(r => r.id), soloClues: USER.clues
    });
    const datos = await X.escribirLibro(hojasCarta(wb), window.JSZip);
    metaDescargar(datos, X.nombreArchivoUnidad(USER.unidad, campana), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    showToast("Meta de tu unidad descargada.", true, "good");
  } catch (err) {
    console.error("Error al exportar la meta de la unidad:", err);
    showToast("No se pudo generar el Excel de tu meta" + (err && err.message ? ": " + err.message : "."), false, "bad");
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.exportInfluenzaMetaUnidadExcel = exportInfluenzaMetaUnidadExcel;

function renderFrascosDistribution() {
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
  const muni = document.getElementById("adminInfluenzaMuni")?.value;
  const jurisPanel = document.getElementById("frascosJurisPanel");
  const deliveryForm = document.getElementById("influenzaFrascosDeliveryForm");
  const historyContainer = document.getElementById("influenzaFrascosHistoryContainer");
  const adminMuniTableContainer = document.getElementById("adminFrascosMunicipalTableContainer");
  const historyTbody = document.getElementById("frascosEntregaTbody");

  if (esJuris) {
    if (jurisPanel) jurisPanel.style.setProperty("display", "flex", "important");
    if (deliveryForm) deliveryForm.style.setProperty("display", "none", "important");
    if (historyContainer) historyContainer.style.setProperty("display", "none", "important");
    if (adminMuniTableContainer) adminMuniTableContainer.style.setProperty("display", "flex", "important");

    renderRemesaPanel();
    renderFrascosMatrixAmbito(true);
    renderFrascosMatrix(_frascoMatrizAmbito);

    const tbodyMuni = document.getElementById("adminFrascosMunicipalTbody");
    tbodyMuni.innerHTML = "";
    const csvData = [
      ["Destino", "Frascos recibidos de la entrega (Total)", "Equivalente en Dosis", "Dosis Aplicadas", "Estimado en Resguardo (Frascos)", "Estimado en Resguardo (Dosis)", "Aprovechamiento %"]
    ];
    const tot = { fr: 0, dosis: 0, ap: 0 };
    covidAlternarCabecera(document.querySelector("#adminFrascosMunicipalTableContainer thead"), esCovid() ? covidTheadDestinos() : null);
    const barraAprov = (pct) => {
      const n = Number(pct);
      return `<div class="frs-aprov"><span class="frs-aprov__n">${pct}%</span><span class="frs-aprov__bar${n > 100 ? " frs-aprov__bar--excede" : ""}"><i style="width:${Math.min(100, n)}%"></i></span></div>`;
    };
    FRASCO_DESTINOS.forEach(d => {
      if (esCovid()) return;
      const totalFrascos = _adminRemesasArray.reduce((s, r) => s + Number((r.asignacion || {})[d.id] || 0), 0);
      const equivDosis = totalFrascos * DOSIS_POR_FRASCO;
      const totalAplicadas = frascoDosisAplicadas(d.id);
      const resguardo = totalFrascos - (totalAplicadas / DOSIS_POR_FRASCO);
      const pct = equivDosis > 0 ? ((totalAplicadas / equivDosis) * 100).toFixed(1) : "0.0";
      tot.fr += totalFrascos; tot.dosis += equivDosis; tot.ap += totalAplicadas;

      const row = document.createElement("tr");
      row.className = "frs-lvl-row";
      row.innerHTML = `
        <th scope="row" class="frs-lvl-dest">${d.label}${d.hospital ? ' <small>hospital</small>' : ""}</th>
        <td class="c">${frascoFmt(totalFrascos)}</td>
        <td class="c frs-muted">${frascoFmt(equivDosis)}</td>
        <td class="c"><b>${frascoFmt(totalAplicadas)}</b></td>
        <td class="c ${resguardo < 0 ? "frs-neg" : ""}">${frascoFmt1(resguardo)}</td>
        <td class="c frs-muted ${resguardo < 0 ? "frs-neg" : ""}">${frascoFmt(equivDosis - totalAplicadas)}</td>
        <td>${barraAprov(pct)}</td>
      `;
      tbodyMuni.appendChild(row);
      csvData.push([d.label, totalFrascos, equivDosis, totalAplicadas, resguardo.toFixed(1), equivDosis - totalAplicadas, `${pct}%`]);
    });
    const tfootMuni = document.getElementById("adminFrascosMunicipalTfoot");
    if (tfootMuni) {
      if (esCovid()) tfootMuni.innerHTML = "";
      else {
        const resT = tot.fr - tot.ap / DOSIS_POR_FRASCO;
        const pctT = tot.dosis > 0 ? ((tot.ap / tot.dosis) * 100).toFixed(1) : "0.0";
        tfootMuni.innerHTML = `<tr class="frs-lvl-total">
          <th scope="row" class="frs-lvl-dest">Total Jurisdicción</th>
          <td class="c">${frascoFmt(tot.fr)}</td><td class="c">${frascoFmt(tot.dosis)}</td><td class="c">${frascoFmt(tot.ap)}</td>
          <td class="c ${resT < 0 ? "frs-neg" : ""}">${frascoFmt1(resT)}</td><td class="c ${resT < 0 ? "frs-neg" : ""}">${frascoFmt(tot.dosis - tot.ap)}</td>
          <td>${barraAprov(pctT)}</td></tr>`;
        csvData.push(["TOTAL JURISDICCIÓN", tot.fr, tot.dosis, tot.ap, resT.toFixed(1), tot.dosis - tot.ap, `${pctT}%`]);
      }
    }

    if (esCovid()) csvData.splice(0, csvData.length, ...covidRenderDestinos(tbodyMuni, tfootMuni));
    const exportBtn = document.getElementById("btnExportFrascosMuni");
    if (exportBtn) {
      exportBtn.onclick = () => {
        const csvContent = "data:text/csv;charset=utf-8,﻿"
          + csvData.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", esCovid() ? `Concentrado_Frascos_COVID19.csv` : `Concentrado_Frascos_Influenza.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Archivo CSV exportado exitosamente.", true, "good");
      };
    }
  } else {
    if (jurisPanel) jurisPanel.style.setProperty("display", "none", "important");
    if (deliveryForm) deliveryForm.style.setProperty("display", "flex", "important");
    if (historyContainer) historyContainer.style.setProperty("display", "flex", "important");
    if (adminMuniTableContainer) adminMuniTableContainer.style.setProperty("display", "none", "important");
    if (!historyTbody || !muni) return;

    frascoSincronizarSelectorMuni();
    renderFrascosMunicipal(muni);
    renderFrascosMatrixAmbito(false);
    renderFrascosMatrix(muni);

    historyTbody.innerHTML = "";
    // Siempre por CLUES (regla de los listados de unidades) y, dentro de cada unidad, por número de entrega.
    const deliveries = frascosVista().filter(d => d.municipio.toUpperCase() === muni.toUpperCase())
      .sort((a, b) => String(a.clues).localeCompare(String(b.clues)) || Number(a.numero_entrega) - Number(b.numero_entrega));
    if (!deliveries.length) {
      historyTbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-slate-400 font-bold">No hay entregas registradas para este municipio.</td></tr>`;
    } else {
      deliveries.forEach(d => {
        const unit = _allUnidades.find(u => u.clues === d.clues);
        const row = document.createElement("tr");
        row.className = "border-b border-slate-100 hover:bg-slate-50";
        row.innerHTML = `
          <td class="p-3 text-xs font-semibold text-slate-700">${unit ? unit.unidad : d.clues} <br><span class="text-[10px] text-slate-400 font-normal">${d.clues}</span></td>
          <td class="p-3 text-center text-xs">${d.numero_entrega}</td>
          <td class="p-3 text-center text-xs font-mono text-slate-600" colspan="2">${frascoLoteHtml(d.numero_entrega, d.clues)}</td>
          <td class="p-3 text-center text-xs font-bold text-violet-900">${d.cantidad_frascos}</td>
          <td class="p-3 text-center text-xs font-bold text-slate-600">${d.cantidad_frascos * dosisFrasco()} dosis</td>
          <td class="p-3 text-center text-xs">${d.fecha_entrega}</td>
          <td class="p-3 text-xs text-slate-500">${frascoTexto(d.entregado_por)}</td>
        `;
        historyTbody.appendChild(row);
      });
    }
    document.getElementById("btnSaveFrascoEntrega").onclick = saveFrascosDelivery;
  }

  const exp = document.getElementById("btnExportFrascosExcel");
  if (exp) exp.onclick = exportFrascosExcel;
  renderFrascosBalance();
  updateFlaskCalculationMuni();
  if (esCovid()) renderCovidControlFrascos();
  vacunaPintarSelectores();
  iniciarDockFrascos(esJuris);
}

// ─── Control de frascos de COVID-19 por marca ──────────────────────────────────────────────────────────────────
// Moderna (5 dosis por frasco, niños y adultos) y Pfizer (6 dosis, solo adultos) comparten UNA meta: lo que recibe
// una marca descuenta de la otra. Aquí se ven juntas: meta a recibir, frascos entregados de cada marca, dosis
// equivalentes (0.5 mL) ya entregadas contra la meta, semáforo y lo que falta por recibir.

const covidEsc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function covidKpiHtml(icono, tono, etiqueta, valor, nota) {
  return `<div class="rs-kpi rs-kpi--${tono}"><span class="material-symbols-rounded rs-kpi__ico" aria-hidden="true">${icono}</span>
    <div><div class="rs-kpi__lbl">${etiqueta}</div><div class="rs-kpi__val">${valor}</div>${nota ? `<div class="rs-kpi__nota">${nota}</div>` : ""}</div></div>`;
}

function covidControlFilas(esJuris, muni) {
  const factor = covidFactor();
  const dM = CovidFrascos.dosisPorFrasco("MODERNA"), dP = CovidFrascos.dosisPorFrasco("PFIZER");
  const origen = esJuris
    ? FRASCO_DESTINOS.map(d => ({ key: d.id, label: d.label, rec: _covidMetasArray.find(m => !m.clues && String(m.municipio).toUpperCase() === d.id) }))
    : frascoUnidadesMunicipio(muni).map(u => ({ key: u.clues, label: u.unidad, sub: u.clues, rec: _covidMetasArray.find(m => m.clues === u.clues) }));
  const entregados = (marca, key) => esJuris
    ? _covidRemesasAll.filter(r => r.marca === marca).reduce((s, r) => s + Number((r.asignacion || {})[key] || 0), 0)
    : _covidFrascosAll.filter(d => d.marca === marca && d.clues === key).reduce((s, d) => s + Number(d.cantidad_frascos || 0), 0);
  return origen.map(o => {
    const metas = (o.rec && o.rec.metas) || {};
    const meta = CovidFrascos.metaMarcaConPerdida(metas, "MODERNA", factor);       // todo lo que debe recibir (dosis 0.5 mL)
    const metaAdulta = CovidFrascos.metaMarcaConPerdida(metas, "PFIZER", factor);  // tope de Pfizer (solo adultos)
    const fM = entregados("MODERNA", o.key), fP = entregados("PFIZER", o.key);
    const eq = fM * dM + fP * dP;
    const falta = Math.max(0, meta - eq);
    const faltaAdulta = Math.max(0, metaAdulta - fP * dP);
    return {
      ...o, meta, metaAdulta, fM, fP, eq, falta,
      pct: meta > 0 ? Math.round(eq * 100 / meta) : null,
      faltaM: Math.ceil(falta / dM), faltaP: Math.ceil(Math.min(falta, faltaAdulta) / dP)
    };
  });
}

function renderCovidControlFrascos() {
  const cont = document.getElementById("covidControlBody");
  if (!cont) return;
  const esJuris = USER.rol === "ADMIN" || USER.rol === "JURISDICCIONAL";
  const muni = document.getElementById("adminInfluenzaMuni")?.value;
  const filas = covidControlFilas(esJuris, muni);
  const titulo = document.getElementById("covidControlTitulo");
  if (titulo) titulo.textContent = esJuris ? "Control de frascos por municipio y hospital" : `Control de frascos por unidad · ${(String(muni).toUpperCase() === "MARQUES" ? "EL MARQUÉS" : muni)}`;

  const T = filas.reduce((a, f) => ({ meta: a.meta + f.meta, fM: a.fM + f.fM, fP: a.fP + f.fP, eq: a.eq + f.eq, falta: a.falta + f.falta }), { meta: 0, fM: 0, fP: 0, eq: 0, falta: 0 });
  const pctT = T.meta > 0 ? Math.round(T.eq * 100 / T.meta) : null;
  const semT = pctT === null ? null : frascoSemaforo(pctT);
  const pill = (pct) => {
    if (pct === null) return "—";
    const t = frascoSemaforo(pct);
    return `<span class="frs-sem frs-sem--${t.tono}"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${pct}%<span class="vl-sr"> · ${t.texto}</span></span>`;
  };
  const kpis = document.getElementById("covidControlKpis");
  if (kpis) {
    kpis.innerHTML =
      covidKpiHtml("flag", "info", "Meta a recibir", frascoFmt(T.meta), "dosis de 0.5 mL, con pérdida") +
      covidKpiHtml("vaccines", "cian", "Moderna entregada", `${frascoFmt(T.fM)}<small> frascos</small>`, `${frascoFmt(T.fM * 5)} dosis equivalentes`) +
      covidKpiHtml("vaccines", "aviso", "Pfizer entregada", `${frascoFmt(T.fP)}<small> frascos</small>`, `${frascoFmt(T.fP * 6)} dosis equivalentes`) +
      covidKpiHtml(semT ? semT.icono : "percent", semT ? (semT.tono === "ok" ? "ok" : (semT.tono === "med" ? "aviso" : "mal")) : "info", "Entregado de la meta", pctT === null ? "—" : `${pctT}%`, `faltan ${frascoFmt(T.falta)} dosis por recibir`);
  }

  const cuerpo = filas.map(f => `<tr>
      <th scope="row" class="cc-dest"><span class="rs-unidad-n">${covidEsc(f.label)}</span>${f.sub ? `<span class="rs-unidad-c">${covidEsc(f.sub)}</span>` : ""}</th>
      <td class="c">${f.meta ? frascoFmt(f.meta) : "—"}</td>
      <td class="c cc-mod">${f.fM ? frascoFmt(f.fM) : "0"}</td>
      <td class="c cc-pfz">${f.fP ? frascoFmt(f.fP) : "0"}</td>
      <td class="c"><b>${frascoFmt(f.eq)}</b></td>
      <td class="c">${pill(f.pct)}</td>
      <td class="c">${f.meta ? frascoFmt(f.falta) : "—"}</td>
      <td class="c cc-falta">${f.meta && f.falta ? `<span class="cc-fr cc-fr--mod">Moderna <b>${frascoFmt(f.faltaM)}</b></span><span class="cc-o">o</span><span class="cc-fr cc-fr--pfz">Pfizer <b>${frascoFmt(f.faltaP)}</b></span>` : (f.meta ? "Completo" : "—")}</td>
    </tr>`).join("");
  const pie = `<tr class="frs-bold"><th scope="row">TOTAL</th><td class="c">${frascoFmt(T.meta)}</td><td class="c cc-mod">${frascoFmt(T.fM)}</td><td class="c cc-pfz">${frascoFmt(T.fP)}</td><td class="c">${frascoFmt(T.eq)}</td><td class="c">${pill(pctT)}</td><td class="c">${frascoFmt(T.falta)}</td><td class="c"></td></tr>`;
  cont.innerHTML = `<div class="frs-scroll"><table class="frs-table cc-tabla">
      <caption class="vl-sr">Frascos de COVID-19 entregados por marca contra la meta de cada destino</caption>
      <thead><tr>
        <th scope="col">Destino</th>
        <th scope="col" class="c" title="Dosis de 0.5 mL que debe recibir el destino (meta más pérdida). Es la misma meta para las dos marcas.">Meta a recibir (dosis)</th>
        <th scope="col" class="c cc-mod">Moderna entregada (frascos)</th>
        <th scope="col" class="c cc-pfz">Pfizer entregada (frascos)</th>
        <th scope="col" class="c" title="Moderna × 5 + Pfizer × 6 dosis">Dosis equivalentes entregadas</th>
        <th scope="col" class="c" title="Dosis equivalentes entregadas entre la meta a recibir">% de la meta</th>
        <th scope="col" class="c">Faltan por recibir (dosis)</th>
        <th scope="col" class="c" title="Con cualquiera de las dos marcas se cubre lo que falta; Pfizer solo hasta la meta adulta">Faltan por recibir (frascos)</th>
      </tr></thead>
      <tbody>${cuerpo}</tbody><tfoot>${pie}</tfoot></table></div>`;
  const ley = document.getElementById("covidControlLegend");
  if (ley) ley.innerHTML = frascoSemaforoTabla().map(t => `<li><span class="frs-sem frs-sem--${t.tono}"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${t.rango}</span> ${t.texto}</li>`).join("");
}

// Barra flotante: un solo subpanel a la vez (Repartir / Entregas / Resumen / Historial).
function frascoIrA(sub) {
  const sec = document.getElementById("secInfluenzaFrascos");
  if (!sec) return;
  sec.dataset.frsSub = sub;
  // El control por marca junta las dos marcas: ahí no se elige marca.
  const barraMarca = document.getElementById("frascosMarcaBar");
  if (barraMarca) barraMarca.style.display = (esCovid() && sub !== "covidctl" && sub !== "resumen") ? "" : "none";
  document.querySelectorAll("#dockFrascosTabs .hoja-tab").forEach(b => {
    const activo = b.dataset.frs === sub;
    b.classList.toggle("activo", activo);
    b.setAttribute("aria-selected", activo ? "true" : "false");
  });
}

function iniciarDockFrascos(esJuris) {
  const tabs = document.getElementById("dockFrascosTabs");
  if (!tabs) return;
  // El historial por unidad es solo del municipal; Jurisdicción ve sus entregas en "Entregas".
  const hist = document.getElementById("dockFrascosHist");
  if (hist) hist.style.display = (esJuris || esCovid()) ? "none" : "";
  // «Control por marca» es el resumen de COVID-19: las dos marcas juntas contra la meta.
  const controlTab = tabs.querySelector('[data-frs="covidctl"]');
  if (controlTab) controlTab.style.display = esCovid() ? "" : "none";
  if (!tabs.dataset.bound) {
    tabs.dataset.bound = "1";
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".hoja-tab");
      if (b) frascoIrA(b.dataset.frs);
    });
    if (window.DockGlass) window.DockGlass.instalar(tabs);
  }
  const sec = document.getElementById("secInfluenzaFrascos");
  if (esCovid() && sec?.dataset.frsSub === "historial") frascoIrA("repartir");
  else if (!esCovid() && sec?.dataset.frsSub === "covidctl") frascoIrA("repartir");
  else if (esJuris && sec?.dataset.frsSub === "historial") frascoIrA("repartir");
  else frascoIrA(sec?.dataset.frsSub || "repartir");
}


// --- ═══════════ INDICADORES — EVALUACIÓN META-LOGRO INFLUENZA ═══════════ ---

// ─── Indicadores · Meta-Logro Influenza ─────────────────────────────────────────────────────────────────────
// Vista del ámbito elegido (jurisdicción, municipio u hospital, o una unidad): avance contra la meta y contra lo
// que debería llevarse a la fecha, ritmo y proyección al cierre, cobertura de reporte de la semana, avance por
// municipio/unidad, tendencia semanal, abasto de frascos y detalle por grupo. Todo sale de metas, capturas y
// reparto de la campaña activa (sin tablas nuevas).
function infIndSemanas(ini, fin) {
  const out = [];
  if (!ini || !fin) return out;
  const d = new Date(ini + "T12:00:00");
  const end = new Date(fin + "T12:00:00");
  while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
  while (d <= end) { out.push(d.toLocaleDateString("en-CA")); d.setDate(d.getDate() + 7); }
  const cortes = window.InfluenzaReglas ? window.InfluenzaReglas.cortes(ini, fin) : [];
  return [...new Set([...out, ...cortes])].sort();
}

function infIndTono(diff) {
  return diff >= -5 ? "good" : (diff >= -15 ? "warn" : "bad");
}

function infIndEtiqueta(tono, pct) {
  if (pct >= 100) return "Meta alcanzada";
  return tono === "good" ? "En ritmo" : (tono === "warn" ? "Algo atrasado" : "Atrasado");
}

let _infIndRenderToken = 0;
/** Tarjeta «Cómo va, en palabras»: frases cortas con lo que importa del tablero (cada una puede llevar un tono). */
function infIndLecturaHtml(frases) {
  const lista = (frases || []).filter(Boolean);
  if (!lista.length) return "";
  return `<section class="iinf-card iinf-lectura" aria-labelledby="iinfLecTit">
      <header><h3 id="iinfLecTit">Cómo va, en palabras</h3><span class="iinf-sub">Lo más importante, sin tener que leer las tablas</span></header>
      <ul class="iinf-lec-lista">${lista.map(f => `<li data-tono="${f.tono || "none"}"><span class="material-symbols-rounded" aria-hidden="true">${f.icono || "chevron_right"}</span><span>${f.html}</span></li>`).join("")}</ul>
    </section>`;
}

async function renderInfluenzaIndicatorsDashboard(muniFilter, uniFilter, destino, alContexto) {
  const miToken = ++_infIndRenderToken;
  window._infIndicadoresDatos = null;   // hasta que termine este cálculo, el Excel/PDF no usan cifras de otro ámbito
  // `destino`: elemento donde pintar (el tablero de la temporada invernal lo pide aparte para reusar sus cifras).
  const container = destino || document.getElementById("rdaDashboardContent");
  if (!container) return;
  container.innerHTML = '<div class="iinf-cargando" role="status">Calculando indicadores de influenza…</div>';

  // Campaña activa (nunca fija: cambia cada temporada)
  const resConfig = await AppService.call("getinfluenza_config");
  const camp = resConfig?.data || null;
  const activeCampaignName = camp?.nombre
    || `Campaña Influenza ${deriveCampaignName(_campaignConfig.fecha_inicio, _campaignConfig.fecha_fin)}`;
  const ini = camp?.fecha_inicio || _campaignConfig.fecha_inicio;
  const fin = camp?.fecha_fin || _campaignConfig.fecha_fin;

  const scopeEl = document.getElementById("rdaScopeLabel");
  if (scopeEl) {
    if (uniFilter) scopeEl.textContent = `Unidad: ${uniFilter}`;
    else if (muniFilter) scopeEl.textContent = `Municipio: ${muniFilter}`;
    else scopeEl.textContent = "Jurisdicción Sanitaria 1";
  }
  const cierreEl = document.getElementById("rdaCierreLabel");
  if (cierreEl) cierreEl.textContent = `Meta-Logro Influenza | ${activeCampaignName}`;

  // 1. Unidades del ámbito (los hospitales cuentan como su propio destino)
  const hospitales = [
    { id: "HENM", clues: "QTSSA001740" },
    { id: "NHG", clues: "QTSSA002901" }
  ];
  const { data: allUnits } = await window.supabase.from("unidades").select("clues, municipio, unidad").eq("activo", "SI").order("clues");
  const destinoDe = (u) => {
    const h = hospitales.find(x => x.clues === u.clues);
    return h ? h.id : String(u.municipio || "").toUpperCase();
  };
  let units = (allUnits || []).map(u => ({ clues: u.clues, unidad: u.unidad || u.clues, municipio: String(u.municipio || "").toUpperCase(), destino: destinoDe(u) }));
  if (uniFilter) units = units.filter(u => u.clues === uniFilter);
  else if (muniFilter) {
    // Los hospitales (HENM, NHG) se manejan como destinos propios: no cuentan dentro de Querétaro.
    const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim().replace(/^EL\s+/, "");
    units = units.filter(u => norm(u.destino) === norm(muniFilter));
  }

  window._infIndCtx = { units, camp: activeCampaignName, ini, fin };   // lo reusa el tablero de la temporada invernal (COVID-19)
  if (alContexto) { try { alContexto(window._infIndCtx); } catch (e) { /* solo adelanta consultas */ } }

  // 2. Metas, capturas y reparto de la campaña
  const [resMetas, resCapturas, resFrascos] = await Promise.all([
    AppService.call("getinfluenza_metas", { anio_campana: activeCampaignName }),
    AppService.call("getinfluenza_capturas", { anio_campana: activeCampaignName }),
    AppService.call("getinfluenza_distribucion", { anio_campana: activeCampaignName })
  ]);
  const metasPorClues = {};
  (resMetas.data || []).forEach(m => { if (m.clues) metasPorClues[m.clues] = m.metas || {}; });
  const capturasPorClues = {};
  (resCapturas.data || []).forEach(c => { (capturasPorClues[c.clues] = capturasPorClues[c.clues] || []).push(c); });
  const frascosPorClues = {};
  (resFrascos.data || []).forEach(f => { if (f.clues) frascosPorClues[f.clues] = (frascosPorClues[f.clues] || 0) + Number(f.cantidad_frascos || 0); });

  if (miToken !== _infIndRenderToken) return;   // llegó un filtro más reciente: este cálculo ya no se pinta

  // 3. Calendario de la campaña
  const hoy = new Date().toLocaleDateString("en-CA");
  const semanas = infIndSemanas(ini, fin);
  // Una semana se cierra al vencer su plazo (domingo, o el último día del mes en un corte), no el viernes de su fecha:
  // de viernes a domingo las unidades aún pueden capturar (o volver a guardar) y la semana sigue «en curso».
  const vencidas = semanas.filter(f => infFinPeriodo(f) < hoy);
  const ultimaSemana = vencidas[vencidas.length - 1] || null;
  const semanaEnCurso = semanas.find(f => !vencidas.includes(f) && influenzaSemanaAbre(f) <= hoy) || null;
  const restantes = semanas.filter(f => f > hoy).length;
  const t0 = Date.parse(ini + "T12:00:00"), t1 = Date.parse(fin + "T12:00:00"), tn = Date.parse(hoy + "T12:00:00");
  const esperadoPct = (t1 > t0) ? Math.max(0, Math.min(100, (tn - t0) * 100 / (t1 - t0))) : 0;

  // 4. Agregados por unidad, grupo y semana
  const grupos = {};
  INFLUENZA_RUBROS.forEach(rb => {
    const k = `${rb.categoria} - ${rb.grupo}`;
    (grupos[k] = grupos[k] || []).push(rb);
  });
  const rubro = {};
  INFLUENZA_RUBROS.forEach(rb => { rubro[rb.id] = { meta: 0, apl: 0 }; });
  const porSemana = {};
  semanas.forEach(f => { porSemana[f] = 0; });
  const filas = units.map(u => {
    const metas = metasPorClues[u.clues] || {};
    const caps = capturasPorClues[u.clues] || [];
    let meta = 0, apl = 0, blancoM = 0, blancoA = 0, riesgoM = 0, riesgoA = 0, rebasa = 0;
    const aplRubro = {};
    caps.forEach(c => {
      INFLUENZA_RUBROS.forEach(rb => { aplRubro[rb.id] = (aplRubro[rb.id] || 0) + Number((c.valores || {})[rb.id] || 0); });
      const dosis = Object.values(c.valores || {}).reduce((s, v) => s + Number(v || 0), 0);
      porSemana[c.fecha] = (porSemana[c.fecha] || 0) + dosis;
    });
    INFLUENZA_RUBROS.forEach(rb => {
      const m = Number(metas[rb.id] || 0), a = aplRubro[rb.id] || 0;
      const esBlanco = String(rb.categoria).includes("blanca");
      meta += m; apl += a;
      if (esBlanco) { blancoM += m; blancoA += a; } else { riesgoM += m; riesgoA += a; }
      if (m > 0 && a > m) rebasa++;
      rubro[rb.id].meta += m; rubro[rb.id].apl += a;
    });
    const ultima = caps.reduce((x, c) => (c.fecha > x ? c.fecha : x), "");
    return {
      ...u, meta, apl, blancoM, blancoA, riesgoM, riesgoA, rebasa, ultima, metasR: metas, aplR: aplRubro,
      conMeta: meta > 0, nunca: caps.length === 0,
      reportoUltima: !!ultimaSemana && caps.some(c => c.fecha === ultimaSemana),
      frascos: frascosPorClues[u.clues] || 0
    };
  });
  const evaluables = filas.filter(f => f.conMeta);
  const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
  const meta = sum(filas, "meta"), apl = sum(filas, "apl");
  const pct = meta > 0 ? apl * 100 / meta : 0;
  const diff = pct - esperadoPct;
  const tono = infIndTono(diff);
  const faltan = Math.max(0, meta - apl);

  const fmt = (n) => Math.round(n).toLocaleString("es-MX");
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const corta = (ymd) => (window.InfluenzaReglas ? window.InfluenzaReglas.fechaCorta(ymd) : ymd);
  const rangoDe = (ymd) => influenzaRangoTexto(ymd, ini, fin);
  const e = (t) => escapeHtml(String(t == null ? "" : t));

  if (!meta) {
    container.innerHTML = `<div class="iinf"><div class="iinf-vacio"><span class="material-symbols-rounded" aria-hidden="true">flag</span><div><b>Este ámbito aún no tiene meta de influenza asignada.</b><p>Cuando se registre la meta en «Distribución de Metas», aquí verás el avance, el ritmo y la cobertura de reporte.</p></div></div></div>`;
    return;
  }

  // Ritmo: promedio de las últimas 4 semanas vencidas contra lo que se necesita por semana restante
  const ult4 = vencidas.slice(-4);
  const ritmo4 = ult4.length ? ult4.reduce((s, f) => s + (porSemana[f] || 0), 0) / ult4.length : 0;
  const necesario = (restantes > 0 && faltan > 0) ? faltan / restantes : null;
  const proyeccion = apl + ritmo4 * restantes;
  const pctProy = meta > 0 ? proyeccion * 100 / meta : 0;
  const proyFiable = vencidas.length >= 4 || restantes === 0;   // con menos semanas el promedio no dice nada
  const semanaN = vencidas.length;

  // Cobertura de reporte de la última semana vencida
  // Sin semanas vencidas (la campaña aún no inicia) nadie «dejó de reportar».
  const sinReporte = ultimaSemana ? evaluables.filter(f => !f.reportoUltima) : [];
  const reportaron = ultimaSemana ? evaluables.length - sinReporte.length : 0;
  const nuncaReportaron = evaluables.filter(f => f.nunca);

  // Abasto de frascos (solo unidades con reparto registrado)
  const conReparto = filas.filter(f => f.frascos > 0);
  const frascosRec = sum(conReparto, "frascos");
  const dosisRec = frascosRec * DOSIS_POR_FRASCO;
  const aplConReparto = sum(conReparto, "apl");
  const excedenReparto = conReparto.filter(f => f.apl > f.frascos * DOSIS_POR_FRASCO);

  const chip = (t, txt) => `<span class="iinf-chip iinf-chip--${t}">${txt}</span>`;
  const barra = (p, t, aria) => `<div class="iinf-bar" role="progressbar" aria-label="${e(aria)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(p))}"><span class="iinf-fill" data-tono="${t}" style="width:${Math.min(100, Math.max(p > 0 ? 2 : 0, p)).toFixed(1)}%"></span></div>`;
  const tonoGrupo = (m, a) => (m > 0 ? infIndTono(a * 100 / m - esperadoPct) : "none");

  // ── Hero ──
  const heroEstado = infIndEtiqueta(tono, pct);
  const hero = `
    <section class="iinf-hero" data-tono="${tono}" aria-labelledby="iinfHeroTit">
      <div class="iinf-hero-num">
        <span class="iinf-eyebrow" id="iinfHeroTit">Avance de la campaña</span>
        <b>${f1(pct)}<small>%</small></b>
        ${chip(tono, heroEstado)}
      </div>
      <div class="iinf-hero-txt">
        <p>Se han aplicado <b>${fmt(apl)}</b> de <b>${fmt(meta)}</b> dosis de la meta (≈ ${fmt(Math.ceil(meta / DOSIS_POR_FRASCO))} frascos).
        A esta fecha, con ${fmt(semanaN)} de ${fmt(semanas.length)} semanas de campaña, se debería llevar <b>${f1(esperadoPct)}%</b>:
        ${diff >= 0 ? `vas <b>${f1(diff)} puntos por delante</b>` : `faltan <b>${f1(-diff)} puntos</b> para ir en ritmo`}.</p>
        <div class="iinf-prog" role="progressbar" aria-label="Avance de la meta contra lo esperado a hoy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(pct))}" aria-valuetext="${f1(pct)} por ciento; esperado a hoy ${f1(esperadoPct)} por ciento">
          <i data-tono="${tono}" style="width:${Math.min(100, pct).toFixed(1)}%"></i>
          <span class="iinf-prog-marca" style="left:${Math.min(100, esperadoPct).toFixed(1)}%" title="Avance esperado a hoy"></span>
        </div>
        <div class="iinf-prog-leyenda" aria-hidden="true"><span>0%</span><span>La marca es lo esperado a hoy (${f1(esperadoPct)}%)</span><span>Meta 100%</span></div>
      </div>
    </section>`;

  // ── Indicadores clave ──
  const kpi = (icono, etq, valor, nota, t) => `
    <div class="iinf-kpi"${t ? ` data-tono="${t}"` : ""}>
      <span class="material-symbols-rounded" aria-hidden="true">${icono}</span>
      <div><small>${etq}</small><b>${valor}</b><em>${nota}</em></div>
    </div>`;
  const tonoRitmo = necesario == null ? "good" : (ritmo4 >= necesario ? "good" : (ritmo4 >= necesario * 0.7 ? "warn" : "bad"));
  const tonoProy = pctProy >= 100 ? "good" : (pctProy >= 85 ? "warn" : "bad");
  const kpis = `
    <div class="iinf-kpis" role="group" aria-label="Indicadores clave de la campaña">
      ${kpi("flag", "Meta de la campaña", fmt(meta), `${fmt(evaluables.length)} ${evaluables.length === 1 ? "unidad con meta" : "unidades con meta"}`)}
      ${kpi("vaccines", "Dosis aplicadas", fmt(apl), ultimaSemana ? `Corte: semana del ${rangoDe(ultimaSemana)}${semanaEnCurso ? ` · en curso: ${rangoDe(semanaEnCurso)}` : ""}` : "Aún sin semanas vencidas")}
      ${kpi("hourglass_top", "Faltan por aplicar", fmt(faltan), `≈ ${fmt(Math.ceil(faltan / DOSIS_POR_FRASCO))} frascos`)}
      ${kpi("calendar_month", "Semana de campaña", `${fmt(semanaN)} de ${fmt(semanas.length)}`, restantes ? `Quedan ${fmt(restantes)} ${restantes === 1 ? "semana" : "semanas"}` : "La campaña ya terminó")}
      ${kpi("speed", "Ritmo reciente", `${fmt(ritmo4)} <small>dosis/sem</small>`, necesario == null ? (faltan > 0 ? "Sin semanas restantes" : "Meta cumplida") : `Necesario: ${fmt(necesario)} por semana`, tonoRitmo)}
      ${proyFiable
        ? kpi("trending_up", "Proyección al cierre", `${f1(pctProy)}<small>%</small>`, restantes ? `A este ritmo, ${fmt(proyeccion)} dosis` : "Resultado final", tonoProy)
        : kpi("trending_up", "Proyección al cierre", "—", "Se calcula con 4 semanas de reportes")}
    </div>`;

  // ── Cobertura de reporte ──
  const pctCob = evaluables.length ? reportaron * 100 / evaluables.length : 0;
  const tonoCob = pctCob >= 90 ? "good" : (pctCob >= 70 ? "warn" : "bad");
  const nombresSin = sinReporte.slice(0, 12).map(f => `<li>${e(f.unidad)}<small>${e(f.destino)}</small></li>`).join("");
  const cobertura = (ultimaSemana && !uniFilter) ? `
    <section class="iinf-card" aria-labelledby="iinfCobTit">
      <header><h3 id="iinfCobTit">Reporte de la semana del ${rangoDe(ultimaSemana)}</h3>${chip(tonoCob, `${fmt(reportaron)} de ${fmt(evaluables.length)} ${evaluables.length === 1 ? "unidad" : "unidades"}`)}</header>
      ${barra(pctCob, tonoCob, "Unidades que reportaron la última semana")}
      ${sinReporte.length
        ? `<p class="iinf-nota">${fmt(sinReporte.length)} ${sinReporte.length === 1 ? "unidad no ha reportado" : "unidades no han reportado"} esa semana${nuncaReportaron.length ? ` (${fmt(nuncaReportaron.length)} sin ningún reporte en la campaña)` : ""}:</p>
           <ul class="iinf-lista">${nombresSin}</ul>${sinReporte.length > 12 ? `<p class="iinf-nota">y ${fmt(sinReporte.length - 12)} más.</p>` : ""}`
        : '<p class="iinf-nota">Todas las unidades con meta reportaron esa semana.</p>'}
    </section>` : "";

  // ── Población blanco / riesgo ──
  const blancoM = sum(filas, "blancoM"), blancoA = sum(filas, "blancoA"), riesgoM = sum(filas, "riesgoM"), riesgoA = sum(filas, "riesgoA");
  const poblacion = [
    { t: "Población blanco", ico: "child_care", m: blancoM, a: blancoA },
    { t: "Población de riesgo", ico: "health_and_safety", m: riesgoM, a: riesgoA }
  ].map(p => {
    const pp = p.m > 0 ? p.a * 100 / p.m : 0, tt = tonoGrupo(p.m, p.a);
    return `<div class="iinf-pob" data-tono="${tt}">
      <span class="material-symbols-rounded" aria-hidden="true">${p.ico}</span>
      <div><small>${p.t}</small><b>${p.m > 0 ? f1(pp) + "%" : "Sin meta"}</b>
      ${barra(pp, tt, "Avance de " + p.t)}
      <em>${fmt(p.a)} de ${fmt(p.m)} dosis</em></div></div>`;
  }).join("");

  // ── Avance por municipio / unidad ──
  let ranking = "";
  const porUnidad = !!muniFilter;
  const mapa = {};
  evaluables.forEach(f => {
    const k = porUnidad ? f.clues : f.destino;
    const o = mapa[k] || (mapa[k] = { clave: k, nombre: porUnidad ? f.unidad : f.destino, n: 0, meta: 0, apl: 0, ultima: "", sinRep: 0, metasR: {}, aplR: {}, frascos: 0 });
    o.n++; o.meta += f.meta; o.apl += f.apl; o.frascos += f.frascos || 0;
    INFLUENZA_RUBROS.forEach(rb => {
      o.metasR[rb.id] = (o.metasR[rb.id] || 0) + Number(f.metasR[rb.id] || 0);
      o.aplR[rb.id] = (o.aplR[rb.id] || 0) + Number(f.aplR[rb.id] || 0);
    });
    if (f.ultima > o.ultima) o.ultima = f.ultima;
    if (!f.reportoUltima) o.sinRep++;
  });
  const lista = Object.values(mapa).map(o => ({ ...o, p: o.meta ? o.apl * 100 / o.meta : 0 }))
    .map(o => ({ ...o, d: o.p - esperadoPct })).sort((a, b) => a.d - b.d);
  if (!uniFilter) {
    ranking = `
    <section class="iinf-card" aria-labelledby="iinfRankTit">
      <header><h3 id="iinfRankTit">Avance por ${porUnidad ? "unidad" : "municipio"}</h3><span class="iinf-sub">Primero quienes van más atrasados contra lo esperado</span></header>
      <div class="iinf-scroll">
        <table class="iinf-tabla iinf-tabla--rank" aria-label="Avance de la meta de influenza por ${porUnidad ? "unidad" : "municipio"}, ordenado del más atrasado al más adelantado">
          <thead><tr><th scope="col">${porUnidad ? "Unidad" : "Municipio / hospital"}</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col" class="c">Faltan</th><th scope="col" class="c" title="Dosis por semana que necesita para llegar a su meta">Por semana</th><th scope="col">Avance</th><th scope="col" class="c">Contra lo esperado</th><th scope="col" class="c">Último reporte</th></tr></thead>
          <tbody>${lista.map(o => {
            const tt = infIndTono(o.d);
            return `<tr>
              <th scope="row">${e(o.nombre)}${!porUnidad ? `<small>${fmt(o.n)} ${o.n === 1 ? "unidad" : "unidades"}${o.sinRep ? ` · ${fmt(o.sinRep)} sin reporte` : ""}</small>` : ""}</th>
              <td class="c">${fmt(o.meta)}</td><td class="c"><b>${fmt(o.apl)}</b></td>
              <td class="c">${o.meta > o.apl ? fmt(o.meta - o.apl) : "—"}</td><td class="c">${(o.meta > o.apl && restantes > 0) ? fmt((o.meta - o.apl) / restantes) : "—"}</td>
              <td class="iinf-avance"><div class="iinf-avance-in">${barra(o.p, tt, "Avance de " + o.nombre)}<span>${f1(o.p)}%</span></div></td>
              <td class="c">${chip(tt, `${o.d >= 0 ? "+" : "−"}${f1(Math.abs(o.d))} pts`)}</td>
              <td class="c">${o.ultima ? rangoDe(o.ultima) : "Sin reporte"}</td></tr>`;
          }).join("")}</tbody>
        </table>
      </div>
    </section>`;
  }

  // ── Tendencia semanal ──
  const barras = vencidas.map(f => ({ f, v: porSemana[f] || 0 }));
  const maxV = Math.max(1, ...barras.map(b => b.v), necesario || 0);
  const W = 720, H = 190, padL = 44, padB = 28, padT = 14, gw = W - padL - 8, gh = H - padB - padT;
  const bw = barras.length ? Math.max(4, Math.min(34, gw / barras.length - 4)) : 10;
  const paso = barras.length ? gw / barras.length : gw;
  const yDe = v => padT + gh - (v / maxV) * gh;
  const cada = Math.max(1, Math.ceil(barras.length / 12));
  const svg = barras.length ? `
    <svg viewBox="0 0 ${W} ${H}" class="iinf-svg" role="img" aria-label="Dosis aplicadas por semana: ${barras.map(b => `semana del ${rangoDe(b.f)}: ${fmt(b.v)}`).join(", ")}">
      <line x1="${padL}" y1="${padT + gh}" x2="${W - 8}" y2="${padT + gh}" class="iinf-eje"/>
      <line x1="${padL}" y1="${padT}" x2="${W - 8}" y2="${padT}" class="iinf-grid"/>
      <text x="${padL - 6}" y="${padT + 4}" class="iinf-txt" text-anchor="end">${fmt(maxV)}</text>
      <text x="${padL - 6}" y="${padT + gh + 4}" class="iinf-txt" text-anchor="end">0</text>
      ${necesario != null ? `<line x1="${padL}" y1="${yDe(necesario).toFixed(1)}" x2="${W - 8}" y2="${yDe(necesario).toFixed(1)}" class="iinf-necesario"/>` : ""}
      ${barras.map((b, i) => {
        const x = padL + i * paso + (paso - bw) / 2, y = yDe(b.v);
        return `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(1, padT + gh - y).toFixed(1)}" rx="3" class="iinf-col"><title>Semana del ${rangoDe(b.f)}: ${fmt(b.v)} dosis</title></rect>
        ${i % cada === 0 || i === barras.length - 1 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" class="iinf-txt" text-anchor="middle">${corta(window.InfluenzaReglas.rangoSemana(b.f, ini, fin).desde)}</text>` : ""}</g>`;
      }).join("")}
    </svg>` : "";
  const tendencia = `
    <section class="iinf-card" aria-labelledby="iinfTendTit">
      <header><h3 id="iinfTendTit">Dosis aplicadas por semana</h3><span class="iinf-sub">Cada barra es una semana (se marca con su primer día)${necesario != null ? `; la línea punteada es el ritmo necesario para cumplir (<b>${fmt(necesario)}</b> dosis por semana)` : ""}</span></header>
      ${svg || '<p class="iinf-nota">La campaña aún no tiene semanas vencidas.</p>'}
      ${barras.length ? `<details class="iinf-det"><summary>Ver los datos por semana</summary>
        <table class="iinf-tabla iinf-tabla--mini" aria-label="Dosis aplicadas por semana"><thead><tr><th scope="col">Semana</th><th scope="col" class="c">Dosis</th></tr></thead>
        <tbody>${barras.slice().reverse().map(b => `<tr><th scope="row">${rangoDe(b.f)}</th><td class="c">${fmt(b.v)}</td></tr>`).join("")}</tbody></table></details>` : ""}
    </section>`;

  // ── Abasto de frascos ──
  const abasto = `
    <section class="iinf-card" aria-labelledby="iinfAbTit">
      <header><h3 id="iinfAbTit">Abasto de frascos</h3><span class="iinf-sub">Lo repartido a las unidades contra lo que han aplicado</span></header>
      ${frascosRec ? `
      <div class="iinf-mini-kpis">
        <div><small>Repartidos</small><b>${fmt(frascosRec)}</b><em>${fmt(dosisRec)} dosis</em></div>
        <div><small>Aplicadas</small><b>${fmt(aplConReparto)}</b><em>${f1(dosisRec ? aplConReparto * 100 / dosisRec : 0)}% de lo repartido</em></div>
        <div data-tono="${aplConReparto > dosisRec ? "bad" : "good"}"><small>Existencia estimada</small><b>${fmt(Math.max(0, dosisRec - aplConReparto))}</b><em>dosis</em></div>
      </div>
      ${excedenReparto.length ? `<p class="iinf-nota iinf-nota--alerta">${fmt(excedenReparto.length)} ${excedenReparto.length === 1 ? "unidad ha aplicado más" : "unidades han aplicado más"} de lo que se les repartió: ${excedenReparto.slice(0, 6).map(f => e(f.unidad)).join(", ")}${excedenReparto.length > 6 ? "…" : ""}. Revisa el reparto o la captura.</p>` : '<p class="iinf-nota">Ninguna unidad ha aplicado más de lo que se le repartió.</p>'}
      ${conReparto.length < evaluables.length ? `<p class="iinf-nota">${fmt(evaluables.length - conReparto.length)} ${evaluables.length - conReparto.length === 1 ? "unidad con meta aún no tiene" : "unidades con meta aún no tienen"} reparto registrado.</p>` : ""}`
      : '<p class="iinf-nota">Todavía no hay reparto de frascos registrado por unidad para este ámbito.</p>'}
    </section>`;

  // ── Por grupo ──
  const filasGrupo = Object.entries(grupos).map(([titulo, rubros]) => {
    const m = rubros.reduce((s, rb) => s + rubro[rb.id].meta, 0);
    const a = rubros.reduce((s, rb) => s + rubro[rb.id].apl, 0);
    return { titulo, rubros, m, a };
  }).filter(g => g.m > 0 || g.a > 0);
  const tablaGrupos = `
    <section class="iinf-card" aria-labelledby="iinfGrpTit">
      <header><h3 id="iinfGrpTit">Avance por grupo de población</h3><span class="iinf-sub">Cada grupo contra su meta; la columna final compara con lo esperado a hoy</span></header>
      <div class="iinf-scroll">
        <table class="iinf-tabla" aria-label="Meta y dosis aplicadas de influenza por grupo de población">
          <thead><tr><th scope="col">Grupo</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col">Avance</th><th scope="col" class="c">Contra lo esperado</th></tr></thead>
          <tbody>${filasGrupo.map(g => {
            const p = g.m ? g.a * 100 / g.m : 0, tt = tonoGrupo(g.m, g.a), d = p - esperadoPct;
            return `<tr><th scope="row">${e(g.titulo)}</th><td class="c">${fmt(g.m)}</td><td class="c"><b>${fmt(g.a)}</b></td>
              <td class="iinf-avance"><div class="iinf-avance-in">${barra(p, tt, "Avance de " + g.titulo)}<span>${g.m ? f1(p) + "%" : "Sin meta"}</span></div></td>
              <td class="c">${g.m ? chip(tt, `${d >= 0 ? "+" : "−"}${f1(Math.abs(d))} pts`) : "—"}</td></tr>`;
          }).join("")}</tbody>
          <tfoot><tr><th scope="row">Total</th><td class="c">${fmt(meta)}</td><td class="c"><b>${fmt(apl)}</b></td><td class="iinf-avance"><div class="iinf-avance-in"><span>${f1(pct)}%</span></div></td><td class="c">${chip(tono, `${diff >= 0 ? "+" : "−"}${f1(Math.abs(diff))} pts`)}</td></tr></tfoot>
        </table>
      </div>
      <details class="iinf-det"><summary>Ver el detalle por edad</summary>
        <div class="iinf-scroll"><table class="iinf-tabla" aria-label="Meta y dosis aplicadas de influenza por rubro y edad">
          <thead><tr><th scope="col">Grupo y edad</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col" class="c">Avance</th></tr></thead>
          <tbody>${filasGrupo.map(g => `<tr class="iinf-grp"><th scope="colgroup" colspan="4">${e(g.titulo)}</th></tr>` + g.rubros.map(rb => {
            const r = rubro[rb.id];
            if (!r.meta && !r.apl) return "";
            const p = r.meta ? r.apl * 100 / r.meta : 0;
            return `<tr><th scope="row" class="iinf-edad">${e(rb.edad)}</th><td class="c">${fmt(r.meta)}</td><td class="c">${fmt(r.apl)}</td><td class="c">${r.meta ? chip(r.apl > r.meta ? "bad" : tonoGrupo(r.meta, r.apl), f1(p) + "%") : "—"}</td></tr>`;
          }).join("")).join("")}</tbody>
        </table></div>
      </details>
    </section>`;

  // ── Por revisar ──
  const sinMeta = filas.filter(f => !f.conMeta);
  const rebasan = filas.filter(f => f.rebasa > 0);
  const alertas = [];
  if (rebasan.length) alertas.push(`<li><b>${fmt(rebasan.length)} ${rebasan.length === 1 ? "unidad rebasa" : "unidades rebasan"} su meta</b> en algún grupo: ${rebasan.slice(0, 6).map(f => e(f.unidad)).join(", ")}${rebasan.length > 6 ? "…" : ""}.</li>`);
  if (sinMeta.length && !uniFilter) alertas.push(`<li><b>${fmt(sinMeta.length)} ${sinMeta.length === 1 ? "unidad activa no tiene" : "unidades activas no tienen"} meta asignada</b> en esta campaña.</li>`);
  if (nuncaReportaron.length && vencidas.length >= 2) alertas.push(`<li><b>${fmt(nuncaReportaron.length)} ${nuncaReportaron.length === 1 ? "unidad con meta no ha reportado" : "unidades con meta no han reportado"} nunca</b> en esta campaña: ${nuncaReportaron.slice(0, 6).map(f => e(f.unidad)).join(", ")}${nuncaReportaron.length > 6 ? "…" : ""}.</li>`);
  const revisar = alertas.length ? `
    <section class="iinf-card iinf-card--alerta" aria-labelledby="iinfRevTit">
      <header><h3 id="iinfRevTit">Por revisar</h3></header>
      <ul class="iinf-alertas">${alertas.join("")}</ul>
    </section>` : "";

  // Datos del tablero para el Excel (exportInfluenzaIndicadoresExcel): mismas cifras que se ven en pantalla.
  window._infIndicadoresDatos = {
    campana: activeCampaignName,
    ambito: uniFilter ? `Unidad: ${(units[0] && units[0].unidad) || uniFilter}` : (muniFilter ? `Municipio: ${muniFilter}` : "Jurisdicción Sanitaria 1"),
    fechaCorte: hoy, ultimaSemana, inicio: ini, fin,
    meta, apl, pct, esperadoPct, diff, estado: heroEstado, faltan, semanaN, totalSemanas: semanas.length, restantes,
    ritmo4, necesario, proyeccion: proyFiable ? proyeccion : null, pctProy: proyFiable ? pctProy : null,
    clavesConMeta: evaluables.map(f => f.clues), clavesReportaron: evaluables.filter(f => f.reportoUltima).map(f => f.clues),
    unidadesConMeta: evaluables.length, reportaron, sinReporte: sinReporte.map(f => ({ unidad: f.unidad, destino: f.destino })),
    nuncaReportaron: nuncaReportaron.length,
    blanco: { meta: blancoM, apl: blancoA }, riesgo: { meta: riesgoM, apl: riesgoA },
    porUnidad, ranking: uniFilter ? [] : lista,
    // Una entidad por unidad (municipio elegido), por municipio/hospital (jurisdicción) o la unidad sola: alimenta el Excel Meta-Logro.
    nivel: uniFilter ? "UNIDAD" : (muniFilter ? "MUNICIPIO" : "JURIS"),
    entidades: Object.values(mapa)
      .sort((a, b) => {
        const orden = ["QUERETARO", "CORREGIDORA", "EL MARQUES", "HUIMILPAN", "HENM", "NHG"];
        const sa = (t) => String(t).normalize("NFD").replace(/[^A-Za-z ]/g, "").toUpperCase(); const ia = orden.indexOf(sa(a.nombre)), ib = orden.indexOf(sa(b.nombre));
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || String(a.nombre).localeCompare(String(b.nombre), "es");
      })
      .map(o => ({ nombre: o.nombre, metas: o.metasR, logros: o.aplR })),
    semanas: barras.map(b => ({ fecha: b.f, rango: rangoDe(b.f), desde: window.InfluenzaReglas.rangoSemana(b.f, ini, fin).desde, dosis: b.v })),
    rangoUltimaSemana: ultimaSemana ? rangoDe(ultimaSemana) : null,
    grupos: filasGrupo.map(g => ({ titulo: g.titulo, meta: g.m, apl: g.a, edades: g.rubros.map(rb => ({ edad: rb.edad, meta: rubro[rb.id].meta, apl: rubro[rb.id].apl })).filter(x => x.meta || x.apl) })),
    abasto: { frascos: frascosRec, dosis: dosisRec, apl: aplConReparto, exceden: excedenReparto.map(f => f.unidad), conReparto: conReparto.length },
    revisar: { rebasan: rebasan.map(f => f.unidad), sinMeta: sinMeta.map(f => f.unidad), nunca: (vencidas.length >= 2 ? nuncaReportaron : []).map(f => f.unidad) }
  };

  const nombreAmb = porUnidad ? "unidad" : "municipio";
  const frases = [];
  if (!uniFilter && lista.length > 1) {
    const atras = lista[0], adel = lista[lista.length - 1];
    if (atras.d < -5) frases.push({ icono: "trending_down", tono: infIndTono(atras.d), html: `<b>${e(atras.nombre)}</b> es ${porUnidad ? "la unidad" : "el municipio"} más atrasad${porUnidad ? "a" : "o"}: lleva <b>${f1(atras.p)}%</b>, ${f1(-atras.d)} puntos abajo de lo esperado, y le faltan <b>${fmt(Math.max(0, atras.meta - atras.apl))}</b> dosis.` });
    if (adel.d >= -5 && adel.nombre !== atras.nombre) frases.push({ icono: "trending_up", tono: "good", html: `<b>${e(adel.nombre)}</b> va al frente: <b>${f1(adel.p)}%</b> de su meta.` });
    const enRitmo = lista.filter(o => o.d >= -5).length;
    frases.push({ icono: "fact_check", tono: enRitmo === lista.length ? "good" : "none", html: `<b>${fmt(enRitmo)} de ${fmt(lista.length)}</b> ${lista.length === 1 ? nombreAmb + " va" : (porUnidad ? "unidades van" : "municipios van")} en ritmo (a menos de 5 puntos de lo esperado).` });
  }
  if (necesario != null) {
    frases.push({ icono: "speed", tono: tonoRitmo, html: `Para cumplir la meta hacen falta <b>${fmt(necesario)}</b> dosis por semana durante las ${fmt(restantes)} ${restantes === 1 ? "semana" : "semanas"} que quedan; el ritmo reciente es de <b>${fmt(ritmo4)}</b> (${necesario > 0 ? fmt(ritmo4 * 100 / necesario) : 0}% de lo necesario).` });
  } else if (faltan <= 0) {
    frases.push({ icono: "emoji_events", tono: "good", html: "La meta de la campaña ya se cumplió." });
  }
  if (ultimaSemana && !uniFilter) {
    frases.push({ icono: sinReporte.length ? "pending_actions" : "task_alt", tono: sinReporte.length ? tonoCob : "good", html: sinReporte.length ? `<b>${fmt(sinReporte.length)}</b> de ${fmt(evaluables.length)} unidades con meta no han reportado la semana del ${rangoDe(ultimaSemana)}.` : `Todas las unidades con meta reportaron la semana del ${rangoDe(ultimaSemana)}.` });
  }
  if (frascosRec) frases.push({ icono: "inventory_2", tono: excedenReparto.length ? "bad" : "none", html: `Se han repartido <b>${fmt(frascosRec)}</b> frascos (${fmt(dosisRec)} dosis) y se ha aplicado el <b>${f1(dosisRec ? aplConReparto * 100 / dosisRec : 0)}%</b> de lo repartido${excedenReparto.length ? `; ${fmt(excedenReparto.length)} ${excedenReparto.length === 1 ? "unidad aplicó" : "unidades aplicaron"} más de lo que recibió` : ""}.` });
  if (blancoM > 0 && riesgoM > 0) frases.push({ icono: "groups", html: `Población blanco: <b>${f1(blancoA * 100 / blancoM)}%</b> de su meta. Población de riesgo: <b>${f1(riesgoA * 100 / riesgoM)}%</b>.` });
  const lectura = infIndLecturaHtml(frases);

  container.innerHTML = `
    <div class="iinf">
      ${hero}
      ${lectura}
      ${kpis}
      <div class="iinf-dos">${cobertura}<section class="iinf-card" aria-labelledby="iinfPobTit"><header><h3 id="iinfPobTit">Población blanco y de riesgo</h3></header><div class="iinf-pobs">${poblacion}</div></section></div>
      ${revisar}
      ${ranking}
      ${tendencia}
      ${abasto}
      ${tablaGrupos}
      <p class="iinf-pie" role="note"><b>Cómo leerlo:</b> el avance es dosis aplicadas ÷ meta de la campaña (${e(activeCampaignName)}). «Esperado a hoy» es la proporción de la campaña que ya transcurrió; verde si vas a menos de 5 puntos de ella, ámbar hasta 15 y rojo si estás más atrás. La proyección supone que se mantiene el ritmo de las últimas 4 semanas.</p>
    </div>`;
}


// ═════════════════════════════════════════════════════════════════════════════════════════════════════════
// TEMPORADA INVERNAL · Influenza + COVID-19 en un solo tablero analítico (pestañas Ambas | Influenza | COVID-19).
// «Influenza» es el tablero de Meta-Logro de siempre; «COVID-19» usa lo mismo (meta, reportes semanales por marca y
// reparto de frascos) y «Ambas» las cruza: avance de cada vacuna contra lo esperado, quién se desbalancea entre una y
// otra, reportes que faltan por vacuna, dosis por semana y mezcla de marcas. Todo sale de las tablas existentes.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════
const TINV_PESO = { c1: 0.5, c2: 0.5, c3: 1, c4: 1, c5: 1, c6: 1 };   // las pediátricas (0.25 mL) valen media dosis
const TINV_MARCAS = [{ id: "MODERNA", label: "Moderna" }, { id: "PFIZER", label: "Pfizer" }];
let _tinv = { tab: "ambas", token: 0, datos: null };

function tinvNorm(t) {
  return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim().replace(/^EL\s+/, "");
}

/** Calendario de la campaña a `hoy`: semanas, cerradas (plazo vencido), la que corre y lo esperado a la fecha. */
function infIndCalendario(ini, fin, hoy) {
  const semanas = infIndSemanas(ini, fin);
  const vencidas = semanas.filter(f => infFinPeriodo(f) < hoy);
  const ultimaSemana = vencidas[vencidas.length - 1] || null;
  const semanaEnCurso = semanas.find(f => !vencidas.includes(f) && influenzaSemanaAbre(f) <= hoy) || null;
  const restantes = semanas.filter(f => f > hoy).length;
  const t0 = Date.parse(ini + "T12:00:00"), t1 = Date.parse(fin + "T12:00:00"), tn = Date.parse(hoy + "T12:00:00");
  const esperadoPct = (t1 > t0) ? Math.max(0, Math.min(100, (tn - t0) * 100 / (t1 - t0))) : 0;
  return { semanas, vencidas, ultimaSemana, semanaEnCurso, restantes, esperadoPct, hoy, ini, fin };
}

/**
 * COVID-19 del ámbito, con la misma lógica de metas que el Concentrado de Avances: un municipio u hospital tiene su
 * meta por destino y, si el municipal la bajó, por unidad. Lo aplicado sale de los reportes semanales (por marca);
 * las dosis pediátricas (0.25 mL) cuentan media dosis para comparar con la meta en dosis equivalentes de 0.5 mL.
 */
// Metas, reportes y reparto de COVID-19 de la campaña. Se piden en paralelo con las de Influenza (el tablero adelanta la
// consulta en cuanto conoce la campaña) y se reusan 30 s: cambiar de pestaña o de municipio no vuelve a pedirlas.
let _covRaw = { camp: null, t: 0, p: null };
function covidIndPedir(camp) {
  if (_covRaw.p && _covRaw.camp === camp && Date.now() - _covRaw.t < 30000) return _covRaw.p;
  let fallo = false;
  const pedir = (accion) => AppService.call(accion, { anio_campana: camp }, { silent: true }).catch(() => { fallo = true; return { data: [] }; });
  const p = Promise.all([pedir("getcovid_metas"), pedir("getcovid_capturas"), pedir("getcovid_distribucion"), pedir("getcovid_desechadas")]).then((r) => { if (fallo) _covRaw = { camp: null, t: 0, p: null }; return r; });
  _covRaw = { camp, t: Date.now(), p };
  return p;
}
window.covidIndInvalidar = () => { _covRaw = { camp: null, t: 0, p: null }; };

async function covidIndCalcular({ units, muniFilter, uniFilter, camp, cal }) {
  const [rm, rc, rd, rx] = await covidIndPedir(camp);
  const filasMeta = (rm && rm.data) || [];
  const claves = new Set(units.map(u => u.clues));
  const caps = ((rc && rc.data) || []).filter(c => claves.has(c.clues));
  const dist = ((rd && rd.data) || []).filter(d => claves.has(d.clues));
  const desechado = ((rx && rx.data) || []).filter(d => claves.has(d.clues));
  const R = ["c1", "c2", "c3", "c4", "c5", "c6"];
  const sumaMetas = (lista) => { const t = {}; R.forEach(r => { t[r] = lista.reduce((s, m) => s + (Number((m || {})[r]) || 0), 0); }); return t; };
  const eq = (m) => CovidFrascos.metaEquivalente(m || {});
  const esHosp = (u) => u.destino === "HENM" || u.destino === "NHG";
  const filaDestino = (dest) => filasMeta.find(m => !m.clues && tinvNorm(m.municipio) === tinvNorm(dest));
  const metaDeUnidad = (u) => {
    const f = filasMeta.find(m => m.clues === u.clues) || (esHosp(u) ? filaDestino(u.destino) : null);
    return f ? (f.metas || {}) : null;
  };
  const metaDeDestino = (dest, us) => {
    const f = filaDestino(dest);
    if (f && eq(f.metas) > 0) return f.metas;
    const propias = us.map(metaDeUnidad).filter(Boolean);
    return propias.length ? sumaMetas(propias) : {};
  };

  // Por unidad
  const porUnidad = units.map(u => {
    const mis = caps.filter(c => c.clues === u.clues);
    const aplR = {}; R.forEach(r => { aplR[r] = 0; });
    const marca = { MODERNA: 0, PFIZER: 0 };
    const marcaR = { MODERNA: {}, PFIZER: {} };   // dosis aplicadas por marca y rubro, sin pesar (niños c1/c2, adultos c3..c6)
    R.forEach(r => { marcaR.MODERNA[r] = 0; marcaR.PFIZER[r] = 0; });
    mis.forEach(c => {
      TINV_MARCAS.forEach(mk => R.forEach(r => {
        const v = Number(((c.valores || {})[mk.id] || {})[r]) || 0;
        aplR[r] += v; marca[mk.id] += v * TINV_PESO[r]; marcaR[mk.id][r] += v;
      }));
    });
    const apl = marca.MODERNA + marca.PFIZER;
    const metas = metaDeUnidad(u);
    const frascos = { MODERNA: 0, PFIZER: 0 };
    dist.filter(d => d.clues === u.clues).forEach(d => { if (frascos[d.marca] != null) frascos[d.marca] += Number(d.cantidad_frascos || 0); });
    return {
      ...u, metas, meta: metas ? eq(metas) : 0, apl, aplR, marca, marcaR, frascos,
      conMeta: !!metas && eq(metas) > 0, nunca: mis.length === 0,
      espera: (!!metas && eq(metas) > 0) || (!!filaDestino(u.destino) && eq(filaDestino(u.destino).metas) > 0),   // debe reportar: tiene meta propia o su destino la tiene
      ultima: mis.reduce((x, c) => (c.fecha > x ? c.fecha : x), ""),
      reporto: !!cal.ultimaSemana && mis.some(c => c.fecha === cal.ultimaSemana)
    };
  });

  // Meta del ámbito
  let metasAmbito;
  if (uniFilter) metasAmbito = (porUnidad[0] && porUnidad[0].metas) || {};
  else if (muniFilter) metasAmbito = metaDeDestino(muniFilter, units);
  else {
    const dests = [...new Set(units.map(u => u.destino))];
    metasAmbito = sumaMetas(dests.map(d => metaDeDestino(d, units.filter(u => u.destino === d))));
  }
  const aplRubro = {}; R.forEach(r => { aplRubro[r] = porUnidad.reduce((s, u) => s + u.aplR[r], 0); });
  const av = CovidFrascos.avanceRubros(metasAmbito, aplRubro);

  // Entidades: destinos (jurisdicción) o unidades (municipio)
  let entidades = [];
  if (!uniFilter) {
    if (muniFilter) {
      entidades = porUnidad.filter(u => u.conMeta).map(u => ({ clave: u.clues, nombre: u.unidad, n: 1, meta: u.meta, apl: u.apl, ultima: u.ultima, sinRep: u.reporto ? 0 : 1 }));
    } else {
      [...new Set(units.map(u => u.destino))].forEach(d => {
        const us = porUnidad.filter(u => u.destino === d);
        const meta = eq(metaDeDestino(d, us));
        if (meta > 0) entidades.push({ clave: d, nombre: d, n: us.filter(u => u.conMeta || u.apl > 0).length || us.length, meta, apl: us.reduce((s, u) => s + u.apl, 0),
          ultima: us.reduce((x, u) => (u.ultima > x ? u.ultima : x), ""), sinRep: us.filter(u => u.conMeta && !u.reporto).length });
      });
    }
    entidades.forEach(o => { o.p = o.meta ? o.apl * 100 / o.meta : 0; o.d = o.p - cal.esperadoPct; });
    entidades.sort((a, b) => a.d - b.d);
  }

  // Semanas y marcas
  const porSemana = {}, porSemanaMarca = {};
  cal.semanas.forEach(f => { porSemana[f] = 0; porSemanaMarca[f] = { MODERNA: 0, PFIZER: 0 }; });
  caps.forEach(c => {
    TINV_MARCAS.forEach(mk => R.forEach(r => {
      const v = (Number(((c.valores || {})[mk.id] || {})[r]) || 0) * TINV_PESO[r];
      porSemana[c.fecha] = (porSemana[c.fecha] || 0) + v;
      (porSemanaMarca[c.fecha] = porSemanaMarca[c.fecha] || { MODERNA: 0, PFIZER: 0 })[mk.id] += v;
    }));
  });
  const marcas = TINV_MARCAS.map(mk => {
    const frascos = porUnidad.reduce((s, u) => s + u.frascos[mk.id], 0);
    const rep = frascos * CovidFrascos.dosisPorFrasco(mk.id);
    const apl = porUnidad.reduce((s, u) => s + u.marca[mk.id], 0);
    const exceden = porUnidad.filter(u => u.frascos[mk.id] > 0 && u.marca[mk.id] > u.frascos[mk.id] * CovidFrascos.dosisPorFrasco(mk.id));
    const des = desechado.filter(d => d.marca === mk.id).reduce((s, d) => s + (Number(d.dosis) || 0), 0);
    return { ...mk, frascos, rep, apl, des, exceden, existencia: Math.max(0, rep - apl - des) };
  });
  // Entidades para la plantilla oficial de Meta-Logro (metas y logros por rubro, tal como se capturan)
  const ORDEN = ["QUERETARO", "CORREGIDORA", "MARQUES", "HUIMILPAN", "HENM", "NHG"];
  const ficha = (nombre, metas, us) => ({
    nombre, metas, logros: sumaMetas(us.map(u => u.aplR)),
    marca: { MODERNA: us.reduce((t, u) => t + u.marca.MODERNA, 0), PFIZER: us.reduce((t, u) => t + u.marca.PFIZER, 0) },
    marcaR: { MODERNA: sumaMetas(us.map(u => u.marcaR.MODERNA)), PFIZER: sumaMetas(us.map(u => u.marcaR.PFIZER)) }
  });
  let paraPlantilla;
  if (uniFilter) paraPlantilla = porUnidad.slice(0, 1).map(u => ficha(u.unidad, metasAmbito, [u]));
  else if (muniFilter) {
    paraPlantilla = porUnidad.filter(u => u.conMeta || u.apl > 0).sort((a, b) => String(a.clues).localeCompare(String(b.clues), "es", { numeric: true }))
      .map(u => ficha(u.unidad, u.metas || {}, [u]));
  } else {
    paraPlantilla = [...new Set(units.map(u => u.destino))].map(dn => { const us = porUnidad.filter(u => u.destino === dn); return ficha(dn, metaDeDestino(dn, us), us); })
      .filter(g => eq(g.metas) > 0 || Object.values(g.logros).some(v => v > 0))
      .sort((a, b) => { const ia = ORDEN.indexOf(tinvNorm(a.nombre)), ib = ORDEN.indexOf(tinvNorm(b.nombre)); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  }
  return {
    plantilla: paraPlantilla,
    hayMeta: av.metaEq > 0, metas: metasAmbito, av, meta: av.metaEq, apl: av.aplEq, pct: av.pct == null ? 0 : av.pct,
    grupos: av.rubros.map((r, i) => ({ ...r, ...CovidFrascos.RUBROS[i] })),
    unidades: porUnidad, entidades, porSemana, porSemanaMarca, marcas,
    conMeta: porUnidad.filter(u => u.conMeta), esperan: porUnidad.filter(u => u.espera), sinMetaConDosis: porUnidad.filter(u => !u.espera && u.apl > 0),
    nunca: porUnidad.filter(u => u.espera && u.nunca)
  };
}

// ── Piezas de pantalla compartidas ──
function tinvAyudas() {
  const e = (t) => escapeHtml(String(t == null ? "" : t));
  const fmt = (n) => Math.round(n).toLocaleString("es-MX");
  const fmtC = (n) => Number(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 1 });   // equivalentes: 12.5 no se redondea a 13
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const chip = (t, txt) => `<span class="iinf-chip iinf-chip--${t}">${txt}</span>`;
  const barra = (p, t, aria) => `<div class="iinf-bar" role="progressbar" aria-label="${e(aria)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(p))}"><i data-tono="${t}" style="width:${Math.min(100, Math.max(p > 0 ? 2 : 0, p)).toFixed(1)}%;display:block"></i></div>`;
  const kpi = (icono, etq, valor, nota, t) => `<div class="iinf-kpi"${t ? ` data-tono="${t}"` : ""}><span class="material-symbols-rounded" aria-hidden="true">${icono}</span><div><small>${etq}</small><b>${valor}</b><em>${nota}</em></div></div>`;
  const pts = (d) => `${d >= 0 ? "+" : "−"}${f1(Math.abs(d))} pts`;
  return { e, fmt, fmtC, f1, chip, barra, kpi, pts };
}

/** Barra de avance con la marca de «esperado a hoy» (una por vacuna en el hero). */
function tinvFilaVacuna(clase, etiqueta, pct, esperado, tono, detalle, aria) {
  const H = tinvAyudas();
  return `<div class="tinv-vac tinv-vac--${clase}">
    <div class="tinv-vac-top"><span class="tinv-vac-n"><i aria-hidden="true"></i>${etiqueta}</span><b>${H.f1(pct)}%</b>${H.chip(tono, H.pts(pct - esperado))}<em>${detalle}</em></div>
    <div class="tinv-vac-bar" role="progressbar" aria-label="${H.e(aria)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(pct))}" aria-valuetext="${H.f1(pct)} por ciento; esperado ${H.f1(esperado)} por ciento">
      <i style="width:${Math.min(100, pct).toFixed(1)}%"></i><span style="left:${Math.min(100, esperado).toFixed(1)}%" title="Esperado a hoy"></span></div>
  </div>`;
}

/** Columnas apiladas por semana. series: [{ clase, etiqueta, valores: { fecha: n } }]. */
function tinvColumnas(weeks, series, rangoDe, corta, fmtN, desdeDe) {
  if (!weeks.length) return "";
  const H = tinvAyudas();
  const tot = (f) => series.reduce((s, x) => s + (x.valores[f] || 0), 0);
  const maxV = Math.max(1, ...weeks.map(tot));
  const W = 720, Ht = 200, padL = 44, padB = 28, padT = 14, gw = W - padL - 8, gh = Ht - padB - padT;
  const paso = gw / weeks.length, bw = Math.max(4, Math.min(34, paso - 4));
  const yDe = v => padT + gh - (v / maxV) * gh;
  const cada = Math.max(1, Math.ceil(weeks.length / 12));
  const aria = weeks.map(f => `semana del ${rangoDe(f)}: ${series.map(x => `${x.etiqueta} ${fmtN(x.valores[f] || 0)}`).join(", ")}`).join("; ");
  return `<svg viewBox="0 0 ${W} ${Ht}" class="iinf-svg" role="img" aria-label="Dosis aplicadas por semana. ${H.e(aria)}">
    <line x1="${padL}" y1="${padT + gh}" x2="${W - 8}" y2="${padT + gh}" class="iinf-eje"/>
    <line x1="${padL}" y1="${padT}" x2="${W - 8}" y2="${padT}" class="iinf-grid"/>
    <text x="${padL - 6}" y="${padT + 4}" class="iinf-txt" text-anchor="end">${Math.round(maxV).toLocaleString("es-MX")}</text>
    <text x="${padL - 6}" y="${padT + gh + 4}" class="iinf-txt" text-anchor="end">0</text>
    ${weeks.map((f, i) => {
      const x = padL + i * paso + (paso - bw) / 2;
      let base = padT + gh;
      const piezas = series.map(s => {
        const v = s.valores[f] || 0, h = (v / maxV) * gh;
        base -= h;
        return h > 0 ? `<rect x="${x.toFixed(1)}" y="${base.toFixed(1)}" width="${bw}" height="${Math.max(1, h).toFixed(1)}" class="tinv-col tinv-col--${s.clase}"><title>Semana del ${H.e(rangoDe(f))} · ${H.e(s.etiqueta)}: ${fmtN(v)}</title></rect>` : "";
      }).join("");
      return `<g>${piezas}${i % cada === 0 || i === weeks.length - 1 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${Ht - 8}" class="iinf-txt" text-anchor="middle">${corta(desdeDe(f))}</text>` : ""}</g>`;
    }).join("")}
  </svg>`;
}

/** Tarjeta «COVID-19 por marca»: un bloque por marca (nunca una tabla de 5 columnas: la tarjeta es angosta). */
function tinvMarcasHtml(cov, id, sub) {
  const { e, fmt, fmtC, f1, barra } = tinvAyudas();
  const tot = cov.marcas.reduce((t, m) => t + m.apl, 0);
  return `
    <section class="iinf-card" aria-labelledby="${id}">
      <header><h3 id="${id}">COVID-19 por marca</h3><span class="iinf-sub">${sub}</span></header>
      ${cov.marcas.map(m => {
        const p = m.rep ? m.apl * 100 / m.rep : 0, pasa = m.rep > 0 && m.apl > m.rep;
        return `<div class="tinv-marca"${pasa ? ' data-tono="bad"' : ""}>
          <div class="tinv-marca-top"><b>${m.label}</b><span>${fmtC(m.apl)} aplicadas${tot ? ` · ${f1(m.apl * 100 / tot)}% del total` : ""}</span></div>
          ${m.frascos
            ? `${barra(p, pasa ? "bad" : (p >= 85 ? "warn" : "good"), "Aplicadas de lo repartido de " + m.label)}
               <small>${fmt(m.frascos)} ${m.frascos === 1 ? "frasco repartido" : "frascos repartidos"} (${fmt(m.rep)} dosis) · ${pasa ? `<b>aplicó ${fmtC(m.apl - m.rep)} dosis más de lo repartido</b>` : `existencia estimada ${fmtC(m.existencia)} dosis${m.des ? ` (${fmtC(m.des)} desechadas)` : ""}`}</small>`
            : "<small>Sin frascos repartidos registrados.</small>"}
        </div>`;
      }).join("")}
    </section>`;
}

/** Botón «Copiar lista» (solo si hay unidades pendientes): copia el texto que dejó la pestaña en D.copiar[clave]. */
function tinvBotonCopiar(clave, n) {
  return n ? `<button type="button" class="tinv-copiar" data-copiar="${clave}" title="Copiar la lista de las ${n} unidades pendientes para enviarla"><span class="material-symbols-rounded" aria-hidden="true">content_copy</span>Copiar lista</button>` : "";
}

// ── Pestaña «Ambas» ──
function tinvAmbas(D) {
  const H = tinvAyudas();
  const { e, fmt, fmtC, f1, chip, barra, kpi, pts } = H;
  const { inf, cov, cal } = D;
  const rangoDe = (ymd) => influenzaRangoTexto(ymd, cal.ini, cal.fin);
  const corta = (ymd) => (window.InfluenzaReglas ? window.InfluenzaReglas.fechaCorta(ymd) : ymd);
  const desdeDe = (f) => window.InfluenzaReglas.rangoSemana(f, cal.ini, cal.fin).desde;
  const esp = cal.esperadoPct;
  const iMeta = inf ? inf.meta : 0, iApl = inf ? inf.apl : 0, iPct = iMeta ? iApl * 100 / iMeta : 0;
  const cMeta = cov.meta, cApl = cov.apl, cPct = cov.pct;
  const meta = iMeta + cMeta, apl = iApl + cApl;
  if (!meta) {
    return `<div class="iinf-vacio"><span class="material-symbols-rounded" aria-hidden="true">flag</span><div><b>Este ámbito aún no tiene meta de Influenza ni de COVID-19.</b><p>Cuando se registren en «Distribución de Metas», aquí verás el avance de las dos vacunas juntas.</p></div></div>`;
  }
  const pct = meta ? apl * 100 / meta : 0, diff = pct - esp, tono = infIndTono(diff);
  const tonoDe = (m, p) => (m > 0 ? infIndTono(p - esp) : "none");

  const filaInf = iMeta ? tinvFilaVacuna("inf", "Influenza", iPct, esp, tonoDe(iMeta, iPct), `${fmt(iApl)} de ${fmt(iMeta)} dosis`, "Avance de la meta de Influenza")
    : `<div class="tinv-vac tinv-vac--inf"><div class="tinv-vac-top"><span class="tinv-vac-n"><i aria-hidden="true"></i>Influenza</span><em>Sin meta asignada</em></div></div>`;
  const filaCov = cMeta ? tinvFilaVacuna("cov", "COVID-19", cPct, esp, tonoDe(cMeta, cPct), `${fmtC(cApl)} de ${fmtC(cMeta)} dosis equivalentes`, "Avance de la meta de COVID-19")
    : `<div class="tinv-vac tinv-vac--cov"><div class="tinv-vac-top"><span class="tinv-vac-n"><i aria-hidden="true"></i>COVID-19</span><em>Sin meta asignada${cApl > 0 ? ` · ${fmtC(cApl)} dosis aplicadas` : ""}</em></div></div>`;
  const hero = `
    <section class="iinf-hero" data-tono="${tono}" aria-labelledby="tinvHeroTit">
      <div class="iinf-hero-num">
        <span class="iinf-eyebrow" id="tinvHeroTit">Avance de la temporada invernal</span>
        <b>${f1(pct)}<small>%</small></b>
        ${chip(tono, infIndEtiqueta(tono, pct))}
      </div>
      <div class="iinf-hero-txt">
        <p>Entre Influenza y COVID-19 se han aplicado <b>${fmtC(apl)}</b> de <b>${fmtC(meta)}</b> dosis (COVID-19 en equivalentes de 0.5 mL). A esta fecha se debería llevar <b>${f1(esp)}%</b>:
        ${diff >= 0 ? `van <b>${f1(diff)} puntos por delante</b>` : `faltan <b>${f1(-diff)} puntos</b> para ir en ritmo`}.</p>
        <div class="tinv-vacs">${filaInf}${filaCov}</div>
        <div class="iinf-prog-leyenda" aria-hidden="true"><span>0%</span><span>La línea oscura es lo esperado a hoy (${f1(esp)}%)</span><span>Meta 100%</span></div>
      </div>
    </section>`;

  // Ritmo reciente de cada vacuna (promedio de las últimas 4 semanas cerradas)
  const ult4 = cal.vencidas.slice(-4);
  const ritmoCov = ult4.length ? ult4.reduce((s, f) => s + (cov.porSemana[f] || 0), 0) / ult4.length : 0;
  const ritmoInf = inf ? inf.ritmo4 : 0;
  const faltanI = Math.max(0, iMeta - iApl), faltanC = Math.max(0, cMeta - cApl);
  const necI = inf && inf.necesario != null ? inf.necesario : null;
  const necC = (cal.restantes > 0 && faltanC > 0) ? faltanC / cal.restantes : null;
  const necTot = (necI || 0) + (necC || 0);
  const ritmo = ritmoInf + ritmoCov;
  const tonoRitmo = necTot ? (ritmo >= necTot ? "good" : (ritmo >= necTot * 0.7 ? "warn" : "bad")) : "good";
  const mezclaI = apl ? iApl * 100 / apl : 0;
  const proy = apl + ritmo * cal.restantes, pctProy = meta ? proy * 100 / meta : 0;
  const proyFiable = cal.vencidas.length >= 4 || cal.restantes === 0;

  // Reporte de la última semana cerrada, por vacuna
  const claveMeta = new Set([...(inf ? inf.clavesConMeta : []), ...cov.esperan.map(u => u.clues)]);
  const infConMeta = new Set(inf ? inf.clavesConMeta : []), infRep = new Set(inf ? inf.clavesReportaron : []);
  const covConMeta = new Set(cov.esperan.map(u => u.clues)), covRep = new Set(cov.esperan.filter(u => u.reporto).map(u => u.clues));
  const nombreDe = {}; cov.unidades.forEach(u => { nombreDe[u.clues] = { unidad: u.unidad, destino: u.destino }; });
  let alDia = 0, fInf = [], fCov = [], fAmb = [];
  if (cal.ultimaSemana) {
    claveMeta.forEach(cl => {
      const faltaI = infConMeta.has(cl) && !infRep.has(cl), faltaC = covConMeta.has(cl) && !covRep.has(cl);
      const ficha = nombreDe[cl] || { unidad: cl, destino: "" };
      if (faltaI && faltaC) fAmb.push(ficha); else if (faltaI) fInf.push(ficha); else if (faltaC) fCov.push(ficha); else alDia++;
    });
  }
  const totRep = claveMeta.size;
  const pctRep = totRep ? alDia * 100 / totRep : 0;
  const tonoRep = pctRep >= 90 ? "good" : (pctRep >= 70 ? "warn" : "bad");
  const semTxt = cal.ultimaSemana ? rangoDe(cal.ultimaSemana) : "";

  const kpis = `
    <div class="iinf-kpis" role="group" aria-label="Indicadores clave de la temporada invernal">
      ${kpi("vaccines", "Dosis aplicadas", fmtC(apl), `Influenza ${fmt(iApl)} · COVID-19 ${fmtC(cApl)}`)}
      ${kpi("hourglass_top", "Faltan por aplicar", fmtC(faltanI + faltanC), `Influenza ${fmt(faltanI)} · COVID-19 ${fmtC(faltanC)}`)}
      ${kpi("calendar_month", "Semana de campaña", `${fmt(cal.vencidas.length)} de ${fmt(cal.semanas.length)}`, cal.restantes ? `Quedan ${fmt(cal.restantes)} ${cal.restantes === 1 ? "semana" : "semanas"}${cal.semanaEnCurso ? ` · en curso: ${rangoDe(cal.semanaEnCurso)}` : ""}` : "La campaña ya terminó")}
      ${kpi("speed", "Ritmo reciente", `${fmt(ritmo)} <small>dosis/sem</small>`, necTot ? `Necesario: ${fmt(necTot)} por semana` : (faltanI + faltanC > 0 ? "Sin semanas restantes" : "Metas cumplidas"), tonoRitmo)}
      ${proyFiable ? kpi("trending_up", "Proyección al cierre", `${f1(pctProy)}<small>%</small>`, cal.restantes ? `A este ritmo, ${fmtC(proy)} de ${fmtC(meta)} dosis` : "Resultado final", pctProy >= 100 ? "good" : (pctProy >= 85 ? "warn" : "bad"))
        : kpi("trending_up", "Proyección al cierre", "—", "Se calcula con 4 semanas de reportes")}
      ${kpi("donut_small", "Mezcla de dosis", `${f1(mezclaI)}<small>% Influenza</small>`, `${f1(100 - mezclaI)}% COVID-19 (equivalentes)`)}
    </div>`;

  // Reporte cruzado
  const faltantes = [...fAmb.map(f => ({ ...f, falta: "Influenza y COVID-19" })), ...fInf.map(f => ({ ...f, falta: "Influenza" })), ...fCov.map(f => ({ ...f, falta: "COVID-19" }))];
  D.copiar = D.copiar || {};
  D.copiar.amb = faltantes.length ? `Unidades que faltan por reportar la semana del ${semTxt} (${D.ambito}):\n` + faltantes.map(f => `- ${f.unidad}${f.destino ? " (" + f.destino + ")" : ""}: falta ${f.falta}`).join("\n") : "";
  const cobertura = (cal.ultimaSemana && !D.uniFilter) ? `
    <section class="iinf-card" aria-labelledby="tinvCobTit">
      <header><h3 id="tinvCobTit">Reporte de la semana del ${semTxt}</h3><span class="tinv-cabeza">${tinvBotonCopiar("amb", faltantes.length)}${chip(tonoRep, `${fmt(alDia)} de ${fmt(totRep)} al corriente`)}</span></header>
      ${barra(pctRep, tonoRep, "Unidades que reportaron todas sus vacunas")}
      <div class="tinv-cruce" role="group" aria-label="Reportes por vacuna">
        <div><b>${fmt(alDia)}</b><small>Al corriente</small></div>
        <div data-tono="${fInf.length ? "warn" : ""}"><b>${fmt(fInf.length)}</b><small>Falta Influenza</small></div>
        <div data-tono="${fCov.length ? "warn" : ""}"><b>${fmt(fCov.length)}</b><small>Falta COVID-19</small></div>
        <div data-tono="${fAmb.length ? "bad" : ""}"><b>${fmt(fAmb.length)}</b><small>Faltan ambas</small></div>
      </div>
      ${faltantes.length ? `<ul class="iinf-lista">${faltantes.slice(0, 8).map(f => `<li>${e(f.unidad)}<small>${e(f.destino ? f.destino + " · " : "")}falta ${f.falta}</small></li>`).join("")}</ul>${faltantes.length > 8 ? `<p class="iinf-nota">y ${fmt(faltantes.length - 8)} más.</p>` : ""}`
        : '<p class="iinf-nota">Todas las unidades con meta reportaron sus vacunas esa semana.</p>'}
    </section>` : "";

  // Brecha entre vacunas por municipio / unidad
  let cruce = "";
  const alertas = [];
  if (!D.uniFilter) {
    const mapa = {};
    ((inf && inf.ranking) || []).forEach(o => { mapa[tinvNorm(o.clave)] = { nombre: o.nombre, iP: o.p, iM: o.meta, iA: o.apl }; });
    cov.entidades.forEach(o => { const k = tinvNorm(o.clave); (mapa[k] = mapa[k] || { nombre: o.nombre }); Object.assign(mapa[k], { cP: o.p, cM: o.meta, cA: o.apl }); if (!mapa[k].nombre) mapa[k].nombre = o.nombre; });
    const filas = Object.values(mapa).map(o => ({ ...o, gap: (o.iM && o.cM) ? o.iP - o.cP : null }))
      .sort((a, b) => (Math.abs(b.gap == null ? -1 : b.gap)) - (Math.abs(a.gap == null ? -1 : a.gap)) || String(a.nombre).localeCompare(String(b.nombre), "es"));
    const celda = (m, p, a, esC) => m ? `<div class="iinf-avance-in">${barra(p, infIndTono(p - esp), "Avance")}<span>${f1(p)}%</span></div>` : '<span class="tinv-sin">Sin meta</span>';
    cruce = filas.length ? `
    <section class="iinf-card" aria-labelledby="tinvCruceTit">
      <header><h3 id="tinvCruceTit">Influenza y COVID-19 por ${D.muniFilter ? "unidad" : "municipio"}</h3><span class="iinf-sub">Primero donde más se separan las dos vacunas</span></header>
      <div class="iinf-scroll"><table class="iinf-tabla" aria-label="Avance de Influenza y de COVID-19 por ${D.muniFilter ? "unidad" : "municipio"}, de la mayor a la menor diferencia">
        <thead><tr><th scope="col">${D.muniFilter ? "Unidad" : "Municipio / hospital"}</th><th scope="col">Influenza</th><th scope="col">COVID-19</th><th scope="col" class="c">Diferencia</th></tr></thead>
        <tbody>${filas.map(o => {
          const g = o.gap;
          const chipG = g == null ? "—" : (Math.abs(g) < 10 ? chip("good", "Parejo") : chip(Math.abs(g) >= 20 ? "bad" : "warn", `${g > 0 ? "Influenza" : "COVID-19"} +${f1(Math.abs(g))} pts`));
          if (g != null && Math.abs(g) >= 20) alertas.push(`<li><b>${e(o.nombre)}</b> lleva ${f1(Math.abs(g))} puntos más en ${g > 0 ? "Influenza" : "COVID-19"} que en ${g > 0 ? "COVID-19" : "Influenza"} (${f1(o.iP)}% y ${f1(o.cP)}%).</li>`);
          return `<tr><th scope="row">${e(o.nombre)}</th><td class="iinf-avance">${celda(o.iM, o.iP)}</td><td class="iinf-avance">${celda(o.cM, o.cP)}</td><td class="c">${chipG}</td></tr>`;
        }).join("")}</tbody></table></div>
    </section>` : "";
  }

  // Dosis por semana
  const serie = [
    { clase: "inf", etiqueta: "Influenza", valores: Object.fromEntries(((inf && inf.semanas) || []).map(s => [s.fecha, s.dosis])) },
    { clase: "cov", etiqueta: "COVID-19", valores: cov.porSemana }
  ];
  const svg = tinvColumnas(cal.vencidas, serie, rangoDe, corta, fmtC, desdeDe);
  const tendencia = `
    <section class="iinf-card" aria-labelledby="tinvTendTit">
      <header><h3 id="tinvTendTit">Dosis aplicadas por semana</h3>
        <span class="tinv-leyenda"><span class="tinv-pt tinv-pt--inf"></span>Influenza <span class="tinv-pt tinv-pt--cov"></span>COVID-19 (equivalentes)</span></header>
      ${svg || '<p class="iinf-nota">La campaña aún no tiene semanas vencidas.</p>'}
      ${cal.vencidas.length ? `<details class="iinf-det"><summary>Ver los datos por semana</summary>
        <table class="iinf-tabla iinf-tabla--mini" aria-label="Dosis aplicadas por semana y vacuna"><thead><tr><th scope="col">Semana</th><th scope="col" class="c">Influenza</th><th scope="col" class="c">COVID-19</th></tr></thead>
        <tbody>${cal.vencidas.slice().reverse().map(f => `<tr><th scope="row">${rangoDe(f)}</th><td class="c">${fmtC(serie[0].valores[f] || 0)}</td><td class="c">${fmtC(serie[1].valores[f] || 0)}</td></tr>`).join("")}</tbody></table></details>` : ""}
    </section>`;

  // Marcas de COVID-19
  const marcas = tinvMarcasHtml(cov, "tinvMarTit", "Aplicadas contra lo repartido (dosis equivalentes de 0.5 mL)");

  // Por revisar
  if (!cov.hayMeta) alertas.push("<li><b>COVID-19 aún no tiene meta asignada</b> en este ámbito: solo se compara Influenza.</li>");
  if (!iMeta) alertas.push("<li><b>Influenza aún no tiene meta asignada</b> en este ámbito: solo se compara COVID-19.</li>");
  if (cov.sinMetaConDosis.length) alertas.push(`<li><b>${fmt(cov.sinMetaConDosis.length)} ${cov.sinMetaConDosis.length === 1 ? "unidad aplicó" : "unidades aplicaron"} COVID-19 sin tener meta:</b> ${cov.sinMetaConDosis.slice(0, 6).map(u => e(u.unidad)).join(", ")}${cov.sinMetaConDosis.length > 6 ? "…" : "."}</li>`);
  cov.marcas.forEach(m => { if (m.exceden.length) alertas.push(`<li><b>${fmt(m.exceden.length)} ${m.exceden.length === 1 ? "unidad ha aplicado" : "unidades han aplicado"} más ${m.label} de lo repartido:</b> ${m.exceden.slice(0, 6).map(u => e(u.unidad)).join(", ")}${m.exceden.length > 6 ? "…" : "."}</li>`); });
  if (cov.nunca.length && cal.vencidas.length >= 2) alertas.push(`<li><b>${fmt(cov.nunca.length)} ${cov.nunca.length === 1 ? "unidad con meta de COVID-19 no ha reportado" : "unidades con meta de COVID-19 no han reportado"} nunca:</b> ${cov.nunca.slice(0, 6).map(u => e(u.unidad)).join(", ")}${cov.nunca.length > 6 ? "…" : "."}</li>`);
  const revisar = alertas.length ? `<section class="iinf-card iinf-card--alerta" aria-labelledby="tinvRevTit"><header><h3 id="tinvRevTit">Por revisar</h3></header><ul class="iinf-alertas">${alertas.join("")}</ul></section>` : "";

  const fa = [];
  fa.push({ icono: "vaccines", html: `Influenza lleva <b>${iMeta ? f1(iPct) + "%" : "sin meta"}</b>${iMeta ? ` (${fmt(iApl)} de ${fmt(iMeta)} dosis)` : ""} y COVID-19 <b>${cMeta ? f1(cPct) + "%" : "sin meta"}</b>${cMeta ? ` (${fmtC(cApl)} de ${fmtC(cMeta)} dosis equivalentes)` : ""}; lo esperado a hoy es <b>${f1(esp)}%</b>.`, tono: (iMeta && cMeta) ? infIndTono(Math.min(iPct, cPct) - esp) : "none" });
  if (necTot) fa.push({ icono: "speed", tono: tonoRitmo, html: `Entre las dos vacunas hacen falta <b>${fmt(necTot)}</b> dosis por semana (Influenza ${fmt(necI || 0)} · COVID-19 ${fmt(necC || 0)}); el ritmo reciente es de <b>${fmt(ritmo)}</b>.` });
  if (cal.ultimaSemana && !D.uniFilter && totRep) fa.push({ icono: faltantes.length ? "pending_actions" : "task_alt", tono: faltantes.length ? tonoRep : "good", html: faltantes.length ? `<b>${fmt(faltantes.length)}</b> de ${fmt(totRep)} unidades deben algún reporte de la semana del ${semTxt} (${fmt(fInf.length)} solo Influenza, ${fmt(fCov.length)} solo COVID-19, ${fmt(fAmb.length)} ambas).` : `Todas las unidades con meta reportaron sus vacunas la semana del ${semTxt}.` });
  if (cov.hayMeta && cov.marcas.some(m => m.rep > 0)) fa.push({ icono: "inventory_2", html: `COVID-19: ${cov.marcas.filter(m => m.rep > 0).map(m => `<b>${m.label}</b> ${fmt(m.frascos)} frascos repartidos, existencia estimada ${fmtC(m.existencia)} dosis`).join(" · ")}.` });
  const lectura = infIndLecturaHtml(fa);

  return `
    ${hero}
    ${lectura}
    ${kpis}
    <div class="iinf-dos">${cobertura}${marcas}</div>
    ${revisar}
    ${cruce}
    ${tendencia}
    <p class="iinf-pie" role="note"><b>Cómo leerlo:</b> cada vacuna se compara con su propia meta y con lo esperado a hoy (la proporción de la campaña que ya transcurrió); en COVID-19 las dosis pediátricas de 0.25 mL cuentan media dosis para sumar en dosis equivalentes de 0.5 mL.${D.uniFilter ? "" : " «Diferencia» es el avance de Influenza menos el de COVID-19: parejo si es menor a 10 puntos, ámbar hasta 20 y rojo si pasa de 20. «Al corriente» es haber reportado la última semana cerrada en cada vacuna con meta."}</p>`;
}

// ── Pestaña «COVID-19» ──
function tinvCovid(D) {
  const H = tinvAyudas();
  const { e, fmt, fmtC, f1, chip, barra, kpi, pts } = H;
  const { cov, cal } = D;
  const rangoDe = (ymd) => influenzaRangoTexto(ymd, cal.ini, cal.fin);
  const corta = (ymd) => (window.InfluenzaReglas ? window.InfluenzaReglas.fechaCorta(ymd) : ymd);
  const desdeDe = (f) => window.InfluenzaReglas.rangoSemana(f, cal.ini, cal.fin).desde;
  const esp = cal.esperadoPct;
  if (!cov.hayMeta) {
    return `<div class="iinf-vacio"><span class="material-symbols-rounded" aria-hidden="true">flag</span><div><b>${D.uniFilter ? "Esta unidad aún no tiene meta propia de COVID-19 (la meta puede estar a nivel municipio)." : "Este ámbito aún no tiene meta de COVID-19 asignada."}</b><p>Cuando se registre en «Distribución de Metas» (selector COVID-19), aquí verás el avance, el ritmo y las marcas.${cov.apl > 0 ? ` Mientras tanto se han aplicado ${fmtC(cov.apl)} dosis equivalentes.` : ""}</p></div></div>`;
  }
  const pct = cov.pct, diff = pct - esp, tono = infIndTono(diff);
  const faltan = Math.max(0, cov.meta - cov.apl);
  const ult4 = cal.vencidas.slice(-4);
  const ritmo = ult4.length ? ult4.reduce((s, f) => s + (cov.porSemana[f] || 0), 0) / ult4.length : 0;
  const necesario = (cal.restantes > 0 && faltan > 0) ? faltan / cal.restantes : null;
  const proy = cov.apl + ritmo * cal.restantes, pctProy = cov.meta ? proy * 100 / cov.meta : 0;
  const proyFiable = cal.vencidas.length >= 4 || cal.restantes === 0;
  const tonoRitmo = necesario == null ? "good" : (ritmo >= necesario ? "good" : (ritmo >= necesario * 0.7 ? "warn" : "bad"));
  const tonoProy = pctProy >= 100 ? "good" : (pctProy >= 85 ? "warn" : "bad");
  const semTxt = cal.ultimaSemana ? rangoDe(cal.ultimaSemana) : "";

  const hero = `
    <section class="iinf-hero" data-tono="${tono}" aria-labelledby="tinvCHeroTit">
      <div class="iinf-hero-num"><span class="iinf-eyebrow" id="tinvCHeroTit">Avance de COVID-19</span><b>${f1(pct)}<small>%</small></b>${chip(tono, infIndEtiqueta(tono, pct))}</div>
      <div class="iinf-hero-txt">
        <p>Se han aplicado <b>${fmtC(cov.apl)}</b> de <b>${fmtC(cov.meta)}</b> dosis equivalentes de 0.5 mL (≈ ${fmt(Math.ceil(cov.meta / 5))} frascos de Moderna). A esta fecha se debería llevar <b>${f1(esp)}%</b>:
        ${diff >= 0 ? `vas <b>${f1(diff)} puntos por delante</b>` : `faltan <b>${f1(-diff)} puntos</b> para ir en ritmo`}.</p>
        <div class="iinf-prog" role="progressbar" aria-label="Avance de la meta de COVID-19 contra lo esperado a hoy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(pct))}" aria-valuetext="${f1(pct)} por ciento; esperado a hoy ${f1(esp)} por ciento">
          <i data-tono="${tono}" style="width:${Math.min(100, pct).toFixed(1)}%"></i><span class="iinf-prog-marca" style="left:${Math.min(100, esp).toFixed(1)}%" title="Avance esperado a hoy"></span></div>
        <div class="iinf-prog-leyenda" aria-hidden="true"><span>0%</span><span>La marca es lo esperado a hoy (${f1(esp)}%)</span><span>Meta 100%</span></div>
      </div>
    </section>`;
  const kpis = `
    <div class="iinf-kpis" role="group" aria-label="Indicadores clave de COVID-19">
      ${kpi("flag", "Meta de COVID-19", fmtC(cov.meta), "En dosis equivalentes de 0.5 mL")}
      ${kpi("vaccines", "Dosis aplicadas", fmtC(cov.apl), cal.ultimaSemana ? `Corte: semana del ${semTxt}${cal.semanaEnCurso ? ` · en curso: ${rangoDe(cal.semanaEnCurso)}` : ""}` : "Aún sin semanas vencidas")}
      ${kpi("hourglass_top", "Faltan por aplicar", fmtC(faltan), `≈ ${fmt(Math.ceil(faltan / 5))} frascos de Moderna`)}
      ${kpi("calendar_month", "Semana de campaña", `${fmt(cal.vencidas.length)} de ${fmt(cal.semanas.length)}`, cal.restantes ? `Quedan ${fmt(cal.restantes)} ${cal.restantes === 1 ? "semana" : "semanas"}` : "La campaña ya terminó")}
      ${kpi("speed", "Ritmo reciente", `${fmt(ritmo)} <small>dosis/sem</small>`, necesario == null ? (faltan > 0 ? "Sin semanas restantes" : "Meta cumplida") : `Necesario: ${fmt(necesario)} por semana`, tonoRitmo)}
      ${proyFiable ? kpi("trending_up", "Proyección al cierre", `${f1(pctProy)}<small>%</small>`, cal.restantes ? `A este ritmo, ${fmtC(proy)} dosis` : "Resultado final", tonoProy)
        : kpi("trending_up", "Proyección al cierre", "—", "Se calcula con 4 semanas de reportes")}
    </div>`;

  // Cobertura de reporte
  const evaluables = cov.esperan;
  const sinRep = cal.ultimaSemana ? evaluables.filter(u => !u.reporto) : [];
  const reportaron = cal.ultimaSemana ? evaluables.length - sinRep.length : 0;
  const pctCob = evaluables.length ? reportaron * 100 / evaluables.length : 0;
  const tonoCob = pctCob >= 90 ? "good" : (pctCob >= 70 ? "warn" : "bad");
  D.copiar = D.copiar || {};
  D.copiar.cov = sinRep.length ? `Unidades que faltan por reportar COVID-19 la semana del ${semTxt} (${D.ambito}):\n` + sinRep.map(u => `- ${u.unidad} (${u.destino})`).join("\n") : "";
  const cobertura = (cal.ultimaSemana && !D.uniFilter) ? `
    <section class="iinf-card" aria-labelledby="tinvCCobTit">
      <header><h3 id="tinvCCobTit">Reporte de la semana del ${semTxt}</h3><span class="tinv-cabeza">${tinvBotonCopiar("cov", sinRep.length)}${chip(tonoCob, `${fmt(reportaron)} de ${fmt(evaluables.length)} ${evaluables.length === 1 ? "unidad" : "unidades"}`)}</span></header>
      ${barra(pctCob, tonoCob, "Unidades que reportaron COVID-19 la última semana")}
      ${sinRep.length ? `<p class="iinf-nota">${fmt(sinRep.length)} ${sinRep.length === 1 ? "unidad no ha reportado" : "unidades no han reportado"} esa semana${cov.nunca.length ? ` (${fmt(cov.nunca.length)} sin ningún reporte en la campaña)` : ""}:</p>
        <ul class="iinf-lista">${sinRep.slice(0, 8).map(u => `<li>${e(u.unidad)}<small>${e(u.destino)}</small></li>`).join("")}</ul>${sinRep.length > 8 ? `<p class="iinf-nota">y ${fmt(sinRep.length - 8)} más.</p>` : ""}`
        : '<p class="iinf-nota">Todas las unidades con meta reportaron esa semana.</p>'}
    </section>` : "";

  // Marcas
  const marcas = tinvMarcasHtml(cov, "tinvCMarTit", "Aplicadas contra lo repartido (dosis equivalentes de 0.5 mL)");

  // Ranking
  const porUnidad = !!D.muniFilter;
  const ranking = !D.uniFilter && cov.entidades.length ? `
    <section class="iinf-card" aria-labelledby="tinvCRankTit">
      <header><h3 id="tinvCRankTit">Avance por ${porUnidad ? "unidad" : "municipio"}</h3><span class="iinf-sub">Primero quienes van más atrasados contra lo esperado</span></header>
      <div class="iinf-scroll"><table class="iinf-tabla iinf-tabla--rank" aria-label="Avance de COVID-19 por ${porUnidad ? "unidad" : "municipio"}, del más atrasado al más adelantado">
        <thead><tr><th scope="col">${porUnidad ? "Unidad" : "Municipio / hospital"}</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col" class="c">Faltan</th><th scope="col" class="c" title="Dosis equivalentes por semana que necesita para llegar a su meta">Por semana</th><th scope="col">Avance</th><th scope="col" class="c">Contra lo esperado</th><th scope="col" class="c">Último reporte</th></tr></thead>
        <tbody>${cov.entidades.map(o => { const tt = infIndTono(o.d); return `<tr>
          <th scope="row">${e(o.nombre)}${!porUnidad ? `<small>${fmt(o.n)} ${o.n === 1 ? "unidad" : "unidades"}${o.sinRep ? ` · ${fmt(o.sinRep)} sin reporte` : ""}</small>` : ""}</th>
          <td class="c">${fmtC(o.meta)}</td><td class="c"><b>${fmtC(o.apl)}</b></td>
          <td class="c">${o.meta > o.apl ? fmtC(o.meta - o.apl) : "—"}</td><td class="c">${(o.meta > o.apl && cal.restantes > 0) ? fmt((o.meta - o.apl) / cal.restantes) : "—"}</td>
          <td class="iinf-avance"><div class="iinf-avance-in">${barra(o.p, tt, "Avance de " + o.nombre)}<span>${f1(o.p)}%</span></div></td>
          <td class="c">${chip(tt, pts(o.d))}</td><td class="c">${o.ultima ? rangoDe(o.ultima) : "Sin reporte"}</td></tr>`; }).join("")}</tbody>
      </table></div>
    </section>` : "";

  // Semana por marca
  const barras = cal.vencidas;
  const serie = TINV_MARCAS.map((m, i) => ({ clase: i ? "pfz" : "mod", etiqueta: m.label, valores: Object.fromEntries(barras.map(f => [f, (cov.porSemanaMarca[f] || {})[m.id] || 0])) }));
  const svg = tinvColumnas(barras, serie, rangoDe, corta, fmtC, desdeDe);
  const tendencia = `
    <section class="iinf-card" aria-labelledby="tinvCTendTit">
      <header><h3 id="tinvCTendTit">Dosis aplicadas por semana</h3><span class="tinv-leyenda"><span class="tinv-pt tinv-pt--mod"></span>Moderna <span class="tinv-pt tinv-pt--pfz"></span>Pfizer</span></header>
      ${svg || '<p class="iinf-nota">La campaña aún no tiene semanas vencidas.</p>'}
      ${barras.length ? `<details class="iinf-det"><summary>Ver los datos por semana</summary>
        <table class="iinf-tabla iinf-tabla--mini" aria-label="Dosis de COVID-19 por semana y marca"><thead><tr><th scope="col">Semana</th><th scope="col" class="c">Moderna</th><th scope="col" class="c">Pfizer</th></tr></thead>
        <tbody>${barras.slice().reverse().map(f => `<tr><th scope="row">${rangoDe(f)}</th><td class="c">${fmtC(serie[0].valores[f])}</td><td class="c">${fmtC(serie[1].valores[f])}</td></tr>`).join("")}</tbody></table></details>` : ""}
    </section>`;

  // Por grupo (dosis tal como se capturan; el total va en equivalentes)
  const grupos = cov.grupos.filter(g => g.meta > 0 || g.aplicadas > 0);
  const tablaGrupos = `
    <section class="iinf-card" aria-labelledby="tinvCGrpTit">
      <header><h3 id="tinvCGrpTit">Avance por grupo de población</h3><span class="iinf-sub">Cada grupo contra su meta; las pediátricas son dosis de 0.25 mL</span></header>
      <div class="iinf-scroll"><table class="iinf-tabla" aria-label="Meta y dosis aplicadas de COVID-19 por grupo">
        <thead><tr><th scope="col">Grupo</th><th scope="col" class="c">Meta</th><th scope="col" class="c">Aplicadas</th><th scope="col">Avance</th><th scope="col" class="c">Contra lo esperado</th></tr></thead>
        <tbody>${grupos.map(g => { const p = g.meta ? g.aplicadas * 100 / g.meta : 0, tt = g.meta ? infIndTono(p - esp) : "none";
          return `<tr><th scope="row">${e(g.grupo)}<small>${e(g.edad)}</small></th><td class="c">${fmtC(g.meta)}</td><td class="c"><b>${fmtC(g.aplicadas)}</b></td>
            <td class="iinf-avance"><div class="iinf-avance-in">${barra(p, g.aplicadas > g.meta && g.meta ? "bad" : tt, "Avance de " + g.grupo)}<span>${g.meta ? f1(p) + "%" : "Sin meta"}</span></div></td>
            <td class="c">${g.meta ? chip(tt, pts(p - esp)) : "—"}</td></tr>`; }).join("")}</tbody>
        <tfoot><tr><th scope="row">Total (dosis equivalentes de 0.5 mL)</th><td class="c">${fmtC(cov.meta)}</td><td class="c"><b>${fmtC(cov.apl)}</b></td><td class="iinf-avance"><div class="iinf-avance-in"><span>${f1(pct)}%</span></div></td><td class="c">${chip(tono, pts(diff))}</td></tr></tfoot>
      </table></div>
    </section>`;

  // Por revisar
  const alertas = [];
  if (cov.sinMetaConDosis.length) alertas.push(`<li><b>${fmt(cov.sinMetaConDosis.length)} ${cov.sinMetaConDosis.length === 1 ? "unidad aplicó" : "unidades aplicaron"} COVID-19 sin tener meta:</b> ${cov.sinMetaConDosis.slice(0, 6).map(u => e(u.unidad)).join(", ")}${cov.sinMetaConDosis.length > 6 ? "…" : "."}</li>`);
  cov.marcas.forEach(m => { if (m.exceden.length) alertas.push(`<li><b>${fmt(m.exceden.length)} ${m.exceden.length === 1 ? "unidad ha aplicado" : "unidades han aplicado"} más ${m.label} de lo repartido:</b> ${m.exceden.slice(0, 6).map(u => e(u.unidad)).join(", ")}${m.exceden.length > 6 ? "…" : ""}. Revisa el reparto o la captura.</li>`); });
  const rebasan = grupos.filter(g => g.meta > 0 && g.aplicadas > g.meta);
  if (rebasan.length) alertas.push(`<li><b>${fmt(rebasan.length)} ${rebasan.length === 1 ? "grupo rebasa" : "grupos rebasan"} su meta:</b> ${rebasan.map(g => e(g.grupo)).join(", ")}.</li>`);
  if (cov.nunca.length && cal.vencidas.length >= 2) alertas.push(`<li><b>${fmt(cov.nunca.length)} ${cov.nunca.length === 1 ? "unidad con meta no ha reportado" : "unidades con meta no han reportado"} nunca:</b> ${cov.nunca.slice(0, 6).map(u => e(u.unidad)).join(", ")}${cov.nunca.length > 6 ? "…" : "."}</li>`);
  const revisar = alertas.length ? `<section class="iinf-card iinf-card--alerta" aria-labelledby="tinvCRevTit"><header><h3 id="tinvCRevTit">Por revisar</h3></header><ul class="iinf-alertas">${alertas.join("")}</ul></section>` : "";

  const fr = [];
  if (!D.uniFilter && cov.entidades.length > 1) {
    const atras = cov.entidades[0], adel = cov.entidades[cov.entidades.length - 1];
    if (atras.d < -5) fr.push({ icono: "trending_down", tono: infIndTono(atras.d), html: `<b>${e(atras.nombre)}</b> es ${porUnidad ? "la unidad" : "el municipio"} más atrasad${porUnidad ? "a" : "o"}: lleva <b>${f1(atras.p)}%</b>, ${f1(-atras.d)} puntos abajo de lo esperado, y le faltan <b>${fmtC(Math.max(0, atras.meta - atras.apl))}</b> dosis equivalentes.` });
    if (adel.d >= -5 && adel.nombre !== atras.nombre) fr.push({ icono: "trending_up", tono: "good", html: `<b>${e(adel.nombre)}</b> va al frente: <b>${f1(adel.p)}%</b> de su meta.` });
  }
  if (necesario != null) fr.push({ icono: "speed", tono: tonoRitmo, html: `Para cumplir la meta hacen falta <b>${fmt(necesario)}</b> dosis equivalentes por semana durante las ${fmt(cal.restantes)} ${cal.restantes === 1 ? "semana" : "semanas"} que quedan; el ritmo reciente es de <b>${fmt(ritmo)}</b> (${fmt(ritmo * 100 / necesario)}% de lo necesario).` });
  else if (faltan <= 0) fr.push({ icono: "emoji_events", tono: "good", html: "La meta de COVID-19 ya se cumplió." });
  if (cal.ultimaSemana && !D.uniFilter) fr.push({ icono: sinRep.length ? "pending_actions" : "task_alt", tono: sinRep.length ? tonoCob : "good", html: sinRep.length ? `<b>${fmt(sinRep.length)}</b> de ${fmt(evaluables.length)} unidades con meta no han reportado la semana del ${semTxt}.` : `Todas las unidades con meta reportaron la semana del ${semTxt}.` });
  const totM = cov.marcas.reduce((t, m) => t + m.apl, 0);
  if (totM > 0) fr.push({ icono: "donut_small", html: `Por marca: ${cov.marcas.map(m => `<b>${m.label}</b> ${fmtC(m.apl)} (${f1(m.apl * 100 / totM)}%)`).join(" · ")}.` });
  cov.marcas.forEach(m => { if (m.rep > 0) fr.push({ icono: "inventory_2", tono: m.exceden.length ? "bad" : "none", html: `${m.label}: <b>${fmt(m.frascos)}</b> frascos repartidos (${fmt(m.rep)} dosis), existencia estimada <b>${fmtC(m.existencia)}</b> dosis${m.exceden.length ? `; ${fmt(m.exceden.length)} ${m.exceden.length === 1 ? "unidad aplicó" : "unidades aplicaron"} más de lo repartido` : ""}.` }); });
  const lectura = infIndLecturaHtml(fr);

  return `
    ${hero}
    ${lectura}
    ${kpis}
    <div class="iinf-dos">${cobertura}${marcas}</div>
    ${revisar}
    ${ranking}
    ${tendencia}
    ${tablaGrupos}
    <p class="iinf-pie" role="note"><b>Cómo leerlo:</b> la meta de COVID-19 está en dosis equivalentes de 0.5 mL (las pediátricas de 0.25 mL valen media dosis) y Moderna y Pfizer suman contra la misma meta. El avance se compara con lo esperado a hoy: verde si vas a menos de 5 puntos, ámbar hasta 15 y rojo si estás más atrás. Los frascos rinden 5 dosis de 0.5 mL en Moderna y 6 en Pfizer.</p>`;
}


/** Datos de COVID-19 del tablero actual para el Excel y el PDF (null si el ámbito no tiene meta ni dosis de COVID-19). */
function covDatosExport() {
  const D = _tinv.datos;
  return D && D.cov && (D.cov.hayMeta || D.cov.apl > 0) ? D : null;
}
window.covDatosExport = covDatosExport;

/** Cifras de COVID-19 que muestran la pantalla, el Excel y el PDF (una sola fórmula). */
function tinvCovidResumen(D) {
  const { cov, cal } = D;
  const esp = cal.esperadoPct, pct = cov.pct, diff = pct - esp;
  const faltan = Math.max(0, cov.meta - cov.apl);
  const ult4 = cal.vencidas.slice(-4);
  const ritmo = ult4.length ? ult4.reduce((s, f) => s + (cov.porSemana[f] || 0), 0) / ult4.length : 0;
  const necesario = (cal.restantes > 0 && faltan > 0) ? faltan / cal.restantes : null;
  const proy = cov.apl + ritmo * cal.restantes;
  const proyFiable = cal.vencidas.length >= 4 || cal.restantes === 0;
  const evaluables = cov.esperan;
  const sinRep = cal.ultimaSemana ? evaluables.filter(u => !u.reporto) : [];
  const semTxt = cal.ultimaSemana ? influenzaRangoTexto(cal.ultimaSemana, cal.ini, cal.fin) : "";
  return {
    esp, pct, diff, tono: infIndTono(diff), estado: infIndEtiqueta(infIndTono(diff), pct), faltan, ritmo, necesario, proy,
    pctProy: cov.meta ? proy * 100 / cov.meta : 0, proyFiable, evaluables, sinRep, semTxt,
    reportaron: cal.ultimaSemana ? evaluables.length - sinRep.length : 0
  };
}

// ── Armado del tablero ──
const TINV_TABS = [
  { id: "ambas", etiqueta: "Ambas vacunas", icono: "compare_arrows" },
  { id: "influenza", etiqueta: "Influenza", icono: "vaccines" },
  { id: "covid", etiqueta: "COVID-19", icono: "coronavirus" }
];

function tinvPintar() {
  const D = _tinv.datos;
  const cont = document.getElementById("rdaDashboardContent");
  const cuerpo = cont && cont.querySelector("#tinvCuerpo");
  if (!D || !cuerpo) return;
  cont.querySelectorAll(".tinv-tab").forEach(b => {
    const on = b.dataset.tab === _tinv.tab;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  cuerpo.setAttribute("aria-labelledby", "tinvTab_" + _tinv.tab);
  let html;
  if (_tinv.tab === "influenza") html = D.infHtml;
  else if (_tinv.tab === "covid") html = `<div class="iinf">${tinvCovid(D)}</div>`;
  else html = `<div class="iinf">${tinvAmbas(D)}</div>`;
  cuerpo.innerHTML = html;
  cuerpo.querySelectorAll(".tinv-copiar").forEach(b => b.addEventListener("click", async () => {
    const texto = (D.copiar || {})[b.dataset.copiar] || "";
    if (!texto) return;
    try { await navigator.clipboard.writeText(texto); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = texto; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e2) { /* sin portapapeles */ }
      ta.remove();
    }
    showToast("Lista copiada: pégala en el mensaje a los municipios.", true, "good");
  }));
}

async function renderTemporadaInvernalDashboard(muniFilter, uniFilter) {
  const container = document.getElementById("rdaDashboardContent");
  if (!container) return;
  const token = ++_tinv.token;
  _tinv.datos = null;   // hasta que termine el cálculo, las exportaciones no usan cifras de otro ámbito
  container.innerHTML = '<div class="iinf-cargando" role="status">Calculando la temporada invernal…</div>';
  const aparte = document.createElement("div");
  await renderInfluenzaIndicatorsDashboard(muniFilter, uniFilter, aparte, (c) => covidIndPedir(c.camp));   // deja listas las cifras de Influenza (y las del Excel/PDF)
  if (token !== _tinv.token) return;
  const ctx = window._infIndCtx;
  if (!ctx) { container.innerHTML = aparte.innerHTML; return; }
  const hoy = (typeof influenzaHoy === "function" ? influenzaHoy() : new Date().toLocaleDateString("en-CA"));
  const cal = infIndCalendario(ctx.ini, ctx.fin, hoy);
  let cov;
  try {
    cov = await covidIndCalcular({ units: ctx.units, muniFilter, uniFilter, camp: ctx.camp, cal });
  } catch (err) {
    console.error("Temporada invernal: no se pudo calcular COVID-19", err);
    cov = null;
  }
  if (token !== _tinv.token) return;
  if (!cov) { container.innerHTML = aparte.innerHTML; return; }
  const nombreUni = (ctx.units[0] && ctx.units[0].unidad) || uniFilter;
  _tinv.datos = {
    inf: window._infIndicadoresDatos || null, infHtml: aparte.innerHTML, cov, cal, muniFilter, uniFilter, camp: ctx.camp,
    ambito: uniFilter ? `Unidad: ${nombreUni}` : (muniFilter ? `Municipio: ${muniFilter}` : "Jurisdicción Sanitaria 1"),
    nivel: uniFilter ? "UNIDAD" : (muniFilter ? "MUNICIPIO" : "JURIS")
  };
  if (!TINV_TABS.some(t => t.id === _tinv.tab)) _tinv.tab = "ambas";
  container.innerHTML = `
    <div class="tinv">
      <div class="tinv-tabs" role="tablist" aria-label="Vacuna que quieres analizar">
        ${TINV_TABS.map(t => `<button type="button" role="tab" class="tinv-tab tinv-tab--${t.id}" id="tinvTab_${t.id}" data-tab="${t.id}" aria-controls="tinvCuerpo"><span class="material-symbols-rounded" aria-hidden="true">${t.icono}</span>${t.etiqueta}</button>`).join("")}
      </div>
      <div id="tinvCuerpo" role="tabpanel"></div>
    </div>`;
  const tabs = [...container.querySelectorAll(".tinv-tab")];
  tabs.forEach((b, i) => {
    b.addEventListener("click", () => { _tinv.tab = b.dataset.tab; tinvPintar(); });
    b.addEventListener("keydown", (ev) => {
      const paso = ev.key === "ArrowRight" ? 1 : (ev.key === "ArrowLeft" ? -1 : 0);
      if (!paso) return;
      ev.preventDefault();
      const sig = tabs[(i + paso + tabs.length) % tabs.length];
      _tinv.tab = sig.dataset.tab; tinvPintar(); sig.focus();
    });
  });
  tinvPintar();
}
window.renderTemporadaInvernalDashboard = renderTemporadaInvernalDashboard;

/** Excel del tablero de Indicadores de influenza (mismas cifras que se ven en pantalla). */
async function exportInfluenzaIndicadoresExcel() {
  const d = window._infIndicadoresDatos;
  const T = covDatosExport();
  if (!d && !T) { showToast("Primero abre el tablero de la temporada invernal para generar el Excel.", false, "warn"); return; }
  const d0 = d || { campana: T.camp, ambito: T.ambito, fechaCorte: T.cal.hoy };
  try {
    await window.ensureLibsLoaded("exceljs");
    const wb = new ExcelJS.Workbook();
    wb.creator = "SIREVAQ · Jurisdicción Sanitaria 1";
    wb.created = new Date();
    const AZUL = "FF1E293B";
    const borde = { style: "thin", color: { argb: "FFE2E8F0" } };
    const tonoFill = (diff) => ({ type: "pattern", pattern: "solid", fgColor: { argb: diff >= -5 ? "FFD1FAE5" : (diff >= -15 ? "FFFEF3C7" : "FFFEE2E2") } });

    const hoja = (nombre, titulo, columnas, filas, alFila) => {
      const ws = wb.addWorksheet(nombre, { views: [{ state: "frozen", ySplit: 4 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
      ws.mergeCells(1, 1, 1, columnas.length);
      ws.getCell(1, 1).value = titulo;
      ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: AZUL } };
      ws.mergeCells(2, 1, 2, columnas.length);
      ws.getCell(2, 1).value = `${d0.campana} · ${d0.ambito} · Corte al ${d0.fechaCorte}`;
      ws.getCell(2, 1).font = { size: 10, color: { argb: "FF64748B" } };
      const cab = ws.getRow(4);
      columnas.forEach((c, i) => {
        const cell = cab.getCell(i + 1);
        cell.value = c.t;
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
        cell.alignment = { horizontal: i === 0 ? "left" : "center", vertical: "middle", wrapText: true };
        ws.getColumn(i + 1).width = c.w || 16;
      });
      cab.height = 26;
      filas.forEach((f, r) => {
        const row = ws.getRow(5 + r);
        f.forEach((v, i) => {
          const cell = row.getCell(i + 1);
          cell.value = v;
          const fmt = typeof v === "number" ? (columnas[i].fmt || null) : null;
          if (fmt) cell.numFmt = fmt;
          cell.alignment = { horizontal: i === 0 ? "left" : "center", vertical: "middle", wrapText: i === 0 };
          cell.border = { bottom: borde };
        });
        if (alFila) alFila(row, f, r);
      });
      return ws;
    };

    const pctFmt = "0.0%";
    if (d) {
    const resumen = [
      ["Meta de la campaña (dosis)", d.meta, "#,##0"],
      ["Dosis aplicadas", d.apl, "#,##0"],
      ["Avance de la meta", d.pct / 100, pctFmt],
      ["Avance esperado a la fecha", d.esperadoPct / 100, pctFmt],
      ["Diferencia contra lo esperado (puntos)", Math.round(d.diff * 10) / 10, "0.0"],
      ["Estado", d.estado],
      ["Dosis que faltan", d.faltan, "#,##0"],
      ["Frascos que faltan (aprox.)", Math.ceil(d.faltan / DOSIS_POR_FRASCO), "#,##0"],
      ["Semana de campaña", `${d.semanaN} de ${d.totalSemanas}`],
      ["Semanas restantes", d.restantes],
      ["Ritmo reciente (dosis por semana, últimas 4)", Math.round(d.ritmo4), "#,##0"],
      ["Ritmo necesario (dosis por semana)", d.necesario == null ? "—" : Math.round(d.necesario), "#,##0"],
      ["Proyección al cierre (% de la meta)", d.pctProy == null ? "Se calcula con 4 semanas de reportes" : d.pctProy / 100, pctFmt],
      ["Unidades con meta", d.unidadesConMeta],
      [`Unidades que reportaron la semana del ${d.rangoUltimaSemana || "—"}`, d.reportaron],
      ["Unidades que no reportaron esa semana", d.sinReporte.length],
      ["Población blanco: avance de su meta", d.blanco.meta ? d.blanco.apl / d.blanco.meta : "Sin meta", pctFmt],
      ["Población de riesgo: avance de su meta", d.riesgo.meta ? d.riesgo.apl / d.riesgo.meta : "Sin meta", pctFmt]
    ];
    hoja("Resumen", "Indicadores de influenza · Resumen", [{ t: "Indicador", w: 52 }, { t: "Valor", w: 30 }],
      resumen.map(r => [r[0], r[1]]),
      (row, f, i) => { if (resumen[i][2] && typeof f[1] === "number") row.getCell(2).numFmt = resumen[i][2]; });

    if (d.ranking.length) {
      hoja(d.porUnidad ? "Por unidad" : "Por municipio", `Avance por ${d.porUnidad ? "unidad" : "municipio / hospital"} (más atrasados primero)`,
        [{ t: d.porUnidad ? "Unidad" : "Municipio / hospital", w: 34 }, { t: "Unidades", w: 12 }, { t: "Meta", w: 12, fmt: "#,##0" }, { t: "Aplicadas", w: 12, fmt: "#,##0" },
         { t: "Avance", w: 12, fmt: pctFmt }, { t: "Contra lo esperado (pts)", w: 16, fmt: "0.0" }, { t: "Sin reporte última semana", w: 16 }, { t: "Último reporte (semana)", w: 24 }],
        d.ranking.map(o => [o.nombre, o.n, o.meta, o.apl, o.p / 100, Math.round(o.d * 10) / 10, o.sinRep, o.ultima ? influenzaRangoTexto(o.ultima, d.inicio, d.fin) : "Sin reporte"]),
        (row, f, r) => { row.getCell(6).fill = tonoFill(d.ranking[r].d); });
    }

    let acum = 0;
    hoja("Por semana", "Dosis aplicadas por semana",
      [{ t: "Semana", w: 28 }, { t: "Dosis", w: 14, fmt: "#,##0" }, { t: "Acumulado", w: 14, fmt: "#,##0" }, { t: "% de la meta", w: 14, fmt: pctFmt }],
      d.semanas.map(s => { acum += s.dosis; return [s.rango, s.dosis, acum, d.meta ? acum / d.meta : 0]; }));

    hoja("Por grupo", "Avance por grupo de población",
      [{ t: "Grupo", w: 60 }, { t: "Meta", w: 12, fmt: "#,##0" }, { t: "Aplicadas", w: 12, fmt: "#,##0" }, { t: "Avance", w: 12, fmt: pctFmt }, { t: "Contra lo esperado (pts)", w: 16, fmt: "0.0" }],
      d.grupos.map(g => { const p = g.meta ? g.apl * 100 / g.meta : null; return [g.titulo, g.meta, g.apl, p == null ? "Sin meta" : p / 100, p == null ? "—" : Math.round((p - d.esperadoPct) * 10) / 10]; }),
      (row, f) => { if (typeof f[4] === "number") row.getCell(5).fill = tonoFill(f[4]); });

    const edades = [];
    d.grupos.forEach(g => g.edades.forEach(e => edades.push([g.titulo, e.edad, e.meta, e.apl, e.meta ? e.apl / e.meta : "Sin meta"])));
    hoja("Por edad", "Detalle por grupo y edad",
      [{ t: "Grupo", w: 52 }, { t: "Edad", w: 22 }, { t: "Meta", w: 12, fmt: "#,##0" }, { t: "Aplicadas", w: 12, fmt: "#,##0" }, { t: "Avance", w: 12, fmt: pctFmt }], edades);

    hoja("Abasto de frascos", "Abasto de frascos", [{ t: "Concepto", w: 46 }, { t: "Valor", w: 20, fmt: "#,##0" }],
      [["Frascos repartidos a las unidades", d.abasto.frascos], ["Dosis repartidas", d.abasto.dosis], ["Dosis aplicadas (unidades con reparto)", d.abasto.apl],
       ["Existencia estimada (dosis)", Math.max(0, d.abasto.dosis - d.abasto.apl)], ["Unidades con reparto registrado", d.abasto.conReparto],
       ["Unidades que aplicaron más de lo repartido", d.abasto.exceden.length]]);

    const rev = [];
    d.sinReporte.forEach(u => rev.push(["No reportó la última semana", u.unidad, u.destino]));
    d.revisar.nunca.forEach(u => rev.push(["Sin ningún reporte en la campaña", u, ""]));
    d.revisar.rebasan.forEach(u => rev.push(["Rebasa su meta en algún grupo", u, ""]));
    d.revisar.sinMeta.forEach(u => rev.push(["Sin meta asignada", u, ""]));
    d.abasto.exceden.forEach(u => rev.push(["Aplicó más de lo repartido", u, ""]));
    hoja("Por revisar", "Unidades por revisar", [{ t: "Motivo", w: 40 }, { t: "Unidad", w: 46 }, { t: "Municipio", w: 20 }], rev.length ? rev : [["Sin pendientes", "", ""]]);
    }

    if (T) {
      const cv = T.cov, cl = T.cal, R = tinvCovidResumen(T);
      const rangoDe = (ymd) => influenzaRangoTexto(ymd, cl.ini, cl.fin);
      const dec = "#,##0.##";
      const resCov = [
        ["Meta de COVID-19 (dosis equivalentes de 0.5 mL)", cv.meta, dec],
        ["Dosis aplicadas (equivalentes)", cv.apl, dec],
        ["Avance de la meta", R.pct / 100, pctFmt],
        ["Avance esperado a la fecha", R.esp / 100, pctFmt],
        ["Diferencia contra lo esperado (puntos)", Math.round(R.diff * 10) / 10, "0.0"],
        ["Estado", R.estado],
        ["Dosis que faltan (equivalentes)", R.faltan, dec],
        ["Semana de campaña", `${cl.vencidas.length} de ${cl.semanas.length}`],
        ["Semanas restantes", cl.restantes],
        ["Ritmo reciente (dosis por semana, últimas 4)", Math.round(R.ritmo), "#,##0"],
        ["Ritmo necesario (dosis por semana)", R.necesario == null ? "—" : Math.round(R.necesario), "#,##0"],
        ["Proyección al cierre (% de la meta)", R.proyFiable ? R.pctProy / 100 : "Se calcula con 4 semanas de reportes", pctFmt],
        ["Unidades que deben reportar", R.evaluables.length],
        [`Unidades que reportaron la semana del ${R.semTxt || "—"}`, R.reportaron],
        ["Unidades que no reportaron esa semana", R.sinRep.length]
      ];
      hoja("COVID-19 Resumen", "Indicadores de COVID-19 · Resumen", [{ t: "Indicador", w: 52 }, { t: "Valor", w: 30 }],
        resCov.map(r => [r[0], r[1]]),
        (row, f, i) => { if (resCov[i][2] && typeof f[1] === "number") row.getCell(2).numFmt = resCov[i][2]; });

      const totMarca = cv.marcas.reduce((t, m) => t + m.apl, 0);
      hoja("COVID-19 Marcas", "COVID-19 por marca (dosis equivalentes de 0.5 mL)",
        [{ t: "Marca", w: 22 }, { t: "Aplicadas", w: 14, fmt: dec }, { t: "% del total", w: 12, fmt: pctFmt }, { t: "Frascos repartidos", w: 16, fmt: "#,##0" }, { t: "Dosis repartidas", w: 16, fmt: "#,##0" }, { t: "Desechadas (dosis)", w: 18, fmt: dec }, { t: "Existencia estimada (dosis)", w: 22, fmt: dec }],
        cv.marcas.map(m => [m.label, m.apl, totMarca ? m.apl / totMarca : 0, m.frascos, m.rep, m.des, m.frascos ? m.existencia : "—"]));

      if (cv.entidades.length) {
        hoja(T.muniFilter ? "COVID-19 Por unidad" : "COVID-19 Por municipio", `COVID-19: avance por ${T.muniFilter ? "unidad" : "municipio / hospital"} (más atrasados primero)`,
          [{ t: T.muniFilter ? "Unidad" : "Municipio / hospital", w: 34 }, { t: "Unidades", w: 12 }, { t: "Meta", w: 12, fmt: dec }, { t: "Aplicadas", w: 12, fmt: dec },
           { t: "Avance", w: 12, fmt: pctFmt }, { t: "Contra lo esperado (pts)", w: 16, fmt: "0.0" }, { t: "Sin reporte última semana", w: 16 }, { t: "Último reporte (semana)", w: 24 }],
          cv.entidades.map(o => [o.nombre, o.n, o.meta, o.apl, o.p / 100, Math.round(o.d * 10) / 10, o.sinRep, o.ultima ? rangoDe(o.ultima) : "Sin reporte"]),
          (row, f, r) => { row.getCell(6).fill = tonoFill(cv.entidades[r].d); });
      }

      let acC = 0;
      hoja("COVID-19 Por semana", "COVID-19: dosis aplicadas por semana (equivalentes de 0.5 mL)",
        [{ t: "Semana", w: 28 }, { t: "Moderna", w: 14, fmt: dec }, { t: "Pfizer", w: 14, fmt: dec }, { t: "Total", w: 14, fmt: dec }, { t: "Acumulado", w: 14, fmt: dec }, { t: "% de la meta", w: 14, fmt: pctFmt }],
        cl.vencidas.map(f => { const m = (cv.porSemanaMarca[f] || {}); const t = (m.MODERNA || 0) + (m.PFIZER || 0); acC += t; return [rangoDe(f), m.MODERNA || 0, m.PFIZER || 0, t, acC, cv.meta ? acC / cv.meta : 0]; }));

      hoja("COVID-19 Por grupo", "COVID-19: avance por grupo de población (dosis tal como se capturan; las pediátricas son de 0.25 mL)",
        [{ t: "Grupo", w: 50 }, { t: "Dosis", w: 22 }, { t: "Meta", w: 12, fmt: dec }, { t: "Aplicadas", w: 12, fmt: dec }, { t: "Avance", w: 12, fmt: pctFmt }, { t: "Contra lo esperado (pts)", w: 16, fmt: "0.0" }],
        cv.grupos.filter(g => g.meta > 0 || g.aplicadas > 0).map(g => { const p = g.meta ? g.aplicadas * 100 / g.meta : null; return [g.grupo, g.edad, g.meta, g.aplicadas, p == null ? "Sin meta" : p / 100, p == null ? "—" : Math.round((p - R.esp) * 10) / 10]; }),
        (row, f) => { if (typeof f[5] === "number") row.getCell(6).fill = tonoFill(f[5]); });

      const revC = [];
      R.sinRep.forEach(u => revC.push(["No reportó la última semana", u.unidad, u.destino]));
      cv.nunca.forEach(u => revC.push(["Sin ningún reporte en la campaña", u.unidad, u.destino]));
      cv.sinMetaConDosis.forEach(u => revC.push(["Aplicó COVID-19 sin tener meta", u.unidad, u.destino]));
      cv.marcas.forEach(m => m.exceden.forEach(u => revC.push([`Aplicó más ${m.label} de lo repartido`, u.unidad, u.destino])));
      hoja("COVID-19 Por revisar", "COVID-19: unidades por revisar", [{ t: "Motivo", w: 40 }, { t: "Unidad", w: 46 }, { t: "Municipio", w: 20 }], revC.length ? revC : [["Sin pendientes", "", ""]]);
    }

    const buf = await hojasCarta(wb).xlsx.writeBuffer();
    const limpio = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const nombre = `Indicadores_${T ? "Temporada_Invernal" : "Influenza"}_${limpio(String(d0.campana).replace(/^Campaña Influenza\s*/, ""))}_${limpio(d0.ambito)}_${d0.fechaCorte}.xlsx`;
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    showToast(T ? "Excel de la temporada invernal descargado." : "Excel de indicadores de influenza descargado.", true, "good");
  } catch (err) {
    console.error("Error al exportar indicadores de influenza:", err);
    showToast("No se pudo generar el Excel de influenza.", false, "bad");
  }
}
window.exportInfluenzaIndicadoresExcel = exportInfluenzaIndicadoresExcel;


/**
 * PDF vectorial (texto seleccionable, tablas reales) del tablero de Indicadores de influenza.
 * Usa las mismas cifras que la pantalla y el Excel (window._infIndicadoresDatos). Lo llama generarPDFRobusto
 * (rda_ui.js) cuando el esquema es Meta-Logro Influenza; con `devolverBlob` entrega el Blob (ZIP masivo).
 */
async function influenzaPdfVectorial(jsPDF, nombreArchivo, devolverBlob) {
  const d = window._infIndicadoresDatos;
  const TC = covDatosExport();
  if (!d && !TC) throw new Error("Abre el tablero de la temporada invernal antes de exportar.");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "letter", compress: true });
  const marcas = await window.RdaPdf.logos();
  const PW = 279.4, PH = 215.9, M = 12, CW = PW - 2 * M, TOP = 14, BOT = PH - 14;
  const fmt = (n) => Math.round(n).toLocaleString("es-MX");
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  // Helvetica estándar solo trae Latin-1: se sustituyen los símbolos que no existen en ella.
  const tx = (s) => String(s == null ? "" : s).replace(/≈/g, "aprox.").replace(/[−–]/g, "-").replace(/[→▸▾]/g, ">").replace(/[^\x00-\xFF]/g, "");
  const corta = (ymd) => (window.InfluenzaReglas ? window.InfluenzaReglas.fechaCorta(ymd) : ymd);
  const largaFecha = (ymd) => String(ymd).split("-").reverse().join("/");
  const COL = { good: [7, 89, 133], warn: [180, 83, 9], bad: [185, 28, 28], none: [71, 85, 105] };
  const FON = { good: [224, 242, 254], warn: [254, 243, 199], bad: [254, 226, 226], none: [241, 245, 249] };
  const tonoDe = (diff) => (diff >= -5 ? "good" : (diff >= -15 ? "warn" : "bad"));
  let y = TOP;

  const nueva = () => { doc.addPage(); y = TOP; };
  const hace = (h) => { if (y + h > BOT) nueva(); };
  const titulo = (t, sub) => {
    hace(16);
    doc.setFont("helvetica", "bold"); doc.setFontSize(11.5); doc.setTextColor(15, 23, 42);
    doc.text(tx(t), M, y + 4);
    if (sub) { doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(100, 116, 139); doc.text(tx(sub), M, y + 9); y += 5; }
    y += 8;
  };
  const barra = (x, yy, w, h, p, tono, marca) => {
    doc.setFillColor(226, 232, 240); doc.roundedRect(x, yy, w, h, h / 2, h / 2, "F");
    const fw = Math.max(p > 0 ? h : 0, Math.min(100, p) / 100 * w);
    if (fw > 0) { doc.setFillColor(...COL[tono]); doc.roundedRect(x, yy, fw, h, h / 2, h / 2, "F"); }
    if (marca != null) { doc.setDrawColor(15, 23, 42); doc.setLineWidth(0.7); const mx = x + Math.min(100, marca) / 100 * w; doc.line(mx, yy - 1.5, mx, yy + h + 1.5); }
  };
  const T = { good: "ok", warn: "warn", bad: "bad" };
  const tabla = (head, body, o = {}) => {
    y = window.RdaPdf.tabla(doc, {
      titulo: o.titulo, sub: o.sub,
      cols: head.map((t, i) => ({ t, peso: i === 0 ? (o.peso || 2.4) : 1, al: i === 0 ? "izq" : "centro" })),
      filas: body.map((r, i) => (r.grupo ? r : { c: r.map(String), tonos: o.tonos && o.tonos(i), total: i === o.total }))
    }, y);
  };

  // Influenza (si el ámbito no tiene meta de Influenza, el PDF lleva solo COVID-19)
  if (d) {
  // ── Encabezado (el mismo de los demás reportes) ──
  window.RdaPdf.encabezado(doc, {
    ...marcas, rotulo: "TEMPORADA INVERNAL",
    titulo: `Meta-Logro de vacunación antiinfluenza ${String(d.campana).replace(/^Campa.a Influenza\s*/i, "")}`,
    subtitulo: d.ambito, corte: largaFecha(d.fechaCorte)
  });
  y = 36;

  // ── Avance de la campaña ──
  const tono = tonoDe(d.diff);
  hace(50);
  doc.setFillColor(...FON[tono]); doc.roundedRect(M, y, CW, 42, 3, 3, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(100, 116, 139);
  doc.text("AVANCE DE LA CAMPAÑA", M + 6, y + 8);
  doc.setFontSize(34); doc.setTextColor(...COL[tono]);
  doc.text(`${f1(d.pct)}%`, M + 6, y + 24);
  doc.setFontSize(9); doc.text(tx(d.estado), M + 6, y + 32);
  const parrafo = `Se han aplicado ${fmt(d.apl)} de ${fmt(d.meta)} dosis de la meta (aprox. ${fmt(Math.ceil(d.meta / DOSIS_POR_FRASCO))} frascos). `
    + `A esta fecha, con ${d.semanaN} de ${d.totalSemanas} semanas de campaña, se debería llevar ${f1(d.esperadoPct)}%: `
    + (d.diff >= 0 ? `va ${f1(d.diff)} puntos por delante.` : `faltan ${f1(-d.diff)} puntos para ir en ritmo.`);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(51, 65, 85);
  doc.text(doc.splitTextToSize(tx(parrafo), CW - 62), M + 52, y + 9);
  barra(M + 52, y + 27, CW - 62, 5, d.pct, tono, d.esperadoPct);
  doc.setFontSize(7.5); doc.setTextColor(100, 116, 139);
  doc.text("0%", M + 52, y + 38);
  doc.text(`La marca es lo esperado a hoy (${f1(d.esperadoPct)}%)`, M + 52 + (CW - 62) / 2, y + 38, { align: "center" });
  doc.text("Meta 100%", M + 52 + CW - 62, y + 38, { align: "right" });
  y += 50;

  // ── Indicadores clave (3 x 2) ──
  const tonoRitmo = d.necesario == null ? "good" : (d.ritmo4 >= d.necesario ? "good" : (d.ritmo4 >= d.necesario * 0.7 ? "warn" : "bad"));
  const tonoProy = d.pctProy == null ? "none" : (d.pctProy >= 100 ? "good" : (d.pctProy >= 85 ? "warn" : "bad"));
  const kpis = [
    ["META DE LA CAMPAÑA", fmt(d.meta), `${fmt(d.unidadesConMeta)} ${d.unidadesConMeta === 1 ? "unidad con meta" : "unidades con meta"}`, "none"],
    ["DOSIS APLICADAS", fmt(d.apl), d.ultimaSemana ? `Corte: semana del ${d.rangoUltimaSemana}` : "Sin semanas vencidas", "none"],
    ["FALTAN POR APLICAR", fmt(d.faltan), `aprox. ${fmt(Math.ceil(d.faltan / DOSIS_POR_FRASCO))} frascos`, "none"],
    ["SEMANA DE CAMPAÑA", `${d.semanaN} de ${d.totalSemanas}`, d.restantes ? `Quedan ${d.restantes} semanas` : "La campaña ya terminó", "none"],
    ["RITMO RECIENTE", `${fmt(d.ritmo4)} dosis/sem`, d.necesario == null ? (d.faltan > 0 ? "Sin semanas restantes" : "Meta cumplida") : `Necesario: ${fmt(d.necesario)} por semana`, tonoRitmo],
    ["PROYECCIÓN AL CIERRE", d.pctProy == null ? "-" : `${f1(d.pctProy)}%`, d.pctProy == null ? "Se calcula con 4 semanas de reportes" : `A este ritmo, ${fmt(d.proyeccion)} dosis`, tonoProy]
  ];
  const kw = (CW - 8) / 3, kh = 22;
  hace(kh * 2 + 14);
  kpis.forEach((k, i) => {
    const x = M + (i % 3) * (kw + 4), yy = y + Math.floor(i / 3) * (kh + 4);
    doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3); doc.setFillColor(255, 255, 255); doc.roundedRect(x, yy, kw, kh, 2.5, 2.5, "FD");
    doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(100, 116, 139); doc.text(k[0], x + 4, yy + 6);
    doc.setFontSize(14); doc.setTextColor(...(k[3] === "none" ? [15, 23, 42] : COL[k[3]])); doc.text(tx(k[1]), x + 4, yy + 14);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(100, 116, 139); doc.text(tx(k[2]), x + 4, yy + 19.5);
  });
  y += kh * 2 + 12;

  // ── Cobertura de reporte y población ──
  titulo("Reporte de la última semana y población");
  const pctCob = d.unidadesConMeta ? d.reportaron * 100 / d.unidadesConMeta : 0;
  const tCob = pctCob >= 90 ? "good" : (pctCob >= 70 ? "warn" : "bad");
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(51, 65, 85);
  doc.text(tx(d.ultimaSemana ? `Semana del ${d.rangoUltimaSemana}: ${d.reportaron} de ${d.unidadesConMeta} ${d.unidadesConMeta === 1 ? "unidad reportó" : "unidades reportaron"}.` : "La campaña aún no tiene semanas vencidas."), M, y + 3);
  if (d.ultimaSemana) barra(M, y + 6, CW, 4, pctCob, tCob);
  y += 16;
  const pobl = (t, o) => { const p = o.meta ? o.apl * 100 / o.meta : null; return [t, o.meta ? fmt(o.meta) : "Sin meta", fmt(o.apl), p == null ? "-" : `${f1(p)}%`]; };
  tabla(["Población", "Meta", "Aplicadas", "Avance"], [pobl("Población blanco", d.blanco), pobl("Población de riesgo", d.riesgo)]);

  // ── Por revisar ──
  const lista = (arr) => arr.slice(0, 8).join(", ") + (arr.length > 8 ? ` y ${arr.length - 8} más` : "");
  const alertas = [];
  if (d.sinReporte.length) alertas.push(`No reportaron la última semana (${d.sinReporte.length}): ${lista(d.sinReporte.map(u => u.unidad))}.`);
  if (d.revisar.nunca.length && d.semanaN >= 2) alertas.push(`Sin ningún reporte en la campaña (${d.revisar.nunca.length}): ${lista(d.revisar.nunca)}.`);
  if (d.revisar.rebasan.length) alertas.push(`Rebasan su meta en algún grupo (${d.revisar.rebasan.length}): ${lista(d.revisar.rebasan)}.`);
  if (d.revisar.sinMeta.length && d.ranking.length) alertas.push(`Unidades activas sin meta asignada (${d.revisar.sinMeta.length}): ${lista(d.revisar.sinMeta)}.`);
  if (d.abasto.exceden.length) alertas.push(`Aplicaron más de lo repartido (${d.abasto.exceden.length}): ${lista(d.abasto.exceden)}.`);
  if (alertas.length) {
    titulo("Por revisar");
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(120, 53, 15);
    alertas.forEach(a => {
      const ls = doc.splitTextToSize("- " + tx(a), CW - 4);
      hace(ls.length * 4 + 2);
      doc.text(ls, M + 2, y + 3);
      y += ls.length * 4 + 2;
    });
    y += 4;
  }

  // ── Avance por municipio / unidad ──
  if (d.ranking.length) {
    tabla([d.porUnidad ? "Unidad" : "Municipio / hospital", "Meta", "Aplicadas", "Avance", "Contra lo esperado", "Último reporte"],
      d.ranking.map(o => [o.nombre + (d.porUnidad ? "" : `  (${o.n} ${o.n === 1 ? "unidad" : "unidades"})`), fmt(o.meta), fmt(o.apl), `${f1(o.p)}%`, `${o.d >= 0 ? "+" : "-"}${f1(Math.abs(o.d))} pts`, o.ultima ? influenzaRangoTexto(o.ultima, d.inicio, d.fin) : "Sin reporte"]),
      { titulo: `Avance por ${d.porUnidad ? "unidad" : "municipio / hospital"}`, sub: "Primero quienes van más atrasados contra lo esperado",
        tonos: (i) => ({ 4: T[tonoDe(d.ranking[i].d)] }) });
  }

  // ── Dosis por semana ──
  hace(d.semanas.length ? 72 : 20);
  titulo("Dosis aplicadas por semana", d.necesario != null ? `Línea punteada: ritmo necesario (${fmt(d.necesario)} por semana)` : undefined);
  if (d.semanas.length) {
    const gh = 44, gw = CW - 14, gx = M + 12, gy = y + 2;
    const maxV = Math.max(1, ...d.semanas.map(s => s.dosis), d.necesario || 0);
    hace(gh + 16);
    const gy2 = y + 2;
    doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.3);
    doc.line(gx, gy2 + gh, gx + gw, gy2 + gh); doc.line(gx, gy2, gx, gy2 + gh);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(100, 116, 139);
    doc.text(fmt(maxV), gx - 2, gy2 + 2, { align: "right" }); doc.text("0", gx - 2, gy2 + gh, { align: "right" });
    const paso = gw / d.semanas.length, bw = Math.max(1.2, Math.min(9, paso * 0.7));
    const cada = Math.max(1, Math.ceil(d.semanas.length / 14));
    d.semanas.forEach((s, i) => {
      const bh = s.dosis / maxV * gh, x = gx + i * paso + (paso - bw) / 2;
      doc.setFillColor(2, 132, 199); if (bh > 0) doc.rect(x, gy2 + gh - bh, bw, bh, "F");
      if (i % cada === 0 || i === d.semanas.length - 1) { doc.setFontSize(6.5); doc.setTextColor(100, 116, 139); doc.text(corta(s.desde), x + bw / 2, gy2 + gh + 4, { align: "center" }); }
    });
    if (d.necesario != null) {
      const ny = gy2 + gh - d.necesario / maxV * gh;
      doc.setDrawColor(217, 119, 6); doc.setLineWidth(0.5); doc.setLineDashPattern([2, 1.5], 0); doc.line(gx, ny, gx + gw, ny); doc.setLineDashPattern([], 0);
    }
    y = gy2 + gh + 10;
    let ac = 0;
    tabla(["Semana", "Dosis", "Acumulado", "% de la meta"], d.semanas.map(s => { ac += s.dosis; return [s.rango, fmt(s.dosis), fmt(ac), `${f1(d.meta ? ac * 100 / d.meta : 0)}%`]; }),
      { columnStyles: { 0: { halign: "left", fontStyle: "bold" }, 1: { halign: "center" }, 2: { halign: "center" }, 3: { halign: "center" } } });
  } else {
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(100, 116, 139);
    doc.text("La campaña aún no tiene semanas vencidas.", M, y + 3); y += 10;
  }

  // ── Abasto de frascos ──
  if (d.abasto.frascos) {
    tabla(["Concepto", "Valor"], [
      ["Frascos repartidos", fmt(d.abasto.frascos)], ["Dosis repartidas", fmt(d.abasto.dosis)],
      ["Dosis aplicadas (unidades con reparto)", fmt(d.abasto.apl)], ["Existencia estimada (dosis)", fmt(Math.max(0, d.abasto.dosis - d.abasto.apl))],
      ["Unidades con reparto registrado", fmt(d.abasto.conReparto)], ["Unidades que aplicaron más de lo repartido", fmt(d.abasto.exceden.length)]
    ], { titulo: "Abasto de frascos", sub: "Lo repartido a las unidades contra lo que han aplicado" });
  } else {
    titulo("Abasto de frascos", "Lo repartido a las unidades contra lo que han aplicado");
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(100, 116, 139);
    doc.text("Todavía no hay reparto de frascos registrado por unidad para este ámbito.", M, y + 3); y += 10;
  }

  // ── Por grupo y por edad ──
  const filasG = d.grupos.map(g => { const p = g.meta ? g.apl * 100 / g.meta : null; return { g, p, diff: p == null ? null : p - d.esperadoPct }; });
  tabla(["Grupo", "Meta", "Aplicadas", "Avance", "Contra lo esperado"],
    filasG.map(r => [r.g.titulo, fmt(r.g.meta), fmt(r.g.apl), r.p == null ? "Sin meta" : `${f1(r.p)}%`, r.diff == null ? "-" : `${r.diff >= 0 ? "+" : "-"}${f1(Math.abs(r.diff))} pts`])
      .concat([["TOTAL", fmt(d.meta), fmt(d.apl), `${f1(d.pct)}%`, `${d.diff >= 0 ? "+" : "-"}${f1(Math.abs(d.diff))} pts`]]),
    { titulo: "Avance por grupo de población", sub: "La última columna compara con lo esperado a hoy", peso: 4, total: filasG.length,
      tonos: (i) => (i < filasG.length && filasG[i].diff != null ? { 4: T[tonoDe(filasG[i].diff)] } : undefined) });

  tabla(["Grupo y edad", "Meta", "Aplicadas", "Avance"],
    d.grupos.flatMap(g => [{ grupo: tx(g.titulo) }].concat(g.edades.map(e => [e.edad, fmt(e.meta), fmt(e.apl), e.meta ? `${f1(e.apl * 100 / e.meta)}%` : "-"]))),
    { titulo: "Detalle por grupo y edad", peso: 4 });

  }

  // ── COVID-19 (misma estructura que Influenza; solo si el ámbito tiene meta o dosis de COVID-19) ──
  if (TC) {
    const cv = TC.cov, cl = TC.cal, R = tinvCovidResumen(TC);
    const fc = (n) => Number(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 1 });
    const rangoDe = (ymd) => influenzaRangoTexto(ymd, cl.ini, cl.fin);
    if (d) nueva();
    window.RdaPdf.encabezado(doc, {
      ...marcas, rotulo: "TEMPORADA INVERNAL",
      titulo: `Meta-Logro de vacunación COVID-19 ${String(TC.camp).replace(/^Campa.a Influenza\s*/i, "")}`,
      subtitulo: `${TC.ambito}  |  Dosis equivalentes de 0.5 mL`, corte: largaFecha(cl.hoy)
    });
    y = 36;

    if (!cv.hayMeta) {
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(71, 85, 105);
      doc.text(tx(`Este ámbito aún no tiene meta de COVID-19 asignada. Dosis aplicadas hasta hoy: ${fc(cv.apl)} (equivalentes).`), M, y + 3); y += 12;
    } else {
      hace(50);
      doc.setFillColor(...FON[R.tono]); doc.roundedRect(M, y, CW, 42, 3, 3, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(100, 116, 139);
      doc.text("AVANCE DE COVID-19", M + 6, y + 8);
      doc.setFontSize(34); doc.setTextColor(...COL[R.tono]);
      doc.text(`${f1(cv.pct)}%`, M + 6, y + 24);
      doc.setFontSize(9); doc.text(tx(R.estado), M + 6, y + 32);
      const par = `Se han aplicado ${fc(cv.apl)} de ${fc(cv.meta)} dosis equivalentes de 0.5 mL (aprox. ${fmt(Math.ceil(cv.meta / 5))} frascos de Moderna). `
        + `A esta fecha se debería llevar ${f1(R.esp)}%: ` + (R.diff >= 0 ? `va ${f1(R.diff)} puntos por delante.` : `faltan ${f1(-R.diff)} puntos para ir en ritmo.`);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(51, 65, 85);
      doc.text(doc.splitTextToSize(tx(par), CW - 62), M + 52, y + 9);
      barra(M + 52, y + 27, CW - 62, 5, cv.pct, R.tono, R.esp);
      doc.setFontSize(7.5); doc.setTextColor(100, 116, 139);
      doc.text("0%", M + 52, y + 38);
      doc.text(`La marca es lo esperado a hoy (${f1(R.esp)}%)`, M + 52 + (CW - 62) / 2, y + 38, { align: "center" });
      doc.text("Meta 100%", M + 52 + CW - 62, y + 38, { align: "right" });
      y += 50;

      tabla(["Indicador", "Valor"], [
        ["Meta de COVID-19", fc(cv.meta)], ["Dosis aplicadas", fc(cv.apl)], ["Faltan por aplicar", fc(R.faltan)],
        ["Semana de campaña", `${cl.vencidas.length} de ${cl.semanas.length}`],
        ["Ritmo reciente (dosis por semana)", `${fmt(R.ritmo)}${R.necesario == null ? "" : ` (necesario: ${fmt(R.necesario)})`}`],
        ["Proyección al cierre", R.proyFiable ? `${f1(R.pctProy)}%` : "Se calcula con 4 semanas de reportes"],
        [`Unidades que reportaron la semana del ${R.semTxt || "-"}`, cl.ultimaSemana ? `${R.reportaron} de ${R.evaluables.length}` : "Sin semanas vencidas"]
      ], { titulo: "Indicadores clave de COVID-19" });
    }

    const totMarca = cv.marcas.reduce((t, m) => t + m.apl, 0);
    tabla(["Marca", "Aplicadas", "% del total", "Frascos", "Desechadas", "Existencia (dosis)"],
      cv.marcas.map(m => [m.label, fc(m.apl), totMarca ? `${f1(m.apl * 100 / totMarca)}%` : "-", m.frascos ? fmt(m.frascos) : "-", fc(m.des), m.frascos ? fc(m.existencia) : "-"]),
      { titulo: "Moderna y Pfizer", sub: "Aplicadas, frascos repartidos y existencia estimada (dosis equivalentes de 0.5 mL)" });

    if (cv.entidades.length) {
      tabla([TC.muniFilter ? "Unidad" : "Municipio / hospital", "Meta", "Aplicadas", "Avance", "Contra lo esperado", "Último reporte"],
        cv.entidades.map(o => [o.nombre + (TC.muniFilter ? "" : `  (${o.n} ${o.n === 1 ? "unidad" : "unidades"})`), fc(o.meta), fc(o.apl), `${f1(o.p)}%`, `${o.d >= 0 ? "+" : "-"}${f1(Math.abs(o.d))} pts`, o.ultima ? rangoDe(o.ultima) : "Sin reporte"]),
        { titulo: `COVID-19: avance por ${TC.muniFilter ? "unidad" : "municipio / hospital"}`, sub: "Primero quienes van más atrasados contra lo esperado",
          tonos: (i) => ({ 4: T[tonoDe(cv.entidades[i].d)] }) });
    }

    if (cl.vencidas.length) {
      let acC = 0;
      tabla(["Semana", "Moderna", "Pfizer", "Total", "Acumulado", "% de la meta"], cl.vencidas.map(f => {
        const m = cv.porSemanaMarca[f] || {}, t = (m.MODERNA || 0) + (m.PFIZER || 0); acC += t;
        return [rangoDe(f), fc(m.MODERNA), fc(m.PFIZER), fc(t), fc(acC), cv.meta ? `${f1(acC * 100 / cv.meta)}%` : "-"];
      }), { titulo: "COVID-19: dosis aplicadas por semana", sub: "Moderna y Pfizer, en dosis equivalentes de 0.5 mL" });
    }

    const gr = cv.grupos.filter(g => g.meta > 0 || g.aplicadas > 0);
    if (gr.length) {
      tabla(["Grupo", "Dosis", "Meta", "Aplicadas", "Avance"],
        gr.map(g => [g.grupo, g.edad, fc(g.meta), fc(g.aplicadas), g.meta ? `${f1(g.aplicadas * 100 / g.meta)}%` : "Sin meta"])
          .concat([["TOTAL (equivalentes de 0.5 mL)", "", fc(cv.meta), fc(cv.apl), cv.meta ? `${f1(cv.pct)}%` : "-"]]),
        { titulo: "COVID-19: avance por grupo de población", sub: "Dosis tal como se capturan (las pediátricas son de 0.25 mL)", peso: 4, total: gr.length });
    }

    const lista2 = (arr) => arr.slice(0, 8).join(", ") + (arr.length > 8 ? ` y ${arr.length - 8} más` : "");
    const alC = [];
    if (R.sinRep.length) alC.push(`No reportaron COVID-19 la última semana (${R.sinRep.length}): ${lista2(R.sinRep.map(u => u.unidad))}.`);
    if (cv.nunca.length && cl.vencidas.length >= 2) alC.push(`Sin ningún reporte de COVID-19 en la campaña (${cv.nunca.length}): ${lista2(cv.nunca.map(u => u.unidad))}.`);
    if (cv.sinMetaConDosis.length) alC.push(`Aplicaron COVID-19 sin tener meta (${cv.sinMetaConDosis.length}): ${lista2(cv.sinMetaConDosis.map(u => u.unidad))}.`);
    cv.marcas.forEach(m => { if (m.exceden.length) alC.push(`Aplicaron más ${m.label} de lo repartido (${m.exceden.length}): ${lista2(m.exceden.map(u => u.unidad))}.`); });
    if (alC.length) {
      titulo("COVID-19: por revisar");
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(120, 53, 15);
      alC.forEach(a2 => { const ls = doc.splitTextToSize("- " + tx(a2), CW - 4); hace(ls.length * 4 + 2); doc.text(ls, M + 2, y + 3); y += ls.length * 4 + 2; });
      y += 4;
    }
  }

  // ── Nota y pie de página ──
  hace(22);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(71, 85, 105);
  const nota = doc.splitTextToSize(tx(`Cómo leerlo: el avance es dosis aplicadas / meta de la campaña (${d ? d.campana : TC.camp}). "Esperado a hoy" es la proporción de la campaña que ya transcurrió; azul si va de 5 puntos de ella, ámbar hasta 15 y rojo si está más atrás. La proyección supone que se mantiene el ritmo de las últimas 4 semanas.`), CW);
  doc.text(nota, M, y + 3);
  window.RdaPdf.pie(doc, marcas.palabra);
  if (devolverBlob) return doc.output("blob");
  doc.save(nombreArchivo);
  return true;
}
window.influenzaPdfVectorial = influenzaPdfVectorial;

let _editingCampaignId = null;

function renderInfluenzaCampanasTable() {
  const tbody = document.getElementById("influenzaCampanasTableBody");
  if (!tbody) return;

  const infCampanas = _allCampaigns.filter(c => c.nombre && c.nombre.startsWith("Campaña Influenza"));
  if (infCampanas.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-3 text-center text-slate-400">No hay campañas registradas.</td></tr>`;
    return;
  }

  tbody.innerHTML = infCampanas.map(c => {
    const statusBadge = c.activo 
      ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">Activo</span>'
      : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-500 border border-slate-200">Inactivo</span>';

    const actBtn = c.activo
      ? `<button class="opacity-50 cursor-not-allowed text-[10px] font-black text-slate-400 px-3 py-1.5 rounded-full border border-slate-200" disabled>Activa</button>`
      : `<button onclick="window.activateInfluenzaCampaign('${c.id}')" class="text-[10px] font-black text-violet-700 hover:bg-violet-50 transition-colors px-3 py-1.5 rounded-full border border-violet-200 shadow-sm flex items-center gap-1">
           <span class="material-symbols-rounded text-xs" style="font-size:12px;">check</span> Activar
         </button>`;

    const editBtn = `<button onclick="window.startEditInfluenzaCampaign('${c.id}')" class="text-[10px] font-black text-slate-700 hover:bg-slate-100 transition-colors px-3 py-1.5 rounded-full border border-slate-300 shadow-sm flex items-center gap-1">
                       <span class="material-symbols-rounded text-xs" style="font-size:12px;">edit</span> Editar
                     </button>`;

    return `
      <tr class="border-b border-slate-100 hover:bg-violet-50/10 transition-colors duration-150">
        <td class="p-3 font-bold text-slate-700">${c.nombre}</td>
        <td class="p-3 text-center font-semibold text-slate-600">${fechaDMA(c.fecha_inicio)}</td>
        <td class="p-3 text-center font-semibold text-slate-600">${fechaDMA(c.fecha_fin)}</td>
        <td class="p-3 text-center">${statusBadge}</td>
        <td class="p-3 text-right">
          <div class="inline-flex gap-2 justify-end">
            ${editBtn}
            ${actBtn}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

window.startEditInfluenzaCampaign = (id) => {
  const c = _allCampaigns.find(x => x.id === id);
  if (!c) return;

  _editingCampaignId = c.id;
  
  const startInput = document.getElementById("configFechaInicio");
  const endInput = document.getElementById("configFechaFin");
  const formTitle = document.getElementById("influenzaConfigFormTitle");
  const cancelBtn = document.getElementById("btnCancelInfluenzaConfigEdit");

  if (startInput) startInput.value = c.fecha_inicio;
  if (endInput) endInput.value = c.fecha_fin;
  if (formTitle) formTitle.textContent = `Editando ${c.nombre}`;
  if (cancelBtn) cancelBtn.classList.remove("hidden");
};

window.cancelEditInfluenzaCampaign = () => {
  _editingCampaignId = null;
  
  const startInput = document.getElementById("configFechaInicio");
  const endInput = document.getElementById("configFechaFin");
  const formTitle = document.getElementById("influenzaConfigFormTitle");
  const cancelBtn = document.getElementById("btnCancelInfluenzaConfigEdit");

  if (startInput) startInput.value = _campaignConfig.fecha_inicio || "";
  if (endInput) endInput.value = _campaignConfig.fecha_fin || "";
  if (formTitle) formTitle.textContent = "Establecer Fechas de la Temporada";
  if (cancelBtn) cancelBtn.classList.add("hidden");
};

window.activateInfluenzaCampaign = async (id) => {
  const c = _allCampaigns.find(x => x.id === id);
  if (!c) return;

  await AppService.runCapture({
    btnId: "btnSaveInfluenzaConfig",
    title: "Activando Campaña",
    msg: `Estableciendo ${c.nombre} como la campaña activa de Influenza...`,
    successMsg: `Campaña ${c.nombre} activada correctamente`,
    eventTitle: "Influenza",
    eventMsg: `Activación de campaña ${c.nombre}`,
    action: async () => {
      const res = await AppService.call("saveinfluenza_config", {
        id: c.id,
        fecha_inicio: c.fecha_inicio,
        fecha_fin: c.fecha_fin,
        activo: true
      });

      await loadCampaignConfig();
      await loadInfluenzaAdminData();
      await populateInfluenzaAdminFilters();
      renderActiveAdminSection();
      renderCampaignConfigScreen();
      return res;
    }
  });
};

function actualizarVentanasInfluenza() {
  const box = document.getElementById("influenzaVentanasInfo");
  const ini = document.getElementById("configFechaInicio")?.value;
  const fin = document.getElementById("configFechaFin")?.value;
  if (!box || !window.InfluenzaReglas) return;
  if (!ini || !fin || ini >= fin) { box.style.display = "none"; return; }
  const v = window.InfluenzaReglas.ventanas(ini, fin);
  const L = window.InfluenzaReglas.fechaLarga;
  box.style.display = "block";
  box.innerHTML = `<b>Reglas de dosis calculadas con estas fechas:</b><br>
    • <b>2ª dosis:</b> se captura a partir del <b>${L(v.segundasDesde)}</b> (no hay 2ª dosis en el 1er mes).<br>
    • <b>1ª dosis:</b> se captura hasta el <b>${L(v.primerasHasta)}</b> (no hay 1ª dosis en el último mes).<br>
    Si amplías la clausura, la fecha límite de 1ª dosis se recorre sola.`;
}

function renderCampaignConfigScreen() {
  const startInput = document.getElementById("configFechaInicio");
  const endInput = document.getElementById("configFechaFin");
  const saveBtn = document.getElementById("btnSaveInfluenzaConfig");
  const cancelBtn = document.getElementById("btnCancelInfluenzaConfigEdit");

  if (!startInput || !endInput || !saveBtn) return;

  // Cargar valores iniciales en los inputs si no estamos editando
  if (!_editingCampaignId) {
    startInput.value = _campaignConfig.fecha_inicio || "";
    endInput.value = _campaignConfig.fecha_fin || "";
  }

  // Renderizar la tabla de campañas
  renderInfluenzaCampanasTable();

  // Ventanas de dosis derivadas de las fechas (se actualizan al teclearlas)
  [startInput, endInput].forEach(inp => {
    if (!inp.dataset.ventanas) {
      inp.dataset.ventanas = "1";
      inp.addEventListener("input", actualizarVentanasInfluenza);
      inp.addEventListener("change", actualizarVentanasInfluenza);
    }
  });
  actualizarVentanasInfluenza();

  // Enlazar botón cancelar
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      window.cancelEditInfluenzaCampaign();
    };
  }

  saveBtn.onclick = async () => {
    const startVal = startInput.value;
    const endVal = endInput.value;

    if (!startVal || !endVal) {
      showToast("Por favor selecciona ambas fechas de inicio y fin.", false, "bad");
      return;
    }

    if (new Date(startVal) >= new Date(endVal)) {
      showToast("La fecha de inicio debe ser anterior a la fecha de fin.", false, "bad");
      return;
    }

    const modeText = _editingCampaignId ? "Guardando cambios" : "Creando nueva campaña";
    const modeMsg = _editingCampaignId 
      ? "Actualizando fechas de la campaña seleccionada..."
      : "Creando y registrando nueva campaña de Influenza...";

    await AppService.runCapture({
      btnId: "btnSaveInfluenzaConfig",
      title: modeText,
      msg: modeMsg,
      successMsg: "Fechas de campaña guardadas correctamente",
      eventTitle: "Influenza",
      eventMsg: "Guardado de fechas oficiales de campaña",
      action: async () => {
        let isActivo = false;
        if (_editingCampaignId) {
          const original = _allCampaigns.find(x => x.id === _editingCampaignId);
          if (original && original.activo) {
            isActivo = true;
          }
        } else {
          const activeCamp = _allCampaigns.find(x => x.activo && x.nombre && x.nombre.startsWith("Campaña Influenza"));
          if (!activeCamp) {
            isActivo = true;
          }
        }

        const res = await AppService.call("saveinfluenza_config", {
          id: _editingCampaignId,
          fecha_inicio: startVal,
          fecha_fin: endVal,
          activo: isActivo
        });

        // Limpiar modo edición
        _editingCampaignId = null;
        if (cancelBtn) cancelBtn.classList.add("hidden");
        const formTitle = document.getElementById("influenzaConfigFormTitle");
        if (formTitle) formTitle.textContent = "Establecer Fechas de la Temporada";

        await loadCampaignConfig();
        await loadInfluenzaAdminData();
        await populateInfluenzaAdminFilters();
        
        renderActiveAdminSection();
        renderCampaignConfigScreen();
        
        return res;
      }
    });
  };
}
