/*
 * Agrega la matrícula (alumnos) de la SEP a assets/zonas/escuelas.json (el que genera denue_escuelas.js).
 *
 *   node scripts/sep_matricula.js <BASICA.csv> <MEDIA_SUPERIOR.csv> <CATALOGO_CT_17_32.csv> [ciclo]
 *
 * Archivos (datos abiertos del SIGED, https://siged.sep.gob.mx/SIGED/datos_abiertos.html):
 *   - Formato 911 «inicio de cursos», educación básica (CSV, latin1) y media superior (CSV, UTF-8)
 *   - Catálogo de Centros de Trabajo, parte 2 (estados 17 a 32; trae las coordenadas de cada CCT)
 *
 * Cada escuela del DENUE recibe la suma de los CCT (turnos) de la SEP que le corresponden:
 *   1) por clave de CCT escrita en el nombre del DENUE;
 *   2) por cercanía (≤ 250 m) con nombre parecido;
 *   3) por cercanía estricta (≤ 60 m), mismo nivel y mismo sostenimiento, si es la única opción.
 * Lo que no se puede unir con seguridad queda sin dato (nunca se inventa). d[i][10] = alumnos, d[i][11] = método.
 */
const fs = require('fs');
const path = require('path');

const [fEB, fEMS, fCAT, ciclo = '2025-2026'] = process.argv.slice(2);
if (!fEB || !fEMS || !fCAT) { console.error('Uso: node scripts/sep_matricula.js <BASICA.csv> <MEDIA_SUPERIOR.csv> <CATALOGO.csv> [ciclo]'); process.exit(1); }

function leerCsv(f, enc, filtro) {
  const t = fs.readFileSync(f).toString(enc);
  const filas = []; let fila = [], cur = '', q = false, cab = null;
  const cerrar = () => {
    fila.push(cur); cur = '';
    if (!cab) cab = fila.map((x) => x.replace(/^﻿/, ''));
    else if (fila.length > 1) { const o = {}; for (let i = 0; i < cab.length; i++) o[cab[i]] = fila[i]; if (!filtro || filtro(o)) filas.push(o); }
    fila = [];
  };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { fila.push(cur); cur = ''; }
    else if (c === '\n') { if (cur.endsWith('\r')) cur = cur.slice(0, -1); cerrar(); }
    else cur += c;
  }
  if (cur || fila.length) cerrar();
  return filas;
}

