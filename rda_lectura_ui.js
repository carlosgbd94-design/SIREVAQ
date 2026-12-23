/* Panel "Lectura del corte" del esquema básico de Indicadores RDA (usa rda_analisis.js).
 * Se pinta dentro de #rdaDashboardContent, así que la exportación a imagen/ZIP lo incluye; no usa texto sr-only. */
(function () {
    'use strict';
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const NIVEL = {
        optimo: { txt: 'Óptimo', color: '#10b981', ink: '#047857', icon: 'check_circle' },
        regular: { txt: 'Regular', color: '#f59e0b', ink: '#b45309', icon: 'warning' },
        critico: { txt: 'Crítico', color: '#e11d48', ink: '#be123c', icon: 'error' }
    };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const n0 = (n) => Math.round(n).toLocaleString('es-MX');
    const p1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const corto = (s) => { s = String(s || ''); return s.length > 30 ? s.slice(0, 29) + '…' : s; };

    function tarjeta(g, unica) {
        const nv = g.nivel ? NIVEL[g.nivel] : null;
        const anualPct = g.anual > 0 ? g.eq / g.anual * 100 : 0;          // lo aplicado, contra la meta de todo el año
        const proyPct = g.proyPct || 0;
        const cortePct = g.mm12 ? 100 : (g.meta / (g.anual || 1)) * 100;   // dónde debería ir hoy
        const escala = Math.max(100, proyPct, anualPct) * 1.04;
        const w = (v) => Math.min(100, Math.max(0, v / escala * 100));
        const cierre = g.restantes === 0;
        const sobre = g.proyPct != null && g.proyPct >= 100;

        let ritmo = '';
        if (!cierre && g.ritmoNecesario != null) {
            const f = g.factorRitmo;
            ritmo = `
            <div class="rl-ritmo">
              <div><span class="rl-k">Ritmo actual</span><b>${n0(g.ritmo)}</b><span class="rl-u">/ mes</span></div>
              <div><span class="rl-k">Necesario para 100 %</span><b>${n0(g.ritmoNecesario)}</b><span class="rl-u">/ mes${f && f > 1.05 && !unica ? ` · ${p1(f)}×` : ''}</span></div>
            </div>`;
        } else if (cierre) {
            ritmo = `<div class="rl-ritmo"><div><span class="rl-k">Cierre del año</span><b>${p1(anualPct)} %</b><span class="rl-u">de la meta anual</span></div></div>`;
        }

        let sem = '';
        if (!unica && g.unidadesConMeta > 1) {
            const tot = g.unidadesConMeta;
            const seg = ['optimo', 'regular', 'critico'].filter(k => g.niveles[k] > 0)
                .map(k => `<span class="rl-seg" style="flex:${g.niveles[k]};background:${NIVEL[k].color}" title="${NIVEL[k].txt}: ${g.niveles[k]}"></span>`).join('');
            const leg = ['optimo', 'regular', 'critico'].map(k =>
                `<span class="rl-leg"><i class="rl-dot" style="background:${NIVEL[k].color}"></i>${g.niveles[k]} ${NIVEL[k].txt.toLowerCase()}${g.niveles[k] === 1 ? '' : 's'}</span>`).join('');
            sem = `<div class="rl-sub">${tot} unidades con población meta</div><div class="rl-semaforo">${seg}</div><div class="rl-legs">${leg}</div>`;
        }

        let top = '';
        if (!unica && g.topBrecha.length) {
            const max = g.topBrecha[0].brecha || 1;
            const atip = new Set(((g.atipicas && g.atipicas.lista) || []).map(x => x.clues));
            const marca = 'font-size:15px;vertical-align:-3px;margin-left:5px;cursor:help';
            top = `<div class="rl-sub">Donde más falta${g.nMitadBrecha > 0 && g.unidadesConMeta >= 6 ? ` · ${g.nMitadBrecha} unidades suman la mitad` : ''}</div>` +
                g.topBrecha.slice(0, 4).map(f => `
                <div class="rl-fila"><span class="rl-nom" title="${esc(f.nombre)} · ${esc(f.municipio)}">${esc(corto(f.nombre))}${atip.has(f.clues) ? `<span class="material-symbols-rounded" style="${marca};color:#be123c" title="Está por debajo de lo esperable para una unidad de su tamaño" aria-label="Por debajo de lo esperable para su tamaño">flag</span>` : ''}<span data-desab="${esc(f.clues)}" data-g="${g.key}"></span></span>
                <span class="rl-barra"><i style="width:${Math.max(3, f.brecha / max * 100)}%;background:${NIVEL[f.nivel].color}"></i></span>
                <span class="rl-num">−${n0(f.brecha)}${!cierre && f.necesarioMes != null ? `<small class="rl-mes" style="display:block;font-size:10px;font-weight:600;color:#64748b" title="Dosis equivalentes por mes que necesita para cerrar el año en 100 % (hoy: ${n0(f.ritmoUnidad)} al mes)">${n0(f.necesarioMes)}/mes</small>` : ''}</span></div>`).join('');
        }

        return `
        <article class="rl-card" data-rl="${g.key}">
          <header><h4>${esc(g.nombre)}</h4>${nv ? `<span class="rl-pill" style="color:${nv.ink}"><span class="material-symbols-rounded" aria-hidden="true">${nv.icon}</span>${nv.txt} · ${p1(g.avance)} %</span>` : ''}</header>
          <div class="rl-pista" aria-label="Avance contra la meta anual">
            <i class="rl-hoy" style="width:${w(anualPct)}%"></i>
            ${!cierre ? `<i class="rl-proy" style="left:${w(anualPct)}%;width:${Math.max(0, w(proyPct) - w(anualPct))}%"></i>` : ''}
            <i class="rl-marca rl-m-corte" style="left:${w(cortePct)}%" title="Meta al corte"></i>
            <i class="rl-marca rl-m-100" style="left:${w(100)}%" title="Meta anual"></i>
          </div>
          ${unica ? '' : `<div class="rl-pista-txt">
            <span><b>${p1(anualPct)} %</b> de la meta anual aplicado</span>
            ${!cierre ? `<span>Proyección al cierre: <b style="color:${sobre ? '#047857' : '#be123c'}">${p1(proyPct)} %</b></span>` : ''}
          </div>`}
          ${ritmo}${sem}${top}
        </article>`;
    }

    window.renderRdaLectura = function (fUnits, mm, anio) {
        const A = window.RdaAnalisis;
        let host = document.getElementById('rdaLecturaCorte');
        if (!A) { if (host) host.remove(); return; }
        const grid = document.getElementById('rdaAnalysisGrid');
        if (!grid) return;
        if (!host) {
            host = document.createElement('section');
            host.id = 'rdaLecturaCorte';
            host.className = 'rl';
            host.setAttribute('aria-label', 'Lectura del corte');
            grid.parentElement.insertBefore(host, grid);
        }
        const r = A.analiza(fUnits, mm, { anio });
        r.grupos.forEach(g => { g.mm12 = r.mm === 12; });
        const unica = fUnits.length <= 1;
        const tit = r.titulares.slice(0, 4);
        host.innerHTML = `
          <div class="rl-head"><h3>Lectura del corte</h3>
            <p>${unica ? `Corte a ${esc(MESES[r.mm - 1])}. Lo que aplicas al mes contra lo que necesitas para llegar al 100 % del año.`
                : `Corte a ${esc(MESES[r.mm - 1])} · ${r.mm} de 12 meses. La barra muestra lo aplicado contra la meta de <b>todo el año</b>; la franja clara es lo que sumaría si se mantiene el ritmo actual.`}</p>
            ${unica && window.openDiagnosticoUnidad && fUnits[0] && fUnits[0].clues ? `<button type="button" class="pdb pdb--sec pdb--s" data-html2canvas-ignore="true" data-rl-plan="${esc(fUnits[0].clues)}">Ver mi plan de trabajo</button>` : ''}</div>
          ${tit.length && !unica ? `<ul class="rl-tit">${tit.map(t => `<li><span class="material-symbols-rounded" aria-hidden="true">${t.icon}</span><span>${esc(t.texto)}</span></li>`).join('')}</ul>` : ''}
          <div class="rl-grid">${r.grupos.map(g => tarjeta(g, unica)).join('')}</div>`;
        host._analisis = r;
        const bp = host.querySelector('[data-rl-plan]');
        if (bp) bp.addEventListener('click', () => window.openDiagnosticoUnidad(bp.dataset.rlPlan));
        cruceDesabasto(host, r, anio);
    };
    // Cruce con existencias: en las unidades que más rezago tienen, avisa si capturaron existencia en cero de los biológicos
    // de ese grupo durante el corte. Es un dato de apoyo («capturó 0»), no una prueba de que faltó vacuna todo el mes.
    const BIOS_GRUPO = {
        menor1: [['bcg', 'BCG'], ['hepatitis_b', 'Hepatitis B'], ['hexavalente', 'Hexavalente'], ['rotavirus', 'Rotavirus'], ['neumococica_13', 'Neumo 13'], ['neumococica_20', 'Neumo 20']],
        uno: [['hexavalente', 'Hexavalente'], ['neumococica_13', 'Neumo 13'], ['neumococica_20', 'Neumo 20'], ['srp', 'SRP']],
        cuatro: [['dpt', 'DPT']]
    };
    const MES3_MIN = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    async function cruceDesabasto(host, r, anio) {
        try {
            const sb = window.supabase;
            const sitios = [...host.querySelectorAll('[data-desab]')];
            if (!sb || !anio) { sitios.forEach(e => e.remove()); return; }
            if (!sitios.length) return;
            const clues = [...new Set(sitios.map(e => e.dataset.desab))];
            const { data, error } = await sb.from('resumen_existencia_mensual').select('clues,mes,n_capturas,por_biologico')
                .in('clues', clues).gte('mes', anio + '-01-01').lte('mes', anio + '-' + String(r.mm).padStart(2, '0') + '-28');
            if (error || !Array.isArray(data) || host._analisis !== r) return;
            // Solo lo que se puede atender HOY: la última captura de existencia de la unidad quedó en cero. El historial no se muestra.
            const hoy = new Date();
            const vigente = anio === hoy.getFullYear() && r.mm >= hoy.getMonth();   // el corte es el mes en curso o el anterior
            sitios.forEach(el => {
                if (!vigente) { el.remove(); return; }
                const suyos = data.filter(x => x.clues === el.dataset.desab).sort((a, b) => String(a.mes).localeCompare(String(b.mes)));
                const ultimo = suyos[suyos.length - 1];
                const hallazgos = [];
                (BIOS_GRUPO[el.dataset.g] || []).forEach(([k, nombre]) => {
                    const tuvo = suyos.some(x => x.por_biologico && x.por_biologico[k] && Number(x.por_biologico[k].max) > 0);   // maneja ese biológico
                    if (tuvo && ultimo && ultimo.por_biologico && ultimo.por_biologico[k] && Number(ultimo.por_biologico[k].ultima) === 0) hallazgos.push(nombre);
                });
                if (hallazgos.length) {
                    const t = 'Su última captura de existencia quedó en cero: ' + hallazgos.join(', ') + '. Hay que surtirla.';
                    el.innerHTML = `<span class="material-symbols-rounded" style="font-size:15px;vertical-align:-3px;margin-left:5px;color:#b45309;cursor:help" title="${esc(t)}" aria-label="${esc(t)}">inventory_2</span>`;
                } else el.remove();
            });
        } catch (e) { console.warn('[RDA] cruce con existencias:', e); host.querySelectorAll('[data-desab]').forEach(e => e.remove()); }
    }
    // Esquemas de solo dosis: distribución, alcance por unidad y quién concentra
    window.renderRdaLecturaDosis = function (fUnits, esquema) {
        const A = window.RdaAnalisis;
        const r = A && A.analizaDosis(fUnits, esquema);
        let host = document.getElementById('rdaLecturaCorte');
        if (!r) { if (host) host.remove(); return; }
        const grid = document.getElementById('rdaAnalysisGrid');
        if (!grid) return;
        if (!host) {
            host = document.createElement('section');
            host.id = 'rdaLecturaCorte';
            host.className = 'rl';
            host.setAttribute('aria-label', 'Lectura del esquema');
            grid.parentElement.insertBefore(host, grid);
        }
        const unica = fUnits.length <= 1;
        const cards = r.bios.map(b => {
            const alc = r.unidades > 0 ? b.aplicaron / r.unidades * 100 : 0;
            const top = !unica && b.top.length ? `<div class="rl-sub">Quién más aplicó</div>` + b.top.map(f => `
                <div class="rl-fila"><span class="rl-nom" title="${esc(f.nombre)} · ${esc(f.municipio)}">${esc(corto(f.nombre))}</span>
                <span class="rl-barra"><i style="width:${Math.max(4, f.dosis / b.top[0].dosis * 100)}%;background:#0284c7"></i></span>
                <span class="rl-num">${n0(f.dosis)}</span></div>`).join('') : '';
            return `<article class="rl-card">
              <header><h4>${esc(b.label)}</h4><span class="rl-pill" style="color:#0f172a">${p1(b.share)} % del esquema</span></header>
              <div class="rl-ritmo"><div><span class="rl-k">Dosis</span><b>${n0(b.total)}</b></div>
              ${unica ? '' : `<div><span class="rl-k">Unidades que aplicaron</span><b>${b.aplicaron}</b><span class="rl-u">de ${r.unidades}</span></div>`}</div>
              ${unica ? '' : `<div class="rl-pista" aria-label="Alcance en unidades"><i class="rl-hoy" style="width:${alc}%;border-radius:6px"></i></div>
              <div class="rl-pista-txt"><span><b>${p1(alc)} %</b> de las unidades registran dosis${b.sin ? ` · ${b.sin} sin dosis` : ''}</span></div>`}
              ${top}</article>`;
        }).join('');
        const muni = !unica && r.municipios.length > 1 ? `<div class="rl-sub" style="margin-top:18px">Dosis por municipio</div>` + r.municipios.map(m => `
            <div class="rl-fila rl-fila-m"><span class="rl-nom">${esc(m.municipio)}</span>
            <span class="rl-barra"><i style="width:${r.total > 0 ? Math.max(2, m.dosis / r.municipios[0].dosis * 100) : 0}%;background:#0369a1"></i></span>
            <span class="rl-num">${n0(m.dosis)} · ${r.total > 0 ? p1(m.dosis / r.total * 100) : '0,0'} %</span></div>`).join('') : '';
        host.innerHTML = `
          <div class="rl-head"><h3>Lectura del esquema</h3>
            <p>Este esquema no tiene población meta: se lee cuánto pesa cada biológico, cuántas unidades lo aplican y quién concentra las dosis.</p></div>
          ${r.titulares.length ? `<ul class="rl-tit">${r.titulares.map(t => `<li><span class="material-symbols-rounded" aria-hidden="true">${t.icon}</span><span>${esc(t.texto)}</span></li>`).join('')}</ul>` : ''}
          <div class="rl-grid rl-grid-d">${cards}</div>${muni}`;
        host._analisis = r;
    };
    // Vista "Por biológico" del esquema básico: un biológico por tarjeta, del más rezagado al más avanzado
    window.renderRdaLecturaBio = function (fUnits, mm) {
        const A = window.RdaAnalisis;
        const r = A && A.analizaBiologicos(fUnits, mm);
        let host = document.getElementById('rdaLecturaCorte');
        if (!r || !r.bios.length) { if (host) host.remove(); return; }
        const grid = document.getElementById('rdaAnalysisGrid');
        if (!grid) return;
        if (!host) {
            host = document.createElement('section');
            host.id = 'rdaLecturaCorte';
            host.className = 'rl';
            host.setAttribute('aria-label', 'Lectura por biológico');
            grid.parentElement.insertBefore(host, grid);
        }
        const unica = fUnits.length <= 1;
        const cards = r.orden.map(b => {
            const nv = NIVEL[b.nivel];
            const tot = b.unidadesConMeta;
            const sem = !unica && tot > 1 ? `<div class="rl-semaforo" style="margin-top:12px">${['optimo', 'regular', 'critico'].filter(k => b.niveles[k] > 0)
                .map(k => `<span class="rl-seg" style="flex:${b.niveles[k]};background:${NIVEL[k].color}" title="${NIVEL[k].txt}: ${b.niveles[k]}"></span>`).join('')}</div>
                <div class="rl-legs">${['optimo', 'regular', 'critico'].map(k => `<span class="rl-leg"><i class="rl-dot" style="background:${NIVEL[k].color}"></i>${b.niveles[k]} ${NIVEL[k].txt.toLowerCase()}${b.niveles[k] === 1 ? '' : 's'}</span>`).join('')}</div>` : '';
            const top = !unica && b.peores.length ? `<div class="rl-sub">Donde más falta</div>` + b.peores.map(f => `
                <div class="rl-fila"><span class="rl-nom" title="${esc(f.nombre)} · ${esc(f.municipio)}">${esc(corto(f.nombre))}</span>
                <span class="rl-barra"><i style="width:${Math.max(4, f.brecha / b.peores[0].brecha * 100)}%;background:${NIVEL[f.nivel].color}"></i></span>
                <span class="rl-num">−${n0(f.brecha)}</span></div>`).join('') : '';
            return `<article class="rl-card">
              <header><h4>${esc(b.nombre)}</h4><span class="rl-pill" style="color:${nv.ink}"><span class="material-symbols-rounded" aria-hidden="true">${nv.icon}</span>${nv.txt} · ${p1(b.avance)} %</span></header>
              <div class="rl-pista"><i class="rl-hoy" style="width:${Math.min(100, b.avance)}%;border-radius:6px;background:${nv.color}"></i><i class="rl-marca rl-m-100" style="left:100%"></i></div>
              <div class="rl-pista-txt"><span><b>${n0(b.dosis)}</b> dosis de <b>${n0(b.meta)}</b> de meta al corte${b.multi ? ' · suma las 3 dosis del esquema' : ''}</span></div>
              ${sem}${top}</article>`;
        }).join('');
        host.innerHTML = `
          <div class="rl-head"><h3>Lectura por biológico</h3>
            <p>Corte a ${esc(MESES[r.mm - 1])} · ${r.mm} de 12 meses. Cada biológico se mide contra la meta al corte de su grupo de edad; van del más rezagado al más avanzado.</p></div>
          ${r.titulares.length ? `<ul class="rl-tit">${r.titulares.slice(0, 4).map(t => `<li><span class="material-symbols-rounded" aria-hidden="true">${t.icon}</span><span>${esc(t.texto)}</span></li>`).join('')}</ul>` : ''}
          <div class="rl-grid rl-grid-b" style="--rl-cols:${r.orden.length % 3 === 0 ? 3 : (r.orden.length % 4 === 0 ? 4 : 3)}">${cards}</div>`;
        host._analisis = r;
    };

    // Comparativa multianual: devuelve el HTML (la vista arma su contenido con una plantilla de texto)
    window.rdaLecturaComparativaHtml = function (u25, u26, mm25, mm26, anioComp = 2026) {
        const A = window.RdaAnalisis;
        if (!A || !A.comparaAnios) return '';
        const r = A.comparaAnios(u25, u26, mm25, mm26);
        if (!r.grupos.some(g => g.comparables > 0)) return '';
        const f1 = (n) => p1(n);
        const filas = (lista, signo) => lista.map(f => `
            <div class="rl-fila"><span class="rl-nom" title="${esc(f.nombre)} · ${esc(f.municipio)}">${esc(corto(f.nombre))}</span>
            <span class="rl-barra"><i style="width:${Math.min(100, Math.max(4, Math.abs(f.delta)))}%;background:${signo > 0 ? '#10b981' : '#e11d48'}"></i></span>
            <span class="rl-num">${signo > 0 ? '+' : ''}${f1(f.delta)}</span></div>`).join('');
        const cards = r.grupos.filter(g => g.comparables > 0).map(g => {
            const tot = g.comparables;
            const seg = [['mejoran', '#10b981', 'avanzan más'], ['estables', '#94a3b8', 'se mantienen'], ['caen', '#e11d48', 'van por debajo']]
                .filter(([k]) => g[k] > 0).map(([k, c, t]) => `<span class="rl-seg" style="flex:${g[k]};background:${c}" title="${g[k]} ${t}"></span>`).join('');
            return `<article class="rl-card">
              <header><h4>${esc(g.nombre)}</h4><span class="rl-pill" style="color:#0f172a">${tot} unidades comparables</span></header>
              <div class="rl-semaforo" style="margin-top:12px">${seg}</div>
              <div class="rl-legs"><span class="rl-leg"><i class="rl-dot" style="background:#10b981"></i>${g.mejoran} avanzan más</span><span class="rl-leg"><i class="rl-dot" style="background:#94a3b8"></i>${g.estables} se mantienen</span><span class="rl-leg"><i class="rl-dot" style="background:#e11d48"></i>${g.caen} van por debajo</span></div>
              ${g.peores.length ? `<div class="rl-sub">Mayores caídas (puntos)</div>${filas(g.peores, -1)}` : ''}
              ${g.mejores.length ? `<div class="rl-sub">Mayores avances (puntos)</div>${filas(g.mejores, 1)}` : ''}
            </article>`;
        }).join('');
        const nota = mm25 !== mm26 ? `El ${anioComp - 1} se toma completo (${mm25} meses) y el ${anioComp} a ${mm26}; el avance se calcula contra la meta de los meses de cada corte, así que los porcentajes sí son comparables.` : 'Mismo corte en ambos años.';
        return `<section class="rl" id="rdaLecturaComparativa" style="margin:0 0 32px" aria-label="Lectura de la comparación">
          <div class="rl-head"><h3>Lectura de la comparación</h3><p>${esc(nota)} Se comparan las unidades presentes en los dos años; "avanzan más" y "van por debajo" usan una banda de ±3 puntos.</p></div>
          ${r.titulares.length ? `<ul class="rl-tit">${r.titulares.map(t => `<li><span class="material-symbols-rounded" aria-hidden="true">${t.icon}</span><span>${esc(t.texto)}</span></li>`).join('')}</ul>` : ''}
          <div class="rl-grid">${cards}</div></section>`;
    };
    // Comparativa mes a mes: la cobertura federal ACUMULADA al cierre de cada mes, un año contra el otro.
    // Es la misma fórmula del corte (get_rda_indicators a 1, 2, … n meses); no hay cálculo propio de cobertura.
    const _serieCache = new Map();
    async function _corte(anio, mm) {
        const k = anio + '-' + mm;
        if (!_serieCache.has(k)) _serieCache.set(k, Promise.resolve(window.supabase.rpc('get_rda_indicators', { p_anio: anio, p_max_mes: mm }))
            .then(r => { if (r.error) throw r.error; return r.data || []; }).catch(e => { _serieCache.delete(k); throw e; }));
        return _serieCache.get(k);
    }
    const MES3 = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    /** host: elemento donde se pinta. filtra(filas) aplica los mismos filtros (hospitales aparte, municipio, unidad) que el resto de la vista. */
    window.rdaPintaMesAMes = async function (host, anioBase, anioComp, mmMax, filtra) {
        const A = window.RdaAnalisis;
        if (!host || !A || !(mmMax >= 1)) return;
        host.innerHTML = '<p style="margin:0;color:#64748b;font-size:12px">Calculando la comparación mes a mes…</p>';
        try {
            const meses = Array.from({ length: mmMax }, (_, i) => i + 1);
            const pide = async (anio) => {
                const out = [];
                for (let i = 0; i < meses.length; i += 4) out.push(...await Promise.all(meses.slice(i, i + 4).map(m => _corte(anio, m))));
                return out;
            };
            const [filasB, filasC] = [await pide(anioBase), await pide(anioComp)];
            const av = (filas, mm, anio) => {
                const r = A.analiza(filtra(filas), mm, { anio });
                const o = {};
                r.grupos.forEach(g => { o[g.key] = g.meta > 0 && g.eq > 0 ? g.avance : null; });
                return o;
            };
            const G = [['menor1', '&lt; 1 año'], ['uno', '1 año'], ['cuatro', '4 años']];
            const f1 = (n) => n == null ? '—' : p1(n) + ' %';
            const celda = (b, c) => {
                const d = b != null && c != null ? c - b : null;
                const col = d == null ? '#64748b' : d > 0.05 ? '#047857' : d < -0.05 ? '#be123c' : '#64748b';
                return `<td style="padding:9px 8px;text-align:right;color:#475569">${f1(b)}</td><td style="padding:9px 8px;text-align:right;font-weight:800;color:#0f172a">${f1(c)}</td><td style="padding:9px 8px;text-align:right;font-weight:800;color:${col};border-right:1px solid #f1f5f9">${d == null ? '—' : (d > 0 ? '+' : '') + p1(d)}</td>`;
            };
            const filas = meses.map((m, i) => {
                const b = av(filasB[i], m, anioBase), c = av(filasC[i], m, anioComp);
                return `<tr style="border-bottom:1px solid #f1f5f9"><th scope="row" style="padding:9px 12px;text-align:left;font-weight:800;color:#0f172a;border-right:1px solid #f1f5f9">${MES3[m - 1]}</th>${G.map(([k]) => celda(b[k], c[k])).join('')}</tr>`;
            }).join('');
            const cab = G.map(([, t]) => `<th colspan="3" scope="colgroup" style="padding:10px 8px;text-align:center;font-weight:900;color:#334155;border-right:1px solid #f1f5f9">${t}</th>`).join('');
            const sub = G.map(() => `<th scope="col" style="padding:6px 8px;text-align:right;font-weight:700;color:#64748b">${anioBase}</th><th scope="col" style="padding:6px 8px;text-align:right;font-weight:800;color:#0369a1">${anioComp}</th><th scope="col" style="padding:6px 8px;text-align:right;font-weight:700;color:#64748b;border-right:1px solid #f1f5f9">Dif.</th>`).join('');
            host.innerHTML = `<div style="margin:0 0 14px"><h3 style="margin:0 0 4px;font-size:16px;font-weight:900;color:#0f172a">Mes a mes</h3><p style="margin:0;font-size:12.5px;line-height:1.5;color:#64748b">Cobertura acumulada al cierre de cada mes, con la fórmula federal de siempre. «Dif.» son puntos porcentuales de ${anioComp} contra ${anioBase} en el mismo mes.</p></div>
              <div style="border:1px solid #e2e8f0;border-radius:20px;overflow:auto;background:#fff"><table aria-label="Cobertura acumulada mes a mes, ${anioBase} contra ${anioComp}" style="width:100%;border-collapse:collapse;font-size:11.5px;font-variant-numeric:tabular-nums">
              <thead style="background:#f8fafc"><tr><th rowspan="2" scope="col" style="padding:10px 12px;text-align:left;font-weight:900;color:#334155;border-right:1px solid #f1f5f9">Mes</th>${cab}</tr><tr>${sub}</tr></thead><tbody>${filas}</tbody></table></div>`;
        } catch (e) {
            console.warn('[RDA] mes a mes:', e);
            host.innerHTML = '<p style="margin:0;color:#b91c1c;font-size:12px">No se pudo calcular la comparación mes a mes. Intenta de nuevo.</p>';
        }
    };
    window.removeRdaLectura = function () { document.getElementById('rdaLecturaCorte')?.remove(); };
})();
