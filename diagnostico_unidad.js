/**
 * diagnostico_unidad.js — Diagnóstico explicativo de una unidad de salud (SIREVAQ).
 *
 * Qué hace: con lo que SIREVAQ ya tiene (capturas del SIS en registros_sis, poblaciones y RDA) ordena los problemas
 * de la unidad por dosis que faltan, explica de dónde vienen (tendencia, contra el año anterior, retención por
 * cohorte, calidad del dato, unidades parecidas) y deja elegir causa y compromiso del mes.
 *
 * NO modifica la fórmula del RDA: las coberturas se calculan igual (dosis / (población × 0.0833 × meses)) y la de
 * menores de 1 año suma BCG + Hep B + Hexa 3ª + Rota 2ª + Neumo 2ª entre 4 (criterio estatal).
 *
 * Datos: UNA consulta (rpc get_diagnostico_unidad, ~5 KB) y la tabla diagnostico_compromisos para guardar lo elegido.
 * Diseño: motor y textos son funciones puras (probadas en Node); la vista vive en Shadow DOM para que los resets
 * globales !important de style.css no deformen botones ni selectores.
 *   DiagnosticoUnidad.open({ clues })  -> ventana emergente
 */
(function (root) {
  'use strict';

  const F = 0.0833;
  const MESN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MES1 = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const KEYS = ['bcg', 'hepb', 'h1', 'h2', 'h3', 'href', 'r2', 'n1', 'n2', 'nref', 's1', 's2', 'dpt'];
  // [nombre, grupo de población]: m1 = menores de 1 año, a1 = 1 año, a4 = 4 años
  const VAC = {
    bcg: ['BCG', 'm1'], hepb: ['Hepatitis B', 'm1'], h1: ['Hexa 1ª', 'm1'], h2: ['Hexa 2ª', 'm1'], h3: ['Hexa 3ª', 'm1'],
    r2: ['Rotavirus 2ª', 'm1'], n1: ['Neumo 1ª', 'm1'], n2: ['Neumo 2ª', 'm1'],
    href: ['Hexa refuerzo', 'a1'], nref: ['Neumo refuerzo', 'a1'], s1: ['SRP 1ª', 'a1'], s2: ['SRP 2ª', 'a1'], dpt: ['DPT 4 años', 'a4']
  };
  const POBIDX = { m1: 0, a1: 1, a4: 2 };
  const GRUPOS = [
    { id: 'ref', nombre: 'Refuerzos de los 12 a 18 meses', vacs: ['href', 'nref', 's2'], peso: 1, que: 'Niños que ya iniciaron esquema y no volvieron a la cita de refuerzo.' },
    { id: 'cierre', nombre: 'Cierre del esquema en menores de 1 año', vacs: ['h3', 'r2', 'n2'], peso: 1, que: 'Tercera dosis de hexavalente y segunda de rotavirus y neumococo: aquí se pierde al niño en el primer año.' },
    { id: 'dpt', nombre: 'DPT de los 4 años', vacs: ['dpt'], peso: 1, que: 'Refuerzo preescolar: no depende del calendario del bebé, depende de ir a buscarlos.' },
    { id: 'nac', nombre: 'Aplicaciones al nacer', vacs: ['bcg', 'hepb'], peso: 0.25, que: 'BCG y Hepatitis B se aplican casi siempre en el hospital de nacimiento; la unidad ve sobre todo rezagados.' }
  ];
  const ACCION = {
    ref: ['No regresan a la cita', 'Se atienden en otra unidad', 'Biológico agotado ese día', 'Rechazo o duda'],
    cierre: ['No regresan a la cita', 'Captura en otro mes', 'Biológico agotado ese día', 'Cita mal programada'],
    dpt: ['Sin estrategia para esa edad', 'Niños en guardería o preescolar', 'Captura en otro mes', 'Rechazo o duda'],
    nac: ['Nacen en hospital', 'Falta de biológico al nacer', 'Captura en otro mes', 'Sin causa identificada']
  };
  const COMP = {
    ref: ['Búsqueda en cartilla de quienes no volvieron', 'Aviso a la madre a los 12 y 18 meses', 'Casa a casa en el sector con más inasistencia'],
    cierre: ['Programar la siguiente cita al aplicar la dosis', 'Revisión semanal de niños con 1ª y 2ª pendientes', 'Horario extendido un día a la semana'],
    dpt: ['Jornada en preescolares y guarderías', 'Acuerdo con directoras de preescolar', 'Revisión de cartilla al entrar a primaria'],
    nac: ['Acordar con el hospital el envío semanal de nacimientos', 'Seguimiento de rezagados en el primer mes']
  };

  /* ───────────────────────────── utilidades puras ───────────────────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = (a, f = 0, t = a.length) => (a || []).slice(Math.max(0, f), Math.max(0, t)).reduce((x, y) => x + (y || 0), 0);
  const fmt = (n) => Math.round(n).toLocaleString('es-MX');
  const pct = (x) => Math.round(x * 100);
  const med = (a) => { const s = a.filter((x) => x != null).slice().sort((x, y) => x - y), k = s.length; return k ? (k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2) : 0; };
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /** Arma la estructura de trabajo con lo que devuelve la RPC (los años llegan como llaves de texto). */
  function prepara(raw) {
    const y = Number(raw.anio), c = String(y), a = String(y - 1);
    const z = () => Object.fromEntries(KEYS.map((k) => [k, Array(12).fill(null)]));
    const fill = (o) => { const base = z(); KEYS.forEach((k) => { if (o && Array.isArray(o[k])) base[k] = o[k].slice(0, 12); }); return base; };
    const pobs = raw.pob || {};
    return {
      id: raw.clues, n: raw.nombre, mun: raw.municipio, y, M: Number(raw.mes) || 1,
      pob: { cur: pobs[c] || [0, 0, 0], ant: pobs[a] || [0, 0, 0] },
      s: { cur: fill((raw.s || {})[c]), ant: fill((raw.s || {})[a]) },
      pares: Array.isArray(raw.pares) ? raw.pares : [],
      jur: { bcg: (raw.jur && raw.jur.bcg) || Array(12).fill(0), unid: (raw.jur && raw.jur.unid) || Array(12).fill(0) }
    };
  }

  /** Motor: grupos ordenados por dosis que faltan, con tendencia, contra el año anterior, cierre proyectado y cohortes. */
  function analiza(D) {
    const M = D.M, Sc = D.s.cur, Sa = D.s.ant;
    const pob = (v, ant) => (ant ? D.pob.ant : D.pob.cur)[POBIDX[VAC[v][1]]] || 0;
    const esp = (v, m = M) => pob(v) * F * m;
    const apl = (v) => sum(Sc[v], 0, M);
    const cov = (v) => (esp(v) ? apl(v) / esp(v) : 0);
    const imputa = (s) => s.map((x, i) => (x != null ? x : Math.round(((s[i - 1] || 0) + (s[i + 1] || 0)) / 2)));
    const trend = (s) => { const u = sum(s, M - 3, M), p = sum(s, M - 6, M - 3); return { u, p, d: p ? u / p - 1 : null }; };
    const gs = (g, cur) => Array.from({ length: 12 }, (_, i) => {
      if (cur && i >= M) return null;
      let t = 0;
      for (const v of g.vacs) { const x = (cur ? Sc : Sa)[v][i]; if (x == null) return null; t += x; }
      return t;
    });
    // «L meses antes»: para el mes i se toma el mes i-L (del año anterior si cae antes de enero); el mes sin captura se estima con el vecino
    const lag = (key, L) => { const a = imputa(Sa[key]); let t = 0; for (let i = 0; i < M; i++) { const j = i - L; t += j < 0 ? (a[12 + j] || 0) : (Sc[key][j] || 0); } return t; };
    const G = GRUPOS.map((g) => {
      const aplicadas = sum(g.vacs.map(apl)), esperadas = sum(g.vacs.map((v) => esp(v)));
      const falta = Math.max(0, esperadas - aplicadas), s26 = gs(g, true), s25 = gs(g, false), tr = trend(s26.map((x) => x || 0));
      const idx = [...Array(M).keys()].filter((i) => s25[i] != null);
      const y26 = idx.reduce((s, i) => s + (s26[i] || 0), 0), y25 = idx.reduce((s, i) => s + s25[i], 0);
      const ceros = g.vacs.filter((v) => { let r = 0, m = 0; Sa[v].forEach((x) => { r = x === 0 ? r + 1 : 0; m = Math.max(m, r); }); return m >= 3; });
      const anual = sum(g.vacs.map((v) => pob(v))), proy = anual ? (aplicadas + (tr.u / 3) * (12 - M)) / anual : 0;
      const umbral = Math.max(6, 0.10 * Math.max(tr.p, tr.u));
      return { ...g, aplicadas, esperadas, falta, s26, s25, tr, umbral, yoy: y25 ? y26 / y25 - 1 : null, nmes: idx.length, ceros, proy, score: falta * g.peso };
    }).sort((a, b) => b.score - a.score);
    const h3lag = lag('h3', 12), s1lag = lag('s1', 6);
    const sinPob = !(D.pob.cur[0] > 0);
    return { D, pob, esp, apl, cov, G, Sa, Sc, h3lag, s1lag, sinPob };
  }

  const sev = (p) => (p < 0.05 ? 'var(--ok)' : p < 0.10 ? 'var(--mid)' : p < 0.20 ? 'var(--bad)' : 'var(--worst)');
  const col = (c) => (c >= 0.9 ? 'var(--ok)' : c >= 0.7 ? 'var(--mid)' : 'var(--bad)');
  const tone = (x, bad, mid) => (x < bad ? 'bad' : x < mid ? 'mid' : 'ok');

  /** Coberturas del RDA (misma fórmula que el panel) al corte, para el año actual o el anterior. */
  function coberturas(D, ant) {
    const S = ant ? D.s.ant : D.s.cur, P = ant ? D.pob.ant : D.pob.cur, M = D.M;
    const q = (k) => sum(S[k], 0, M), den = (i) => P[i] * F * M;
    return {
      m1: den(0) ? (q('bcg') + q('hepb') + q('h3') + q('r2') + q('n2')) / 4 / den(0) : 0,
      a1: den(1) ? (q('href') + q('nref') + q('s2')) / 3 / den(1) : 0,
      a4: den(2) ? q('dpt') / den(2) : 0
    };
  }

  /** ¿El año anterior sirve de referencia? No si le faltan meses de captura o si la BCG de toda la jurisdicción estuvo en cero. */
  function anteriorComparable(D) {
    const M = D.M, falta = D.s.ant.h1.slice(0, M).includes(null);
    return !falta && !jurBcgEnCero(D, 0, M);
  }
  function jurBcgEnCero(D, desde, hasta) {
    let r = 0, m = 0; for (let i = desde; i < hasta; i++) { r = D.jur.bcg[i] === 0 ? r + 1 : 0; m = Math.max(m, r); } return m >= 3;
  }

  /** Pares: mismo municipio, población entre 0.4 y 2.5 veces, sin denominadores atípicos (Hexa 1ª < 35% de la meta). */
  function paresDe(D, a) {
    const p0 = D.pob.cur[0], M = D.M;
    const raw = D.pares.filter((r) => r.c !== D.id && r.p >= p0 * 0.4 && r.p <= p0 * 2.5);
    const ok = raw.filter((r) => r.p > 0 && r.h1 / (r.p * F * M) >= 0.35), fuera = raw.filter((r) => !(r.p > 0 && r.h1 / (r.p * F * M) >= 0.35));
    const yo = { c: D.id, n: D.n, p: p0, h1: a.apl('h1'), h3: a.apl('h3') };
    const lista = [...ok, yo].map((r) => ({ ...r, v: r.h3 / (r.p * F * M), d: r.h1 ? 1 - r.h3 / r.h1 : 0 })).sort((x, y) => y.v - x.v);
    return { lista, fuera, mdn: med(lista.filter((r) => r.c !== D.id).map((r) => r.v)) };
  }

  /** Hallazgos sobre la calidad del dato (calendario de captura). */
  function hallazgos(a) {
    const D = a.D, M = D.M, Q = [], Sa = D.s.ant, yA = D.y - 1;
    const nUni = Math.max(0, ...D.jur.unid);
    for (let i = 0; i < 12; i++) if (Sa.h1[i] == null) {
      Q.push({ t: 'a', a: `${cap1(MESN[i])} ${yA} sin captura`, b: `No hay ningún renglón del SIS para la unidad en ese mes${D.jur.unid[i] < nUni ? ` (en toda la jurisdicción solo ${D.jur.unid[i]} de ${nUni} unidades capturaron)` : ''}. Las comparaciones con ${yA} excluyen ese mes.` });
    }
    const cambio = D.pob.ant[0] ? D.pob.cur[0] / D.pob.ant[0] - 1 : 0;
    if (Math.abs(cambio) >= 0.15) Q.push({ t: 'v', a: `La población asignada cambió ${cambio > 0 ? '+' : ''}${pct(cambio)}% entre ${yA} y ${D.y} (${D.pob.ant[0]} → ${D.pob.cur[0]} menores de 1 año)`, b: 'Es un cambio de denominador, no de desempeño: las coberturas no son comparables una a una entre los dos años. Conviene validar la proyección con la jurisdicción.' });
    KEYS.forEach((k) => {
      const s = Sa[k]; let run = 0, st = -1;
      for (let i = 0; i <= 12; i++) {
        if (i < 12 && s[i] === 0) { if (!run) st = i; run++; continue; }
        if (run >= 3) {
          const jur = jurBcgEnCero(D, st, st + run);
          if (k === 'bcg' && jur) {
            const sig = D.jur.bcg[st + run];
            Q.push({ t: 'r', a: `BCG: ${run} meses en cero (${MESN[st]}–${MESN[st + run - 1]} ${yA})`, b: `En esos meses <b>toda la jurisdicción</b> (${nUni} unidades) registró 0 BCG${sig ? ` y en ${MESN[st + run]} se acumularon ${fmt(sig)} dosis` : ''}: es un patrón de jurisdicción (abasto o captura), no de la unidad. Por eso no se compara BCG con ${yA}.` });
          } else Q.push({ t: 'r', a: `${VAC[k][0]}: ${run} meses en cero (${MESN[st]}–${MESN[st + run - 1]} ${yA})`, b: 'Revisa contra las existencias de ese periodo y con el municipio si no fue un problema de abasto o de captura.' });
        }
        run = 0;
      }
    });
    { const s = Sa.dpt, md = med(s); for (let i = 1; i < 12; i++) if (s[i - 1] != null && s[i] != null && s[i - 1] < md * 0.2 && s[i] > md * 2) Q.push({ t: 'a', a: `DPT 4 años: ${MESN[i - 1]} ${yA} con ${s[i - 1]} dosis y ${MESN[i]} con ${s[i]}`, b: `Juntos suman ${s[i - 1] + s[i]} (≈${Math.round((s[i - 1] + s[i]) / 2)} por mes): probablemente se capturó en el mes siguiente. Distorsiona tendencias mensuales, no el acumulado.` }); }
    { const s = Sa.n1, hx = Sa.h1; for (let i = 0; i < 12; i++) if (s[i] != null && hx[i] != null && s[i] < med(s) * 0.35 && hx[i] > med(hx) * 0.8) Q.push({ t: 'a', a: `Neumococo en ${MESN[i]} ${yA}: ${Sa.n1[i]}, ${Sa.n2[i]} y ${Sa.nref[i]} dosis`, b: `Mientras la hexavalente del mismo mes fue normal (${hx[i]}). Una caída de un solo biológico apunta a abasto o a captura en otro mes, no a falta de demanda.` }); }
    // meses del año actual sin captura (antes del corte)
    for (let i = 0; i < M; i++) if (D.s.cur.h1[i] == null) Q.push({ t: 'r', a: `${cap1(MESN[i])} ${D.y} sin captura`, b: 'La unidad no tiene renglones del SIS en ese mes, así que el acumulado y la cobertura al corte quedan subestimados.' });
    return Q;
  }

  /** Frase de lectura de la unidad (hero). */
  function fraseHero(a) {
    const D = a.D, cap = (a.cov('h1') + a.cov('n1') + a.cov('s1')) / 3, ret = a.apl('h1') ? a.apl('h3') / a.apl('h1') : 1, nombre = esc(D.n);
    if (cap < 0.8) return `${nombre} tiene un problema de <b>captación</b>: las primeras dosis solo llegan a <b>${pct(cap)}%</b> de la meta al corte. Antes de revisar el seguimiento, hay que traer a los niños.`;
    if (ret < 0.85) return `${nombre} <b>capta bien pero no completa</b>: las primeras dosis van en <b>${pct(cap)}%</b> de la meta al corte, pero de cada 100 niños que inician hexavalente solo <b>${pct(ret)}</b> llegan a la 3ª dosis.`;
    return `${nombre} <b>va en ruta</b>: primeras dosis en <b>${pct(cap)}%</b> de la meta al corte y ${ret >= 1 ? 'las terceras dosis alcanzan a las primeras' : `${pct(ret)} de cada 100 niños llegan a la 3ª dosis`}.`;
  }

  function lectura(a, g) {
    const m = g.tr.d != null && g.tr.d < -0.12 && Math.abs(g.tr.u - g.tr.p) >= g.umbral;
    if (g.id === 'ref') return `El problema no es captar niños, es que <b>no vuelven</b>: ${m ? 'además, el ritmo reciente baja.' : 'el ritmo reciente se mantiene, pero sin alcanzar la meta mensual.'}`;
    if (g.id === 'cierre') return `Se pierde al niño <b>entre la 1ª y la 3ª dosis</b>. ${m ? 'El ritmo de los últimos meses empeora.' : 'El ritmo reciente no mejora esa brecha por sí solo.'}`;
    if (g.id === 'dpt') return 'La meta depende de <b>ir a buscar a los niños de 4 años</b>; sin estrategia sostenida, cada mes varía con quien llega.';
    return 'Es normal una brecha aquí si los nacimientos son en hospital: <b>confirma el origen</b> antes de tratarla como falla de la unidad.';
  }

  /* ───────────────────────────── piezas de la vista ───────────────────────────── */
  function barVital(txt, cov, ghost, sub, anio) {
    const w = Math.min(cov, 1.2) / 1.2 * 100;
    return `<div><div class="vt-h"><b>${txt}</b><span>${pct(cov)}%<small>de la meta al corte</small></span></div>
     <div class="bar" role="img" aria-label="${txt}: ${pct(cov)}% de la meta al corte${ghost != null ? `; mismo corte de ${anio}: ${pct(ghost)}%` : ''}"><div class="fill" style="width:${w}%;background:${col(cov)}"></div><div class="tick" style="left:${100 / 1.2}%"></div>${ghost != null ? `<div class="ghost" style="left:${Math.min(ghost, 1.2) / 1.2 * 100}%"></div>` : ''}</div>
     <div class="vt-n"><span>${sub}</span><span>${ghost != null ? `│ gris: mismo corte ${anio} (${pct(ghost)}%)` : ''}</span></div></div>`;
  }

  function mini(a, g) {
    const M = a.D.M, w = 320, h = 104, pad = 18, bw = 15;
    const e = sum(g.vacs.map((v) => a.pob(v) * F));
    const mx = Math.max(...g.s26.filter((x) => x != null), ...g.s25.filter((x) => x != null), e) * 1.18 || 1;
    const y = (v) => h - pad - (v / mx) * (h - pad - 8), x = (i) => 6 + i * ((w - 12) / 12) + ((w - 12) / 12 - bw) / 2;
    let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Aplicaciones por mes de ${a.D.y} contra la meta mensual y ${a.D.y - 1}">`;
    g.s26.forEach((v, i) => { if (v == null) return; const c = v >= e * 0.95 ? 'var(--ok)' : v < e * 0.6 ? 'var(--bad)' : 'var(--mid)'; s += `<rect x="${x(i)}" y="${y(v)}" width="${bw}" height="${Math.max(2, h - pad - y(v))}" rx="4" fill="${c}"/>`; });
    let d = ''; g.s25.forEach((v, i) => { if (v == null) return; d += (d && g.s25[i - 1] != null ? 'L' : 'M') + (x(i) + bw / 2) + ',' + y(v); });
    s += `<path d="${d}" fill="none" stroke="var(--ink3)" stroke-width="1.7" stroke-dasharray="2 3"/>`;
    s += `<line x1="2" x2="${w - 2}" y1="${y(e)}" y2="${y(e)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${w - 4}" y="${y(e) - 5}" text-anchor="end" font-size="10.5" fill="var(--ink)">meta mensual ${fmt(e)}</text>`;
    MES1.forEach((m, i) => { s += `<text x="${x(i) + bw / 2}" y="${h - 4}" text-anchor="middle" font-size="9.5" fill="${i < M ? 'var(--ink2)' : 'var(--line)'}">${m}</text>`; });
    return s + '</svg>';
  }

  function tiles(a, g) {
    const T = [], M = a.D.M, anioA = a.D.y - 1;
    const tr = g.tr, mat = tr.d != null && Math.abs(tr.u - tr.p) >= g.umbral && Math.abs(tr.d) >= 0.12;
    T.push(`<div class="tile ${mat ? (tr.d < 0 ? 'bad' : 'ok') : ''}"><div class="l">Últimos 3 meses</div><div class="v">${mat ? (tr.d > 0 ? '+' : '') + pct(tr.d) + '%' : 'Estable'}</div><div class="s">${fmt(tr.u)} dosis contra ${fmt(tr.p)} antes</div></div>`);
    if (g.ceros.length) T.push(`<div class="tile"><div class="l">Contra ${anioA}</div><div class="v">—</div><div class="s">${g.ceros.map((v) => VAC[v][0]).join(' y ')} estuvo en cero varios meses de ${anioA}</div></div>`);
    else if (g.yoy != null) T.push(`<div class="tile ${g.yoy < -0.1 ? 'bad' : g.yoy > 0.1 ? 'ok' : ''}"><div class="l">Contra ${anioA}</div><div class="v">${g.yoy > 0 ? '+' : ''}${pct(g.yoy)}%</div><div class="s">${g.nmes} meses comparables</div></div>`);
    T.push(`<div class="tile ${tone(g.proy, 0.7, 0.9)}"><div class="l">Cierre proyectado</div><div class="v">${pct(g.proy)}%</div><div class="s">de la meta anual al ritmo actual</div></div>`);
    if (g.id === 'ref') { const r1 = a.h3lag ? a.apl('href') / a.h3lag : 0, r2 = a.s1lag ? a.apl('s2') / a.s1lag : 0; T.push(`<div class="tile ${tone(Math.min(r1, r2), 0.7, 0.85)}"><div class="l">Vuelven al refuerzo</div><div class="v">${pct(r1)}%</div><div class="s">hexavalente · y ${pct(r2)}% en SRP 2ª</div></div>`); }
    else if (g.id === 'cierre') { const r = a.apl('h1') ? a.apl('h3') / a.apl('h1') : 0; T.push(`<div class="tile ${tone(r, 0.8, 0.9)}"><div class="l">Llegan a la 3ª dosis</div><div class="v">${pct(r)}%</div><div class="s">de quienes iniciaron hexavalente</div></div>`); }
    else if (g.id === 'dpt') { const v = g.s26.slice(0, M).map((x) => x || 0), bajo = v.filter((x) => x < a.pob('dpt') * F * 0.95).length; T.push(`<div class="tile ${bajo >= Math.ceil(M * 0.7) ? 'bad' : 'mid'}"><div class="l">Meses bajo la meta</div><div class="v">${bajo} de ${M}</div><div class="s">mes a mes varía entre ${Math.min(...v)} y ${Math.max(...v)}</div></div>`); }
    else T.push(`<div class="tile mid"><div class="l">BCG · Hepatitis B</div><div class="v">${pct(a.cov('bcg'))}% · ${pct(a.cov('hepb'))}%</div><div class="s">confirmar con el hospital de referencia</div></div>`);
    return T.join('');
  }

  function rutaHtml(a) {
    const nodes = (ns) => `<div class="line">${ns.map((n, i) => {
      const pl = i > 0 && n.de ? 1 - n.n / n.de : 0, c = sev(Math.max(pl, 0));
      return `<div class="st" style="--seg:${i > 0 ? c : 'var(--line)'}">${i > 0 ? `<span class="pl" style="background:${c}">${pl >= 0 ? '−' : '+'}${Math.abs(pct(pl))}%</span>` : ''}<div class="d"></div><b>${fmt(n.n)}</b><span>${n.k}</span><em>${n.nota || ''}</em></div>`;
    }).join('')}</div>`;
    const r1 = [{ k: 'Hexa 1ª', n: a.apl('h1') }, { k: 'Hexa 2ª', n: a.apl('h2'), de: a.apl('h1'), nota: 'mismo periodo' }, { k: 'Hexa 3ª', n: a.apl('h3'), de: a.apl('h2'), nota: 'mismo periodo' }, { k: 'Refuerzo', n: a.apl('href'), de: a.h3lag, nota: 'vs 3ª de hace 12 m' }];
    const r2 = [{ k: 'SRP 1ª', n: a.apl('s1') }, { k: 'SRP 2ª', n: a.apl('s2'), de: a.s1lag, nota: 'vs 1ª de hace 6 m' }];
    return `<div class="metro">${nodes(r1)}${nodes(r2)}</div>`;
  }

  function calendarioHtml(a) {
    const D = a.D, M = D.M, meses = [];
    for (let i = 0; i < 12; i++) meses.push([D.y - 1, i, 'ant']);
    for (let i = 0; i < M; i++) meses.push([D.y, i, 'cur']);
    const nc = meses.length;
    let hm = `<div class="hm"><div class="hmg" style="grid-template-columns:104px repeat(${nc},minmax(17px,1fr));min-width:${Math.max(480, 104 + nc * 26)}px"><span></span><span class="yh" style="grid-column:span 12">${D.y - 1}</span><span class="yh" style="grid-column:span ${M}">${D.y}</span>${meses.map(([, i]) => `<span class="mh">${MES1[i]}</span>`).join('')}`;
    KEYS.forEach((k) => {
      const all = [...D.s.ant[k], ...D.s.cur[k].slice(0, M)], md = med(all), mx = Math.max(...all.filter((x) => x != null), 1);
      hm += `<span class="rl">${VAC[k][0]}</span>` + meses.map(([y, i, w]) => {
        const v = D.s[w][k][i]; let c;
        if (v == null) c = 'm'; else if (v === 0) c = 'z'; else if (md > 0 && v < md * 0.35) c = 'lo'; else if (md > 0 && v > md * 1.8) c = 'hi';
        else { const r = v / mx; c = r > 0.75 ? 'n4' : r > 0.5 ? 'n3' : r > 0.25 ? 'n2' : 'n1'; }
        return `<span class="c ${c}" title="${VAC[k][0]} · ${MESN[i]} ${y}: ${v == null ? 'sin captura' : v}"></span>`;
      }).join('');
    });
    return hm + `</div></div><div class="lg2"><span><i style="background:#39b5a3"></i>con captura (más oscuro = más dosis)</span><span><i style="background:transparent;border:2px solid var(--bad)"></i>cero</span><span><i style="background:var(--mid);opacity:.75"></i>muy por debajo de lo habitual</span><span><i style="background:var(--violet)"></i>muy por encima (recuperación)</span><span><i style="background:repeating-linear-gradient(135deg,var(--line) 0 3px,transparent 3px 6px)"></i>mes sin captura</span></div>`;
  }

  /** Contenido completo (sin los controles de unidad ni la barra de compromisos). */
  function contenidoHtml(a, saved) {
    const D = a.D, M = D.M, yA = D.y - 1, G = a.G;
    if (a.sinPob) return `<section class="card"><div class="pt">${esc(D.n)} no tiene población asignada en ${D.y}</div><p class="read">Sin población de menores de 1 año no se puede calcular la meta al corte ni ningún porcentaje. Si es una unidad con población, pídele a la jurisdicción que la capture en Parámetros.</p></section>`;
    const c26 = coberturas(D, false), c25 = coberturas(D, true), cmp = anteriorComparable(D);
    const p = G[0], q = G[1];
    let h = `<section class="hero"><div class="lectura"><div class="kick">Lectura de la unidad</div><h1>${fraseHero(a)} ${p.falta > 0 ? `Lo que más pesa: <b>${p.nombre.toLowerCase()}</b> (${fmt(p.falta)} dosis por debajo de lo esperado)${q.falta > p.falta * 0.5 ? `, y después <b>${q.nombre.toLowerCase()}</b> (${fmt(q.falta)})` : ''}.` : ''}</h1>
      <p>Tomado del SIS de ${MESN[M - 1]}. Misma fórmula del RDA: dosis aplicadas contra población × 0.0833 × meses. El diagnóstico ordena y explica; no la modifica.</p></div>
      <div class="vitals">${barVital('Menores de 1 año', c26.m1, cmp ? c25.m1 : null, 'BCG, Hep B, Hexa 3ª, Rota 2ª, Neumo 2ª', yA)}${barVital('Niños de 1 año', c26.a1, cmp ? c25.a1 : null, 'Hexa y Neumo refuerzo, SRP 2ª', yA)}${barVital('Niños de 4 años', c26.a4, cmp ? c25.a4 : null, 'DPT', yA)}</div></section>`;
    h += `<h2>Qué atender primero <small>ordenado por dosis que faltan, no por porcentaje</small></h2><div class="prio">`;
    G.slice(0, 3).forEach((g, i) => {
      const sv = (saved && saved[g.id]) || { causas: [], compromisos: [] };
      const chips = (tipo, lista, marcados) => `<div class="chips" data-k="${tipo}|${g.id}">${lista.map((c) => `<button class="chip${marcados.includes(c) ? ' on' : ''}" type="button" aria-pressed="${marcados.includes(c)}">${c}</button>`).join('')}</div>`;
      h += `<article class="card"><div class="ph"><div class="rank">${i + 1}</div><div><div class="pt">${g.nombre}</div><div class="ps">${g.que}</div></div><div class="miss"><strong>${fmt(g.falta)}</strong><small>dosis por debajo<br>de lo esperado</small></div></div>
       <div class="pb"><div><div class="tiles">${tiles(a, g)}</div><p class="read">${lectura(a, g)}</p>
         <div class="vrows">${g.vacs.map((v) => `<div class="vr"><span>${VAC[v][0]}</span><div class="t"><i style="width:${Math.min(a.cov(v), 1.2) / 1.2 * 100}%;background:${col(a.cov(v))}"></i><u style="left:${100 / 1.2}%"></u></div><b>${pct(a.cov(v))}%</b></div>`).join('')}</div></div>
        <div><div class="lbl">Por mes · ${D.y} contra la meta mensual y ${yA} (punteado)</div>${mini(a, g)}<div class="gap"></div>
         <div class="lbl">¿Cuál crees que es la causa?</div>${chips('c', ACCION[g.id], sv.causas)}<div class="gap"></div>
         <div class="lbl">Compromiso del mes</div>${chips('m', COMP[g.id], sv.compromisos)}</div></div></article>`;
    });
    h += '</div>';
    const rest = G.slice(3).filter((g) => g.falta > 0).map((g) => `${g.nombre.toLowerCase()} (${fmt(g.falta)} dosis)`);
    if (rest.length) h += `<div class="foot" style="margin-left:6px">También por debajo, sin ser prioridad este mes: ${rest.join(' · ')}.</div>`;

    const pr = paresDe(D, a), mx = Math.max(...pr.lista.map((r) => r.v), 1);
    const imput = D.s.ant.h3.slice(0, M).includes(null);
    h += `<h2>La ruta del niño y contra unidades parecidas <small>dónde se queda en el camino · cada tramo compara con los niños que ya podían estar ahí</small></h2><div class="two">
     <div class="card">${rutaHtml(a)}<div class="lg">Pérdida por tramo:<i style="background:var(--ok)"></i>menos de 5%<i style="background:var(--mid)"></i>5–10%<i style="background:var(--bad)"></i>10–20%<i style="background:var(--worst)"></i>20% o más. El refuerzo y la SRP 2ª se comparan con la cohorte que corresponde${imput ? ` (el mes sin captura de ${yA} se estimó con el promedio vecino)` : ''}.</div></div>
     <div class="card"><div class="lbl" style="margin-bottom:10px">Hexa 3ª frente a la meta al corte · ${esc(cap1(String(D.mun || '').toLowerCase()))}</div>
      ${pr.lista.length > 1 ? `<div class="rk">${pr.lista.map((r, i) => `<div class="rr ${r.c === D.id ? 'me' : ''}"><span>${i + 1}</span><div style="min-width:0"><div class="nm">${esc(r.n)}</div><div class="t"><i style="width:${Math.min(r.v / mx, 1) * 100}%"></i><u style="left:${Math.min(pr.mdn / mx, 1) * 100}%"></u></div></div><span class="n">${pct(r.v)}% · ${r.d > 0 ? 'pierde ' + pct(r.d) + '%' : '3ª ≥ 1ª'}</span></div>`).join('')}</div>
      <div class="foot">La línea marca la mediana (${pct(pr.mdn)}%). “Pierde” es la caída de la 1ª a la 3ª dosis en el mismo periodo; “3ª ≥ 1ª” suele indicar niños atendidos de otra unidad o captura en otro paso.${pr.fuera.length ? ` Fuera del comparativo por denominador atípico: ${pr.fuera.map((r) => esc(r.n)).join(', ')}.` : ''}</div>` : '<div class="foot">No hay unidades de tamaño parecido en el mismo municipio para comparar.</div>'}</div></div>`;

    const Q = hallazgos(a);
    h += `<h2>Qué tan confiable es el dato <small>revisa esto antes de decidir</small></h2><div class="card">${calendarioHtml(a)}<div class="q">${Q.map((x) => `<div class="qi"><div class="ic ${x.t}" aria-hidden="true">${x.t === 'r' ? '!' : x.t === 'a' ? '?' : x.t === 'v' ? '≠' : 'i'}</div><div><b>${x.a}</b><small>${x.b}</small></div></div>`).join('') || '<small>Sin alertas de captura.</small>'}</div></div>`;

    const gb = [], cap = (a.cov('h1') + a.cov('n1') + a.cov('s1')) / 3;
    if (cap >= 0.9) gb.push(`Captación de primeras dosis: Hexa 1ª <b>${pct(a.cov('h1'))}%</b>, Neumo 1ª <b>${pct(a.cov('n1'))}%</b> y SRP 1ª <b>${pct(a.cov('s1'))}%</b> de la meta al corte.`);
    if (M >= 2 && a.Sc.h2.slice(0, M).every((x) => x > 0) && a.Sc.h3.slice(0, M).every((x) => x > 0)) gb.push(`Hexa 2ª y 3ª se aplicaron todos los meses de ${D.y}, sin huecos de captura.`);
    const best = Object.keys(VAC).map((k) => [k, a.cov(k)]).filter(([k, c]) => c >= 0.95 && !['bcg', 'hepb'].includes(k) && !(cap >= 0.9 && ['h1', 'n1', 's1'].includes(k)));
    if (best.length) gb.push(`Ya en meta al corte: ${best.map(([k, c]) => `${VAC[k][0]} (${pct(c)}%)`).join(', ')}.`);
    if (gb.length) h += `<h2>Lo que va bien</h2><div class="card"><ul class="good">${gb.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
    return h;
  }


  /* ───────────────────────────── plan de trabajo ─────────────────────────────
   * Estructura tomada del Manual de Vacunación 2021: metas (cuadro 18.1: ≥90% esquema completo, ≥95% SRP), estrategias
   * intramuros y extramuros (cap. 8), censo nominal, monitoreo casa a casa, evaluación mensual de coberturas y deserción
   * (caps. 16-18) y cronograma de actividades (cap. 15). */
  const METAS = [
    ['h3', 0.90], ['r2', 0.90], ['n2', 0.90], ['href', 0.90], ['nref', 0.90], ['s1', 0.95], ['s2', 0.95], ['dpt', 0.90]
  ];
  const TODOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const RIESGO = { a: ['Riesgo alto', '#d9463e'], m: ['Riesgo medio', '#e0a526'], b: ['Riesgo bajo', '#0f9d8a'] };
  const SIN_VALORAR = ['Sin valorar', '#94a3b8'];
  const ACTIVIDADES = [
    ['censo', 'Planeación', 'Actualizar el censo nominal y cotejarlo con la población asignada', [1, 4, 7, 10]],
    ['croquis', 'Planeación', 'Actualizar el croquis del área de influencia (manzanas, escuelas, puntos de reunión)', [1]],
    ['aliados', 'Planeación', 'Acordar apoyos con escuelas, autoridades y líderes de la comunidad', [1, 7]],
    ['fijo', 'Intramuros', 'Puesto fijo diario: revisar la cartilla de toda persona que acude', TODOS],
    ['incompletos', 'Intramuros', 'Listar cada semana los esquemas incompletos y citar a quien no volvió', TODOS],
    ['semifijo', 'Extramuros', 'Puesto semifijo en preescolares, guarderías y lugares de concentración', [2, 5, 9]],
    ['casa', 'Extramuros', 'Monitoreo casa a casa en niñas y niños de 0 a 4 años', [3, 6, 9, 11]],
    ['intensivas', 'Extramuros', 'Fases intensivas y Jornadas Nacionales (ajustar al calendario oficial)', [2, 5, 10]],
    ['invernal', 'Extramuros', 'Temporada invernal: influenza y COVID-19', [1, 2, 3, 10, 11, 12]],
    ['frio', 'Red de frío', 'Mantenimiento preventivo semanal del refrigerador, con bitácora', TODOS],
    ['capacita', 'Capacitación', 'Capacitar o actualizar al personal que vacuna', [3, 9]],
    ['epv', 'Evaluación', 'Informe semanal de enfermedades prevenibles por vacunación', TODOS],
    ['evalua', 'Evaluación', 'Evaluar coberturas y deserción con el equipo y ajustar el plan', TODOS]
  ];

  /** Año que se planea: de octubre en adelante, el siguiente. */
  const anioPlan = (D) => (D.M >= 10 ? D.y + 1 : D.y);

  /** Dosis por mes que pide cada meta, contra lo que la unidad aplicó en promedio los últimos 3 meses. */
  function metasPlan(a) {
    const M = a.D.M, n = Math.min(3, M);
    return METAS.map(([k, meta]) => {
      const porMes = Math.ceil(a.pob(k) * F * meta - 1e-9), ritmo = Math.round(sum(a.Sc[k], M - n, M) / n);
      return { k, nombre: VAC[k][0], meta, hoy: a.cov(k), porMes, ritmo, faltan: Math.max(0, porMes - ritmo) };
    });
  }

  /** Cronograma guardado, o el sugerido; los compromisos elegidos en el diagnóstico entran como actividades. */
  function armaPlan(guardado, eleg) {
    const limpio = (x) => ({
      id: String(x.id), e: String(x.e || 'Propia'), t: String(x.t || ''), r: String(x.r || ''),
      m: Object.fromEntries(Object.entries(x.m || {}).filter(([k, v]) => TODOS.includes(Number(k)) && (v === 'p' || v === 'h')))
    });
    const acts = guardado && Array.isArray(guardado.acts) && guardado.acts.length
      ? guardado.acts.map(limpio)
      : ACTIVIDADES.map(([id, e, t, meses]) => ({ id, e, t, r: '', m: Object.fromEntries(meses.map((x) => [x, 'p'])) }));
    const ya = new Set(acts.map((x) => x.t));
    Object.entries(eleg || {}).forEach(([k, lista]) => {
      if (k[0] !== 'm') return;
      (lista || []).forEach((t) => {
        if (ya.has(t)) return;
        ya.add(t);
        acts.push({ id: 'c:' + t, e: 'Compromiso', t, r: '', m: Object.fromEntries(TODOS.map((x) => [x, 'p'])) });
      });
    });
    const campos = {}, riesgo = {};
    Object.entries((guardado && guardado.campos) || {}).forEach(([k, v]) => { if (v != null && v !== '') campos[k] = String(v); });
    Object.entries((guardado && guardado.riesgo) || {}).forEach(([k, v]) => { if (RIESGO[v]) riesgo[k] = v; });
    return { acts, recursos: String((guardado && guardado.recursos) || ''), campos, riesgo };
  }

  function avancePlan(plan) {
    let p = 0, h = 0;
    plan.acts.forEach((x) => Object.values(x.m).forEach((v) => { p++; if (v === 'h') h++; }));
    return { total: p, hechas: h, pct: p ? Math.round(h / p * 100) : 0 };
  }

  const ESTADO = { p: 'programada', h: 'cumplida' };
  function ganttHtml(plan, anio, hoy, editable, soloAvance) {
    const mesHoy = hoy.getFullYear() === anio ? hoy.getMonth() + 1 : 0;
    let h = `<div class="gt"><div class="gtg" role="table" aria-label="Cronograma de actividades ${anio}"><div class="gtr gth" role="row"><span role="columnheader">Actividad</span><span role="columnheader">Responsable</span>${MES1.map((m, i) => `<span role="columnheader" class="gtm${i + 1 === mesHoy ? ' hoy' : ''}" title="${cap1(MESN[i])}">${m}</span>`).join('')}</div>`;
    plan.acts.forEach((x, i) => {
      h += `<div class="gtr" role="row" data-i="${i}"><span class="gtt" role="rowheader"><em>${esc(x.e)}</em>${esc(x.t)}${editable ? `<button type="button" class="gtx pdi pdi--pel pdi--s" data-quitar="${i}" data-pd-tip="Quitar" aria-label="Quitar: ${esc(x.t)}"><span class="material-symbols-rounded" aria-hidden="true">delete</span></button>` : ''}</span><span role="cell"><input class="gtin" data-resp="${i}" value="${esc(x.r)}" placeholder="${editable ? '¿Quién?' : '—'}" aria-label="Responsable de: ${esc(x.t)}" maxlength="80"${editable ? '' : ' disabled'}></span>`;
      TODOS.forEach((mes) => {
        const v = x.m[mes] || '', une = v && x.m[mes - 1] ? ' izq' : '', une2 = v && x.m[mes + 1] ? ' der' : '';
        h += `<span role="cell" class="gtc${mes === mesHoy ? ' hoy' : ''}"><button type="button" class="gtb ${v}${une}${une2}" data-mes="${mes}" data-fila="${i}" aria-label="${esc(x.t)}, ${MESN[mes - 1]}: ${ESTADO[v] || 'sin programar'}"${editable || (soloAvance && v) ? '' : ' disabled'}>${v === 'h' ? '✓' : ''}</button></span>`;
      });
      h += '</div>';
    });
    return h + '</div></div>';
  }

  /* ── piezas del plan de trabajo del PVU ── */
  const EPV = [
    ['sarampion', 'Sarampión'], ['rubeola', 'Rubéola'], ['tosferina', 'Tos ferina'], ['parotiditis', 'Parotiditis'],
    ['varicela', 'Varicela'], ['rotavirus', 'Diarrea por rotavirus'], ['neumococo', 'Enfermedad invasiva por neumococo'],
    ['tetanos', 'Tétanos'], ['difteria', 'Difteria'], ['pfa', 'Parálisis flácida aguda'], ['hepb', 'Hepatitis B'], ['tb', 'Tuberculosis meníngea']
  ];
  const TACTICAS = [
    ['t_intra', 'Intramuros (dentro de la unidad)', 'Días y horario de vacunación, quién revisa cartillas en consulta y cómo se cita a quien falta.'],
    ['t_edu', 'Instituciones educativas', 'Qué preescolares y escuelas se visitan, en qué meses y con quién se acuerda la visita.'],
    ['t_noedu', 'Lugares con población concentrada', 'Guarderías, centros de trabajo, casas de día, albergues: cuáles y cada cuánto.'],
    ['t_circ', 'Lugares de alta circulación', 'Mercados, tianguis, plazas, iglesias, ferias: dónde se pone el puesto semifijo y qué días.'],
    ['t_casa', 'Casa a casa', 'Qué colonias se barren primero (empezar por las de riesgo alto) y cuántas rondas se harán en el año.']
  ];
  const INDICADORES = ['bcg', 'hepb', 'h1', 'h3', 'r2', 'n2', 'href', 'nref', 's1', 's2', 'dpt'];
  const ORAL = ['r2'];
  const metaDe = (k) => (k === 's1' || k === 's2' ? 0.95 : 0.90);

  /** Dosis y cobertura por vacuna: el año anterior completo y el actual al corte (misma fórmula del RDA). */
  function indicadoresPlan(a) {
    const D = a.D, M = D.M;
    return INDICADORES.map((k) => {
      const i = POBIDX[VAC[k][1]], dA = sum(D.s.ant[k]), dC = sum(D.s.cur[k], 0, M);
      // hasta 2025 la SRP 2ª se aplicaba a los 6 años: contra la población de 1 año no dice nada
      const comparable = !(k === 's2' && D.y - 1 <= 2025);
      return {
        k, nombre: VAC[k][0], dA, dC,
        cA: comparable && D.pob.ant[i] ? dA / (D.pob.ant[i] * F * 12) : null,
        cC: D.pob.cur[i] ? dC / (D.pob.cur[i] * F * M) : null
      };
    });
  }

  /** Lo que la unidad tiene en el Diagnóstico de red de frío. */
  function resumenFrio(filas) {
    if (!Array.isArray(filas)) return null;
    const r = { refri: 0, refriMal: 0, litros: 0, cong: 0, termos: 0, termosMal: 0, vehiculos: 0, total: filas.length };
    const n = (x) => Number(x) || 0;
    filas.forEach((f) => {
      const t = String(f.tipo || '').toUpperCase(), d = f.datos || {};
      if (t === 'REFRIGERADOR') { r.refri++; if (String(d.funciona || '').toUpperCase() === 'NO') r.refriMal++; else r.litros += n(d.vol_l); }
      else if (t === 'CONGELADOR') r.cong++;
      else if (t === 'TERMOS') { r.termos += n(d.t9) + n(d.t45) + n(d.t90); r.termosMal += n(d.t9_mal) + n(d.t45_mal) + n(d.t90_mal); }
      else if (t.startsWith('VEHICUL') || t.startsWith('VEHÍCUL')) r.vehiculos++;
    });
    return r;
  }

  const norma = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function dentro(lat, lon, ring) {
    let si = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [yi, xi] = ring[i], [yj, xj] = ring[j];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) si = !si;
    }
    return si;
  }

  /** Colonias y localidades de la unidad según la microrregionalización, con su contorno o punto ([lat, lon]). */
  function areasDe(ero) {
    if (!ero) return [];
    const out = [], ya = new Set();
    const mete = (nombre, rings, pt) => { const k = norma(nombre); if (!k || ya.has(k)) return; ya.add(k); out.push({ nombre, rings, pt }); };
    (ero.colonias || []).forEach((c) => mete(c.n, (c.d && c.d.r) || (c.o ? [c.o] : null), c.pt || null));
    (ero.filas || []).forEach((f) => {
      if (f.n === 'Santiago de Querétaro') return; // la ciudad entera: la unidad se reparte por colonias
      const g = f.g, volt = (r) => r.map(([x, y]) => [y, x]);
      mete(f.n, g && g.type === 'Polygon' ? g.coordinates.slice(0, 1).map(volt) : g && g.type === 'MultiPolygon' ? g.coordinates.map((q) => volt(q[0])) : null, g && g.type === 'Point' ? [g.coordinates[1], g.coordinates[0]] : null);
    });
    return out;
  }

  /** Escuelas del DENUE que caen dentro de los contornos de la unidad. */
  function escuelasDe(areas, escuelas) {
    if (!escuelas || !Array.isArray(escuelas.d)) return [];
    const rings = areas.flatMap((x) => x.rings || []);
    return escuelas.d.filter((e) => rings.some((r) => dentro(e[0], e[1], r)))
      .map((e) => ({ nombre: e[4], tipo: (escuelas.tipos || [])[e[2]] || 'Escuela', colonia: e[5], alumnos: Number(e[10]) || 0 }))
      .sort((x, y) => y.alumnos - x.alumnos);
  }

  function mapaHtml(areas, riesgo, editable) {
    const pts = areas.flatMap((x) => [...(x.rings || []).flat(), ...(x.pt ? [x.pt] : [])]);
    if (!pts.length) return '<p class="read" style="margin:0">Esta unidad todavía no tiene colonias con ubicación en el panel Zonas, así que no hay mapa que dibujar.</p>';
    let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    const kx = Math.cos(pts[0][0] * Math.PI / 180);
    // encuadre por el grueso de las colonias: una localidad lejana se pinta en la orilla en vez de encoger todo el mapa
    const mLa = med(pts.map((q) => q[0])), mLo = med(pts.map((q) => q[1])), dist = ([la, lo]) => Math.hypot(la - mLa, (lo - mLo) * kx);
    const radio = Math.max(med(pts.map(dist)) * 3, 0.004);
    pts.filter((q) => dist(q) <= radio).forEach(([la, lo]) => { y0 = Math.min(y0, la); y1 = Math.max(y1, la); x0 = Math.min(x0, lo * kx); x1 = Math.max(x1, lo * kx); });
    const W = 620, pad = 22, esc0 = (W - 2 * pad) / Math.max(x1 - x0, 1e-4);
    const sc = Math.min(esc0, (520 - 2 * pad) / Math.max(y1 - y0, 1e-4));
    const H = Math.max(240, Math.round((y1 - y0) * sc + 2 * pad)), ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const orilla = (v, max) => Math.min(max - 11, Math.max(11, v)).toFixed(1);
    const P = ([la, lo]) => [orilla((lo * kx - x0) * sc + ox, W), orilla((y1 - la) * sc + oy, H)];
    let s = `<svg class="mapa" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de riesgo de las colonias y localidades de la unidad">`;
    let etiquetas = '';
    areas.forEach((x, i) => {
      const c = (RIESGO[riesgo[x.nombre]] || SIN_VALORAR)[1];
      let centro = null;
      if (x.rings && x.rings.length) {
        x.rings.forEach((r) => { s += `<polygon points="${r.map((q) => P(q).join(',')).join(' ')}" fill="${c}" fill-opacity=".38" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"${editable ? ` data-riesgo="${esc(x.nombre)}"` : ''}><title>${esc(x.nombre)}</title></polygon>`; });
        const r = x.rings.reduce((b, q) => (q.length > b.length ? q : b), x.rings[0]);
        centro = P([sum(r.map((q) => q[0])) / r.length, sum(r.map((q) => q[1])) / r.length]);
      } else if (x.pt) centro = P(x.pt);
      if (centro) etiquetas += `<g${editable ? ` data-riesgo="${esc(x.nombre)}"` : ''}><title>${esc(x.nombre)}</title><circle cx="${centro[0]}" cy="${centro[1]}" r="9" fill="${c}" stroke="#fff" stroke-width="1.5"/><text x="${centro[0]}" y="${Number(centro[1]) + 3.2}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${i + 1}</text></g>`;
    });
    return s + etiquetas + '</svg>';
  }

  function planHtml(a, plan, editable, hoy, extra, soloAvance) {
    const D = a.D, anio = anioPlan(D), c = coberturas(D, false), ms = metasPlan(a), av = avancePlan(plan);
    if (a.sinPob) return `<section class="card"><div class="pt">${esc(D.n)} no tiene población asignada en ${D.y}</div><p class="read">Sin población no se pueden calcular metas para el plan de trabajo.</p></section>`;
    const X = extra || {}, C = plan.campos || {}, R = plan.riesgo || {}, yA = D.y - 1, dis = editable ? '' : ' disabled';
    const area = (k, etiqueta, ph, filas = 3) => `<label class="cp"><span>${etiqueta}</span><textarea data-campo="${k}" rows="${filas}" maxlength="3000" placeholder="${esc(editable ? ph : 'Sin capturar')}"${dis}>${esc(C[k] || '')}</textarea></label>`;
    const num = (k, etiqueta) => `<label class="cp"><span>${etiqueta}</span><input data-campo="${k}" inputmode="numeric" maxlength="5" placeholder="${editable ? '0' : '—'}" value="${esc(C[k] || '')}"${dis}></label>`;
    const txt = (k, etiqueta) => `<label class="cp"><span>${etiqueta}</span><input data-campo="${k}" maxlength="120" placeholder="${editable ? 'Nombre y cargo' : '—'}" value="${esc(C[k] || '')}"${dis}></label>`;
    const paso = (n, t, sub) => `<h2 id="paso${n}"><i>${n}</i>${t} <small>${sub}</small></h2>`;
    const des = (de, a2) => (a.apl(de) ? Math.max(0, 1 - a.apl(a2) / a.apl(de)) : null);
    const dH = des('h1', 'h3');
    const corte = D.M < 12 ? `${D.y}, enero a ${MESN[D.M - 1]}` : String(D.y);

    let h = `<section class="hero"><div class="lectura"><div class="kick">PVU · Plan de trabajo ${anio} · ${esc(D.n)} · ${esc(D.id)}</div><h1>${fraseHero(a)}</h1>
      <p>Punto de partida: SIS de enero a ${MESN[D.M - 1]} de ${D.y}. Coberturas al corte: ${pct(c.m1)}% en menores de 1 año, ${pct(c.a1)}% en 1 año y ${pct(c.a4)}% en 4 años${dH != null ? `. Deserción de hexavalente 1ª a 3ª: ${pct(dH)}%` : ''}.</p></div>
      <div class="vitals"><div class="lbl">Prioridades</div>${a.G.filter((g) => g.falta > 0).slice(0, 3).map((g, i) => `<div class="pri"><b>${i + 1}</b><span>${g.nombre}<small>${fmt(g.falta)} dosis por debajo de lo esperado</small></span></div>`).join('') || '<p class="read">Sin grupos por debajo de lo esperado.</p>'}</div></section>`;
    const PASOS = ['Situación', 'Mapa epidemiológico', 'Metas', 'Estrategias', 'Recursos', 'Cronograma', 'Evaluación'];
    h += `<nav class="pasos" aria-label="Pasos del plan de trabajo">${PASOS.map((t, i) => `<button type="button" data-pd="fuera" data-paso="${i + 1}"><b>${i + 1}</b>${t}</button>`).join('')}</nav>`;

    // 1. Situación
    const P0 = [['Menores de 1 año', 0], ['1 año', 1], ['4 años', 2]];
    h += paso(1, 'Análisis de situación', 'con qué población se cuenta y cómo le fue a la unidad');
    h += `<div class="stack"><div class="card"><div class="lbl">Población asignada</div><div class="tw"><table class="mt corta"><thead><tr><th scope="col">Grupo</th><th scope="col">${yA}</th><th scope="col">${D.y}</th><th scope="col">Cambio</th></tr></thead><tbody>${P0.map(([t, i]) => { const x = D.pob.ant[i], y = D.pob.cur[i], d = x ? Math.round((y / x - 1) * 100) : null; return `<tr><th scope="row">${t}</th><td>${x ? fmt(x) : '—'}</td><td><b>${fmt(y)}</b></td><td>${d == null ? '—' : `${d > 0 ? '+' : ''}${d}%`}</td></tr>`; }).join('')}</tbody></table></div>
      ${anio !== D.y ? `<div class="foot">La población de ${anio} todavía no está cargada en SIREVAQ. El plan se calcula con la de ${D.y} y se ajusta solo cuando llegue.</div>` : ''}</div>
      <div class="card"><div class="lbl">Indicadores de vacunación</div><div class="tw"><table class="mt"><thead><tr><th scope="col">Vacuna</th><th scope="col">Dosis ${yA}</th><th scope="col">Cobertura ${yA}</th><th scope="col">Dosis ${corte}</th><th scope="col">Cobertura al corte</th></tr></thead><tbody>${indicadoresPlan(a).map((r) => `<tr><th scope="row">${r.nombre}</th><td>${fmt(r.dA)}</td><td>${r.cA == null ? '—' : pct(r.cA) + '%'}</td><td>${fmt(r.dC)}</td><td>${r.cC == null ? '—' : `<span class="cob" style="color:${col(r.cC)}">${pct(r.cC)}%</span>`}</td></tr>`).join('')}</tbody></table></div>
      <div class="foot">Del SIS de la unidad, con la fórmula del RDA.${D.s.ant.h1.includes(null) ? ` A ${yA} le faltan meses de captura, así que su cobertura sale más baja de lo real.` : ''}${yA <= 2025 ? ` La SRP 2ª de ${yA} no se compara: se aplicaba a los 6 años.` : ''}</div>
      <div class="tiles tres">${[['Hexavalente 1ª → 3ª', dH], ['Rotavirus 2ª vs Hexa 1ª', des('h1', 'r2')], ['Neumococo 1ª → 2ª', des('n1', 'n2')]].map(([t, v]) => `<div class="tile ${v == null ? '' : tone(1 - v, 0.9, 0.95)}"><div class="l">Deserción · ${t}</div><div class="v">${v == null ? '—' : pct(v) + '%'}</div></div>`).join('')}</div></div>`;
    const fr = resumenFrio(X.frio);
    h += `<div class="card"><div class="lbl">Capacidad instalada</div>${fr && fr.total ? `<div class="tiles cuatro">
        <div class="tile"><div class="l">Refrigeradores</div><div class="v">${fr.refri}</div><div class="s">${fr.refriMal ? `${fr.refriMal} sin funcionar` : `${fmt(fr.litros)} litros`}</div></div>
        <div class="tile"><div class="l">Congeladores</div><div class="v">${fr.cong}</div><div class="s">registrados</div></div>
        <div class="tile ${fr.termosMal ? 'mid' : ''}"><div class="l">Termos</div><div class="v">${fr.termos}</div><div class="s">${fr.termosMal ? `${fr.termosMal} en mal estado` : 'registrados'}</div></div>
        <div class="tile"><div class="l">Vehículos</div><div class="v">${fr.vehiculos}</div><div class="s">registrados</div></div></div><div class="foot">Del Diagnóstico de red de frío de la unidad.</div>` : `<p class="read" style="margin:0">${X.frio === undefined ? 'Consultando la red de frío…' : 'La unidad no tiene equipos registrados en el Diagnóstico de red de frío.'}</p>`}
      <div class="campos cuatro">${num('rh_vac', 'Personal que vacuna')}${num('rh_reg', 'Personal que registra')}${num('rh_prom', 'Promotores')}${num('rh_brig', 'Brigadas de campo')}</div></div></div>`;

    // 2. Mapa epidemiológico
    const areas = areasDe(X.ero);
    const cuenta = { a: 0, m: 0, b: 0 }; areas.forEach((x) => { if (R[x.nombre]) cuenta[R[x.nombre]]++; });
    h += paso(2, 'Mapa epidemiológico', editable ? 'marca el riesgo que determinó Epidemiología: toca la colonia o el mapa' : 'riesgo determinado por Epidemiología');
    h += `<div class="stack"><div class="card">${X.ero === undefined ? '<p class="read" style="margin:0">Cargando las colonias de la unidad…</p>' : `<div class="mapabox"><div>${mapaHtml(areas, R, editable)}</div>
      <div><div class="lbl">${areas.length} colonias y localidades</div><div class="areas">${areas.map((x, i) => { const rr = RIESGO[R[x.nombre]] || SIN_VALORAR; return `<button type="button" class="ar" data-pd="fuera" data-riesgo="${esc(x.nombre)}"${dis}><i style="background:${rr[1]}">${i + 1}</i><span>${esc(x.nombre)}<small>${rr[0]}</small></span></button>`; }).join('') || '<p class="read" style="margin:0">Sin colonias asignadas en la microrregionalización.</p>'}</div></div></div>
      <div class="lg2"><span><i style="background:${RIESGO.a[1]}"></i>alto: ${cuenta.a}</span><span><i style="background:${RIESGO.m[1]}"></i>medio: ${cuenta.m}</span><span><i style="background:${RIESGO.b[1]}"></i>bajo: ${cuenta.b}</span><span><i style="background:${SIN_VALORAR[1]}"></i>sin valorar: ${areas.length - cuenta.a - cuenta.m - cuenta.b}</span></div>
      <div class="foot">El nivel de riesgo lo determina Epidemiología conforme al mapa epidemiológico. Si todavía no lo tienes, solicítalo. Los contornos vienen del panel Zonas y varios son aproximados.</div>
      <label class="cp" style="margin-top:14px"><span>Mapa epidemiológico de referencia</span><input data-campo="epi_fuente" maxlength="160" placeholder="${editable ? 'Fecha o semana epidemiológica, y quién lo proporcionó' : '—'}" value="${esc(C.epi_fuente || '')}"${dis}></label>`}</div>
      <div class="card"><div class="lbl">Casos de enfermedades prevenibles por vacunación en ${D.y}</div><div class="tw"><table class="mt epv"><thead><tr><th scope="col">Enfermedad</th><th scope="col">Sospechosos</th><th scope="col">Confirmados</th></tr></thead><tbody>${EPV.map(([k, t]) => `<tr><th scope="row">${t}</th>${[['s', 'sospechosos'], ['c', 'confirmados']].map(([q, w]) => `<td><input data-campo="epv_${k}_${q}" inputmode="numeric" maxlength="4" placeholder="${editable ? '0' : '—'}" aria-label="${t}: casos ${w}" value="${esc(C[`epv_${k}_${q}`] || '')}"${dis}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="foot">Esta información la proporciona Epidemiología. Si no la tienes, solicítala antes de llenar la tabla.</div>
      ${area('epv_nota', 'Dónde se presentaron y qué se hizo', 'Colonia o localidad, semana epidemiológica y acciones de bloqueo', 2)}</div></div>`;

    // 3. Metas
    h += paso(3, 'Objetivos y metas', 'cuántas dosis al mes hacen falta para llegar a la meta del Manual');
    h += `<div class="stack"><div class="card">${area('objetivo', 'Objetivo general de la unidad', `Ej. Cerrar ${anio} con 90% o más de esquemas completos en menores de 5 años del área de ${D.n}, empezando por ${a.G[0].nombre.toLowerCase()}.`, 2)}
      <div class="tw"><table class="mt"><thead><tr><th scope="col">Vacuna</th><th scope="col">Cobertura hoy</th><th scope="col">Meta</th><th scope="col">Dosis al mes para la meta</th><th scope="col">Hoy aplica al mes</th><th scope="col">Debe subir</th></tr></thead><tbody>${ms.map((r) => `<tr><th scope="row">${r.nombre}</th><td>${pct(r.hoy)}%</td><td>${pct(r.meta)}%</td><td><b>${fmt(r.porMes)}</b></td><td>${fmt(r.ritmo)}</td><td>${r.faltan ? `<span class="sube">+${fmt(r.faltan)} al mes</span>` : '<span class="va">va en ritmo</span>'}</td></tr>`).join('')}</tbody></table></div>
      <div class="foot">“Hoy aplica” es el promedio de los últimos ${Math.min(3, D.M)} meses capturados.</div></div></div>`;

    // 4. Estrategias
    const esc_ = escuelasDe(areas, X.escuelas), porTipo = {};
    esc_.forEach((e) => { const t = porTipo[e.tipo] || (porTipo[e.tipo] = { n: 0, al: 0 }); t.n++; t.al += e.alumnos; });
    h += paso(4, 'Estrategias y tácticas', 'cómo se va a llegar a esas dosis');
    h += `<div class="stack"><div class="card"><div class="campos">${TACTICAS.map(([k, t, ph]) => area(k, t, ph)).join('')}</div></div>
      <div class="card"><div class="lbl">Escuelas dentro del área de la unidad</div>${esc_.length ? `<div class="tiles tres">${Object.entries(porTipo).map(([t, v]) => `<div class="tile"><div class="l">${esc(t)}</div><div class="v">${v.n}</div><div class="s">${v.al ? fmt(v.al) + ' alumnos' : 'sin matrícula publicada'}</div></div>`).join('')}</div>
      <details><summary>Ver la lista</summary><div class="tw"><table class="mt"><thead><tr><th scope="col">Escuela</th><th scope="col">Nivel</th><th scope="col">Colonia</th><th scope="col">Alumnos</th></tr></thead><tbody>${esc_.map((e) => `<tr><th scope="row">${esc(e.nombre)}</th><td>${esc(e.tipo)}</td><td>${esc(e.colonia)}</td><td>${e.alumnos ? fmt(e.alumnos) : '—'}</td></tr>`).join('')}</tbody></table></div></details>
      <div class="foot">INEGI (DENUE) y matrícula SEP. Solo cuenta las que caen dentro de un contorno del mapa: confirma que no falte ninguna.</div>` : `<p class="read" style="margin:0">${X.escuelas === undefined ? 'Buscando escuelas…' : 'No se encontraron escuelas dentro de los contornos de esta unidad. Anótalas abajo.'}</p>`}
      ${area('lugares', 'Otros lugares a intervenir y aliados', 'Guarderías, mercados, iglesias, empresas, delegación municipal…', 2)}</div></div>`;

    // 5. Recursos
    h += paso(5, 'Recursos e insumos', `biológico y jeringas para llegar a la meta en ${anio}`);
    h += `<div class="stack"><div class="card"><div class="tw"><table class="mt"><thead><tr><th scope="col">Vacuna</th><th scope="col">Dosis al año</th><th scope="col">Dosis al mes</th><th scope="col">Jeringas al año</th></tr></thead><tbody>${INDICADORES.map((k) => { const anual = Math.ceil(a.pob(k) * metaDe(k) - 1e-9); return `<tr><th scope="row">${VAC[k][0]}</th><td><b>${fmt(anual)}</b></td><td>${fmt(Math.ceil(anual / 12))}</td><td>${ORAL.includes(k) ? 'vía oral' : fmt(anual)}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="foot">Población ${D.y} por la meta (95% en SRP, 90% en el resto). No incluye desperdicio de frasco abierto, jeringas de reconstitución ni niños de otras áreas.</div>
      <label class="cp"><span>Qué más necesita la unidad</span><textarea data-recursos rows="3" maxlength="4000" placeholder="${editable ? 'Ej. 2 enfermeras los martes para casa a casa, 1 termo adicional, apoyo de vehículo en marzo…' : 'Sin recursos anotados'}"${dis}>${esc(plan.recursos)}</textarea></label></div></div>`;

    // 6. Cronograma
    h += paso(6, `Cronograma ${anio}`, editable ? 'toca un mes: programada, cumplida o sin programar' : soloAvance ? 'toca un mes programado para marcarlo cumplido' : 'solo consulta');
    h += `<div class="card"><div class="gtop"><div class="lg2"><span><i style="background:var(--prog)"></i>programada</span><span><i style="background:var(--ok)"></i>cumplida</span></div><div class="av" data-avance>${av.hechas} de ${av.total} cumplidas · ${av.pct}%</div></div>${ganttHtml(plan, anio, hoy, editable, soloAvance)}
      ${editable ? `<div class="gadd"><input data-nueva maxlength="160" placeholder="Agregar otra actividad de la unidad" aria-label="Nueva actividad"><button type="button" class="btn2" data-agregar>Agregar</button></div>` : ''}</div>`;

    // 7. Evaluación
    h += paso(7, 'Seguimiento y evaluación', 'cómo se sabe si el plan funcionó');
    h += `<div class="stack"><div class="card"><ul class="good"><li><b>Cada semana:</b> esquemas incompletos en el censo nominal, informe de enfermedades prevenibles por vacunación y mantenimiento del refrigerador.</li><li><b>Cada mes:</b> dosis aplicadas contra la columna “dosis al mes para la meta” y cobertura en el RDA.</li><li><b>Cada trimestre:</b> deserción por vacuna (Indicadores › Índice de deserción), avance en las colonias de riesgo alto y concordancia entre el censo nominal y la población asignada.</li><li><b>Al cierre de ${anio}:</b> comparar contra ${D.y} las coberturas, la deserción, los niños con cero dosis y los casos de enfermedades prevenibles.</li></ul></div>
      <div class="card"><div class="campos">${area('lec_bien', `Qué funcionó en ${D.y} y se debe repetir`, 'Acciones que sí movieron la cobertura', 2)}${area('lec_mal', `Qué limitó el trabajo en ${D.y}`, 'Abasto, personal, acceso, rechazo, captura…', 2)}</div></div>
      <div class="card"><div class="lbl">Responsables del plan</div><div class="campos tres">${txt('elaboro', 'Elaboró')}${txt('reviso', 'Revisó')}${txt('autorizo', 'Autorizó')}</div></div></div>`;
    return h;
  }

  /* ── visto bueno: borrador → enviado → validado o devuelto ── */
  const ESTADOS = {
    sin: ['Sin plan', '#94a3b8'], borrador: ['En elaboración', '#64748b'], enviado: ['Por validar', '#b87c00'],
    devuelto: ['Devuelto con observaciones', '#d9463e'], validado: ['Validado', '#0f9d8a']
  };
  const fechaCorta = (t) => { const d = t ? new Date(t) : null; return d && !isNaN(d) ? d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };

  /** Qué puede hacer cada rol con el plan según su estado. La base aplica las mismas reglas. */
  function permisosPlan(rol, estado, guardado) {
    const juris = rol === 'ADMIN' || rol === 'JURISDICCIONAL', unidad = rol === 'UNIDAD', revisa = juris || rol === 'MUNICIPAL';
    const abierto = !estado || estado === 'borrador' || estado === 'devuelto';
    return {
      editar: juris || (unidad && abierto),
      avance: unidad && estado === 'validado',
      enviar: guardado && (juris || unidad) && (estado === 'borrador' || estado === 'devuelto'),
      validar: revisa && estado === 'enviado',
      devolver: revisa && (estado === 'enviado' || estado === 'validado')
    };
  }

  function avisoEstadoHtml(meta, rol, devolviendo) {
    if (!meta) return `<div class="edo"><b><i style="background:${ESTADOS.sin[1]}"></i>${rol === 'UNIDAD' ? 'Plan sin guardar' : 'La unidad todavía no ha guardado su plan'}</b><span>${rol === 'UNIDAD' ? 'Complétalo, guárdalo y después envíalo a tu municipio para su visto bueno.' : 'Lo que se muestra es el plan sugerido por SIREVAQ.'}</span></div>`;
    const e = meta.estado || 'borrador', u = rol === 'UNIDAD';
    const txt = {
      borrador: u ? 'Cuando esté completo, envíalo a tu municipio para su visto bueno.' : 'La unidad lo está elaborando; todavía no lo envía.',
      enviado: `Enviado${meta.enviado_por ? ` por ${esc(meta.enviado_por)}` : ''}${meta.enviado_at ? ` el ${fechaCorta(meta.enviado_at)}` : ''}. ${u ? 'No se puede modificar mientras el municipio lo revisa.' : ''}`,
      devuelto: `<strong>Observaciones:</strong> ${esc(meta.observaciones || '')}`,
      validado: `Visto bueno${meta.validado_por ? ` de ${esc(meta.validado_por)}` : ''}${meta.validado_at ? ` el ${fechaCorta(meta.validado_at)}` : ''}. ${u ? 'Durante el año puedes marcar las actividades cumplidas en el cronograma.' : ''}`
    }[e];
    return `<div class="edo"><b><i style="background:${ESTADOS[e][1]}"></i>${ESTADOS[e][0]}</b><span>${txt}</span>${devolviendo ? `<label class="cp"><span>¿Qué debe corregir la unidad?</span><textarea data-obs rows="3" maxlength="2000" placeholder="Escribe las observaciones"></textarea></label><div class="edob"><button type="button" class="btn" data-confirma-devolver>Devolver a la unidad</button><button type="button" class="btn2" data-cancela-devolver>Cancelar</button></div>` : ''}</div>`;
  }

  /** Lista de unidades con el estado de su plan, por municipio y dentro de cada uno por CLUES. */
  function unidadesPlanHtml(filas, anio) {
    if (!filas) return '<div class="msg" role="status">Consultando los planes…</div>';
    if (!filas.length) return '<div class="msg">No hay unidades para mostrar.</div>';
    const n = {}; filas.forEach((f) => { const e = f.estado || 'sin'; n[e] = (n[e] || 0) + 1; });
    const muns = new Map();
    filas.slice().sort((x, y) => String(x.clues).localeCompare(String(y.clues))).forEach((f) => { const m = f.municipio || 'Sin municipio'; if (!muns.has(m)) muns.set(m, []); muns.get(m).push(f); });
    let h = `<div class="pres"><div class="lbl">Planes de trabajo ${anio}</div><div class="lg2">${['enviado', 'devuelto', 'validado', 'borrador', 'sin'].map((e) => `<span><i style="background:${ESTADOS[e][1]}"></i>${ESTADOS[e][0]}: <b>${n[e] || 0}</b></span>`).join('')}</div></div>`;
    [...muns.keys()].sort((x, y) => x.localeCompare(y)).forEach((m) => {
      h += `<h2>${esc(m)}</h2><div class="card plista">${muns.get(m).map((f) => { const e = ESTADOS[f.estado || 'sin']; return `<button type="button" class="pu" data-abrir="${esc(f.clues)}"><span>${esc(f.nombre)}<small>${esc(f.clues)}</small></span><em><i style="background:${e[1]}"></i>${e[0]}</em></button>`; }).join('')}</div>`;
    });
    return h;
  }

  /** Documento para imprimir: carta vertical, secciones numeradas, tablas y firmas. No depende de la pantalla. */
  function documentoPlan(a, plan, extra, meta, eleg, hoy) {
    const D = a.D, anio = anioPlan(D), X = extra || {}, C = plan.campos || {}, R = plan.riesgo || {}, E = eleg || {}, yA = D.y - 1;
    const v = (k) => (C[k] ? esc(C[k]).replace(/\n/g, '<br>') : '<span class="nd">Sin información registrada</span>');
    const tabla = (cab, filas, cls = '') => `<table class="${cls}"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const sec = (n, t, cuerpo) => `<section><h2><span>${n}</span>${t}</h2>${cuerpo}</section>`;
    const c = coberturas(D, false), ms = metasPlan(a), G = a.G.filter((g) => g.falta > 0).slice(0, 3);
    const des = (de, a2) => (a.apl(de) ? pct(Math.max(0, 1 - a.apl(a2) / a.apl(de))) + '%' : '—');
    const lista = (x) => (x && x.length ? x.map(esc).join('; ') : '—');
    const est = meta ? ESTADOS[meta.estado || 'borrador'][0] : ESTADOS.borrador[0];
    const fr = resumenFrio(X.frio), areas = areasDe(X.ero), escuelas = escuelasDe(areas, X.escuelas);
    const plano = (h) => h.replace(/<\/?b>/g, '');
    let o = `<header><div class="inst">Servicios de Salud del Estado de Querétaro<br>Jurisdicción Sanitaria No. 1<br>Programa de Vacunación Universal</div>
      <h1>Plan de trabajo anual ${anio}</h1><div class="uni">${esc(D.n)}</div>
      <table class="ficha"><tbody><tr><th>CLUES</th><td>${esc(D.id)}</td><th>Municipio</th><td>${esc(D.mun || '—')}</td></tr>
      <tr><th>Estado del plan</th><td>${est}${meta && meta.estado === 'validado' && meta.validado_por ? ` por ${esc(meta.validado_por)}, ${fechaCorta(meta.validado_at)}` : ''}</td><th>Fecha de impresión</th><td>${fechaCorta(hoy)}</td></tr></tbody></table></header>`;

    o += sec(1, 'Introducción', `<p>El presente plan organiza las actividades de vacunación de la unidad de salud ${esc(D.n)} para el año ${anio}, en el marco del Programa de Vacunación Universal. Parte de la información registrada en el SIS de enero a ${MESN[D.M - 1]} de ${D.y} y de la población asignada a la unidad.</p>
      <p>${plano(fraseHero(a))} Al corte, la cobertura es de ${pct(c.m1)}% en menores de 1 año, ${pct(c.a1)}% en niñas y niños de 1 año y ${pct(c.a4)}% en los de 4 años.</p>`);

    o += sec(2, 'Objetivos', `<h3>Objetivo general</h3><p>${C.objetivo ? v('objetivo') : `Alcanzar en ${anio} coberturas de 90% o más en el esquema de vacunación, y de 95% o más en SRP, en la población asignada a la unidad ${esc(D.n)}.`}</p>
      <h3>Objetivos específicos</h3><ol>${G.map((g) => `<li>Recuperar ${/^[A-ZÁÉÍÓÚ]{2}/.test(g.nombre) ? g.nombre : g.nombre.charAt(0).toLowerCase() + g.nombre.slice(1)}: en ${D.y} van ${fmt(g.falta)} dosis por debajo de lo esperado.</li>`).join('')}<li>Mantener la deserción por debajo de 5% entre la primera y la última dosis de cada esquema.</li><li>Priorizar las actividades extramuros en las colonias y localidades que Epidemiología determine de riesgo alto.</li></ol>`);

    o += sec(3, 'Análisis de situación', `<h3>3.1 Población asignada</h3>${tabla(['Grupo', yA, D.y], [['Menores de 1 año', 0], ['1 año', 1], ['4 años', 2]].map(([t, i]) => [t, D.pob.ant[i] ? fmt(D.pob.ant[i]) : '—', fmt(D.pob.cur[i])]), 'num')}
      ${anio !== D.y ? `<p class="nota">A la fecha de impresión no está cargada la población de ${anio}; los cálculos usan la de ${D.y}.</p>` : ''}
      <h3>3.2 Indicadores de vacunación</h3>${tabla(['Vacuna', `Dosis ${yA}`, `Cobertura ${yA}`, `Dosis ${D.y} (ene–${MESN[D.M - 1].slice(0, 3)})`, 'Cobertura al corte'], indicadoresPlan(a).map((r) => [r.nombre, fmt(r.dA), r.cA == null ? '—' : pct(r.cA) + '%', fmt(r.dC), r.cC == null ? '—' : pct(r.cC) + '%']), 'num')}
      <h3>3.3 Deserción</h3>${tabla(['Esquema', `Deserción ${D.y}`], [['Hexavalente, 1ª a 3ª dosis', des('h1', 'h3')], ['Neumococo, 1ª a 2ª dosis', des('n1', 'n2')], ['Hexavalente 1ª contra Rotavirus 2ª', des('h1', 'r2')]], 'num')}
      <h3>3.4 Problemas prioritarios</h3>${G.length ? tabla(['Prioridad', 'Dosis por debajo de lo esperado', 'Causas identificadas', 'Compromisos'], G.map((g, i) => [`${i + 1}. ${g.nombre}`, fmt(g.falta), lista(E[`c|${g.id}`]), lista(E[`m|${g.id}`])])) : '<p>Ningún grupo está por debajo de lo esperado al corte.</p>'}
      <h3>3.5 Capacidad instalada</h3>${tabla(['Recurso', 'Cantidad'], [
        ['Personal que vacuna', v('rh_vac')], ['Personal que registra', v('rh_reg')], ['Promotores', v('rh_prom')], ['Brigadas de campo', v('rh_brig')],
        ...(fr && fr.total ? [['Refrigeradores', `${fr.refri}${fr.refriMal ? ` (${fr.refriMal} sin funcionar)` : ''}`], ['Congeladores', fr.cong], ['Termos', `${fr.termos}${fr.termosMal ? ` (${fr.termosMal} en mal estado)` : ''}`], ['Vehículos', fr.vehiculos]] : [['Equipos de red de frío', '<span class="nd">Sin equipos registrados</span>']])])}`);

    const porRiesgo = [['a', RIESGO.a], ['m', RIESGO.m], ['b', RIESGO.b], [undefined, SIN_VALORAR]].map(([k, d]) => [d, areas.filter((x) => R[x.nombre] === k)]).filter(([, l]) => l.length);
    o += sec(4, 'Mapa epidemiológico', `<p class="nota">El nivel de riesgo lo determina Epidemiología.${C.epi_fuente ? ` Referencia: ${esc(C.epi_fuente)}.` : ''}</p>
      ${areas.length ? `<figure>${mapaHtml(areas, R, false)}<figcaption>Colonias y localidades del área de responsabilidad. El número corresponde a la lista.</figcaption></figure>
      ${porRiesgo.map(([d, l]) => `<div class="riesgo"><h4><i style="background:${d[1]}"></i>${d[0]} (${l.length})</h4><p>${l.map((x) => `${areas.indexOf(x) + 1}. ${esc(x.nombre)}`).join(' · ')}</p></div>`).join('')}` : '<p class="nd">La unidad no tiene colonias con ubicación registrada en SIREVAQ.</p>'}
      <h3>Casos de enfermedades prevenibles por vacunación, ${D.y}</h3>${tabla(['Enfermedad', 'Sospechosos', 'Confirmados'], EPV.map(([k, t]) => [t, C[`epv_${k}_s`] ? esc(C[`epv_${k}_s`]) : '—', C[`epv_${k}_c`] ? esc(C[`epv_${k}_c`]) : '—']), 'num')}
      <h3>Ubicación de los casos y acciones realizadas</h3><p>${v('epv_nota')}</p>`);

    o += sec(5, 'Metas', tabla(['Vacuna', 'Cobertura actual', 'Meta', 'Dosis al mes para la meta', 'Promedio mensual actual', 'Incremento necesario'], ms.map((r) => [r.nombre, pct(r.hoy) + '%', pct(r.meta) + '%', fmt(r.porMes), fmt(r.ritmo), r.faltan ? `+${fmt(r.faltan)}` : 'En ritmo']), 'num'));

    o += sec(6, 'Estrategias y tácticas', TACTICAS.map(([k, t], i) => `<h3>6.${i + 1} ${t}</h3><p>${v(k)}</p>`).join('') + `<h3>6.6 Otros lugares a intervenir y aliados</h3><p>${v('lugares')}</p>
      ${escuelas.length ? `<h3>6.7 Instituciones educativas y guarderías en el área</h3>${tabla(['Institución', 'Nivel', 'Colonia', 'Alumnos'], escuelas.map((e) => [esc(e.nombre), esc(e.tipo), esc(e.colonia), e.alumnos ? fmt(e.alumnos) : '—']), 'chica')}<p class="nota">Fuente: INEGI (DENUE) y matrícula SEP, según los contornos de las colonias de la unidad.</p>` : ''}`);

    o += sec(7, 'Recursos e insumos', tabla(['Vacuna', 'Dosis al año', 'Dosis al mes', 'Jeringas al año'], INDICADORES.map((k) => { const n = Math.ceil(a.pob(k) * metaDe(k) - 1e-9); return [VAC[k][0], fmt(n), fmt(Math.ceil(n / 12)), ORAL.includes(k) ? 'Vía oral' : fmt(n)]; }), 'num') + `<p class="nota">Población ${D.y} por la meta. No incluye desperdicio de frasco abierto, jeringas de reconstitución ni población de otras áreas.</p>
      <h3>Otros requerimientos</h3><p>${plan.recursos ? esc(plan.recursos).replace(/\n/g, '<br>') : '<span class="nd">Sin información registrada</span>'}</p>`);

    let grupo = null;
    o += sec(8, `Cronograma de actividades ${anio}`, `<table class="crono"><thead><tr><th>Actividad</th><th>Responsable</th>${MES1.map((m) => `<th>${m}</th>`).join('')}</tr></thead><tbody>${plan.acts.map((x) => {
      const cab = x.e !== grupo ? `<tr class="gr"><td colspan="14">${esc(x.e)}</td></tr>` : ''; grupo = x.e;
      return cab + `<tr><td>${esc(x.t)}</td><td>${esc(x.r || '')}</td>${TODOS.map((m) => `<td class="${x.m[m] || ''}">${x.m[m] === 'h' ? '✓' : ''}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table><p class="leyenda"><i class="p"></i>Programada <i class="h"></i>Cumplida</p>`);

    o += sec(9, 'Seguimiento y evaluación', tabla(['Periodicidad', 'Qué se revisa'], [
      ['Semanal', 'Esquemas incompletos en el censo nominal, informe de enfermedades prevenibles por vacunación y mantenimiento preventivo del refrigerador.'],
      ['Mensual', 'Dosis aplicadas contra la meta mensual de cada vacuna y cobertura en el RDA.'],
      ['Trimestral', 'Deserción por vacuna, avance en las colonias de riesgo alto y concordancia entre el censo nominal y la población asignada.'],
      ['Anual', `Comparación de ${anio} contra ${D.y}: coberturas, deserción, niñas y niños con cero dosis y casos de enfermedades prevenibles.`]]) + `<h3>Qué funcionó en ${D.y} y se debe repetir</h3><p>${v('lec_bien')}</p><h3>Qué limitó el trabajo en ${D.y}</h3><p>${v('lec_mal')}</p>`);

    const firma = (rol, nombre) => `<div><div class="raya"></div><b>${rol}</b><span>${nombre ? esc(nombre) : 'Nombre, cargo y firma'}</span></div>`;
    o += `<div class="firmas">${firma('Elaboró<br>Unidad de salud', C.elaboro)}${firma('Revisó y validó<br>Municipio', meta && meta.estado === 'validado' && meta.validado_por ? meta.validado_por : C.reviso)}${firma('Autorizó<br>Jurisdicción Sanitaria No. 1', C.autorizo)}</div>`;

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Plan de trabajo ${anio} - ${esc(D.n)}</title><style>
      @page{size:letter portrait;margin:15mm 15mm 17mm;@bottom-left{content:"Plan de trabajo ${anio} · ${esc(D.id)}";font:8pt Inter,Arial,sans-serif;color:#64748b}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8pt Inter,Arial,sans-serif;color:#64748b}}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;background:#fff;color:#0f172a;font:10pt/1.5 Inter,"Segoe UI",Arial,sans-serif}
      header{text-align:center;border-bottom:2px solid #0f172a;padding-bottom:12px}
      .inst{font-size:9pt;line-height:1.45;color:#334155;text-transform:uppercase;letter-spacing:.06em}
      h1{font-size:19pt;margin:12px 0 2px;letter-spacing:-.01em}
      .uni{font-size:13pt;font-weight:600;margin-bottom:10px}
      h2{display:flex;align-items:center;gap:9px;font-size:11.5pt;margin:20px 0 8px;padding:6px 12px 6px 6px;background:#eef1f6;border-radius:99px;break-after:avoid}
      h2 span{width:22px;height:22px;border-radius:99px;background:#0f172a;color:#fff;display:grid;place-items:center;font-size:9.5pt}
      h3{font-size:10pt;margin:13px 0 5px;break-after:avoid}
      h4{display:flex;align-items:center;gap:7px;font-size:9.5pt;margin:9px 0 2px;break-after:avoid}
      h4 i{width:10px;height:10px;border-radius:99px}
      p{margin:0 0 6px;text-align:justify} ol{margin:0;padding-left:18px} li{margin-bottom:3px}
      .nota{font-size:8.5pt;color:#475569;margin-top:5px;text-align:left} .nd{color:#94a3b8}
      table{width:100%;border-collapse:collapse;font-size:9pt;font-variant-numeric:tabular-nums}
      th,td{border:1px solid #cbd5e1;padding:4px 7px;text-align:left;vertical-align:top}
      thead th{background:#0f172a;border-color:#0f172a;color:#fff;font-weight:600}
      thead{display:table-header-group} tr{break-inside:avoid}
      table.num td:not(:first-child),table.num th:not(:first-child){text-align:center}
      table.chica{font-size:8pt}
      .ficha{margin-top:4px} .ficha th{background:#f1f5f9;width:19%;font-weight:600}
      figure{margin:6px auto 4px;max-width:128mm;break-inside:avoid} figure svg{display:block;width:100%;height:auto;max-height:118mm;background:#f4f6fa;border-radius:14px}
      figcaption{font-size:8pt;color:#475569;text-align:center;margin-top:4px}
      .riesgo p{font-size:8.5pt;text-align:left}
      .crono{font-size:8pt;table-layout:fixed} .crono th:nth-child(1){width:41%} .crono th:nth-child(2){width:17%}
      .crono th:nth-child(n+3){text-align:center;padding:4px 0} .crono td:nth-child(n+3){text-align:center;padding:2px 0;font-weight:700;color:#fff}
      .crono td.p{background:#7fb6f5} .crono td.h{background:#0f9d8a}
      .crono tr.gr td{background:#f1f5f9;color:#0f172a;text-align:left;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:7.5pt;padding:3px 7px}
      .leyenda{display:flex;gap:6px;align-items:center;font-size:8pt;color:#475569;margin-top:6px}
      .leyenda i{width:16px;height:9px;border-radius:99px;margin-left:8px} .leyenda i.p{background:#7fb6f5} .leyenda i.h{background:#0f9d8a}
      .firmas{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;margin-top:34px;text-align:center;break-inside:avoid}
      .firmas .raya{border-top:1px solid #0f172a;margin:46px 0 6px}
      .firmas b{display:block;font-size:9pt;line-height:1.35} .firmas span{display:block;font-size:8.5pt;color:#475569;margin-top:3px}
    </style></head><body>${o}</body></html>`;
  }

  /* ───────────────────────────── estilos (Shadow DOM) ───────────────────────────── */
  const CSS = `
  :host{all:initial;--bg:#eef1f6;--card:#fff;--soft:#f4f6fa;--ink:#0f172a;--ink2:#3b4658;--ink3:#667389;--line:#e3e8f0;--ok:#0f9d8a;--okbg:#e3f6f2;--mid:#b87c00;--midbg:#fcf1d6;--bad:#d9463e;--badbg:#fde7e5;--worst:#8f1a14;--info:#2f6fed;--violet:#7c5ce6;--nav:#0f172a;--r:22px;--r2:14px;font:15px/1.5 var(--sq-fuente,Inter,sans-serif);color:var(--ink)}
  :host(.dark){--bg:#0b1020;--card:#141c33;--soft:#1c2646;--ink:#eaf0fb;--ink2:#b7c3d9;--ink3:#93a1bb;--line:#26314f;--ok:#2fc4ae;--mid:#e0a526;--bad:#f0706a;--okbg:#0f3a35;--midbg:#40320c;--badbg:#451a1a;--nav:#1f2c52;--violet:#9d83f2}
  *{box-sizing:border-box}
  .ov{position:fixed;inset:0;z-index:2147483000;background:rgba(8,12,24,.55);display:flex;align-items:stretch;justify-content:center;padding:clamp(0px,2vw,22px)}
  .shell{background:var(--bg);color:var(--ink);width:min(1160px,100%);border-radius:clamp(0px,2vw,26px);display:flex;flex-direction:column;overflow:hidden}
  .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;background:var(--bg);border-bottom:1px solid var(--line)}
  .brand{display:flex;align-items:center;gap:10px;font-weight:700}
  .mark{width:30px;height:30px;border-radius:10px;background:var(--ink);display:grid;place-items:center}
  .mark i{width:12px;height:12px;border-radius:50%;border:3px solid var(--bg)}
  .sp{flex:1}
  select{appearance:none;font:inherit;color:inherit;border:1px solid var(--line);background:var(--card);border-radius:12px;padding:8px 32px 8px 12px;font-weight:600;cursor:pointer;max-width:260px;
    background-image:linear-gradient(45deg,transparent 50%,var(--ink3) 50%),linear-gradient(135deg,var(--ink3) 50%,transparent 50%);background-position:calc(100% - 17px) 50%,calc(100% - 12px) 50%;background-size:5px 5px;background-repeat:no-repeat}
  .badge{font-size:12px;border-radius:99px;padding:5px 11px;background:var(--soft);color:var(--ink2)}
  .x{font:inherit;color:inherit;border:0;background:var(--soft);width:36px;height:36px;border-radius:12px;font-size:20px;line-height:1;cursor:pointer}
  button:focus-visible,select:focus-visible{outline:3px solid var(--info);outline-offset:2px}
  .body{flex:1;overflow:auto;padding:16px 18px 26px}
  .hero{display:grid;grid-template-columns:1.25fr 1fr;gap:16px}
  .lectura{background:var(--card);color:var(--ink);border-radius:var(--r);padding:26px 28px}
  .kick{font-size:11.5px;letter-spacing:.09em;text-transform:uppercase;font-weight:700;color:var(--ink3)}
  .lectura h1{font-size:23px;line-height:1.36;font-weight:560;margin:10px 0 0;letter-spacing:-.005em}
  .lectura h1 b{color:var(--ink);font-weight:800}
  .lectura p{margin:14px 0 0;color:var(--ink3);font-size:14px}
  .vitals{background:var(--card);border-radius:var(--r);padding:20px 22px;display:grid;gap:16px;align-content:center}
  .vt-h{display:flex;justify-content:space-between;align-items:baseline}
  .vt-h b{font-size:13px;font-weight:650}
  .vt-h span{font-size:30px;font-weight:700;letter-spacing:-.02em}
  .vt-h small{font-size:12px;color:var(--ink3);margin-left:4px;font-weight:500}
  .bar{position:relative;height:12px;border-radius:99px;background:var(--soft);margin-top:7px}
  .bar .fill{position:absolute;left:0;top:0;bottom:0;border-radius:99px}
  .bar .tick{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--ink);border-radius:2px}
  .bar .ghost{position:absolute;top:-2px;bottom:-2px;width:3px;background:var(--ink3);border-radius:2px;opacity:.8}
  .vt-n{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--ink3);margin-top:5px}
  h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);font-weight:750;margin:30px 4px 12px;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
  h2 small{text-transform:none;letter-spacing:0;font-weight:500;font-size:13px}
  .prio{display:grid;gap:14px}
  .card{background:var(--card);border-radius:var(--r);padding:22px 24px}
  .ph{display:flex;gap:14px;align-items:flex-start}
  .rank{flex:none;width:34px;height:34px;border-radius:12px;background:var(--ink);color:var(--bg);display:grid;place-items:center;font-weight:800}
  .pt{font-size:19px;font-weight:700;line-height:1.25;letter-spacing:-.01em}
  .ps{font-size:13.5px;color:var(--ink3);margin-top:2px}
  .miss{margin-left:auto;text-align:right;flex:none}
  .miss strong{display:block;font-size:34px;line-height:1;font-weight:750;letter-spacing:-.03em;color:var(--bad)}
  .miss small{font-size:12px;color:var(--ink3)}
  .pb{display:grid;grid-template-columns:1.05fr 1fr;gap:26px;margin-top:18px}
  .tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
  .tile{border-radius:var(--r2);padding:12px 14px;background:var(--soft)}
  .tile .l{font-size:11.5px;color:var(--ink3);font-weight:650}
  .tile .v{font-size:25px;font-weight:720;letter-spacing:-.02em;line-height:1.15;margin-top:2px}
  .tile .s{font-size:12px;color:var(--ink3);margin-top:1px}
  .tile.bad{background:var(--badbg)} .tile.bad .v{color:var(--bad)}
  .tile.mid{background:var(--midbg)} .tile.mid .v{color:var(--mid)}
  .tile.ok{background:var(--okbg)} .tile.ok .v{color:var(--ok)}
  .read{margin:14px 0 0;color:var(--ink2);font-size:14.5px} .read b{color:var(--ink)}
  .vrows{margin-top:14px;display:grid;gap:8px}
  .vr{display:grid;grid-template-columns:118px 1fr 44px;gap:10px;align-items:center;font-size:12.5px;color:var(--ink2)}
  .vr .t{height:8px;background:var(--soft);border-radius:99px;position:relative}
  .vr .t i{position:absolute;left:0;top:0;bottom:0;border-radius:99px}
  .vr .t u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}
  .vr b{text-align:right;color:var(--ink)}
  .lbl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);font-weight:750;margin:0 0 6px}
  .chips{display:flex;gap:7px;flex-wrap:wrap}
  .chip{font:inherit;border:1px solid var(--line);background:transparent;border-radius:99px;padding:6px 12px;font-size:13px;color:var(--ink2);cursor:pointer}
  .chip:hover{border-color:var(--ink3)} .chip.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
  .gap{height:14px}
  svg text{font-family:inherit}
  .two{display:grid;grid-template-columns:1.15fr 1fr;gap:14px;align-items:start}
  .metro{display:grid;gap:22px;padding-top:4px}
  .line{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;align-items:start}
  .st{position:relative;text-align:center;padding-top:34px}
  .st:before{content:"";position:absolute;left:0;right:0;top:12px;height:5px;background:var(--seg,var(--line))}
  .st:first-child:before{left:50%} .st:last-child:before{right:50%}
  .st .d{position:absolute;left:50%;top:5px;width:18px;height:18px;transform:translateX(-50%);border-radius:50%;background:var(--card);border:4px solid var(--ink)}
  .st .pl{position:absolute;left:0;top:-14px;transform:translateX(-50%);font-size:11.5px;font-weight:750;color:#fff;border-radius:99px;padding:1px 8px;white-space:nowrap}
  .st b{display:block;font-size:20px;font-weight:720;letter-spacing:-.02em}
  .st span{display:block;font-size:12px;color:var(--ink3);line-height:1.25}
  .st em{display:block;font-style:normal;font-size:10.5px;color:var(--ink3);margin-top:2px}
  .lg{font-size:12px;color:var(--ink3);margin-top:12px;line-height:1.5}
  .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 10px;vertical-align:-1px}
  .rk{display:grid;gap:5px}
  .rr{display:grid;grid-template-columns:20px 1fr 118px;gap:8px;align-items:center;font-size:13px;color:var(--ink2)}
  .rr .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rr .t{height:8px;background:var(--soft);border-radius:99px;position:relative}
  .rr .t i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--ink3);opacity:.55}
  .rr.me{color:var(--ink);font-weight:700} .rr.me .t i{background:var(--info);opacity:1}
  .rr .t u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}
  .rr .n{text-align:right;font-size:12px;color:var(--ink3);white-space:nowrap} .rr.me .n{color:var(--ink)}
  .foot{font-size:12.5px;color:var(--ink3);margin-top:12px;line-height:1.5}
  .hm{overflow-x:auto;padding-bottom:6px}
  .hmg{display:grid;gap:3px;align-items:center}
  .hmg .rl{font-size:12px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hmg .mh{font-size:10px;color:var(--ink3);text-align:center}
  .hmg .yh{font-size:10.5px;font-weight:750;color:var(--ink2)}
  .c{height:17px;border-radius:5px;background:var(--soft)}
  .c.n1{background:#bfe7df} .c.n2{background:#7fd0c3} .c.n3{background:#39b5a3} .c.n4{background:#0f9d8a}
  .c.z{background:transparent;border:2px solid var(--bad)}
  .c.m{background:repeating-linear-gradient(135deg,var(--line) 0 3px,transparent 3px 6px)}
  .c.lo{background:var(--mid);opacity:.75} .c.hi{background:var(--violet)}
  .lg2{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink3);margin-top:10px}
  .lg2 i{display:inline-block;width:14px;height:12px;border-radius:4px;margin-right:5px;vertical-align:-2px}
  .q{display:grid;gap:10px;margin-top:16px}
  .qi{display:grid;grid-template-columns:30px 1fr;gap:12px;padding:12px 14px;border-radius:var(--r2);background:var(--soft)}
  .qi .ic{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-weight:800;color:#fff}
  .ic.a{background:#a86d00} .ic.r{background:#c23a33} .ic.b{background:var(--info)} .ic.v{background:#6a49d8}
  .qi>div>b{display:block;font-size:14px} .qi small{display:block;color:var(--ink2);font-size:13px;line-height:1.45} .qi small b{color:var(--ink)}
  .good{display:grid;gap:8px;margin:0;padding:0;list-style:none}
  .good li{padding-left:22px;position:relative;color:var(--ink2);font-size:14px}
  .good li:before{content:"";position:absolute;left:2px;top:8px;width:9px;height:9px;border-radius:50%;background:var(--ok)}
  .good b{color:var(--ink)}
  .shell > .dock{border-top:1px solid var(--line);background:var(--card);padding:12px 18px;display:flex;gap:12px;align-items:center}
  .body{padding-bottom:104px}
  .shell > .dock span[data-dock-txt]{flex:1;font-size:13.5px;color:var(--ink2)}
  .dock-acciones [data-dock-txt]{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .dock-btn[hidden]{display:none !important}
  .dock-sis .tabs{background:none;padding:0}
  .dock-sis .dock-btn .material-symbols-rounded{display:inline-block !important;font-size:22px !important;line-height:1;width:auto;overflow:visible;color:inherit !important;opacity:1 !important;visibility:visible !important}
  .dock-sis .dock-btn.pdb--sec{color:#334155 !important}
  .dock-sis .dock-btn.pdb--pri{color:#0369a1 !important}
  .dock-sis .dock-btn.pdb--ok{color:#047857 !important}
  .dock-sis .hoja-tab,.dock-sis .dock-btn,.pasos button,.tab{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
  .dock-sis .hoja-tab:focus,.dock-sis .dock-btn:focus{outline:none}
  .dock-sis .dock-btn{width:44px;height:44px;min-height:44px;padding:0 !important;border-radius:999px !important;justify-content:center;flex:none}
  .dock-sis > .dock-acciones{display:flex;flex-direction:row;align-items:center;width:max-content;height:auto}
  @media(max-width:700px){
    :host(.pagina) .top{position:static !important;border-radius:26px !important;margin:10px 10px 6px !important;padding:10px 12px !important;gap:8px;flex-wrap:wrap !important}
    .lectura h1{font-size:21px !important;line-height:1.25}
    .lectura{padding:18px !important}
    :host(.pagina) .top [data-sel]{flex:1 1 100%;order:3}
    :host(.pagina) .top .badge{order:4}
    .shell .dock-sis:not(.tut-dock) > .dock-acciones{position:static !important;background:none !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important;box-shadow:none !important;border:0 !important;padding:0 0 0 4px !important;margin:0 !important;border-left:1px solid rgba(15,23,42,.12) !important;border-radius:0 !important;gap:4px}
    .dock-sis .tabs{flex:0 0 auto !important;order:0 !important;gap:4px}
    .dock-sis .hoja-tab{flex:none !important;min-width:48px;height:44px;padding:0 14px !important;justify-content:center}
    .dock-sis .hoja-tab[aria-selected="true"]{padding:0 16px !important}
    .body{padding-left:10px;padding-right:10px}
  }
  :host(.dark) .dock-sis{color:#eaf0fb}
  :host(.dark) .dock-sis:not(.tut-dock):has(> .dock-acciones)::before{background:var(--vd-bg, rgba(255,255,255,.38)) !important}
  :host(.dark) .dock-sis .hoja-tab{color:#cbd5e1}
  :host(.dark) .dock-sis .hoja-tab[aria-selected="true"]{color:#fff;background:rgba(56,189,248,.22);box-shadow:inset 0 0 0 1px rgba(56,189,248,.5)}
  :host(.dark) .dock-sis .hoja-tab[aria-selected="true"] .material-symbols-rounded{color:#7dd3fc}
  :host(.dark) .dock-sis .dock-btn{color:#eaf0fb}
  :host(.dark) .dock-sis .dock-btn:not(:disabled).pdb--pri{background:rgba(56,189,248,.22) !important;border:1px solid rgba(56,189,248,.5) !important}
  :host(.dark) .dock-sis > .dock-acciones{background:var(--vd-bg, rgba(255,255,255,.38)) !important}
  :host(.dark) .brand img{filter:brightness(0) invert(1)}
  :host(.dark) .top{background:rgba(15,23,42,.55);color:#eaf0fb}
  .dock-sis .hoja-tab{min-height:44px}
  .shell .dock-sis:not(.tut-dock):has(> .dock-acciones)::before{background:var(--vd-bg, rgba(255,255,255,.38));-webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7))}
  .shell .dock-sis:not(.tut-dock) > .dock-acciones{background:var(--vd-bg, rgba(255,255,255,.38)) !important;-webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7))}
    :host(.pagina) h2{width:fit-content;max-width:100%;margin-left:0;padding:7px 16px;border-radius:999px;background:rgba(255,255,255,.82);box-shadow:0 0 0 1px rgba(15,23,42,.06)}
  :host(.pagina.dark) h2{background:rgba(20,28,51,.85)}
  .pasos button{background:rgba(255,255,255,.94);border:1px solid rgba(15,23,42,.1);box-shadow:0 2px 8px rgba(15,23,42,.06)}
  :host(.dark) .pasos button{background:rgba(20,28,51,.92);border-color:rgba(255,255,255,.12)}
  @keyframes pd-sube{from{transform:translate(-50%,26px) scale(.96)}to{transform:translate(-50%,0) scale(1)}}
  @keyframes pd-baja{from{transform:translateY(-22px) scale(.98)}to{transform:none}}
  @keyframes pd-entra{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  @keyframes pd-pop{0%{transform:scale(.88)}60%{transform:scale(1.07)}100%{transform:scale(1)}}
  @media(prefers-reduced-motion:no-preference){
    :host(.pagina) .top{animation:pd-baja .55s cubic-bezier(.3,1.35,.5,1) backwards}
    .dock-sis{animation:pd-sube .6s cubic-bezier(.3,1.35,.5,1) .12s backwards}
    .body > *{animation:pd-entra .5s cubic-bezier(.2,.9,.25,1) both}
    .body > *:nth-child(2){animation-delay:.06s}.body > *:nth-child(3){animation-delay:.12s}.body > *:nth-child(4){animation-delay:.18s}.body > *:nth-child(n+5){animation-delay:.22s}
    .dock-sis .hoja-tab[aria-selected="true"]{animation:pd-pop .42s cubic-bezier(.3,1.35,.5,1)}
    .dock-btn{transition:transform .35s cubic-bezier(.3,1.35,.5,1),background-color .2s ease}
    .dock-btn:active:not(:disabled){transform:scale(.9)}
    .dock-sis .hoja-tab{transition:transform .3s cubic-bezier(.3,1.35,.5,1),color .2s,background-color .25s}
    .dock-sis .hoja-tab:active{transform:scale(.93)}
  }
  @media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
    .dock-sis .dock-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.07)}
    .dock-sis .hoja-tab:hover{transform:translateY(-1px)}
  }
  .dock-sis .hoja-tab:focus-visible{outline:none;box-shadow:inset 0 0 0 1px rgba(15,23,42,.35)}
  @media(min-width:700px){.shell .dock-sis:not(.tut-dock) > .dock-acciones{left:calc(100% + 8px);right:auto;top:0;bottom:0;align-items:center;box-sizing:border-box}}
  .dock-sis .hoja-tab[aria-selected="true"]{color:#0f172a;font-weight:800;background:rgba(14,165,233,.17);box-shadow:inset 0 0 0 1px rgba(14,165,233,.4)}
  .dock-sis .hoja-tab[aria-selected="true"] .material-symbols-rounded{color:#0284c7;font-variation-settings:'FILL' 1}
  .dock-sis .hoja-tab:not([aria-selected="true"]) .hoja-nombre{display:none}
  .dock-sis .hoja-tab:not([aria-selected="true"]){padding:10px 14px}
  /* la pestaña elegida lleva ícono y nombre, como en las demás botoneras (dock_glass.css solo conoce .activo) */
  .dock-sis .hoja-tab[aria-selected="true"] .hoja-nombre{display:inline !important}
  .btn{font:inherit;border:0;background:var(--ink);color:var(--bg);border-radius:13px;padding:11px 18px;font-weight:650;cursor:pointer}
  .btn[disabled]{opacity:.35;cursor:default}
  .msg{padding:60px 20px;text-align:center;color:var(--ink2)}
  @media(max-width:860px){.hero,.two{grid-template-columns:1fr}}
  @media(max-width:820px){.pb{grid-template-columns:1fr}.miss{display:none}}
  @media(max-width:600px){.sp{display:none}.brand{flex:1}.x{order:2}[data-sel]{order:3;flex:1 1 100%}[data-sel] select{width:100%;max-width:none}.badge{order:4}.lectura{padding:20px}.lectura h1{font-size:19px}.card{padding:18px 16px}.vitals{padding:18px 16px}.dock span{display:none}.btn{width:100%}.vr{grid-template-columns:96px 1fr 40px}.ov{padding:0}.shell{border-radius:0}.body{padding:12px 12px 22px}}

  :host{--prog:#7fb6f5}
  .body .stack{grid-template-columns:minmax(0,1fr)} .body .stack>*,.body .stack .card,.body .stack .tw{min-width:0;max-width:100%} .body .stack .tw{overflow-x:auto}
  :host(.pagina) .ov{padding:0;z-index:1;background:none}
  :host(.pagina) .shell{background:transparent}
  :host(.pagina) .shell{width:100%;border-radius:0}
  @media(min-width:900px){:host(.pagina) .top{flex-wrap:nowrap}}
  :host(.pagina) .top{margin:14px max(18px,calc((100% - 1160px)/2)) 6px;padding:8px 14px;border-radius:999px;color:#0f172a;background:var(--vd-bg, rgba(255,255,255,.38));-webkit-backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));backdrop-filter:var(--vd-filtro, blur(6px) saturate(1.7));border:1px solid rgba(255,255,255,.6);box-shadow:0 0 0 1px rgba(15,23,42,.07),0 12px 32px rgba(15,23,42,.18);position:sticky;top:12px;z-index:8}
  :host(.pagina.dark) .top{background:var(--vd-bg, rgba(255,255,255,.38));color:#eaf0fb;border-color:var(--vd-bd, rgba(255,255,255,.7))}
  .brand img{height:32px;width:auto;display:block}
  .brand,.badge{white-space:nowrap}
  :host(.pagina) .body,:host(.pagina) .dock{padding-left:max(18px,calc((100% - 1160px)/2));padding-right:max(18px,calc((100% - 1160px)/2))}
  .frio{flex:1;overflow-y:auto;padding:16px max(12px,calc((100% - 1160px)/2))}
  .frio[hidden]{display:none}
  .dock.oculto{display:none !important}
  [hidden]{display:none!important}
  .tabs{display:flex;gap:4px;background:var(--soft);border-radius:99px;padding:4px}
  .tab{font:inherit;font-size:13.5px;font-weight:600;border:0;background:transparent;color:var(--ink2);border-radius:99px;padding:8px 16px;cursor:pointer}
  .tab[aria-selected="true"]{background:var(--ink);color:var(--bg)}
  .pri{display:grid;grid-template-columns:30px 1fr;gap:12px;align-items:center}
  .pri b{width:30px;height:30px;border-radius:99px;background:var(--ink);color:var(--bg);display:grid;place-items:center}
  .pri span{font-size:14px;font-weight:650;line-height:1.25}
  .pri small{display:block;font-size:12px;font-weight:500;color:var(--ink3)}
  .tw{overflow-x:auto}
  .mt{width:100%;border-collapse:collapse;font-size:13.5px;min-width:620px;font-variant-numeric:tabular-nums}
  .mt th,.mt td{padding:10px 8px;text-align:right;border-bottom:1px solid var(--line)}
  .mt thead th{font-size:11px;color:var(--ink3);font-weight:700;text-transform:uppercase;letter-spacing:.04em}
  .mt th:first-child{text-align:left} .mt tbody th{font-weight:650} .mt tbody tr:last-child>*{border-bottom:0}
  .sube{color:var(--bad);font-weight:700} .va{color:var(--ink2)}
  .gtop{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
  .gtop .lg2{margin:0}
  .av{font-size:12.5px;font-weight:650;background:var(--soft);border-radius:99px;padding:6px 13px}
  .gt{overflow-x:auto;padding-bottom:6px}
  .gtg{min-width:940px;display:grid;gap:4px}
  .gtr{display:grid;grid-template-columns:minmax(250px,1fr) 128px repeat(12,34px);align-items:center;border-radius:20px}
  .gtr:not(.gth){background:var(--soft);padding:5px 0}
  .gth>span{font-size:10.5px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.05em;padding-left:14px}
  .gth>.gtm{padding:4px 0;text-align:center;border-radius:99px} .gth>.gtm.hoy{background:var(--ink);color:var(--bg)}
  .gtt{font-size:12.5px;line-height:1.3;color:var(--ink);padding:0 10px 0 14px}
  .gtt em{display:block;font-style:normal;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3)}
  .material-symbols-rounded{font-family:'Material Symbols Rounded';font-weight:400;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;direction:ltr;font-feature-settings:'liga'}
  .gtt{position:relative;padding-right:46px}
  .gtx{position:absolute;right:6px;top:50%;transform:translateY(-50%)}
  .gtin{font:inherit;font-size:12px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:99px;padding:7px 10px;width:120px;min-width:0}
  .gtc{display:flex;justify-content:center;padding:0 1px}
  .gtb{font:inherit;font-size:12px;font-weight:800;color:#fff;width:100%;height:28px;border-radius:99px;border:1px solid var(--line);background:var(--card);cursor:pointer;padding:0}
  .gtb:hover:not([disabled]){border-color:var(--ink3)}
  .gtb[disabled]{cursor:default}
  .gtb.p{background:var(--prog);border-color:var(--prog)} .gtb.h{background:var(--ok);border-color:var(--ok)}
  .gtc.hoy .gtb{box-shadow:0 0 0 2px var(--ink)}
  .gadd{display:flex;gap:8px;margin-top:12px}
  .gadd input,textarea{font:inherit;font-size:13.5px;color:var(--ink);background:var(--soft);border:1px solid var(--line);min-width:0}
  .gadd input{flex:1;border-radius:99px;padding:10px 16px}
  textarea{width:100%;border-radius:20px;padding:12px 16px;resize:vertical}
  input:focus-visible,textarea:focus-visible{outline:3px solid var(--info);outline-offset:2px}
  .btn2{font:inherit;border:0;background:var(--soft);color:var(--ink);border-radius:99px;padding:10px 18px;font-weight:650;cursor:pointer}
  @media(max-width:600px){.tabs{order:3;flex:1 1 100%}.tab{flex:1;padding:8px 6px}.dock [data-imprimir]{display:none}}
  .pasos{position:sticky;top:-16px;z-index:5;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;background:rgba(241,244,248,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);padding:10px 4px;margin-top:6px;border-radius:999px}
  :host(.dark) .pasos{background:rgba(0,0,0,.7)}
  .pasos::-webkit-scrollbar{display:none}
  .pasos button{font:inherit;font-size:12.5px;font-weight:600;flex:none;display:flex;align-items:center;gap:7px;border:1px solid var(--line);background:var(--card);color:var(--ink2);border-radius:99px;padding:6px 12px 6px 6px;cursor:pointer}
  .pasos button b,h2 i{width:22px;height:22px;border-radius:99px;background:var(--ink);color:var(--bg);display:grid;place-items:center;font-size:11.5px;font-style:normal;font-weight:750;letter-spacing:0}
  .pasos button b{background:rgba(15,23,42,.1);color:inherit}
  :host(.dark) .pasos button b{background:rgba(255,255,255,.16)}
  .pasos button:hover{border-color:var(--ink3)}
  [data-vista="plan"] h2{align-items:center;scroll-margin-top:58px}
  .stack{display:grid;gap:14px}
  .stack .lbl{margin-bottom:10px}
  .mt.corta{min-width:380px} .mt.epv{min-width:420px}
  .mt.epv td{padding:5px 8px}
  .mt.epv input{font:inherit;font-size:13.5px;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:99px;padding:6px 10px;width:92px;text-align:center}
  .cob{font-weight:700}
  /* Modo panel: vive DENTRO de index.html (sección «Mi unidad» de la botonera), sin ventana propia ni botonera propia.
     Las acciones (imprimir, devolver, enviar, guardar) las muestra la píldora de acciones inferior de la página. */
  :host(.en-panel){display:block;width:100%}
  :host(.en-panel) .ov{position:static;inset:auto;z-index:auto;background:none;padding:0;display:block}
  :host(.en-panel) .shell{width:100%;border-radius:0;background:transparent;overflow:visible}
  :host(.en-panel) .top{margin:0 0 12px;padding:8px 14px;border-radius:999px;background:var(--card);border:1px solid var(--line);box-shadow:0 1px 3px rgba(15,23,42,.06);position:static}
  :host(.en-panel) .tabs{background:var(--soft)}
  :host(.en-panel) .body{overflow:visible;padding:0 0 120px}
  :host(.en-panel) .frio{overflow:visible;padding:0 0 120px}
  :host(.en-panel) .dock{display:none !important}
  :host(.en-panel.dark) .top{background:rgba(15,23,42,.55);border-color:rgba(255,255,255,.12)}
  @media(max-width:700px){:host(.en-panel) .top{border-radius:26px;flex-wrap:wrap}:host(.en-panel) .tabs{flex:1 1 100%;order:3}}
  .tiles.tres{grid-template-columns:repeat(3,1fr);margin-top:14px}
  .tiles.cuatro{grid-template-columns:repeat(4,1fr)}
  .lbl+.tiles.tres{margin-top:0}
  .campos{display:grid;gap:14px}
  .campos.tres{grid-template-columns:repeat(3,1fr)}
  .campos.cuatro{grid-template-columns:repeat(4,1fr);margin-top:16px}
  .cp{display:grid;gap:6px;font-size:12.5px;font-weight:650;color:var(--ink2);min-width:0}
  .card>.cp{margin-top:16px} .card>.cp:first-child{margin:0 0 16px}
  .cp input{font:inherit;font-size:13.5px;font-weight:500;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:99px;padding:10px 16px;width:100%;min-width:0}
  .cp textarea{font-weight:500}
  .mapabox{display:grid;grid-template-columns:1.35fr 1fr;gap:18px;align-items:start}
  .mapa{display:block;width:100%;height:auto;background:var(--soft);border-radius:20px}
  .mapa [data-riesgo]{cursor:pointer}
  .areas{display:grid;gap:6px;max-height:430px;overflow-y:auto;padding-right:4px}
  .ar{font:inherit;display:grid;grid-template-columns:28px 1fr;gap:10px;align-items:center;text-align:left;border:0;background:var(--soft);color:var(--ink);border-radius:99px;padding:5px 12px 5px 5px;cursor:pointer}
  .ar[disabled]{cursor:default}
  .ar i{width:28px;height:28px;border-radius:99px;display:grid;place-items:center;color:#fff;font-style:normal;font-size:11px;font-weight:750}
  .ar span{font-size:12.5px;font-weight:600;line-height:1.2;min-width:0}
  .ar small{display:block;font-size:11px;font-weight:500;color:var(--ink3)}
  details{margin-top:12px} summary{font-size:13px;font-weight:650;color:var(--ink2);cursor:pointer}
  @media(max-width:860px){.mapabox,.campos.tres{grid-template-columns:1fr}.campos.cuatro,.tiles.cuatro{grid-template-columns:repeat(2,1fr)}.tiles.tres{grid-template-columns:1fr}.areas{max-height:300px}}
  .edo{display:grid;gap:6px;background:var(--card);border-radius:var(--r);padding:16px 20px;margin-bottom:14px}
  .edo>b{display:flex;align-items:center;gap:10px;font-size:14.5px}
  .edo>b i,.pu em i{width:11px;height:11px;border-radius:99px;flex:none}
  .edo>span{font-size:13.5px;color:var(--ink2)} .edo strong{color:var(--ink)}
  .edo .cp{margin-top:8px}
  .edob{display:flex;gap:8px;flex-wrap:wrap}
  .pres{display:grid;gap:4px;padding:14px 20px;background:var(--card);border-radius:var(--r)} .pres .lbl{margin:0} .pres .lg2{margin-top:4px} .pres b{color:var(--ink)}
  .plista{display:grid;gap:6px;padding:12px}
  .pu{font:inherit;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;border:0;background:var(--soft);color:var(--ink);border-radius:99px;padding:9px 18px;cursor:pointer}
  .pu span{font-size:13.5px;font-weight:600;min-width:0} .pu small{display:block;font-size:11px;font-weight:500;color:var(--ink3)}
  .pu em{display:flex;align-items:center;gap:8px;font-style:normal;font-size:12.5px;color:var(--ink2);text-align:right}
  @media(prefers-reduced-motion:no-preference){.chip,.btn,.tab,.gtb,.btn2{transition:background .15s,border-color .15s,opacity .15s}}
  `;

  /* ───────────────────────────── red + ventana ───────────────────────────── */
  let cfg = null, host = null, state = null;
  const permisos = () => permisosPlan(role(), state.meta ? state.meta.estado || 'borrador' : null, !!state.meta);
  const puedeEditar = () => { const p = permisos(); return p.editar || p.avance; };

  async function cargarPlan(clues, anio) {
    try {
      const { data, error } = await cfg.getClient().from('diagnostico_plan').select('datos,estado,observaciones,enviado_por,enviado_at,validado_por,validado_at').eq('clues', clues).eq('anio', anio);
      if (error) throw error;
      const f = (data && data[0]) || null;
      return { datos: (f && f.datos) || null, meta: f, ok: true };
    } catch (e) { console.warn('[DiagnosticoUnidad] plan', e && e.message); return { datos: null, meta: null, ok: false }; }
  }

  const isDark = () => { const d = document.documentElement; return d.classList.contains('dark') || d.dataset.theme === 'dark' || document.body.classList.contains('dark'); };
  const role = () => String((cfg && cfg.getUser() && cfg.getUser().rol) || '').trim().toUpperCase();
  const toast = (m, k) => { if (cfg && cfg.toast) cfg.toast(m, k); };

  async function cargar(clues) {
    const { data, error } = await cfg.getClient().rpc('get_diagnostico_unidad', { p_clues: clues });
    if (error) throw error;
    return data;
  }
  async function cargarCompromisos(clues, anio, mes) {
    try {
      const { data, error } = await cfg.getClient().from('diagnostico_compromisos').select('grupo,causas,compromisos').eq('clues', clues).eq('anio', anio).eq('mes', mes);
      if (error) throw error;
      return Object.fromEntries((data || []).map((r) => [r.grupo, { causas: r.causas || [], compromisos: r.compromisos || [] }]));
    } catch (e) { console.warn('[DiagnosticoUnidad] compromisos', e && e.message); return {}; }
  }
  async function listaUnidades() {
    if (role() === 'MUNICIPAL') {
      const r = await cfg.getClient().rpc('diagnostico_plan_unidades', { p_anio: new Date().getFullYear() });
      if (r.error) throw r.error;
      return r.data || [];
    }
    const { data, error } = await cfg.getClient().from('unidades_medicas').select('clues,nombre,municipio').order('clues', { ascending: true });
    if (error) throw error;
    const hosp = ['QTSSA001740', 'QTSSA002901'];
    return (data || []).filter((u) => !hosp.includes(u.clues));
  }

  // Modo página (mi-unidad.html): no se cierra con Escape ni con clic fuera, y avisa antes de perder cambios
  function salir() {
    if (state && state.pagina) { window.location.href = state.pagina.volver || 'index.html'; return; }
    close();
  }
  function antesDeSalir(e) {
    const b = host && host.shadowRoot.querySelector('[data-guardar]');
    if (state && state.pagina && b && b.offsetParent && !b.disabled) { e.preventDefault(); e.returnValue = ''; }
  }
  function ponFrio(ver) {
    const sh = host.shadowRoot, f = sh.querySelector('[data-frio]');
    if (!f) return;
    f.hidden = !ver;
    sh.querySelector('.body').style.display = ver ? 'none' : '';
    sh.querySelector('.dock').classList.toggle('oculto', ver);
    sh.querySelector('[data-corte]').style.display = ver ? 'none' : '';
    if (ver && !f.dataset.montado) { f.dataset.montado = '1'; state.pagina.frio(f.firstElementChild); }
    if (ver) sh.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === 'frio')));
  }
  // Red de frío se levanta cada seis meses: la unidad la ve solo en junio y diciembre
  const temporadaFrio = (hoy) => [5, 11].includes((hoy || new Date()).getMonth());
  // Lo que alguien tiene pendiente con los planes de trabajo, en una frase (o null)
  async function pendiente(client, rol, clues, hoy) {
    const d = hoy || new Date(), anio = anioPlan({ M: d.getMonth() + 1, y: d.getFullYear() });
    if (rol === 'UNIDAD' && clues) {
      const { data } = await client.from('diagnostico_plan').select('estado').eq('clues', clues).eq('anio', anio);
      return data && data[0] && data[0].estado === 'devuelto' ? 'Te devolvieron tu plan de trabajo' : null;
    }
    if (rol === 'MUNICIPAL') {
      const { data } = await client.rpc('diagnostico_plan_unidades', { p_anio: anio });
      const n = (data || []).filter((u) => u.estado === 'enviado').length;
      return n ? (n === 1 ? '1 plan de trabajo por validar' : n + ' planes de trabajo por validar') : null;
    }
    return null;
  }

  function close() {
    if (host) { host.remove(); host = null; }
    document.removeEventListener('keydown', onKey, true);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  async function pinta(clues) {
    const root = host.shadowRoot, body = root.querySelector('.body'), dock = root.querySelector('.dock');
    body.innerHTML = '<div class="msg" role="status">Calculando el diagnóstico…</div>'; dock.style.display = 'none';
    const mio = ++state.token;
    state.clues = clues;
    try {
      const raw = await cargar(clues);
      if (mio !== state.token || !host) return;
      const D = prepara(raw), a = analiza(D);
      const [saved, pg] = a.sinPob ? [{}, { datos: null, meta: null, ok: true }] : await Promise.all([cargarCompromisos(clues, D.y, D.M), cargarPlan(clues, anioPlan(D))]);
      if (mio !== state.token || !host) return;
      state.planBase = pg.datos; state.meta = pg.meta; state.devolviendo = false; state.planOk = pg.ok; state.plan = armaPlan(pg.datos, {}); state.planGuardado = JSON.stringify(state.plan);
      state.eleg = {}; state.D = D; state.a = a; state.clues = clues;
      body.innerHTML = `<div data-vista="diag">${contenidoHtml(a, saved)}</div><div data-vista="plan" hidden></div><div data-vista="unidades" hidden></div>`;
      root.querySelector('[data-corte]').textContent = `Corte: ${MESN[D.M - 1]} ${D.y}`;
      // lo ya guardado
      Object.entries(saved).forEach(([g, v]) => { state.eleg[`c|${g}`] = v.causas.slice(); state.eleg[`m|${g}`] = v.compromisos.slice(); });
      state.guardado = JSON.stringify(state.eleg);
      ponVista(state.vista);
      body.querySelectorAll('.chips').forEach((c) => c.addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on'));
        state.eleg[c.dataset.k] = [...c.querySelectorAll('.chip.on')].map((x) => x.textContent);
        actualizaDock();
      }));
      enlazaPlan(body.querySelector('[data-vista="plan"]'));
      body.querySelector('[data-vista="unidades"]').addEventListener('click', (e) => {
        const b = e.target.closest('[data-abrir]'); if (!b) return;
        state.vista = 'plan';
        const sel = root.querySelector('select'); if (sel) sel.value = b.dataset.abrir;
        pinta(b.dataset.abrir);
      });
      body.scrollTop = 0;
      dock.style.display = a.sinPob ? 'none' : 'flex';
      actualizaDock();
    } catch (e) {
      if (mio !== state.token || !host) return;
      console.warn('[DiagnosticoUnidad]', e);
      body.innerHTML = `<div class="msg" role="alert">No se pudo calcular el diagnóstico. ${esc((e && e.message) || '')}</div>`;
    }
  }


  function pintaPlan() {
    const root = host.shadowRoot, el = root.querySelector('[data-vista="plan"]'), body = root.querySelector('.body');
    const y = body.scrollTop, lista = el.querySelector('.areas'), yl = lista ? lista.scrollTop : 0;
    const p = permisos();
    el.innerHTML = avisoEstadoHtml(state.meta, role(), state.devolviendo) + planHtml(state.a, state.plan, p.editar && state.planOk, new Date(), state.extra, p.avance && state.planOk);
    body.scrollTop = y;
    const l2 = el.querySelector('.areas'); if (l2) l2.scrollTop = yl;
    actualizaDock();
  }

  const fijos = {};
  function archivoFijo(nombre) {
    if (!fijos[nombre]) fijos[nombre] = fetch(`assets/zonas/${nombre}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete fijos[nombre]; throw e; });
    return fijos[nombre];
  }
  /** Lo que el plan toma de otros módulos (red de frío, colonias, escuelas). Se pide la primera vez que se abre la pestaña. */
  function cargaExtra() {
    if (state.extraDe === state.D.id) return;
    const clues = state.D.id, x = state.extra = {};
    state.extraDe = clues;
    const pon = (k, p, sinDato) => p.catch((e) => { console.warn('[DiagnosticoUnidad]', k, e && e.message); return sinDato; }).then((v) => {
      if (!host || state.extra !== x || state.D.id !== clues) return;
      x[k] = v;
      if (state.vista === 'plan') pintaPlan();
    });
    pon('frio', Promise.resolve().then(() => cfg.getClient().from('red_frio_equipos').select('tipo,datos').eq('clues', clues)).then((r) => { if (r.error) throw r.error; return r.data || []; }), []);
    pon('ero', archivoFijo('ero.json').then((e) => (e.unidades || {})[clues] || null), null);
    pon('escuelas', archivoFijo('escuelas.json'), null);
  }
  async function pintaUnidades() {
    const el = host.shadowRoot.querySelector('[data-vista="unidades"]'), anio = anioPlan(state.D);
    el.innerHTML = unidadesPlanHtml(null, anio);
    try {
      const { data, error } = await cfg.getClient().rpc('diagnostico_plan_unidades', { p_anio: anio });
      if (error) throw error;
      el.innerHTML = unidadesPlanHtml(data || [], anio);
    } catch (e) { console.warn('[DiagnosticoUnidad] planes', e); el.innerHTML = '<div class="msg" role="alert">No se pudo consultar la lista de planes. Intenta de nuevo.</div>'; }
  }
  async function cambiaEstado(accion, observaciones) {
    const D = state.D, avisos = { enviar: 'Plan enviado a tu municipio para su visto bueno', validar: 'Plan validado', devolver: 'Plan devuelto a la unidad' };
    try {
      const c = cfg.getClient();
      const { error } = await c.rpc('diagnostico_plan_estado', { p_clues: D.id, p_anio: anioPlan(D), p_accion: accion, p_observaciones: observaciones || null });
      if (error) throw error;
      const pg = await cargarPlan(D.id, anioPlan(D));
      if (!host || state.D !== D) return;
      if (pg.ok) state.meta = pg.meta;
      state.devolviendo = false;
      toast(avisos[accion], 'good');
    } catch (e) {
      console.warn('[DiagnosticoUnidad] estado', e);
      toast((e && e.message) || 'No se pudo actualizar el plan. Intenta de nuevo.', 'bad');
    }
    if (host && state.vista === 'plan') pintaPlan();
  }
  function ponVista(v) {
    state.vista = v;
    const root = host.shadowRoot;
    root.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === v)));
    root.querySelectorAll('[data-vista]').forEach((e) => { e.hidden = e.dataset.vista !== v; });
    if (v === 'plan' && state.a) {
      // lo elegido en el diagnóstico entra al cronograma al abrir el plan
      // en un plan enviado o validado no se agregan actividades por su cuenta
      state.plan = armaPlan(state.plan, permisos().editar ? state.eleg : {});
      cargaExtra();
      pintaPlan();
    } else if (state.a) { if (v === 'unidades') pintaUnidades(); actualizaDock(); }
  }
  function enlazaPlan(el) {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-cancela-devolver]')) { state.devolviendo = false; pintaPlan(); return; }
      if (e.target.closest('[data-confirma-devolver]')) {
        const t = el.querySelector('[data-obs]'), obs = t.value.trim();
        if (!obs) { t.focus(); toast('Escribe qué debe corregir la unidad', 'bad'); return; }
        cambiaEstado('devolver', obs);
        return;
      }
      const rz = e.target.closest('[data-riesgo]');
      if (rz && !rz.disabled) {
        if (!permisos().editar) return;
        const k = rz.dataset.riesgo, sig = { undefined: 'b', b: 'm', m: 'a' }[state.plan.riesgo[k]];
        if (sig) state.plan.riesgo[k] = sig; else delete state.plan.riesgo[k];
        pintaPlan();
        return;
      }
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.paso) {
        const h2 = el.querySelector('#paso' + b.dataset.paso);
        if (h2) h2.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        return;
      }
      const acts = state.plan.acts;
      if (b.dataset.mes) {
        const x = acts[Number(b.dataset.fila)], m = b.dataset.mes, v = x.m[m];
        if (permisos().avance) { if (!v) return; x.m[m] = v === 'p' ? 'h' : 'p'; }
        else if (!v) x.m[m] = 'p'; else if (v === 'p') x.m[m] = 'h'; else delete x.m[m];
        const sc = el.querySelector('.gt').scrollLeft;
        pintaPlan();
        el.querySelector('.gt').scrollLeft = sc;
        const otra = el.querySelector(`[data-fila="${b.dataset.fila}"][data-mes="${m}"]`); if (otra) otra.focus({ preventScroll: true });
      } else if (b.dataset.quitar != null) {
        acts.splice(Number(b.dataset.quitar), 1); pintaPlan();
      } else if (b.hasAttribute('data-agregar')) {
        const inp = el.querySelector('[data-nueva]'), t = inp.value.trim();
        if (!t) { inp.focus(); return; }
        acts.push({ id: 'p:' + Date.now(), e: 'Propia', t, r: '', m: {} }); pintaPlan();
      }
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('[data-nueva]')) { e.preventDefault(); el.querySelector('[data-agregar]').click(); }
    });
    el.addEventListener('input', (e) => {
      if (e.target.dataset.resp != null) state.plan.acts[Number(e.target.dataset.resp)].r = e.target.value;
      else if (e.target.hasAttribute('data-recursos')) state.plan.recursos = e.target.value;
      else if (e.target.dataset.campo) {
        const k = e.target.dataset.campo;
        if (e.target.value) state.plan.campos[k] = e.target.value; else delete state.plan.campos[k];
      }
      else return;
      actualizaDock();
    });
  }
  async function guardarPlan() {
    const D = state.D, user = cfg.getUser() || {}, foto = JSON.stringify(state.plan);
    const btn = host.shadowRoot.querySelector('[data-guardar]'); btn.disabled = true;
    try {
      const { error } = await cfg.getClient().from('diagnostico_plan').upsert([{ clues: D.id, anio: anioPlan(D), datos: JSON.parse(foto), usuario: user.usuario || null, updated_at: new Date().toISOString() }], { onConflict: 'clues,anio' });
      if (error) throw error;
      state.planGuardado = foto; state.planBase = JSON.parse(foto);
      if (!state.meta) state.meta = { estado: 'borrador' };
      toast('Plan de trabajo guardado', 'good');
      if (state.vista === 'plan') pintaPlan();
    } catch (e) { console.warn('[DiagnosticoUnidad] guardar plan', e); toast('No se pudo guardar el plan de trabajo. Intenta de nuevo.', 'bad'); }
    actualizaDock();
  }
  function imprimirPlan() {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.append(f);
    const d = f.contentDocument;
    d.open();
    d.write(documentoPlan(state.a, state.plan, state.extra, state.meta, state.eleg, new Date()));
    d.close();
    f.contentWindow.addEventListener('afterprint', () => f.remove());
    setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); }, 150);
  }

  function gruposConCompromiso() { return Object.keys(state.eleg).filter((k) => k[0] === 'm' && state.eleg[k].length).length; }
  function actualizaDock() {
    const root = host.shadowRoot, n = gruposConCompromiso(), cambio = JSON.stringify(state.eleg) !== state.guardado;
    const enPlan = state.vista === 'plan', btn = root.querySelector('[data-guardar]');
    root.querySelector('.dock').style.display = state.a.sinPob || state.vista === 'unidades' ? 'none' : 'flex';
    root.querySelector('[data-imprimir]').hidden = !enPlan;
    const p = permisos(), limpio = JSON.stringify(state.plan) === state.planGuardado;
    const acc = root.querySelector('[data-estado]'), dev = root.querySelector('[data-devolver]');
    acc.hidden = !(enPlan && state.planOk && (p.validar || p.enviar));
    acc.dataset.accion = p.validar ? 'validar' : 'enviar';
    { const t = p.validar ? 'Dar visto bueno' : 'Enviar a mi municipio'; acc.title = t; acc.setAttribute('aria-label', t); acc.firstElementChild.textContent = p.validar ? 'verified' : 'send'; }
    acc.disabled = !p.validar && !limpio;
    dev.hidden = !(enPlan && state.planOk && p.devolver) || state.devolviendo;
    btn.hidden = enPlan && !puedeEditar();
    { const t = enPlan ? 'Guardar plan de trabajo' : 'Guardar compromisos del mes'; btn.title = t; btn.setAttribute('aria-label', t); }
    if (enPlan) {
      const pendiente = JSON.stringify(state.plan) !== state.planGuardado || !state.planBase;
      root.querySelector('[data-dock-txt]').textContent = !state.planOk ? 'No se pudo leer el plan guardado. Cierra y vuelve a abrir antes de editarlo.' : !puedeEditar() ? 'Plan de trabajo de la unidad (solo consulta).' : !state.planBase ? 'Plan sugerido. Ajústalo a la unidad y guárdalo.' : pendiente ? 'Tienes cambios sin guardar.' : 'Plan guardado.';
      btn.disabled = !(puedeEditar() && state.planOk && pendiente);
      const av = avancePlan(state.plan), e = root.querySelector('[data-avance]'); if (e) e.textContent = `${av.hechas} de ${av.total} cumplidas · ${av.pct}%`;
      return;
    }
    root.querySelector('[data-dock-txt]').textContent = n ? `${n} prioridad${n > 1 ? 'es' : ''} con compromiso elegido${cambio ? '' : ' · guardado'}.` : 'Elige la causa y el compromiso de cada prioridad.';
    root.querySelector('[data-guardar]').disabled = !cambio;
  }

  async function guardar() {
    const D = state.D, user = cfg.getUser() || {};
    const grupos = [...new Set(Object.keys(state.eleg).map((k) => k.split('|')[1]))];
    const filas = grupos.map((g) => ({ clues: D.id, anio: D.y, mes: D.M, grupo: g, causas: state.eleg[`c|${g}`] || [], compromisos: state.eleg[`m|${g}`] || [], usuario: user.usuario || null, updated_at: new Date().toISOString() }));
    const btn = host.shadowRoot.querySelector('[data-guardar]'); btn.disabled = true;
    try {
      const vacias = filas.filter((f) => !f.causas.length && !f.compromisos.length).map((f) => f.grupo);
      const llenas = filas.filter((f) => f.causas.length || f.compromisos.length);
      const c = cfg.getClient();
      if (llenas.length) { const { error } = await c.from('diagnostico_compromisos').upsert(llenas, { onConflict: 'clues,anio,mes,grupo' }); if (error) throw error; }
      if (vacias.length) { const { error } = await c.from('diagnostico_compromisos').delete().eq('clues', D.id).eq('anio', D.y).eq('mes', D.M).in('grupo', vacias); if (error) throw error; }
      state.guardado = JSON.stringify(state.eleg);
      toast('Compromisos del mes guardados', 'good');
    } catch (e) { console.warn('[DiagnosticoUnidad] guardar', e); toast('No se pudieron guardar los compromisos. Intenta de nuevo.', 'bad'); }
    actualizaDock();
  }

  async function open(opts) {
    if (!cfg) return;
    close();
    const user = cfg.getUser() || {};
    const propia = role() === 'UNIDAD';
    // Modo panel (opts.montar): se dibuja dentro de index.html, en ese contenedor; con ventana propia y botonera propia solo en
    // la página aparte (mi-unidad.html, móvil) o en la ventana emergente.
    const montar = (opts && opts.montar) || null;
    const enPanel = !!montar;
    const pagina = enPanel ? Object.assign({ panel: true }, (opts && opts.pagina) || {}) : ((opts && opts.pagina) || null);
    const enPagina = !!pagina && !enPanel;
    let clues = (opts && opts.clues) || user.clues;
    host = document.createElement('div'); host.id = 'diagnosticoUnidadHost';
    host.classList.toggle('dark', isDark());
    host.classList.toggle('pagina', enPagina);
    host.classList.toggle('en-panel', enPanel);
    const root = host.attachShadow({ mode: 'open' });
    const st = document.createElement('style'); st.textContent = CSS; root.append(st);
    { const dg = document.createElement('link'); dg.rel = 'stylesheet'; dg.href = 'dock_glass.css?v=47'; root.append(dg); }
    if (enPagina) { const lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'volver.css?v=5'; root.append(lk); }
    const tmp = document.createElement('div');
    const tab = (t, txt, ico, sel) => enPagina
      ? `<button class="tab hoja-tab" type="button" role="tab" data-tab="${t}" aria-selected="${sel}"><span class="material-symbols-rounded" aria-hidden="true">${ico}</span><span class="hoja-nombre">${txt}</span></button>`
      : `<button class="tab" type="button" role="tab" data-tab="${t}" aria-selected="${sel}">${txt}</button>`;
    const tabsHtml = `<div class="tabs${enPagina ? ' dock-hojas' : ''}" role="tablist">${tab('diag', 'Diagnóstico', 'monitoring', true)}${tab('plan', 'Plan de trabajo', 'assignment', false)}${propia ? '' : tab('unidades', 'Planes por unidad', 'groups', false)}${pagina && pagina.frio ? tab('frio', 'Red de frío', 'ac_unit', false) : ''}</div>`;
    const ico = (n) => `<span class="material-symbols-rounded" aria-hidden="true">${n}</span>`;
    const dockHtml = `<div class="dock${enPagina ? ' dock-acciones' : ''}" style="display:none"><span data-dock-txt></span><button class="dock-btn pdb pdb--sec" type="button" data-imprimir title="Imprimir" aria-label="Imprimir" hidden>${ico('print')}</button><button class="dock-btn pdb pdb--sec" type="button" data-devolver title="Devolver" aria-label="Devolver" hidden>${ico('undo')}</button><button class="dock-btn dock-enviar pdb pdb--ok" type="button" data-estado title="Enviar a mi municipio" aria-label="Enviar a mi municipio" hidden>${ico('send')}</button><button class="dock-btn dock-guardar pdb pdb--pri" type="button" data-guardar title="Guardar compromisos del mes" aria-label="Guardar compromisos del mes" disabled>${ico('save')}</button></div>`;
    tmp.innerHTML = `<div class="ov"><div class="shell" ${pagina ? 'role="main"' : 'role="dialog" aria-modal="true"'} aria-label="Diagnóstico de la unidad"><div class="top">${enPagina ? '<button class="volver sq-volver" type="button" data-x>Volver a SIREVAQ</button>' : ''}${enPanel ? '' : `<div class="brand">${enPagina ? '<img src="assets/marca/flor.png" alt="">' : '<div class="mark"><i></i></div>'}${enPagina ? 'Mi unidad' : 'Diagnóstico de la unidad'}</div>`}${enPagina ? '' : tabsHtml}<div class="sp"></div><span data-sel></span><span class="badge" data-corte></span>${pagina ? '' : '<button class="x" type="button" aria-label="Cerrar" data-x>×</button>'}</div>${pagina && pagina.frio ? '<div class="frio" data-frio hidden><div></div></div>' : ''}<div class="body"><div class="msg" role="status">Calculando el diagnóstico…</div></div>${enPagina ? `<nav class="dock-sis" aria-label="Secciones y acciones">${tabsHtml}${dockHtml}</nav>` : dockHtml}</div></div>`;
    root.append(tmp.firstElementChild);
    (montar || document.body).append(host);
    state = { token: 0, eleg: {}, guardado: '{}', vista: 'diag', pagina };
    if (enPagina) window.addEventListener('beforeunload', antesDeSalir);
    if (!pagina) {
      document.addEventListener('keydown', onKey, true);
      root.querySelector('.ov').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) close(); });
    }
    const botonX = root.querySelector('[data-x]');
    if (botonX) botonX.addEventListener('click', salir);
    root.querySelector('[data-guardar]').addEventListener('click', () => (state.vista === 'plan' ? guardarPlan() : guardar()));
    root.querySelector('[data-imprimir]').addEventListener('click', imprimirPlan);
    root.querySelector('[data-estado]').addEventListener('click', (e) => { e.currentTarget.disabled = true; cambiaEstado(e.currentTarget.dataset.accion); });
    root.querySelector('[data-devolver]').addEventListener('click', () => { state.devolviendo = true; pintaPlan(); const b = root.querySelector('.body'); b.scrollTop = 0; const t = root.querySelector('[data-obs]'); if (t) t.focus(); });
    root.querySelector('.tabs').addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (!t) return; if (t.dataset.tab === 'frio') { ponFrio(true); return; } ponFrio(false); if (state.a) ponVista(t.dataset.tab); else root.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', String(x === t))); });
    if (!propia) {
      try {
        const us = await listaUnidades();
        if (!host) return;
        if (!clues || !us.some((u) => u.clues === clues)) clues = us[0] && us[0].clues;
        root.querySelector('[data-sel]').innerHTML = `<select aria-label="Unidad">${us.map((u) => `<option value="${esc(u.clues)}"${u.clues === clues ? ' selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select>`;
        root.querySelector('select').addEventListener('change', (e) => pinta(e.target.value));
      } catch (e) { console.warn('[DiagnosticoUnidad] unidades', e); }
    }
    if (!clues) { root.querySelector('.body').innerHTML = '<div class="msg">Tu usuario no tiene una unidad asignada.</div>'; return; }
    await pinta(clues);
    if (host && pagina && pagina.vista && state.a) {
      const t = root.querySelector(`.tab[data-tab="${pagina.vista}"]`);
      if (t) t.click();
    }
  }

  const API = {
    temporadaFrio, pendiente,
    // Qué unidad tiene abierta el panel (para no recalcularlo si se vuelve a la misma)
    actual() { return host && state ? { clues: state.clues, montado: !!(state.pagina && state.pagina.panel) } : null; },
    init(c) { cfg = c; },
    open,
    // puras (probadas en Node)
    prepara, analiza, coberturas, anteriorComparable, paresDe, hallazgos, fraseHero, contenidoHtml, VAC, KEYS, GRUPOS,
    anioPlan, metasPlan, armaPlan, avancePlan, planHtml, indicadoresPlan, resumenFrio, areasDe, escuelasDe, permisosPlan, avisoEstadoHtml, unidadesPlanHtml, documentoPlan
  };
  root.DiagnosticoUnidad = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