// ---- matrícula por CCT (suma de turnos)
const sep = new Map();
leerCsv(fEB, 'latin1', (r) => r.ENTIDAD === '22').forEach((r) => {
  const k = r.CLAVECCT, o = sep.get(k) || { cct: k, nom: r.N_CCT, nivel: r.NIVEL, pub: /BLICO/.test(r.CONTROL) ? 1 : 0, alumnos: 0, h: 0, m: 0 };
  o.alumnos += Number(r.INSC_T) || 0; o.h += Number(r.HOM_T) || 0; o.m += Number(r.MUJ_T) || 0;
  o.g = o.g || [0, 1, 2, 3, 4, 5].map(() => [0, 0]);   // por grado: [niños, niñas]
  for (let k = 1; k <= 6; k++) { o.g[k - 1][0] += Number(r['HOM_' + k]) || 0; o.g[k - 1][1] += Number(r['MUJ_' + k]) || 0; } sep.set(k, o);
});
leerCsv(fEMS, 'utf8', (r) => String(Number(r.ENTIDAD)) === '22').forEach((r) => {
  const k = String(r.ESCUELA).slice(0, 10), o = sep.get(k) || { cct: k, nom: r.NOMESCUELA, nivel: 'MEDIA SUPERIOR', pub: /BLICO/.test(r.CONTROL) ? 1 : 0, alumnos: 0, h: null, m: null };
  o.alumnos += Number(r.ALUMNOS) || 0; sep.set(k, o);
});
// ---- coordenadas del catálogo
let conCoord = 0;
leerCsv(fCAT, 'latin1', (r) => r.INMUEBLE_CV_ENT === '22' && sep.has(r.CV_CCT)).forEach((r) => {
  const o = sep.get(r.CV_CCT), la = Number(r.INMUEBLE_LATITUD), lo = Number(r.INMUEBLE_LONGITUD);
  if (isFinite(la) && isFinite(lo) && la > 19 && la < 22.6) { o.lat = la; o.lon = lo; conCoord++; }
});

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\b\d{2}[A-Z]{3}\d{4}[A-Z]\d?\b/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set('ESCUELA PRIMARIA PREESCOLAR SECUNDARIA JARDIN DE NINOS NINO GENERAL TECNICA TELESECUNDARIA COLEGIO INSTITUTO CENTRO EDUCATIVO DEL LA LAS LOS EL Y A EN TURNO MATUTINO VESPERTINO FEDERAL ESTATAL PARTICULAR URBANA RURAL BACHILLERATO CLAVE'.split(' '));
const tok = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w)));
const jac = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; a.forEach((x) => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); };
function distM(a, b, c, d) {
  const R = 6371008.8, r = Math.PI / 180, dLa = (c - a) * r, dLo = (d - b) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
const NIVELES = { 0: ['PREESCOLAR', 'INICIAL'], 1: ['PRIMARIA'], 2: ['SECUNDARIA'], 3: ['MEDIA SUPERIOR'] };
const reCct = /\b\d{2}[A-Z]{3}\d{4}[A-Z]\d?\b/;

const destino = path.join(__dirname, '..', 'assets', 'zonas', 'escuelas.json');
const J = JSON.parse(fs.readFileSync(destino, 'utf8'));
const ccts = [...sep.values()].map((o) => ({ ...o, t: tok(o.nom) }));

// candidato por cada (escuela del DENUE, CCT); cada CCT se queda con su mejor escuela
const mejorPorCct = new Map();   // cct -> { i, score, via }
J.d.forEach((x, i) => {
  if (x[2] === 6) return;                           // guarderías: no están en el 911
  const tx = tok(x[4]), mc = String(x[4]).toUpperCase().match(reCct), cl = mc ? mc[0].slice(0, 10) : null;   // el DENUE a veces agrega el dígito de turno (22DPR0872U2)
  const niv = NIVELES[x[2]];
  ccts.forEach((o) => {
    let score = 0, via = null;
    if (cl && cl === o.cct) { score = 10; via = 'clave'; }
    else if (o.lat != null) {
      const d = distM(x[0], x[1], o.lat, o.lon), ns = jac(tx, o.t);
      if (d <= 250 && ns >= 0.5 && o.pub === x[3]) { score = 1 + ns - d / 1000; via = 'nombre'; }
      else if (d <= 60 && o.pub === x[3] && niv && niv.includes(o.nivel)) { score = 0.3 - d / 1000; via = 'cercania'; }
    }
    if (via) { const m = mejorPorCct.get(o.cct); if (!m || score > m.score) mejorPorCct.set(o.cct, { i, score, via }); }
  });
});
// 'cercania' solo si esa escuela no tiene ya otra unión por clave/nombre y la unión es la única de su nivel
const porEscuela = new Map();
mejorPorCct.forEach((m, cct) => { const a = porEscuela.get(m.i) || []; a.push({ cct, via: m.via }); porEscuela.set(m.i, a); });
J.d.forEach((x) => { x.length = 10; });   // [10] alumnos, [11] método, [12] niños (hombres), [13] niñas (mujeres), [14] por grado [[niños,niñas],…]; media superior sin desglose
const cuenta = { clave: 0, nombre: 0, cercania: 0 };
porEscuela.forEach((lista, i) => {
  const fuertes = lista.filter((l) => l.via !== 'cercania'), usar = fuertes.length ? fuertes : (lista.length === 1 ? lista : []);
  if (!usar.length) return;
  J.d[i][10] = usar.reduce((s, l) => s + sep.get(l.cct).alumnos, 0);
  if (usar.every((l) => sep.get(l.cct).h != null)) { J.d[i][12] = usar.reduce((s, l) => s + sep.get(l.cct).h, 0); J.d[i][13] = usar.reduce((s, l) => s + sep.get(l.cct).m, 0); }
  if ([0, 1, 2].includes(J.d[i][2]) && usar.every((l) => sep.get(l.cct).g)) {   // por grado solo en preescolar (1.º-3.º), primaria (1.º-6.º) y secundaria (1.º-3.º)
    const n = [3, 6, 3][J.d[i][2]];
    J.d[i][14] = Array.from({ length: n }, (_, k) => [usar.reduce((t, l) => t + sep.get(l.cct).g[k][0], 0), usar.reduce((t, l) => t + sep.get(l.cct).g[k][1], 0)]);
    if (J.d[i][14].reduce((t, g) => t + g[0], 0) !== J.d[i][12] || J.d[i][14].reduce((t, g) => t + g[1], 0) !== J.d[i][13]) J.d[i].length = 14;   // si no cuadra con el total, sin desglose por grado
  }
  J.d[i][11] = usar.some((l) => l.via === 'clave') ? 'clave' : usar[0].via;
  cuenta[J.d[i][11]]++;
});
J.alumnos_ciclo = ciclo; J.alumnos_fuente = 'SEP, Formato 911 (inicio de cursos) y Catálogo de Centros de Trabajo';
fs.writeFileSync(destino, JSON.stringify(J));
const esc = J.d.filter((x) => x[2] !== 6), con = esc.filter((x) => x[10] != null);
console.log(`CCT de la SEP en Querétaro: ${sep.size} (con coordenadas: ${conCoord})`);
console.log(`Escuelas del DENUE: ${esc.length}; con alumnos: ${con.length} (${Math.round(100 * con.length / esc.length)} %)`, cuenta);
console.log('Alumnos asignados:', con.reduce((s, x) => s + x[10], 0));
