/* SINBA-SIS · Movimiento de Biológico: lista de pendientes con «Ir», aviso del lote en negativo, dosis disponibles por lote
 * y la tabla COVID-19 «de tus semanas al Movimiento». Solo INFORMA: no rellena ni reparte nada (la unidad escribe cada cifra).
 * Lee el estado de biovac_ui.js (script clásico: `estado`, aplicadasVivasDeBio, redondearFrascos, BiovacEngine). */
(function () {
  'use strict';

  const num = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = (n) => `<span class="material-symbols-rounded" aria-hidden="true">${n}</span>`;
  const nombreBio = (b) => String((b && b.nombre_excel) || 'Biológico').replace(/\n/g, ' ');
  const bioDe = (r) => (estado.biologicos || []).find((b) => b.id === r.biovac_lotes.biologico_id);
  const plural = (n, uno, varios) => (n === 1 ? uno : varios);

  function valorVivo(r, campo) {
    const el = document.querySelector(`input[data-renglon="${r.id}"][data-campo="${campo}"]`);
    return el ? (Number(el.value) || 0) : (Number(r[campo]) || 0);
  }

  // Existencia de un lote con lo que está tecleado en pantalla, en frascos y en dosis.
  function cuentaLote(r) {
    const bio = bioDe(r);
    const dpf = Number(r.biovac_lotes.dosis_por_frasco_override || (bio && bio.dosis_por_frasco)) || 1;
    const ant = valorVivo(r, 'existencia_anterior_frascos');
    const rec = valorVivo(r, 'recibido_frascos');
    const final = redondearFrascos(BiovacEngine.calcExistenciaFinal({
      presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
      reglaEspecial: bio.regla_especial, existenciaAnterior: ant, recibido: rec,
      aplicadasA: valorVivo(r, 'aplicadas_a'), aplicadasB: valorVivo(r, 'aplicadas_b'),
      desechadasA: valorVivo(r, 'desechadas_a'), desechadasB: valorVivo(r, 'desechadas_b')
    }));
    return { bio, dpf, final: Number(final), disponibles: num((ant + rec) * dpf) };
  }

  // Dosis fraccionada: «19 dosis de 1 mL y 1 de 0.5 mL» (Hepatitis B) o de 0.5 y 0.25 mL (COVID-19 Moderna)
  function textoDosis(bio, dosis) {
    if (bio.regla_especial !== 'SPLIT_DOSE') return `${dosis} dosis`;
    const ml = (typeof ML_DOSIS_FRACCIONADA !== 'undefined' && ML_DOSIS_FRACCIONADA[bio.clave]) || ['media dosis', 'dosis completa'];
    const enteras = Math.floor(dosis + 0.0001);
    const chicas = Math.round((dosis - enteras) * 2);
    return `${enteras} dosis de ${ml[1]}${chicas ? ` y ${chicas} de ${ml[0]}` : ''}`;
  }

  function lotesNegativos() {
    if (!estado.movimiento) return [];
    return (estado.renglones || []).filter((r) => r.biovac_lotes && bioDe(r)).map((r) => ({ r, c: cuentaLote(r) }))
      .filter((x) => x.c.final < 0)
      .map((x) => ({ renglonId: x.r.id, biologico: nombreBio(x.c.bio), lote: x.r.biovac_lotes.numero_lote, dosisDeMas: num(-x.c.final * x.c.dpf), frascos: num(-x.c.final) }));
  }

  // COVID-19, SR y BCG se desechan al abrirlos: no pueden quedar frascos a medias al cierre del mes (el servidor tampoco
  // deja enviar). finalDe(r) = existencia final del renglón en frascos.
  function frascosAbiertosEn(renglones, biologicos, finalDe) {
    const out = [];
    (renglones || []).forEach((r) => {
      const bio = r.biovac_lotes && (biologicos || []).find((b) => b.id === r.biovac_lotes.biologico_id);
      if (!bio || r.categoria !== 'NORMAL' || !bio.frasco_desecho_mismo_dia) return;
      const final = Number(finalDe ? finalDe(r, bio) : r.existencia_final_frascos) || 0;
      if (final < 0 || Math.abs(final - Math.round(final)) <= 0.0001) return;
      const dpf = Number(r.biovac_lotes.dosis_por_frasco_override || bio.dosis_por_frasco) || 1;
      const sueltas = num((final - Math.floor(final)) * dpf);
      let sobran = `${sueltas} dosis`;
      if (bio.regla_especial === 'SPLIT_DOSE') sobran = Number.isInteger(sueltas) ? `${sueltas} dosis de 0.5 mL (o ${sueltas * 2} de 0.25 mL)` : `${num(sueltas * 2)} dosis de 0.25 mL`;
      out.push({ renglonId: r.id, biologico: nombreBio(bio), lote: r.biovac_lotes.numero_lote, sobran });
    });
    return out;
  }
  const finalVivo = (r, bio) => BiovacEngine.calcExistenciaFinal({
    presentacion: bio.presentacion, dosisPorFrasco: bio.dosis_por_frasco, dosisPorFrascoOverride: r.biovac_lotes.dosis_por_frasco_override,
    reglaEspecial: bio.regla_especial, existenciaAnterior: valorVivo(r, 'existencia_anterior_frascos'), recibido: valorVivo(r, 'recibido_frascos'),
    aplicadasA: valorVivo(r, 'aplicadas_a'), aplicadasB: valorVivo(r, 'aplicadas_b'),
    desechadasA: valorVivo(r, 'desechadas_a'), desechadasB: valorVivo(r, 'desechadas_b')
  });

  // Un renglón por grupo que se concilia junto (COVID Moderna + Pfizer cuentan como uno).
  function conciliacion() {
    const vistos = new Set();
    const out = [];
    (estado.biologicos || []).forEach((bio) => {
      const info = estado.sis06pTotales ? estado.sis06pTotales[bio.clave] : undefined;
      if (!info || !info.claves) return;
      const llave = info.claves.join('+');
      if (vistos.has(llave)) return;
      const hermanos = info.claves.map((c) => estado.biologicos.find((b) => b.clave === c)).filter(Boolean);
      const mov = num(hermanos.reduce((t, b) => t + aplicadasVivasDeBio(b), 0) + (info.ajusteAplicado || 0));
      const paloteo = num(info.paloteo);
      if (!paloteo && !mov) return;
      vistos.add(llave);
      const nombre = info.claves.length > 1 ? String(info.etiqueta || '').replace(/ \(.*\)$/, '') : nombreBio(bio);
      out.push({ bioId: bio.id, claves: info.claves, nombre, paloteo, mov, falta: num(paloteo - mov) });
    });
    return out;
  }

  // ---- COVID-19: lo reportado en las semanas del mes, por columna del Movimiento ------------------------------------
  const COLUMNAS_COVID = {
    COVID_MODERNA: [{ k: 'modNino', campo: 'aplicadas_a', t: 'Columna 0.25 mL', s: 'niñas y niños de 6 a 59 meses' }, { k: 'modAdulto', campo: 'aplicadas_b', t: 'Columna 0.5 mL', s: '5 años y más' }],
    COVID_PFIZER: [{ k: 'pfizer', campo: 'aplicadas_a', campo2: 'aplicadas_b', t: 'Dosis aplicadas', s: 'solo adultos' }]
  };
  function datosCovid() {
    const f = window.SIS06PBiovac && window.SIS06PBiovac.covidMovimiento;
    return estado.perfil && estado.perfil.rol === 'UNIDAD' && f ? f() : null;
  }
  function filasCovid(bio) {
    const cols = COLUMNAS_COVID[bio.clave];
    const datos = cols && datosCovid();
    if (!datos) return null;
    const lotes = (estado.renglones || []).filter((r) => r.biovac_lotes.biologico_id === bio.id && r.categoria === 'NORMAL');
    return {
      semanas: datos.semanas,
      filas: cols.map((c) => {
        const llevas = num(lotes.reduce((t, r) => t + valorVivo(r, c.campo) + (c.campo2 ? valorVivo(r, c.campo2) : 0), 0));
        return { ...c, van: datos[c.k], llevas, falta: num(datos[c.k] - llevas) };
      })
    };
  }
  function estadoFalta(falta) {
    if (falta === 0) return { cls: 'ok', icono: 'check_circle', texto: 'Listo' };
    if (falta > 0) return { cls: 'falta', icono: 'edit', texto: `Faltan ${falta}` };
    return { cls: 'sobra', icono: 'error', texto: `${-falta} de más` };
  }
  function htmlCovid(bio) {
    const d = filasCovid(bio);
    if (!d) return '';
    if (!d.semanas) return `<p class="mg-covid-vacio">${ico('info')}<span>Aún no hay reportes semanales de COVID-19 en este mes: captúralos primero y aquí verás cuántas dosis van en cada columna.</span></p>`;
    return `<table class="mg-covid"><caption>Según tus ${d.semanas === 1 ? 'reportes de 1 semana' : 'reportes de ' + d.semanas + ' semanas'} de COVID-19, aquí van <span>Compara lo que reportaste cada semana (el paloteo) con lo que ya anotaste en las dosis aplicadas de los lotes de abajo (el Movimiento). Deben ser iguales; repártelas tú entre los lotes que usaste.</span></caption>
      <thead><tr><th scope="col">Columna</th><th scope="col">Paloteo<small>según tus reportes semanales</small></th><th scope="col">Movimiento<small>lo que anotaste en lotes</small></th><th scope="col">Qué falta</th></tr></thead>
      <tbody>${d.filas.map((f) => { const e = estadoFalta(f.falta); return `<tr class="${e.cls}"><th scope="row">${f.t}<small>${f.s}</small></th><td class="mg-van">${f.van}</td><td>${f.llevas}</td><td class="mg-est">${ico(e.icono)}${e.texto}</td></tr>`; }).join('')}</tbody></table>`;
  }

  // COVID-19 se explica POR VACUNA Y COLUMNA. La suma de las dos marcas (lo único que guarda el SIS-06-P) va al final.
  const COLUMNAS_TODAS = [
    { clave: 'COVID_MODERNA', k: 'modNino', campo: 'aplicadas_a', t: 'Moderna 0.25 mL' },
    { clave: 'COVID_MODERNA', k: 'modAdulto', campo: 'aplicadas_b', t: 'Moderna 0.5 mL' },
    { clave: 'COVID_PFIZER', k: 'pfizer', campo: 'aplicadas_a', campo2: 'aplicadas_b', t: 'Pfizer' }
  ];
  // llevas = null cuando el Movimiento de ese mes todavía no se ha abierto en pantalla.
  function resumenCovid() {
    const datos = datosCovid();
    if (!datos || !datos.semanas) return null;
    const mes = Number((document.getElementById('selMes') || {}).value);
    const anio = Number((document.getElementById('selAnio') || {}).value);
    const m = estado.movimiento;
    const cargado = Boolean(m && Number(m.mes) === mes && Number(m.anio) === anio && (estado.renglones || []).length);
    return COLUMNAS_TODAS.map((c) => {
      let llevas = null;
      if (cargado) {
        const bio = (estado.biologicos || []).find((b) => b.clave === c.clave);
        llevas = num((estado.renglones || []).filter((r) => bio && r.biovac_lotes.biologico_id === bio.id && r.categoria === 'NORMAL')
          .reduce((t, r) => t + valorVivo(r, c.campo) + (c.campo2 ? valorVivo(r, c.campo2) : 0), 0));
      }
      return { ...c, van: datos[c.k], llevas, falta: llevas === null ? null : num(datos[c.k] - llevas) };
    });
  }
  const fraseColumna = (f) => (f.llevas === null ? `${f.t}: ${f.van}` : f.falta === 0 ? `${f.t}: bien (${f.van})` : f.falta > 0 ? `${f.t}: faltan ${f.falta}` : `${f.t}: sobran ${-f.falta}`);
  function detalleCovidHtml() {
    const filas = resumenCovid();
    if (!filas) return '';
    const abierto = filas[0].llevas !== null;
    return `<div class="mg-por-vacuna"><span>${abierto ? 'Por vacuna:' : 'Según tus semanas debes anotar:'}</span><ul>${filas.map((f) => `<li class="${f.falta === null ? '' : f.falta === 0 ? 'ok' : f.falta > 0 ? 'falta' : 'sobra'}">${fraseColumna(f)}</li>`).join('')}</ul></div>`;
  }
  function detalleCovidTexto() {
    const filas = resumenCovid();
    return filas ? filas.map(fraseColumna).join(' · ') : '';
  }

  // Frase del recuadro bajo cada vacuna COVID: primero SU marca; la suma de las dos solo si no cuadra.
  function veredictoCovid(bio, totalOk) {
    const d = filasCovid(bio);
    if (!d || !d.semanas) return null;
    const marca = bio.clave === 'COVID_PFIZER' ? 'Pfizer' : 'Moderna';
    const col = (f) => (marca === 'Pfizer' ? '' : ` de ${f.t.replace('Columna ', '')}`);
    const mal = d.filas.filter((f) => f.falta !== 0);
    if (mal.length) {
      const partes = mal.map((f) => (f.falta > 0 ? `faltan ${f.falta} dosis${col(f)}` : `sobran ${-f.falta} dosis${col(f)}`) + ` (tus semanas dicen ${f.van} y llevas ${f.llevas})`);
      return { tipo: mal.some((f) => f.falta < 0) ? 'sobra' : 'falta', texto: `${marca} todavía no coincide: ${partes.join('; ')}.`, suma: '' };
    }
    const cifras = d.filas.map((f) => `${f.van} dosis${col(f)}`).join(' y ');
    return {
      tipo: 'ok', texto: `${marca} coincide con tus reportes semanales: ${cifras}.`,
      suma: totalOk ? '' : 'Pero la suma de Moderna y Pfizer todavía no coincide con el SIS-06-P: revisa la otra marca. Sin eso no se puede enviar.'
    };
  }

  // ---- Panel de pendientes ----------------------------------------------------------------------------------------
  function pendientes() {
    const neg = lotesNegativos().map((n) => ({ tipo: 'sobra', renglonId: n.renglonId, titulo: `${n.biologico} · lote ${n.lote} quedó en negativo`, texto: `Anotaste ${n.dosisDeMas} ${plural(n.dosisDeMas, 'dosis', 'dosis')} más de las que había en ese lote.` }));
    const todos = conciliacion();
    // COVID-19 con reportes semanales: lo que falta se dice por columna (dosis tal como se escriben), no en equivalentes
    const dc = datosCovid();
    const esCovid = (c) => c.claves.indexOf('COVID_MODERNA') >= 0;
    const columnas = dc && dc.semanas ? resumenCovid() : null;
    const conColumnas = Boolean(columnas && columnas[0].llevas !== null);
    const conc = todos.filter((c) => !(conColumnas && esCovid(c)));
    const mas = conc.filter((c) => c.falta < 0).map((c) => ({ tipo: 'sobra', bioId: c.bioId, titulo: `${c.nombre}: anotaste ${-c.falta} dosis de más`, texto: `Paloteo ${c.paloteo} · Movimiento ${c.mov}.` }));
    const faltan = conc.filter((c) => c.falta > 0).map((c) => ({ tipo: 'falta', bioId: c.bioId, titulo: `${c.nombre}: faltan ${c.falta} dosis por anotar`, texto: `En el Movimiento llevas ${c.mov} de las ${c.paloteo} que dice tu paloteo.` }));
    // COVID-19: un pendiente por vacuna y columna; la suma de las dos marcas solo se menciona si lo demás ya está bien
    const covid = [];
    if (conColumnas) {
      columnas.filter((f) => f.falta !== 0).forEach((f) => {
        const bio = (estado.biologicos || []).find((b) => b.clave === f.clave);
        covid.push({ tipo: f.falta < 0 ? 'sobra' : 'falta', bioId: bio && bio.id, titulo: f.falta > 0 ? `COVID-19 ${f.t}: faltan ${f.falta} dosis` : `COVID-19 ${f.t}: ${-f.falta} dosis de más`, texto: `Tus reportes semanales (paloteo) dicen ${f.van}; en el Movimiento llevas ${f.llevas}.` });
      });
      const suma = todos.find((c) => esCovid(c) && c.falta !== 0);
      if (suma && !covid.length) covid.push({ tipo: 'sobra', bioId: suma.bioId, titulo: 'La suma de Moderna y Pfizer no coincide con el SIS-06-P', texto: 'Cada marca cuadra con tus semanas: guarda otra vez el SIS-06-P.' });
    }
    const abiertos = (estado.movimiento ? frascosAbiertosEn(estado.renglones, estado.biologicos, finalVivo) : []).map((a) => ({ tipo: 'falta', renglonId: a.renglonId, desecho: true,
      titulo: `${a.biologico} · lote ${a.lote}: queda un frasco abierto`, texto: `Sobran ${a.sobran}: anótalas como desechadas. Con un frasco a medias no se puede enviar.` }));
    return { lista: neg.concat(mas, faltan, covid, abiertos), hayDatos: todos.length > 0 };
  }

  function editable() {
    return Boolean(estado.movimiento && estado.movimiento.id && (estado.movimiento.estado === 'BORRADOR' || estado.movimiento.estado === 'EN_CORRECCION')
      && !(typeof movimientoBloqueadoParaUnidad === 'function' && movimientoBloqueadoParaUnidad()));
  }

  function pintarPanel() {
    const cont = document.getElementById('contenedorBloques');
    if (!cont) return;
    let panel = document.getElementById('movPendientes');
    const { lista, hayDatos } = pendientes();
    if (!editable() || (!lista.length && !hayDatos)) { if (panel) panel.remove(); return; }
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'movPendientes';
      panel.setAttribute('aria-label', 'Pendientes del Movimiento');
      cont.parentNode.insertBefore(panel, cont);
    }
    const sobra = lista.filter((p) => p.tipo === 'sobra').length;
    const titulo = !lista.length ? 'Todo cuadra con tu paloteo'
      : sobra ? `Revisa ${sobra} ${plural(sobra, 'error', 'errores')}${lista.length > sobra ? ' y completa lo que falta' : ''}`
        : `Te ${plural(lista.length, 'falta 1 cosa', 'faltan ' + lista.length + ' cosas')} por anotar`;
    const html = `<div class="mg-cab ${!lista.length ? 'ok' : sobra ? 'sobra' : 'falta'}">${ico(!lista.length ? 'check_circle' : sobra ? 'error' : 'checklist')}<h3>${titulo}</h3></div>`
      + (lista.length ? `<ul>${lista.map((p) => `<li class="${p.tipo}">${ico(p.tipo === 'sobra' ? 'error' : 'edit')}<div><b>${esc(p.titulo)}</b><span>${esc(p.texto)}</span></div>
        <button type="button" class="mg-ir"${p.renglonId ? ` data-mg-renglon="${p.renglonId}"${p.desecho ? ' data-mg-desecho="1"' : ''}` : ` data-mg-bio="${p.bioId}"`} aria-label="Ir a: ${esc(p.titulo)}">Ir ${ico('arrow_downward')}</button></li>`).join('')}</ul>` : '');
    if (panel.dataset.html !== html) { panel.dataset.html = html; panel.innerHTML = html; }
    const aviso = document.getElementById('sisAlertaDiferencias');
    if (aviso) aviso.style.display = 'none';   // en Movimiento la lista de pendientes dice lo mismo, con enlace a cada casilla
  }

  function decorarFilas() {
    (estado.renglones || []).forEach((r) => {
      const celda = document.querySelector(`[data-existencia-final="${r.id}"]`);
      const fila = celda && celda.closest('tr');
      if (!fila || !bioDe(r)) return;
      const c = cuentaLote(r);
      const lote = fila.querySelector('.lote-texto');
      let disp = fila.querySelector('.mg-disp');
      if (lote && editable() && r.categoria === 'NORMAL' && c.disponibles > 0) {
        if (!disp) { disp = document.createElement('div'); disp.className = 'mg-disp'; lote.querySelector('.lote-linea').insertAdjacentElement('afterend', disp); }
        disp.textContent = 'Disponibles: ' + textoDosis(c.bio, c.disponibles);
      } else if (disp) disp.remove();
      let nota = fila.parentNode.querySelector(`tr.mg-negativa[data-de="${r.id}"]`);
      if (c.final < 0) {
        const de = num(-c.final * c.dpf);
        if (!nota) {
          nota = document.createElement('tr');
          nota.className = 'mg-negativa';
          nota.dataset.de = r.id;
          nota.innerHTML = `<td colspan="${fila.closest('table').querySelectorAll('colgroup col').length}"><div role="alert">${ico('error')}<span></span></div></td>`;
          fila.insertAdjacentElement('afterend', nota);
        }
        const texto = `Lote ${r.biovac_lotes.numero_lote}: anotaste ${de} dosis más de las que había (${c.disponibles}). Baja las aplicadas o desechadas de este lote; si usaste otro lote, anótalas en ese renglón.`;
        const span = nota.querySelector('span:last-child');
        if (span.textContent !== texto) span.textContent = texto;
      } else if (nota) nota.remove();
    });
  }

  function pintarCovid() {
    (estado.biologicos || []).filter((b) => COLUMNAS_COVID[b.clave]).forEach((b) => {
      const bloque = document.querySelector(`[data-bio-bloque="${b.id}"]`);
      if (!bloque) return;
      let caja = bloque.querySelector('.mg-covid-caja');
      const html = htmlCovid(b);
      if (!html) { if (caja) caja.remove(); return; }
      if (!caja) { caja = document.createElement('div'); caja.className = 'mg-covid-caja'; bloque.querySelector('.tabla-wrap').insertAdjacentElement('beforebegin', caja); }
      if (caja.dataset.html !== html) { caja.dataset.html = html; caja.innerHTML = html; }
    });
  }

  function pintar() {
    if (typeof estado === 'undefined' || !estado.movimiento) return;
    const panelMov = document.getElementById('panelMovimiento');
    if (!panelMov || panelMov.style.display === 'none') return;
    decorarFilas();
    pintarCovid();
    pintarPanel();
  }

  let raf = 0;
  function programar() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; pintar(); });
  }

  // Lleva a la casilla que hay que corregir: la resalta y le pone el cursor.
  function ir({ renglonId, bioId, clave, desecho }) {
    if (!bioId && clave) bioId = ((estado.biologicos || []).find((b) => b.clave === clave) || {}).id;
    let destino = null;
    let marca = null;
    if (renglonId) {
      const celda = document.querySelector(`[data-existencia-final="${renglonId}"]`);
      marca = celda && celda.closest('tr');
      const orden = desecho ? ['desechadas', 'aplicadas'] : ['aplicadas', 'desechadas'];
      destino = marca && (marca.querySelector(`input[data-campo^="${orden[0]}"]`) || marca.querySelector(`input[data-campo^="${orden[1]}"]`));
    } else if (bioId) {
      marca = document.querySelector(`[data-bio-bloque="${bioId}"]`);
      destino = marca && marca.querySelector('input[data-campo^="aplicadas"]');
    }
    if (!marca) return false;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    (destino || marca).scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'center' });
    if (destino) destino.focus({ preventScroll: true });
    marca.classList.remove('mg-resalta');
    void marca.offsetWidth;
    marca.classList.add('mg-resalta');
    setTimeout(() => marca.classList.remove('mg-resalta'), 2600);
    return true;
  }

  // Desde otra hoja: abre Movimiento y, cuando ya se pintó, va a la casilla.
  function irDesdeFuera(destino) {
    const btn = document.getElementById('btnSeccionMovimiento');
    if (btn && !btn.classList.contains('activo')) btn.click();
    let intentos = 0;
    const probar = () => {
      const panel = document.getElementById('panelMovimiento');
      if (panel && panel.style.display !== 'none' && ir(destino)) return;
      if (++intentos < 30) setTimeout(probar, 200);
    };
    setTimeout(probar, 120);
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target && ev.target.closest ? ev.target.closest('[data-mg-renglon], [data-mg-bio], [data-mg-clave]') : null;
    if (!b) return;
    const destino = { renglonId: b.dataset.mgRenglon, bioId: b.dataset.mgBio, clave: b.dataset.mgClave, desecho: Boolean(b.dataset.mgDesecho) };
    const enModal = b.closest('#modalOverlay');
    if (enModal) { const ok = document.getElementById('modalBtnAceptar'); if (ok) ok.click(); }
    const panel = document.getElementById('panelMovimiento');
    if (!enModal && panel && panel.style.display !== 'none' && ir(destino)) return;
    irDesdeFuera(destino);
  });
  document.addEventListener('input', (ev) => { if (ev.target && ev.target.matches && ev.target.matches('#contenedorBloques input[data-renglon]')) programar(); });

  window.SISMovGuia = { pintar, programar, ir: irDesdeFuera, lotesNegativos, frascosAbiertosEn, veredictoCovid, detalleCovidHtml, detalleCovidTexto };
})();
