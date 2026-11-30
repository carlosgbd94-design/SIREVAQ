/**
 * SIS / SINBA -- Dashboard de seguimiento (Fase 4, pulido Fase 5): quién ya
 * envió su concentrado SIS-06-P del mes y quién falta. Llama
 * sis06p_resumen_seguimiento (RPC, Postgres decide el alcance real por rol,
 * ver supabase/sis06p_estado_engine.sql) -- el RPC siempre regresa el mismo
 * set de columnas (una fila por CLUES real); lo que cambia por rol es cómo
 * se PINTA ese resultado aquí, nunca la consulta:
 *
 *   - ADMIN: tabla plana de todas las unidades (vista original, sin cambios)
 *     con clic deshabilitado (ver irARevisarUnidad).
 *   - MUNICIPAL: la misma tabla plana, ya acotada por el RPC a sus propias
 *     unidades -- clic habilitado, salta a modo revisión (SIS-06-P) de esa
 *     CLUES para poder validar.
 *   - JURISDICCIONAL: NO ve la tabla plana (demasiado detalle operativo que
 *     no le corresponde revisar) -- ve 6 grupos colapsables (4 municipios +
 *     2 hospitales) con el conteo de validadas/por validar/sin enviar de
 *     cada uno. Puramente informativo: sin clic, sin datos capturados --
 *     la validación de cada unidad es responsabilidad de su municipio.
 *
 * Módulo aparte de sis06p_biovac_module.js porque es un dominio de
 * solo-lectura distinto de la captura.
 */
