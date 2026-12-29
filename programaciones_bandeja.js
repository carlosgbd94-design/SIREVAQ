/* Bandeja «Envíos programados por autorizar» (MUNICIPAL, JURISDICCIONAL y ADMIN).
   Junta en un solo lugar las programaciones pendientes de todas las unidades del alcance, para autorizarlas o
   rechazarlas sin entrar una por una. La usan index.html (aviso de la cabecera, ver isla_muestra.js) y
   biovac.html (botón en «Envíos del mes», ver municipal_guiado.js). Las reglas viven en las RPC
   sis06p_autorizar_programacion / sis06p_revocar_programacion. */
(function () {
  'use strict';
  const ROLES = ['MUNICIPAL', 'JURISDICCIONAL', 'ADMIN'];
  const HOSPITAL = ['NHG', 'HENM'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const enSIS = () => typeof estado !== 'undefined' && !!estado.db;
  const db = () => (enSIS() ? estado.db : window.supabaseClient);
  const perfil = () => (enSIS() ? estado.perfil : window.USER) || null;
  const rol = () => String((perfil() && perfil().rol) || '').toUpperCase();
  const nombreRevisor = () => {
    const p = perfil() || {};
    return (typeof nombreCompletoDePerfil === 'function' && nombreCompletoDePerfil(p)) || p.nombre || p.usuario || 'Revisor';
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dia = (d) => (d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '');

  let lista = [];
  let nombres = null;
  let rechazando = null;   // id de la captura con el motivo abierto
  let errorFila = null;    // { id, texto }
  let confirmaTodas = false;
  let ocupado = false;

  async function leerNombres(cliente) {
    if (nombres) return nombres;
    const { data, error } = await cliente.from('biovac_unidades').select('clues, nombre').order('clues');
    if (error) return new Map();
    nombres = new Map((data || []).map((u) => [u.clues, u.nombre]));
    return nombres;
  }

  async function cargar() {
    const cliente = db();
    if (!cliente || !ROLES.includes(rol())) { publicar([]); return lista; }
    const { data, error } = await cliente.from('sis06p_capturas')
      .select('id, clues, municipio, mes, anio, envio_programado_en, envio_programado_para, envio_programado_dias_antes, programacion_autorizada_en')
      .eq('estado', 'BORRADOR')
      .not('envio_programado_en', 'is', null)
      .is('programacion_autorizada_en', null);
    if (error) return lista;
    const porClues = await leerNombres(cliente);
    const juris = rol() === 'JURISDICCIONAL';   // la jurisdicción solo revisa sus hospitales
    publicar((data || [])
      .filter((f) => f.envio_programado_en && !f.programacion_autorizada_en && (!juris || HOSPITAL.includes(f.municipio)))
      .map((f) => ({ ...f, unidad: porClues.get(f.clues) || f.clues }))
      .sort((a, b) => (a.anio - b.anio) || (a.mes - b.mes) || String(a.clues).localeCompare(String(b.clues))));
    return lista;
  }

  function publicar(nueva) {
    lista = nueva;
    window.dispatchEvent(new CustomEvent('sirevaq:programaciones', { detail: { total: lista.length } }));
    if (document.getElementById('pbFondo')) pintar();
  }

  async function resolver(fila, funcion, extra) {
    const { error } = await db().rpc(funcion, { p_captura_id: fila.id, p_usuario: nombreRevisor(), ...extra });
    return error ? error.message : null;
  }

  async function trasResolver() {
    await cargar();
    window.dispatchEvent(new CustomEvent('sirevaq:programaciones-resueltas'));
  }

  // ------------------------------------------------------------------ ventana
  const CSS = `
  #pbFondo { position:fixed; inset:0; z-index:10050; display:grid; place-items:center; padding:16px; background:rgba(15,23,42,.42); font-family:var(--sq-fuente,Inter,sans-serif); }
  #pbFondo .pb-caja { width:min(720px,100%); max-height:min(86vh,800px); display:flex; flex-direction:column; border-radius:34px; background:#fff; color:#0f172a; box-shadow:0 18px 50px rgba(15,23,42,.18); overflow:hidden; }
  #pbFondo .pb-cab { display:flex; align-items:flex-start; gap:12px; padding:22px 24px 12px; }
  #pbFondo .pb-cab > div { flex:1; min-width:0; }
  #pbFondo h2 { margin:0; font:800 17px var(--sq-fuente-titulo,Poppins,sans-serif); }
  #pbFondo p { margin:4px 0 0; font-size:12.5px; font-weight:600; color:#64748b; }
  #pbFondo .pb-lista { overflow:auto; padding:4px 16px 12px; display:flex; flex-direction:column; gap:8px; }
  #pbFondo .pb-fila { border-radius:28px; background:rgba(15,23,42,.045); padding:12px 18px; }
  #pbFondo .pb-renglon { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  #pbFondo .pb-txt { flex:1 1 240px; min-width:0; }
  #pbFondo .pb-txt b { display:block; font-size:13.5px; font-weight:800; }
  #pbFondo .pb-txt small { display:block; margin-top:2px; font-size:11.5px; font-weight:600; color:#64748b; }
  #pbFondo .pb-acciones { display:flex; gap:6px; flex-wrap:wrap; }
  #pbFondo textarea { display:block; width:100%; box-sizing:border-box; margin:10px 0 8px; min-height:60px; border-radius:18px; border:1px solid rgba(15,23,42,.18); padding:10px 14px; font:500 13px var(--sq-fuente,Inter,sans-serif); background:#fff; color:inherit; resize:vertical; }
  #pbFondo .pb-error { margin:6px 0 0; font-size:12px; font-weight:700; color:#b91c1c; }
  #pbFondo .pb-vacio { padding:34px 12px; text-align:center; font-size:13px; font-weight:700; color:#64748b; }
  #pbFondo .pb-pie { display:flex; justify-content:flex-end; padding:8px 24px 20px; }
  html.dark #pbFondo .pb-caja { background:#111418; color:#f1f5f9; }
  html.dark #pbFondo .pb-fila { background:rgba(255,255,255,.06); }
  html.dark #pbFondo textarea { background:rgba(255,255,255,.06); border-color:rgba(255,255,255,.16); }
  html.dark #pbFondo p, html.dark #pbFondo .pb-txt small, html.dark #pbFondo .pb-vacio { color:#94a3b8; }
  `;

  function filaHtml(f) {
    const anticipo = f.envio_programado_dias_antes > 0 ? ` · cerró ${f.envio_programado_dias_antes} d antes del fin de mes` : '';
    const boton = (accion, clase, icono, texto) => `<button type="button" class="pdb pdb--s ${clase}" data-pb="${accion}"><span class="material-symbols-rounded" aria-hidden="true">${icono}</span> ${texto}</button>`;
    return `<div class="pb-fila" data-id="${esc(f.id)}">
      <div class="pb-renglon">
        <div class="pb-txt"><b>${esc(f.unidad)}</b><small>${esc(f.clues)} · SINBA-SIS de ${MESES[f.mes - 1]} ${f.anio} · se envía el ${esc(dia(f.envio_programado_para))}${anticipo}</small></div>
        <div class="pb-acciones">${boton('ver', 'pdb--sec', 'visibility', 'Ver')}${rechazando === f.id ? '' : boton('rechazar', 'pdb--pel', 'event_busy', 'Rechazar') + boton('autorizar', 'pdb--pri', 'task_alt', 'Autorizar')}</div>
      </div>
      ${rechazando === f.id ? `<textarea aria-label="Motivo del rechazo" placeholder="Motivo: la unidad lo verá"></textarea>
        <div class="pb-acciones">${boton('cancelar-rechazo', 'pdb--sec', 'undo', 'Cancelar')}${boton('confirmar-rechazo', 'pdb--pel', 'event_busy', 'Rechazar envío')}</div>` : ''}
      ${errorFila && errorFila.id === f.id ? `<div class="pb-error" role="alert">${esc(errorFila.texto)}</div>` : ''}
    </div>`;
  }

  function pintar() {
    const fondo = document.getElementById('pbFondo');
    if (!fondo) return;
    const previo = fondo.querySelector('textarea');
    const escrito = previo ? previo.value : '';
    fondo.querySelector('.pb-lista').innerHTML = lista.length
      ? lista.map(filaHtml).join('')
      : '<div class="pb-vacio">Nada por autorizar.</div>';
    const caja = fondo.querySelector('textarea');
    if (caja) caja.value = escrito;
    const pie = fondo.querySelector('.pb-pie');
    pie.hidden = lista.length < 2;
    pie.style.display = lista.length < 2 ? 'none' : '';
    pie.innerHTML = `<button type="button" class="pdb ${confirmaTodas ? 'pdb--ok' : 'pdb--sec'}" data-pb="todas"><span class="material-symbols-rounded" aria-hidden="true">done_all</span> ${confirmaTodas ? `Confirmar: autorizar las ${lista.length}` : 'Autorizar todas'}</button>`;
  }

  let focoPrevio = null;
  function cerrar() {
    const fondo = document.getElementById('pbFondo');
    if (!fondo) return;
    fondo.remove();
    document.removeEventListener('keydown', alTeclear, true);
    if (focoPrevio && focoPrevio.isConnected) focoPrevio.focus();
  }
  function alTeclear(ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); cerrar(); return; }
    if (ev.key !== 'Tab') return;
    const enfocables = [...document.querySelectorAll('#pbFondo button, #pbFondo textarea')].filter((e) => e.offsetParent !== null);
    if (!enfocables.length) return;
    const i = enfocables.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); enfocables[enfocables.length - 1].focus(); }
    else if (!ev.shiftKey && (i === -1 || i === enfocables.length - 1)) { ev.preventDefault(); enfocables[0].focus(); }
  }

  // Abre la unidad en SIS: dentro de biovac.html sin recargar; desde el inicio, con el enlace directo.
  function ver(f) {
    if (enSIS() && window.MunicipalGuiado && window.MunicipalGuiado.activo()) {
      cerrar();
      const selMes = document.getElementById('selMes'), selAnio = document.getElementById('selAnio');
      const cambia = Number(selMes.value) !== f.mes || Number(selAnio.value) !== f.anio;
      selMes.value = String(f.mes); selAnio.value = String(f.anio);
      if (cambia) selMes.dispatchEvent(new Event('change'));
      window.MunicipalGuiado.revisarPeriodo(f.clues);
      return;
    }
    window.location.href = 'biovac.html?' + new URLSearchParams({ clues: f.clues, mes: f.mes, anio: f.anio, seccion: 'sis06p' });
  }

  async function alHacerClic(ev) {
    if (ev.target.id === 'pbFondo' || ev.target.closest('[data-pb="cerrar"]')) { cerrar(); return; }
    const boton = ev.target.closest('[data-pb]');
    if (!boton || ocupado) return;
    const accion = boton.dataset.pb;
    const id = boton.closest('.pb-fila')?.dataset.id;
    const fila = lista.find((f) => String(f.id) === id);
    if (accion !== 'todas') confirmaTodas = false;
    errorFila = null;
    if (accion === 'ver') { ver(fila); return; }
    if (accion === 'rechazar') { rechazando = fila.id; pintar(); document.querySelector('#pbFondo textarea')?.focus(); return; }
    if (accion === 'cancelar-rechazo') { rechazando = null; pintar(); return; }
    if (accion === 'todas' && !confirmaTodas) { confirmaTodas = true; pintar(); document.querySelector('#pbFondo [data-pb="todas"]')?.focus(); return; }

    let motivo = '';
    if (accion === 'confirmar-rechazo') {
      motivo = document.querySelector('#pbFondo textarea').value.trim();
      if (motivo.length < 15) { errorFila = { id: fila.id, texto: 'Escribe el motivo (mínimo 15 caracteres): la unidad lo verá.' }; pintar(); return; }
    }
    ocupado = true;
    boton.disabled = true;
    try {
      const objetivo = accion === 'todas' ? lista.slice() : [fila];
      for (const f of objetivo) {
        const fallo = accion === 'confirmar-rechazo'
          ? await resolver(f, 'sis06p_revocar_programacion', { p_motivo: motivo })
          : await resolver(f, 'sis06p_autorizar_programacion');
        if (fallo) { errorFila = { id: f.id, texto: 'No se pudo: ' + fallo }; break; }
      }
      if (!errorFila) rechazando = null;
      confirmaTodas = false;
      await trasResolver();
    } finally {
      ocupado = false;
      pintar();
    }
  }

  async function abrir() {
    if (document.getElementById('pbFondo')) return;
    if (!document.getElementById('pbEstilo')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'pbEstilo', textContent: CSS }));
    focoPrevio = document.activeElement;
    rechazando = null; errorFila = null; confirmaTodas = false;
    const fondo = document.createElement('div');
    fondo.id = 'pbFondo';
    fondo.innerHTML = `<div class="pb-caja" role="dialog" aria-modal="true" aria-labelledby="pbTitulo">
      <div class="pb-cab"><div><h2 id="pbTitulo">Envíos programados por autorizar</h2><p>Autoriza solo si quien hace la información no podrá enviar en la ventana y no hay nadie en Medicina Preventiva que lo haga. Si no autorizas antes de la fecha de envío, se cancela.</p></div>
        <button type="button" class="pdi pdx" data-pb="cerrar" aria-label="Cerrar"><span class="material-symbols-rounded">close</span></button></div>
      <div class="pb-lista" aria-live="polite"></div>
      <div class="pb-pie"></div>
    </div>`;
    fondo.addEventListener('click', alHacerClic);
    document.body.appendChild(fondo);
    document.addEventListener('keydown', alTeclear, true);
    pintar();
    fondo.querySelector('[data-pb="cerrar"]').focus();
    await cargar();
  }

  window.ProgramacionesBandeja = { cargar, abrir, cerrar, pendientes: () => lista.slice() };

  // Fuera del SIS no hay quien la pida: se consulta al haber sesión, cada 5 minutos y al volver a la pestaña.
  let ultima = 0;
  const refrescar = () => {
    if (document.hidden || !db() || !perfil()) return;
    ultima = Date.now();
    cargar().catch(() => {});
  };
  let intentos = 0;
  const arranque = setInterval(() => {
    if (++intentos > 30 || ultima) { clearInterval(arranque); return; }
    refrescar();
  }, 2000);
  setInterval(refrescar, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (Date.now() - ultima > 60 * 1000) refrescar(); });
})();