(function () {
  // Este seguimiento es de QUIÉN YA ENVIÓ: prellenar/capturar es trabajo
  // interno de la unidad (y antes de que abra la ventana de envío ni siquiera
  // puede terminarlo), así que "sin iniciar" y "capturando" se muestran como
  // UN solo estatus, "Sin enviar" -- el avance real (dosis del paloteo,
  // lotes del Movimiento, diferencias) va en las columnas de Detalle y
  // Conciliación, no como un estatus aparte que parece "en proceso de envío".
  const ESTADO_LABEL = {
    SIN_INICIAR: 'Sin enviar', BORRADOR: 'Sin enviar', ENVIADO: 'Por validar', VALIDADO: 'Validado', SIN_ENVIO: 'Sin envío'
  };
  const ESTADO_COLOR = {
    SIN_ENVIO: { bg: '#e2e8f0', text: '#475569' },
    SIN_INICIAR: { bg: '#f1f5f9', text: '#475569' },
    BORRADOR: { bg: '#e0f2fe', text: '#0369a1' },
    ENVIADO: { bg: 'var(--warning-bg)', text: 'var(--warning)' },
    VALIDADO: { bg: 'var(--success-bg)', text: 'var(--success)' }
  };

  // Mismo texto (sin acentos) que ya usan biovac_unidades.municipio /
  // requi_distribucion_municipio.municipio -- ver biovac_ui.js
  // (MUNICIPIO_BIOVAC_A_LOTES) y supabase/biovac_agrega_unidades_
  // hospitales.sql. Orden fijo (no alfabético) para que los 6 grupos
  // siempre salgan en el mismo lugar mes con mes.
  const MUNICIPIO_LABEL = {
    QUERETARO: 'Querétaro', CORREGIDORA: 'Corregidora', MARQUES: 'El Marqués', HUIMILPAN: 'Huimilpan',
    NHG: 'Nuevo Hospital General', HENM: 'Hospital del Niño y la Mujer'
  };
  // Orden de presentación: Corregidora, Huimilpan, El Marqués, hospitales y al final Querétaro (dentro de cada uno, por CLUES).
  const ORDEN_MUNICIPIOS = ['CORREGIDORA', 'HUIMILPAN', 'MARQUES', 'NHG', 'HENM', 'QUERETARO'];
  function ordenarSeguimiento(filas) {
    const pos = (m) => { const i = ORDEN_MUNICIPIOS.indexOf(String(m || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()); return i < 0 ? ORDEN_MUNICIPIOS.length : i; };
    return filas.slice().sort((x, y) => pos(x.municipio) - pos(y.municipio) || String(x.clues || '').localeCompare(String(y.clues || ''), 'es', { numeric: true }));
  }
  const ES_HOSPITAL = { NHG: true, HENM: true };

  // Filtro por estatus de la tabla (se elige con las tarjetas de conteo; se vuelve a tocar para quitarlo).
  let filtroEstatus = null;

  async function render() {
    const tbody = document.getElementById('seguimientoTbody');
    const contadores = document.getElementById('seguimientoContadores');
    const vistaTabla = document.getElementById('seguimientoVistaTabla');
    const vistaGrupos = document.getElementById('seguimientoVistaGrupos');
    if (!tbody || !contadores) return;

    const mes = Number(document.getElementById('selMes').value);
    const anio = Number(document.getElementById('selAnio').value);
    const rolActual = estado.perfil ? estado.perfil.rol : null;
    const esJurisdiccional = rolActual === 'JURISDICCIONAL';

    const titulo = document.getElementById('seguimientoTitulo');
    const subtitulo = document.getElementById('seguimientoSubtitulo');
    if (titulo && subtitulo) {
      if (esJurisdiccional) {
        titulo.textContent = 'Avance de validación por municipio';
        subtitulo.textContent = 'Vista informativa: quién ya validó, quién tiene envíos pendientes de validar y quién no ha enviado — cada municipio valida a sus propias unidades.';
      } else {
        titulo.textContent = 'Seguimiento SIS-06-P';
        subtitulo.textContent = 'Quién ya envió su concentrado del mes seleccionado arriba, y quién falta.';
      }
    }

    tbody.innerHTML = '<tr><td colspan="7" style="padding:14px; text-align:center; color:var(--muted);">Cargando…</td></tr>';
    if (vistaGrupos) vistaGrupos.innerHTML = '<div style="padding:14px; text-align:center; color:var(--muted);">Cargando…</div>';

    const { data, error } = await unaVez('seg:' + mes + ':' + anio, () => estado.db.rpc('sis06p_resumen_seguimiento', { p_mes: mes, p_anio: anio }));
    if (error) {
      const msg = `Error: ${error.message}`;
      tbody.innerHTML = `<tr><td colspan="7" style="padding:14px; text-align:center; color:var(--error);">${msg}</td></tr>`;
      if (vistaGrupos) vistaGrupos.innerHTML = `<div style="padding:14px; text-align:center; color:var(--error);">${msg}</div>`;
      return;
    }

    const filas = ordenarSeguimiento(await anotarSinEnvio(data || [], mes, anio));
    await anotarSinMovimiento(filas, mes, anio);
    await anotarProgramacion(filas, mes, anio);
    window.__sis06pUltimasFilas = filas;
    // MUNICIPAL con el cierre guiado: el seguimiento se pinta como el paso 1
    // (municipal_guiado.js); el resto de este archivo lo sigue usando ADMIN/JURISDICCIONAL.
    if ((rolActual === 'MUNICIPAL' || rolActual === 'JURISDICCIONAL') && window.MunicipalGuiado && window.MunicipalGuiado.activo()) {
      await renderBannerVentana(mes, anio);
      window.MunicipalGuiado.pintarEnvios(filas);
      return;
    }
    const conteos = { SIN_ENVIAR: 0, ENVIADO: 0, VALIDADO: 0, SIN_ENVIO: 0 };
    filas.forEach((f) => {
      const key = (f.estado === 'ENVIADO' || f.estado === 'VALIDADO') ? f.estado : (f.sin_envio ? 'SIN_ENVIO' : 'SIN_ENVIAR');
      conteos[key] += 1;
    });
    const tarjetas = [
      { key: 'SIN_ENVIAR', label: 'Sin enviar', color: ESTADO_COLOR.SIN_INICIAR },
      { key: 'ENVIADO', label: 'Por validar', color: ESTADO_COLOR.ENVIADO },
      { key: 'VALIDADO', label: 'Validado', color: ESTADO_COLOR.VALIDADO }
    ];
    if (conteos.SIN_ENVIO > 0) tarjetas.push({ key: 'SIN_ENVIO', label: 'Sin envío (se continúa)', color: ESTADO_COLOR.SIN_ENVIO });
    const claveFila = (f) => ((f.estado === 'ENVIADO' || f.estado === 'VALIDADO') ? f.estado : (f.sin_envio ? 'SIN_ENVIO' : 'SIN_ENVIAR'));
    const filtrable = !esJurisdiccional;   // en la vista jurisdiccional las tarjetas son solo informativas
    contadores.innerHTML = tarjetas.map((t) => `
      <${filtrable ? 'button type="button"' : 'div'} ${filtrable ? `data-filtro-estatus="${t.key}" aria-pressed="${filtroEstatus === t.key}" title="${filtroEstatus === t.key ? 'Quitar el filtro' : 'Ver solo estas unidades'}"` : ''} style="background:${t.color.bg}; border-radius:14px; padding:14px 16px; display:block; width:100%; text-align:left; border:2px solid ${filtroEstatus === t.key ? t.color.text : 'transparent'}; font-family:inherit; ${filtrable ? 'cursor:pointer;' : ''}">
        <div style="font-size:24px; font-weight:900; color:${t.color.text};">${conteos[t.key] || 0}</div>
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; color:${t.color.text};">${t.label}</div>
      </${filtrable ? 'button' : 'div'}>
    `).join('');
    if (filtrable) {
      contadores.querySelectorAll('[data-filtro-estatus]').forEach((b) => b.addEventListener('click', () => {
        filtroEstatus = filtroEstatus === b.dataset.filtroEstatus ? null : b.dataset.filtroEstatus;
        render();
      }));
    }
    await renderBannerVentana(mes, anio);

    if (esJurisdiccional) {
      if (vistaTabla) vistaTabla.style.display = 'none';
      if (vistaGrupos) { vistaGrupos.style.display = 'flex'; renderGrupos(vistaGrupos, filas); }
      // Hospitales (HENM, NHG): la jurisdicción hace de "municipal" -- mismo
      // avance de validación, conciliación, concentrado y CSV que un municipio.
      renderExportOficial(filas.filter((f) => ES_HOSPITAL[f.municipio]), mes, anio);
      return;
    }

    if (vistaGrupos) vistaGrupos.style.display = 'none';
    if (vistaTabla) vistaTabla.style.display = 'block';
    renderTabla(tbody, filtroEstatus ? filas.filter((f) => claveFila(f) === filtroEstatus) : filas);

    if (rolActual === 'MUNICIPAL') renderExportOficial(filas, mes, anio);
    else {
      const cont = document.getElementById('seguimientoExportOficial');
      if (cont) cont.style.display = 'none';
    }
  }

  // Avance real de las dos mitades del SIS de una unidad que todavía no
  // envía: dosis capturadas en el paloteo y lotes en el Movimiento. Evita que
  // una unidad con un Movimiento vacío (creado pero sin un solo lote) parezca
  // "trabajando" igual que una que sí lo tiene capturado.
  function detalleAvance(f) {
    const dosis = Number(f.paloteo_dosis) || 0;
    const lotes = Number(f.movimiento_lotes) || 0;
    const paloteo = dosis > 0 ? `paloteo ${dosis} dosis` : 'paloteo sin captura';
    const mov = f.movimiento_estado ? (lotes > 0 ? `Movimiento ${lotes} lote(s)` : 'Movimiento sin lotes') : 'Movimiento sin iniciar';
    return `${paloteo} · ${mov}`;
  }

  function celdaConciliacion(f) {
    const dosis = Number(f.paloteo_dosis) || 0;
    const lotes = Number(f.movimiento_lotes) || 0;
    if (dosis === 0 && lotes === 0) return '<span style="color:#cbd5e1;">—</span>';
    const n = Number(f.diferencias) || 0;
    // Una unidad que todavía no envía sigue capturando: lo que falta por cuadrar es normal, sin tono de advertencia
    if (n > 0 && f.estado !== 'ENVIADO' && f.estado !== 'VALIDADO') return `<span style="font-size:10px; font-weight:800; background:#f1f5f9; color:#475569; padding:2px 9px; border-radius:20px; white-space:nowrap;">${n} por cuadrar</span>`;
    if (n > 0) return `<span style="font-size:10px; font-weight:800; background:var(--warning-bg); color:var(--warning); padding:2px 9px; border-radius:20px; white-space:nowrap;">${n} ${n === 1 ? 'no coincide' : 'no coinciden'}</span>`;
    return '<span style="font-size:10px; font-weight:800; background:var(--success-bg); color:var(--success); padding:2px 9px; border-radius:20px;">Coincide</span>';
  }

  // Aviso de la ventana de envío del mes elegido: deja claro POR QUÉ nadie
  // aparece como enviado todavía (o hasta cuándo pueden hacerlo).
  async function renderBannerVentana(mes, anio) {
    const banner = document.getElementById('seguimientoVentana');
    if (!banner) return;
    try {
      const { data, error } = await estado.db.rpc('sis06p_ventana_envio', { p_anio: anio, p_mes: mes });
      if (error || !data || !data[0]) { banner.style.display = 'none'; return; }
      const v = data[0];
      const fecha = (iso) => { const [a, m, d] = String(iso).split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); };
      banner.style.display = 'block';
      if (v.dentro_envio) {
        banner.style.cssText = 'display:block; margin-bottom:14px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; background:var(--success-bg); color:var(--success);';
        banner.textContent = `Envío abierto: las unidades pueden enviar su SIS hasta el ${fecha(v.fin_envio)}.`;
      } else {
        const antes = new Date() < new Date(v.inicio_envio + 'T00:00:00');
        banner.style.cssText = 'display:block; margin-bottom:14px; padding:10px 14px; border-radius:12px; font-size:12px; font-weight:700; background:#f1f5f9; color:#475569;';
        banner.textContent = antes
          ? `El envío de este mes se habilita del ${fecha(v.inicio_envio)} al ${fecha(v.fin_envio)}. Hasta entonces las unidades solo pueden prellenar — todas aparecen como "Sin enviar".`
          : `La ventana de envío de este mes ya cerró (${fecha(v.inicio_envio)} al ${fecha(v.fin_envio)}).`;
      }
      // Solo el administrador puede mover las fechas de un mes (p. ej. para que una
      // unidad que no alcanzó a enviar pueda capturar y enviar).
      if (estado.perfil && estado.perfil.rol === 'ADMIN') {
        if (v.override_activo) banner.appendChild(document.createTextNode(' (fechas habilitadas por administración)'));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-mini btn-secundario';
        btn.style.marginLeft = '10px';
        btn.innerHTML = '<span class="material-symbols-rounded">edit_calendar</span> ' + (v.override_activo ? 'Cambiar fechas' : 'Habilitar este mes');
        btn.addEventListener('click', () => abrirCalendarioMes(mes, anio, v));
        banner.appendChild(btn);
        if (v.override_activo) {
          const quitar = document.createElement('button');
          quitar.type = 'button';
          quitar.className = 'btn-mini btn-fantasma';
          quitar.style.marginLeft = '6px';
          quitar.textContent = 'Volver a las fechas normales';
          quitar.addEventListener('click', () => quitarCalendarioMes(mes, anio));
          banner.appendChild(quitar);
        }
      }
    } catch (err) {
      banner.style.display = 'none';
    }
  }

  // Fechas especiales de un mes (tabla sis06p_calendario_override, solo ADMIN por RLS):
  // abren la captura y el envío de ese mes para las unidades durante ese rango.
  async function abrirCalendarioMes(mes, anio, v) {
    const detalle = `
      <label style="font-size:12px; font-weight:700; display:flex; flex-direction:column; gap:4px;">Habilitar desde
        <input type="date" id="ovDesde" value="${String(v.inicio_envio).slice(0, 10)}" style="padding:8px; border:1px solid var(--outline-variant); border-radius:8px;"></label>
      <label style="font-size:12px; font-weight:700; display:flex; flex-direction:column; gap:4px;">Hasta
        <input type="date" id="ovHasta" value="${String(v.fin_envio).slice(0, 10)}" style="padding:8px; border:1px solid var(--outline-variant); border-radius:8px;"></label>`;
    const motivo = await mostrarModal({
      titulo: 'Habilitar captura y envío de este mes',
      mensaje: 'Durante esas fechas las unidades podrán capturar y enviar su SIS de este mes aunque su ventana normal ya haya pasado. El motivo queda registrado.',
      detalleHtml: detalle, pedirMotivo: true, placeholderMotivo: 'Ej. La unidad tuvo falla de internet y no alcanzó a enviar', textoAceptar: 'Habilitar'
    });
    if (!motivo) return;
    const desde = (document.getElementById('ovDesde') || {}).value;
    const hasta = (document.getElementById('ovHasta') || {}).value;
    if (!desde || !hasta || desde > hasta) { toast('Revisa las fechas: "desde" no puede ser posterior a "hasta".', 'error'); return; }
    try {
      const { error } = await estado.db.from('sis06p_calendario_override').upsert({
        anio, mes, habilitar_desde: desde, habilitar_hasta: hasta, motivo, activo: true,
        creado_por: nombreCompletoDePerfil(estado.perfil)
      }, { onConflict: 'anio,mes' });
      if (error) throw error;
      toast('Fechas habilitadas para este mes.', 'ok');
      await renderBannerVentana(mes, anio);
    } catch (err) {
      toast('No se pudo habilitar el mes: ' + (err.message || err), 'error');
    }
  }

  async function quitarCalendarioMes(mes, anio) {
    const ok = await mostrarModal({ titulo: 'Volver a las fechas normales', mensaje: 'Se quitan las fechas especiales de este mes: las unidades vuelven a la ventana normal (lo ya capturado no se borra).', textoAceptar: 'Quitar' });
    if (!ok) return;
    try {
      const { error } = await estado.db.from('sis06p_calendario_override').update({ activo: false }).eq('anio', anio).eq('mes', mes);
      if (error) throw error;
      toast('Fechas normales restablecidas.', 'ok');
      await renderBannerVentana(mes, anio);
    } catch (err) {
      toast('No se pudo quitar: ' + (err.message || err), 'error');
    }
  }

  // «Enviado por»: la persona que elaboró el SINBA-SIS (responsable), no el usuario técnico con el que entró la unidad (CLUES_NOMBRE).
  function responsableSIS(f) {
    const esPersona = (n) => { const t = String(n == null ? '' : n).trim(); return Boolean(t) && !(/^[A-Za-z]{3,6}\d{4,}(?:[_\s-]|$)/.test(t) || (/^[A-Z0-9_]+$/.test(t) && t.indexOf('_') >= 0)); };
    if (esPersona(f.capturado_por)) return String(f.capturado_por).trim();
    if (esPersona(f.enviado_por)) return String(f.enviado_por).trim();
    return 'responsable sin nombre';
  }

  // Vista ADMIN/MUNICIPAL -- tabla plana, sin cambios de fondo respecto a la
  // versión original (Fase 4): una fila por CLUES, clic salta a modo
  // revisión (solo MUNICIPAL, ver irARevisarUnidad).
  function renderTabla(tbody, filas) {
    if (filas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="padding:14px; text-align:center; color:var(--muted); font-style:italic;">No hay unidades en tu alcance.</td></tr>';
      return;
    }

    tbody.innerHTML = filas.map((f) => {
      const color = ESTADO_COLOR[claveEstado(f)] || ESTADO_COLOR.SIN_INICIAR;
      let detalle = '';
      if (f.sin_envio && f.estado !== 'ENVIADO' && f.estado !== 'VALIDADO') detalle = `Se continúa sin ella: ${f.sin_envio_motivo || 'sin motivo'}`;
      else if (f.estado === 'VALIDADO') detalle = `Validado por ${f.validado_por || '—'}, ${f.validado_en ? new Date(f.validado_en).toLocaleDateString('es-MX') : ''}`;
      else if (f.estado === 'ENVIADO') detalle = `Enviado por ${responsableSIS(f)}, ${f.enviado_en ? new Date(f.enviado_en).toLocaleDateString('es-MX') : ''}`;
      else if (f.prog_para) detalle = `${f.prog_aut ? 'Autorizado: ' : 'Por autorizar: '}cerró y programó su envío para el ${new Date(String(f.prog_para).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-MX')}${f.prog_dias > 0 ? ` (${f.prog_dias} ${f.prog_dias === 1 ? 'día' : 'días'} antes del fin de mes)` : ''}`;
      else detalle = detalleAvance(f);

      return `
        <tr style="border-bottom:1px solid #f1f5f9; cursor:pointer;" data-clues="${f.clues}" tabindex="0" role="button" aria-label="Revisar ${String(f.unidad || f.clues).replace(/"/g, '')}">
          <td style="padding:9px;">${MUNICIPIO_LABEL[f.municipio] || f.municipio || ''}</td>
          <td style="padding:9px; font-family:monospace;">${f.clues}</td>
          <td style="padding:9px;">${f.unidad || ''}</td>
          <td style="padding:9px; text-align:center;">
            <span style="font-size:10px; font-weight:800; background:${color.bg}; color:${color.text}; padding:2px 10px; border-radius:20px;">${ESTADO_LABEL[claveEstado(f)] || f.estado}</span>
          </td>
          <td style="padding:9px; font-size:11.5px; color:var(--muted);">${detalle}</td>
          <td style="padding:9px; text-align:center;">${celdaConciliacion(f)}</td>
          <td style="padding:9px; text-align:center;">
            ${f.correcciones_pendientes > 0 ? `<span style="font-size:10px; font-weight:800; background:var(--warning-bg); color:var(--warning); padding:2px 8px; border-radius:20px;">${f.correcciones_pendientes}</span>` : '—'}
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('tr[data-clues]').forEach((tr) => {
      tr.addEventListener('click', () => irARevisarUnidad(tr.getAttribute('data-clues')));
      tr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); irARevisarUnidad(tr.getAttribute('data-clues')); } });
    });
  }

  // Vista JURISDICCIONAL -- 6 tarjetas colapsables (mismo lenguaje visual
  // "sis-card" ya usado en el paloteo SIS-06-P, plano y sin clic: acá no hay
  // nada que editar, solo el estatus de cada unidad dentro del grupo).
  function renderGrupos(contenedor, filas) {
    const porMunicipio = new Map();
    filas.forEach((f) => {
      const key = f.municipio || '—';
      if (!porMunicipio.has(key)) porMunicipio.set(key, []);
      porMunicipio.get(key).push(f);
    });

    const grupos = ORDEN_MUNICIPIOS.filter((m) => porMunicipio.has(m))
      .concat([...porMunicipio.keys()].filter((m) => !ORDEN_MUNICIPIOS.includes(m)));

    if (grupos.length === 0) {
      contenedor.innerHTML = '<div style="padding:20px; text-align:center; color:var(--muted); font-style:italic;">No hay unidades que mostrar.</div>';
      return;
    }

    contenedor.innerHTML = '';
    grupos.forEach((municipio) => {
      const unidadesGrupo = porMunicipio.get(municipio) || [];
      const nValidado = unidadesGrupo.filter((f) => f.estado === 'VALIDADO').length;
      const nEnviado = unidadesGrupo.filter((f) => f.estado === 'ENVIADO').length;
      const nSinEnviar = unidadesGrupo.length - nValidado - nEnviado;
      const completo = unidadesGrupo.length > 0 && nValidado === unidadesGrupo.length;

      const card = document.createElement('div');
      card.className = 'sis-card';
      card.style.cssText = 'border:1px solid var(--outline-variant);';

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'sis-card-header';
      header.innerHTML = `
        <div class="sis-card-row">
          <span style="display:flex; align-items:center; gap:12px; min-width:0;">
            <span class="sis-icon-chip" style="background:${completo ? 'var(--success-bg)' : '#f1f5f9'};">
              <span class="material-symbols-rounded" style="color:${completo ? 'var(--success)' : '#64748b'};">${ES_HOSPITAL[municipio] ? 'local_hospital' : 'location_city'}</span>
            </span>
            <span class="sis-card-title">${MUNICIPIO_LABEL[municipio] || municipio}</span>
          </span>
          <span style="display:flex; align-items:center; gap:8px; flex-shrink:0; flex-wrap:wrap; justify-content:flex-end;">
            <span style="font-size:10px; font-weight:800; background:var(--success-bg); color:var(--success); padding:2px 9px; border-radius:20px; white-space:nowrap;">${nValidado} validada(s)</span>
            <span style="font-size:10px; font-weight:800; background:var(--warning-bg); color:var(--warning); padding:2px 9px; border-radius:20px; white-space:nowrap;">${nEnviado} por validar</span>
            <span style="font-size:10px; font-weight:800; background:#f1f5f9; color:#94a3b8; padding:2px 9px; border-radius:20px; white-space:nowrap;">${nSinEnviar} sin enviar</span>
            <span class="material-symbols-rounded sis-chevron" style="font-size:18px; color:#94a3b8; transition:transform .32s cubic-bezier(.4,0,.2,1);">expand_more</span>
          </span>
        </div>
      `;

      const body = document.createElement('div');
      body.className = 'sis-card-body';
      body.innerHTML = `
        <table style="width:100%; border-collapse:collapse; font-size:12px;">
          <tbody>
            ${unidadesGrupo.map((f) => {
              const color = ESTADO_COLOR[claveEstado(f)] || ESTADO_COLOR.SIN_INICIAR;
              return `
                <tr style="border-bottom:1px solid #f1f5f9;${ES_HOSPITAL[municipio] ? ' cursor:pointer;' : ''}" ${ES_HOSPITAL[municipio] ? `data-hospital-clues="${f.clues}"` : ''}>
                  <td style="padding:8px 12px; font-family:monospace; color:#64748b; width:110px;">${f.clues}</td>
                  <td style="padding:8px 12px; color:#334155;">${f.unidad || ''}</td>
                  <td style="padding:8px 12px; text-align:right; width:120px;">
                    <span style="font-size:10px; font-weight:800; background:${color.bg}; color:${color.text}; padding:2px 10px; border-radius:20px;">${ESTADO_LABEL[claveEstado(f)] || f.estado}</span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      // Mismo mecanismo de despliegue animado (max-height) que ya usa el
      // acordeón de biológicos en sis06p_biovac_module.js -- ver ese
      // archivo para el porqué de fijar a un número antes de ir a "none"/"0".
      header.addEventListener('click', () => {
        const abriendo = !body.classList.contains('abierto');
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
          body.style.maxHeight = body.scrollHeight + 'px';
          void body.offsetHeight;
          body.classList.remove('abierto');
          body.style.maxHeight = '0px';
        }
      });

      body.querySelectorAll('tr[data-hospital-clues]').forEach((tr) => {
        tr.addEventListener('click', () => irARevisarUnidad(tr.getAttribute('data-hospital-clues')));
      });

      card.appendChild(header);
      card.appendChild(body);
      contenedor.appendChild(card);
    });
  }

  // ---------------------------------------------------------------------------
  // Export oficial por municipio -- CSV en el mismo orden de columnas y el
  // mismo criterio de ordenamiento (por CLUES ascendente) que ya usa hoy el
  // proceso manual: la unidad llena su Excel, el municipio concentra todas
  // sus unidades en una plantilla como "SIS QUERETARO AGOSTO 2026.xlsx" (hoja
  // "CSV": columnas CLUES, VARIABLE, VALOR, MES, AÑO, MUNICIPIO) y esa hoja
  // es lo que hoy se sube a mano al departamento de estadística. Aquí se
  // genera ese mismo CSV directo desde las capturas SIS-06-P ya validadas,
  // UN archivo por municipio (nunca por unidad -- cada municipio manda su
  // propio concentrado, igual que hoy sus 4 archivos .xlsx por separado).
  //
  // OJO: esto es un formato DISTINTO al que ya genera sis_export_module.js
  // (CLUES,MUNICIPIO,VARIABLE_SIS,MES,ANIO,VALOR) -- ese otro es para volver
  // a subir el concentrado al propio panel RDA de SIREVAQ (rda_parser.js
  // espera ese orden/nombres de columna exacto). Este es para el archivo que
  // sale de SIREVAQ hacia afuera, con el orden/nombre de columna real que ya
  // usa el departamento de estadística -- no deben unificarse aunque el
  // contenido de cada fila sea el mismo dato.
  // ---------------------------------------------------------------------------

  // Un bloque por municipio a cargo del MUNICIPAL en sesión (normalmente uno
  // solo, pero un perfil puede tener más de uno en municipios_allowed):
  // botón de descarga (habilitado solo cuando TODAS las unidades de ese
  // municipio en `filas` -- ya acotadas por el RPC al mes/año elegidos
  // arriba -- quedaron Validado) + la tabla comparativa Paloteo vs Aplicado
  // (ver cargarComparativoAplicado), que no depende de la validación: sirve
  // precisamente para revisar ANTES de que todo quede validado.
  function renderExportOficial(filas, mes, anio) {
    const cont = document.getElementById('seguimientoExportOficial');
    if (!cont) return;

    const porMunicipio = new Map();
    filas.forEach((f) => {
      const key = f.municipio || '—';
      if (!porMunicipio.has(key)) porMunicipio.set(key, []);
      porMunicipio.get(key).push(f);
    });

    if (porMunicipio.size === 0) { cont.style.display = 'none'; return; }

    cont.style.display = 'flex';
    cont.innerHTML = '';
    [...porMunicipio.entries()].forEach(([municipio, unidadesGrupo]) => {
      const nValidado = unidadesGrupo.filter((f) => f.estado === 'VALIDADO').length;
      const completo = unidadesGrupo.length > 0 && nValidado === unidadesGrupo.length;
      const etiqueta = MUNICIPIO_LABEL[municipio] || municipio;

      const tarjeta = document.createElement('div');
      tarjeta.style.cssText = 'border-radius:14px; background:' + (completo ? 'var(--success-bg)' : '#f8fafc') + '; border:1px solid ' + (completo ? 'var(--success)' : 'var(--outline-variant)') + '; overflow:hidden;';

      const barra = document.createElement('div');
      barra.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:12px 16px;';
      barra.innerHTML = `
        <span style="font-size:12.5px; font-weight:700; color:${completo ? 'var(--success)' : 'var(--muted)'};">
          ${completo ? '✅' : '⏳'} ${etiqueta}: ${nValidado}/${unidadesGrupo.length} unidad(es) validada(s)${completo ? '' : ' — faltan por validar para poder exportar'}
        </span>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = completo ? 'btn-primario btn-mini' : 'btn-fantasma btn-mini';
      btn.disabled = !completo;
      if (!completo) btn.style.opacity = '0.5';
      btn.innerHTML = '<span class="material-symbols-rounded">download</span> Exportar CSV para estadística (Excel por unidad)';
      btn.addEventListener('click', () => exportarCSVOficialMunicipio(municipio, mes, anio));
      const btnPub = document.createElement('button');
      btnPub.type = 'button';
      btnPub.className = completo ? 'btn-primario btn-mini' : 'btn-fantasma btn-mini';
      btnPub.disabled = !completo;
      if (!completo) btnPub.style.opacity = '0.5';
      btnPub.innerHTML = '<span class="material-symbols-rounded">cloud_upload</span> Forzar publicación a indicadores';
      const estadoPub = document.createElement('div');
      estadoPub.style.cssText = 'flex-basis:100%; font-size:11.5px; font-weight:600; color:var(--muted);';
      btnPub.addEventListener('click', async () => {
        btnPub.disabled = true;
        const hecho = await publicarMunicipio(municipio, mes, anio, etiqueta);
        btnPub.disabled = false;
        if (hecho) pintarEstadoPublicacion(estadoPub, municipio, mes, anio);
      });
      const btnZip = document.createElement('button');
      btnZip.type = 'button';
      btnZip.className = completo ? 'btn-primario btn-mini' : 'btn-fantasma btn-mini';
      btnZip.disabled = !completo;
      if (!completo) btnZip.style.opacity = '0.5';
      btnZip.title = 'Un archivo Excel oficial (SINBA-SIS) por cada unidad del municipio, en un solo ZIP';
      btnZip.innerHTML = '<span class="material-symbols-rounded">folder_zip</span> Descargar ZIP de Excel';
      btnZip.addEventListener('click', async () => {
        if (!window.SIS06PBiovac || !window.SIS06PBiovac.exportarZipMunicipio) { toast('El módulo de exportación aún no está listo. Intenta de nuevo.', 'error'); return; }
        btnZip.disabled = true;
        try { await window.SIS06PBiovac.exportarZipMunicipio(unidadesGrupo, municipio, mes, anio); } finally { btnZip.disabled = false; }
      });
      const acciones = document.createElement('div');
      acciones.style.cssText = 'display:flex; gap:8px; flex-wrap:wrap;';
      acciones.appendChild(btnZip);
      acciones.appendChild(btn);
      // La carga manual a indicadores es solo de Jurisdicción/Admin (el municipal solo cierra el mes y ahí se carga sola).
      const rolPub = estado.perfil && estado.perfil.rol;
      if (rolPub === 'ADMIN' || rolPub === 'JURISDICCIONAL') acciones.appendChild(btnPub);
      barra.appendChild(acciones);
      barra.appendChild(estadoPub);
      if (completo) pintarEstadoPublicacion(estadoPub, municipio, mes, anio);
      tarjeta.appendChild(barra);

      const comparativoCont = document.createElement('div');
      comparativoCont.style.cssText = 'padding:0 16px 14px;';
      comparativoCont.innerHTML = '<div style="font-size:11.5px; color:var(--muted); padding:6px 0;">Cargando conciliación paloteo vs. aplicado…</div>';
      tarjeta.appendChild(comparativoCont);
      cont.appendChild(tarjeta);

      renderComparativoAplicado(comparativoCont, municipio, mes, anio);

      // Concentrado municipal (paloteo por unidad + seguimiento de biológico +
      // recibido vs requisición): se arma solo desde lo que capturan las
      // unidades -- ver sis06p_concentrado_municipal_module.js.
      if (window.SIS06PConcentradoMunicipal) {
        const concentradoCont = document.createElement('div');
        concentradoCont.style.cssText = 'padding:0 16px 14px;';
        tarjeta.appendChild(concentradoCont);
        window.SIS06PConcentradoMunicipal.render(concentradoCont, municipio, mes, anio);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Conciliación Paloteo (SIS-06-P) vs. Aplicado (Movimiento de Biológico),
  // POR UNIDAD -- el mismo RPC (sis06p_comparativo) con el que el servidor
  // bloquea el envío de la unidad y la validación del municipal. Antes se
  // sumaba todo el municipio en una sola tabla (un faltante de una unidad
  // podía taparse con un sobrante de otra) y el cruce de biológicos usaba un
  // mapeo escrito a mano que no coincidía con sis_variables -- ver
  // supabase/sis06p_reconciliacion.sql.
  //
  // Solo se listan las unidades CON diferencia: es lo único que el municipal
  // tiene que atender antes de poder validar y exportar.
  // ---------------------------------------------------------------------------

  async function renderComparativoAplicado(cont, municipio, mes, anio) {
    try {
      // La función devuelve una fila por unidad x grupo con movimiento (> 1000 para todo el estado) y PostgREST
      // corta en 1000: se pide por bloques (la función ya ordena por clues, etiqueta) para no perder unidades.
      const { data, error } = await window.rpcPorBloques(estado.db, 'sis06p_comparativo', { p_mes: mes, p_anio: anio });
      if (error) throw error;
      // Solo se concilian las unidades que ya enviaron (o ya están validadas): una unidad que todavía prellena no tiene nada que
      // cuadrar y llenaría la lista de falsas diferencias. Se dice cuántas faltan.
      const seg = Array.isArray(window.__sis06pUltimasFilas) ? window.__sis06pUltimasFilas : null;
      const enviadas = seg ? new Set(seg.filter((x) => x.estado === 'ENVIADO' || x.estado === 'VALIDADO').map((x) => x.clues)) : null;
      const sinEnviar = seg ? seg.filter((x) => x.municipio === municipio && x.estado !== 'ENVIADO' && x.estado !== 'VALIDADO').length : 0;
      const filas = data.filter((f) => f.municipio === municipio && (!enviadas || enviadas.has(f.clues)));
      const notaSinEnviar = sinEnviar > 0
        ? `<div style="font-size:11.5px; color:var(--muted); padding:4px 0;">${sinEnviar === 1 ? 'Falta 1 unidad por enviar' : 'Faltan ' + sinEnviar + ' unidades por enviar'}: se concilian cuando envíen.</div>`
        : '';
      const porUnidad = new Map();
      filas.forEach((f) => {
        if (!porUnidad.has(f.clues)) porUnidad.set(f.clues, { unidad: f.unidad, filas: [] });
        porUnidad.get(f.clues).filas.push(f);
      });
      const conDiferencia = [...porUnidad.entries()].filter(([, u]) => u.filas.some((f) => !f.coincide));

      if (porUnidad.size === 0) {
        cont.innerHTML = '<div style="font-size:11.5px; color:var(--muted); font-style:italic; padding:6px 0;">Ninguna unidad ha enviado todavía: la conciliación empieza cuando lleguen los primeros envíos.</div>' + notaSinEnviar;
        return { total: 0, conDiferencia: 0 };
      }
      if (conDiferencia.length === 0) {
        cont.innerHTML = `<div style="font-size:11.5px; font-weight:700; color:var(--success); padding:6px 0;">✅ Conciliación paloteo vs. movimiento: ${porUnidad.size === 1 ? 'la única unidad con captura coincide' : 'las ' + porUnidad.size + ' unidades con captura coinciden'} en todos sus biológicos.</div>${notaSinEnviar}`;
        return { total: porUnidad.size, conDiferencia: 0 };
      }
      cont.innerHTML = `
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.03em; color:var(--muted); margin:4px 0 8px;">
          Conciliación paloteo (SIS-06-P) vs. aplicado (Movimiento de Biológico) · ${conDiferencia.length === 1 ? '1 unidad con diferencia' : conDiferencia.length + ' unidades con diferencia'}
        </div>
        ${notaSinEnviar}
        ${conDiferencia.map(([clues, u]) => {
          const dif = u.filas.filter((f) => !f.coincide);
          return `
          <div style="margin-bottom:10px; border:1px solid var(--warning-border); border-radius:12px; overflow:hidden; background:#fff;">
            <div style="padding:8px 12px; background:var(--warning-bg); color:var(--warning); font-size:12px; font-weight:800; display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span>${u.unidad || ''} <span style="font-family:monospace; font-weight:600;">${clues}</span></span>
              <span>${dif.length === 1 ? '1 biológico no coincide' : dif.length + ' biológicos no coinciden'}</span>
            </div>
            <div style="overflow-x:auto;">
            <table style="width:100%; min-width:420px; border-collapse:collapse; table-layout:fixed; font-size:12px;">
              <thead><tr style="border-bottom:1px solid var(--outline-variant);">
                <th scope="col" style="text-align:left; padding:6px 8px; font-size:10px; text-transform:uppercase; color:var(--muted);">Biológico</th>
                <th scope="col" style="width:120px; text-align:center; padding:6px 8px; font-size:10px; text-transform:uppercase; color:var(--muted);">Paloteo</th>
                <th scope="col" style="width:120px; text-align:center; padding:6px 8px; font-size:10px; text-transform:uppercase; color:var(--muted);">Aplicado</th>
              </tr></thead>
              <tbody>
                ${dif.map((f) => `
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:6px 8px;">${f.etiqueta}</td>
                    <td style="padding:6px 8px; text-align:center; font-weight:700;">${Number(f.paloteo)}</td>
                    <td style="padding:6px 8px; text-align:center; font-weight:700;">${Number(f.aplicado)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
            </div>
          </div>`;
        }).join('')}
      `;
      return { total: porUnidad.size, conDiferencia: conDiferencia.length };
    } catch (err) {
      console.error('[SIS-06-P] Error cargando la conciliación paloteo vs aplicado:', err);
      cont.innerHTML = `<div style="font-size:11.5px; color:var(--error);">Error al cargar la conciliación: ${err.message || err}</div>`;
      return null;
    }
  }

  // Filas oficiales del municipio, armadas en el SERVIDOR con las mismas reglas con que se publica a
  // registros_sis (sis_filas_csv): solo CLUES validadas, las 4 claves de cada variable aun en 0 y Influenza
  // del mes. Falla (con el motivo) si falta validar alguna unidad: nunca sale un CSV a medias.
  // Pantalla de "Generando CSV": un municipio grande son ~15,000 filas pedidas por bloques (unos 10 s), y sin
  // aviso se vuelve a hacer clic y se encimaban varias descargas. Cubre la pantalla (no deja pulsar nada más),
  // lo anuncia a lectores de pantalla y muestra cuántas filas lleva.
  function mostrarGenerandoCSV(etiqueta) {
    if (!document.getElementById('sisGenCsvEstilo')) {
      const st = document.createElement('style');
      st.id = 'sisGenCsvEstilo';
      st.textContent = '@keyframes sisGenCsvGira{to{transform:rotate(360deg)}}'
        + '.sis-gencsv-rueda{width:44px;height:44px;border-radius:50%;border:4px solid #e2e8f0;border-top-color:var(--primary,#1d4ed8);animation:sisGenCsvGira .9s linear infinite}'
        + '@media (prefers-reduced-motion:reduce){.sis-gencsv-rueda{animation-duration:3s}}';
      document.head.appendChild(st);
    }
    const ov = document.createElement('div');
    ov.id = 'sisGenCsv';
    ov.setAttribute('role', 'alertdialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'sisGenCsvTit');
    ov.style.cssText = 'position:fixed; inset:0; z-index:100000; display:flex; align-items:center; justify-content:center; background:rgba(15,23,42,.55); padding:16px;';
    ov.innerHTML = `<div style="background:#fff; border-radius:20px; padding:26px 30px; max-width:380px; width:100%; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,.3);">
      <div class="sis-gencsv-rueda" style="margin:0 auto 16px;" aria-hidden="true"></div>
      <h2 id="sisGenCsvTit" style="font-size:16px; font-weight:800; margin:0 0 6px; color:#0f172a;">Generando CSV para estadística…</h2>
      <p style="font-size:12.5px; color:#475569; margin:0 0 4px;">${etiqueta}</p>
      <p id="sisGenCsvAvance" role="status" aria-live="polite" style="font-size:12.5px; font-weight:700; color:#0f172a; margin:0 0 8px;">Preparando…</p>
      <p style="font-size:11.5px; color:#64748b; margin:0;">Puede tardar unos segundos. No cierres ni vuelvas a pulsar el botón.</p>
    </div>`;
    document.body.appendChild(ov);
    return {
      avance: (n) => { const el = document.getElementById('sisGenCsvAvance'); if (el) el.textContent = `${n.toLocaleString('es-MX')} filas leídas…`; },
      texto: (t) => { const el = document.getElementById('sisGenCsvAvance'); if (el) el.textContent = t; },
      cerrar: () => ov.remove()
    };
  }

  let exportandoCSV = false;
  async function exportarCSVOficialMunicipio(municipio, mes, anio) {
    if (exportandoCSV) return;   // ya se está generando: los clics repetidos no hacen nada
    exportandoCSV = true;
    const pantalla = mostrarGenerandoCSV(MUNICIPIO_LABEL[municipio] || municipio);
    try {
      const rows = await window.SIS_CSV.filasDeMunicipio(estado.db, municipio, mes, anio, pantalla.avance);
      if (rows.length === 0) {
        toast('No hay concentrados validados para ese mes/año en este municipio.', 'error');
        return;
      }
      // Un libro de Excel con una pestaña por unidad (NOMBRE_CLUES), ordenadas por CLUES, con las columnas del CSV.
      pantalla.texto('Armando el archivo de Excel…');
      const nombres = await window.SIS_CSV.nombresDeUnidades(estado.db, mes, anio);
      const r = await window.SIS_CSV.descargarLibros(`SIS_${municipio}_${mes}_${anio}`, rows, nombres);
      toast(`CSV oficial generado en 2 archivos (${r.unidades} pestañas, una por CLUES, en cada uno): general sin influenza ${r.general} filas e Influenza ${r.influenza} filas.`, 'ok');
    } catch (err) {
      console.error('[SIS-06-P] Error exportando CSV oficial del municipio:', err);
      toast(err.message || 'Error al exportar el CSV oficial.', 'error');
    } finally {
      pantalla.cerrar();
      exportandoCSV = false;
    }
  }

  // Carga el concentrado validado del municipio a registros_sis (la tabla que alimenta los indicadores).
  // Es idempotente: reemplaza SOLO las mismas llaves (CLUES x clave) de ese mes -- nunca duplica ni toca
  // otros municipios, otras claves ni meses anteriores. Hay que repetirla si después se corrige algo.
  async function publicarMunicipio(municipio, mes, anio, etiqueta, opciones = {}) {
    const ok = opciones.automatica || await mostrarModal({
      titulo: 'Publicar a indicadores',
      mensaje: `Se cargará el SIS validado de ${etiqueta} (${String(mes).padStart(2, '0')}/${anio}) a la tabla que alimenta los indicadores. Si ya se había publicado, se reemplaza SOLO lo de este municipio y este mes; no se toca nada más.`,
      textoAceptar: 'Publicar'
    });
    if (!ok) return false;
    try {
      const usuario = (estado.perfil ? nombreCompletoDePerfil(estado.perfil) : null);
      const { data, error } = await estado.db.rpc('sis_publicar_registros_sis', { p_mes: mes, p_anio: anio, p_municipio: municipio, p_usuario: usuario });
      if (error) throw error;
      const omitidas = (data && data.clues_omitidas) || [];
      const cuando = opciones.actualizacion
        ? `Con tu corrección, los indicadores de ${etiqueta} se actualizaron solos`
        : (opciones.automatica ? `Con la última validación de ${etiqueta} se cargó solo a indicadores` : 'Publicado');
      toast(`✅ ${cuando}: ${data.insertadas} filas de ${(data.clues_publicadas || []).length} unidad(es)${data.reemplazadas ? ` (reemplazó ${data.reemplazadas} previas)` : ''}.${omitidas.length ? ' Sin catálogo SIS, omitidas: ' + omitidas.join(', ') + '.' : ''}`, 'ok');
      document.dispatchEvent(new CustomEvent('sis06p:publicado', { detail: { municipio, mes, anio } }));
      // Igual que la carga de CSV del panel RDA: datos nuevos en registros_sis => recalcular el motor de reabasto.
      // El servidor solo lo permite a ADMIN/JURISDICCIONAL; para un municipal se omite (lo recalcula la jurisdicción).
      const rolActualPub = estado.perfil ? estado.perfil.rol : null;
      if (rolActualPub === 'ADMIN' || rolActualPub === 'JURISDICCIONAL') {
        estado.db.rpc('calcular_reabasto_pendientes', { p_anio: anio })
          .then(({ error: eReabasto }) => { if (eReabasto) console.warn('[SIS-06-P] Reabasto no recalculado tras publicar:', eReabasto); });
      }
      return true;
    } catch (err) {
      console.error('[SIS-06-P] Error publicando a registros_sis:', err);
      const sinRed = typeof esErrorDeRed === 'function' && esErrorDeRed(err);
      const msgErr = sinRed ? 'Sin conexión o conexión inestable: no se tocó nada en indicadores.' : (err.message || 'Error al publicar.');
      toast((opciones.actualizacion ? 'La corrección quedó guardada, pero indicadores no se actualizó: '
        : (opciones.automatica ? 'La validación quedó guardada, pero no se pudo cargar a indicadores: ' : '')) + msgErr
        + (opciones.automatica ? ' Usa «Publicar a indicadores» para reintentar.' : ''), 'error');
      return false;
    }
  }

  async function pintarEstadoPublicacion(cont, municipio, mes, anio) {
    try {
      const { data } = await estado.db.rpc('sis_estado_publicacion', { p_mes: mes, p_anio: anio, p_municipio: municipio });
      const p = Array.isArray(data) ? data[0] : null;
      // Último intento automático (al cerrar el mes): si NO se pudo cargar, se dice por qué en vez de quedarse callado.
      let ult = null;
      try {
        const r = await estado.db.rpc('sis_ultimo_intento_publicacion', { p_mes: mes, p_anio: anio, p_municipio: municipio });
        ult = Array.isArray(r && r.data) ? r.data[0] : null;
      } catch (e) { ult = null; }
      if (ult && ult.resultado !== 'PUBLICADO' && (!p || new Date(ult.creado_en) > new Date(p.publicado_en))) {
        const cuandoUlt = new Date(ult.creado_en).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
        cont.textContent = `⚠ Al cerrar el mes (${cuandoUlt}) NO se pudo cargar a indicadores: ${ult.detalle || 'sin detalle'} Corrígelo; se vuelve a intentar al cerrar el mes de nuevo, o Jurisdicción puede cargarlo a mano.`;
        cont.style.color = 'var(--warning)';
        return;
      }
      if (!p) { cont.textContent = 'Aún no publicado a indicadores: se carga sola cuando se cierra el mes (solo si todo está validado y cuadra), y se vuelve a cargar si algo cambia.'; cont.style.color = 'var(--muted)'; return; }
      const cuando = new Date(p.publicado_en).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
      if (p.desactualizada) {
        cont.textContent = `⚠ Publicado el ${cuando}${p.publicado_por ? ' por ' + p.publicado_por : ''}, pero hubo cambios después. Se vuelve a publicar sola al cerrar el mes; si no, Jurisdicción puede usar «Forzar publicación».`;
        cont.style.color = 'var(--warning)';
      } else {
        cont.textContent = `Publicado el ${cuando}${p.publicado_por ? ' por ' + p.publicado_por : ''} (${p.filas} filas).`;
        cont.style.color = 'var(--success)';
      }
    } catch (e) { cont.textContent = ''; }
  }

  // Al validar la ÚLTIMA unidad pendiente de un municipio, el concentrado se carga solo a registros_sis (la tabla
  // que alimenta los indicadores): ya no hace falta acordarse de «Publicar». Es idempotente -- reemplaza solo las
  // mismas llaves (CLUES x clave) de ese mes -- así que si después se corrige algo basta con validar o publicar de
  // nuevo. El servidor vuelve a exigir que TODAS las unidades estén validadas, el arranque de captura y el rol.
  let _publicandoAuto = false;
  async function publicarSiMunicipioCompleto(detalle) {
    if (_publicandoAuto || !detalle) return;
    _publicandoAuto = true;
    try {
      const { clues, mes, anio } = detalle;
      const filas = await cargarFilas(mes, anio);
      if (!filas) return;
      const fila = filas.find((f) => f.clues === clues);
      if (!fila) return;
      const municipio = fila.municipio;
      const delMunicipio = filas.filter((f) => f.municipio === municipio);
      if (delMunicipio.length === 0 || !delMunicipio.every((f) => f.estado === 'VALIDADO')) return;
      await publicarMunicipio(municipio, mes, anio, MUNICIPIO_LABEL[municipio] || municipio, { automatica: true });
    } catch (err) {
      console.error('[SIS-06-P] Publicación automática tras validar:', err);
    } finally {
      _publicandoAuto = false;
    }
  }
  // Ya NO se publica al validar: para cuidar el uso de disco de Supabase (plan gratuito), la carga a indicadores se hace
  // una sola vez al CERRAR EL MES (disparador de la base de datos) o a mano con «Cargar a indicadores».
  // document.addEventListener('sis06p:validado', (ev) => { publicarSiMunicipioCompleto(ev.detail); });

  // Si un revisor corrige SIS-06-P o Influenza de una unidad cuyo municipio YA se
  // publicó a indicadores, la publicación quedaría desfasada: se vuelve a publicar
  // sola (idempotente: reemplaza solo las mismas llaves CLUES x clave de ese mes).
  // Si el municipio nunca se publicó no hace nada -- lo hará la última validación.
  // El servidor vuelve a exigir todas validadas y paloteo = Movimiento: si algo no
  // cuadra, indicadores NO se toca y se avisa el motivo.
  let _republicando = false;
  async function republicarSiYaPublicado(detalle) {
    if (_republicando || !detalle) return;
    _republicando = true;
    try {
      const { clues, mes, anio } = detalle;
      const unidad = (estado.unidadesClues || estado.unidades || []).find((u) => u.clues === clues);
      const municipio = unidad && unidad.municipio;
      if (!municipio) return;
      const { data, error } = await estado.db.rpc('sis_estado_publicacion', { p_mes: mes, p_anio: anio, p_municipio: municipio });
      if (error) return;
      const pub = Array.isArray(data) ? data[0] : null;
      if (!pub) return;
      await publicarMunicipio(municipio, mes, anio, MUNICIPIO_LABEL[municipio] || municipio, { automatica: true, actualizacion: true });
    } catch (err) {
      console.error('[SIS-06-P] Actualización de indicadores tras corregir:', err);
    } finally {
      _republicando = false;
    }
  }
  // Tampoco se republica en cada corrección: se vuelve a cargar al volver a cerrar el mes (o con el botón manual).
  // document.addEventListener('sis06p:corregido', (ev) => { republicarSiYaPublicado(ev.detail); });

  // Saltar directo a modo revisión de una unidad desde la fila del
  // dashboard -- usa #selUnidadRevision (CLUES), no #selUnidad (ese es el
  // municipio/hospital de Movimiento, vista aparte). Solo MUNICIPAL baja a
  // nivel unidad: JURISDICCIONAL/ADMIN no llegan a esta función desde la
  // vista de grupos (sin clic) y, si llegaran desde la tabla plana (ADMIN),
  // siguen sin poder entrar al detalle de una unidad.
  function irARevisarUnidad(clues) {
    const rol = estado.perfil ? estado.perfil.rol : null;
    if ((rol === 'MUNICIPAL' || rol === 'JURISDICCIONAL') && window.MunicipalGuiado && window.MunicipalGuiado.activo()) { window.MunicipalGuiado.revisar(clues); return; }
    const fila = (window.__sis06pUltimasFilas || []).find((f) => f.clues === clues);
    // JURISDICCIONAL es el "municipal" de los hospitales (HENM, NHG): solo
    // esas CLUES bajan a detalle/validación; el resto es responsabilidad de
    // su municipio.
    // ADMIN no tiene restricciones: entra al detalle de cualquier unidad.
    const puede = rol === 'MUNICIPAL' || rol === 'ADMIN' || (rol === 'JURISDICCIONAL' && fila && ES_HOSPITAL[fila.municipio]);
    if (!puede) {
      toast('Solo el municipal (o la jurisdicción, en hospitales) puede ver el detalle de una unidad — aquí solo se ve el estatus general.', 'error');
      return;
    }
    const selUnidadRevision = document.getElementById('selUnidadRevision');
    const opt = Array.from(selUnidadRevision.options).find((o) => {
      const u = (estado.unidadesClues || estado.unidades || []).find((x) => x.id === o.value);
      return u && u.clues === clues;
    });
    if (!opt) { toast('No se encontró esa unidad en tu alcance.', 'error'); return; }
    selUnidadRevision.value = opt.value;
    document.getElementById('btnSeccionSIS06P').click();
    selUnidadRevision.dispatchEvent(new Event('change'));
  }

  // Al abrir la pantalla, render() y el cierre guiado piden EXACTAMENTE las mismas consultas a la vez (se veían duplicadas).
  // Mientras una consulta idéntica siga en vuelo se comparte su respuesta (copia profunda para que nadie modifique la del otro);
  // en cuanto termina se olvida, así que una lectura posterior a una escritura (marcar, validar) siempre va fresca al servidor.
  const _enVuelo = new Map();
  function unaVez(clave, fn) {
    let p = _enVuelo.get(clave);
    if (!p) { p = Promise.resolve().then(fn).finally(() => _enVuelo.delete(clave)); _enVuelo.set(clave, p); }
    return p.then((r) => (r && r.data != null && typeof structuredClone === 'function') ? { ...r, data: structuredClone(r.data) } : r);
  }
  // "Sin envío": el municipal (o la jurisdicción en hospitales) decidió continuar sin una unidad que no envió. Las marcas
  // viven aparte; aquí se sobreponen a las filas del seguimiento (f.sin_envio, f.sin_envio_motivo, f.sin_envio_por).
  async function anotarSinEnvio(filas, mes, anio) {
    try {
      const { data: marcas } = await unaVez('sinenvio:' + mes + ':' + anio, () => estado.db.rpc('sis06p_sin_envio_lista', { p_mes: mes, p_anio: anio }));
      const porClues = new Map((marcas || []).filter((m) => m.vigente).map((m) => [m.clues, m]));
      filas.forEach((f) => {
        const m = porClues.get(f.clues);
        f.sin_envio = Boolean(m) && f.estado !== 'ENVIADO' && f.estado !== 'VALIDADO';
        f.sin_envio_motivo = m ? m.motivo : null;
        f.sin_envio_por = m ? m.usuario : null;
      });
    } catch (e) { /* sin la función en la base: todo sigue como antes */ }
    return filas;
  }
  // Unidades que declararon «Sin movimiento» este mes (el municipal las valida de un vistazo)
  async function anotarSinMovimiento(filas, mes, anio) {
    try {
      const { data: sm } = await unaVez('sinmov:' + mes + ':' + anio, () => estado.db.from('sis06p_capturas').select('clues').eq('mes', mes).eq('anio', anio).eq('sin_movimiento', true));
      const set = new Set((sm || []).map((r) => r.clues));
      filas.forEach((f) => { f.sin_movimiento = set.has(f.clues); });
    } catch (e) { /* sin la columna: todo sigue como antes */ }
  }
  // «Cerrar y programar envío»: unidades que congelaron su SINBA-SIS y esperan el envío automático. El municipal las ve
  // (f.prog_*) para cuestionar un cierre anticipado y poder revocarlo.
  async function anotarProgramacion(filas, mes, anio) {
    try {
      const { data: pr } = await unaVez('prog:' + mes + ':' + anio, () => estado.db.from('sis06p_capturas')
        .select('clues,envio_programado_en,envio_programado_para,envio_programado_por,envio_programado_dias_antes,programacion_revocada_en,programacion_autorizada_en,programacion_autorizada_por')
        .eq('mes', mes).eq('anio', anio).not('envio_programado_en', 'is', null));
      const por = new Map((pr || []).map((r) => [r.clues, r]));
      filas.forEach((f) => {
        const r = por.get(f.clues);
        f.prog_en = r ? r.envio_programado_en : null;
        f.prog_para = r ? r.envio_programado_para : null;
        f.prog_por = r ? r.envio_programado_por : null;
        f.prog_dias = r ? Number(r.envio_programado_dias_antes) || 0 : 0;
        f.prog_aut = r ? r.programacion_autorizada_en : null;
        f.prog_aut_por = r ? r.programacion_autorizada_por : null;
      });
    } catch (e) { /* sin las columnas en la base: todo sigue como antes */ }
  }
  function claveEstado(f) { return f.sin_envio && f.estado !== 'ENVIADO' && f.estado !== 'VALIDADO' ? 'SIN_ENVIO' : f.estado; }

  // Solo trae las filas del seguimiento (sin pintar nada): las usa el cierre guiado
  // del municipal para su ruta, sus puntos de avance y la navegación entre unidades.
  async function cargarFilas(mes, anio) {
    const { data, error } = await unaVez('seg:' + mes + ':' + anio, () => estado.db.rpc('sis06p_resumen_seguimiento', { p_mes: mes, p_anio: anio }));
    if (error) { toast('No se pudo cargar el seguimiento: ' + error.message, 'error'); return null; }
    const filas = ordenarSeguimiento(await anotarSinEnvio(data || [], mes, anio));
    await anotarSinMovimiento(filas, mes, anio);
    await anotarProgramacion(filas, mes, anio);
    window.__sis06pUltimasFilas = filas;
    return filas;
  }

  window.SIS06PDashboard = { render, cargarFilas, renderBannerVentana, renderComparativoAplicado, exportarCSVOficialMunicipio, publicarMunicipio, pintarEstadoPublicacion, MUNICIPIO_LABEL };
})();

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
