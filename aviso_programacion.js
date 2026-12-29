/* Aviso PERSISTENTE para la UNIDAD cuando su envío programado NO procede (el municipal lo rechazó o revocó, no lo
   autorizó a tiempo, o el envío automático falló). Mientras no envíe su SINBA-SIS:
   · sale un cuadro al entrar a SIREVAQ (index, móvil y SIS), una vez al día, que pide confirmar que se entendió
     (se guarda en la CUENTA, no en el equipo);
   · queda fijo en la isla de la cabecera (isla_muestra.js), sin botón para ocultarlo.
   El correo lo manda la base (supabase/sis06p_correo_programacion.sql).
   El aviso fijo dentro de SIS-06-P lo pinta sis06p_biovac_module.js (renderProgramacion). */
(function () {
  'use strict';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MALAS = ['REVOCADO', 'VENCIDA', 'FALLIDO'];
  const TITULOS = {
    REVOCADO: 'Tu municipal NO autorizó tu envío programado',
    VENCIDA: 'Tu envío programado venció sin autorización',
    FALLIDO: 'Tu envío programado no se pudo hacer'
  };
  const enSIS = () => typeof estado !== 'undefined' && !!estado.db;
  const db = () => (enSIS() ? estado.db : (window.asistenteDb && window.asistenteDb()) || window.supabaseClient) || null;
  const perfil = () => (enSIS() ? estado.perfil : window.USER || window.SIREVAQ_PERFIL) || null;
  const auth = () => window.sirevaqAuth || (db() && db().auth) || null;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vistos = new Set();   // en esta sesión, aunque no se haya podido guardar en la cuenta
  let ocupado = false;
  let actuales = [];          // avisos vigentes (vistos o no): los pinta la isla de la cabecera
  const hoy = () => new Date().toDateString();
  const sello = (f) => f.created_at + '|' + hoy();

  async function cuenta() {
    try {
      const a = auth();
      if (!a || typeof a.getUser !== 'function') return null;
      const { data, error } = await a.getUser();
      return error ? null : (data && data.user) || null;
    } catch (e) { return null; }
  }

  // Avisos vigentes: el ÚLTIMO movimiento de la captura es malo y sigue sin enviarse ni reprogramarse.
  async function pendientes() {
    const cliente = db(), p = perfil();
    if (!cliente || !p || String(p.rol).toUpperCase() !== 'UNIDAD' || !p.clues) return [];
    const { data, error } = await cliente.from('sis06p_programaciones')
      .select('captura_id, clues, mes, anio, accion, motivo, usuario, created_at')
      .eq('clues', p.clues).order('created_at', { ascending: false }).limit(20);
    if (error) return [];
    const ultimas = new Map();
    (data || []).forEach((f) => { if (f.captura_id && !ultimas.has(f.captura_id)) ultimas.set(f.captura_id, f); });
    const malas = [...ultimas.values()].filter((f) => MALAS.includes(f.accion));
    if (!malas.length) return [];
    const caps = await cliente.from('sis06p_capturas').select('id, mes, anio, estado, envio_programado_en').in('id', malas.map((f) => f.captura_id));
    if (caps.error) return [];
    const abiertas = new Map((caps.data || []).filter((c) => c.estado === 'BORRADOR' && !c.envio_programado_en).map((c) => [c.id, c]));
    return malas.filter((f) => abiertas.has(f.captura_id))
      .map((f) => ({ ...f, mes: f.mes || abiertas.get(f.captura_id).mes, anio: f.anio || abiertas.get(f.captura_id).anio }));
  }

  function publicar(lista) {
    actuales = lista;
    window.dispatchEvent(new CustomEvent('sirevaq:rechazo-sis'));
  }

  async function sinVerHoy(lista) {
    const u = lista.length ? await cuenta() : null;
    const guias = (u && u.user_metadata && u.user_metadata.guias) || {};
    return lista.filter((f) => guias['rechazo_sis_' + f.captura_id] !== sello(f) && !vistos.has(f.captura_id + sello(f)));
  }

  async function marcarVisto(f) {
    vistos.add(f.captura_id + sello(f));
    const u = await cuenta();
    const a = auth();
    if (!u || !a || typeof a.updateUser !== 'function') return;
    const guias = { ...((u.user_metadata && u.user_metadata.guias) || {}), ['rechazo_sis_' + f.captura_id]: sello(f) };
    try { await a.updateUser({ data: { guias } }); } catch (e) { console.warn('[AvisoProgramacion] No se pudo guardar el «ya lo vi»', e); }
  }

  const CSS = `
  #apFondo { position:fixed; inset:0; z-index:10060; display:grid; place-items:center; padding:16px; background:rgba(15,23,42,.42); font-family:var(--sq-fuente,Inter,sans-serif); }
  #apFondo .ap-caja { width:min(480px,100%); max-height:calc(100dvh - 32px); overflow:auto; box-sizing:border-box; padding:26px; border-radius:34px; background:#fff; color:#0f172a; box-shadow:0 18px 50px rgba(15,23,42,.3); text-align:center; }
  #apFondo .ap-ico { display:inline-grid; place-items:center; width:64px; height:64px; border-radius:50%; background:#fef3c7; color:#92400e; font-size:34px; }
  #apFondo h2 { margin:14px 0 6px; font:800 19px var(--sq-fuente-titulo,Poppins,sans-serif); line-height:1.3; }
  #apFondo p { margin:6px 0 0; font-size:13.5px; font-weight:600; line-height:1.5; color:#475569; }
  #apFondo .ap-no { margin-top:12px; padding:12px 16px; border-radius:22px; background:#fef3c7; color:#78350f; font-weight:800; }
  #apFondo label { display:flex; gap:10px; align-items:flex-start; text-align:left; margin:16px 0 14px; padding:12px 16px; border-radius:22px; background:rgba(15,23,42,.05); font-size:13px; font-weight:700; cursor:pointer; }
  #apFondo input { width:20px; height:20px; flex-shrink:0; margin:0; }
  #apFondo button { min-height:44px; padding:0 28px; border:0; border-radius:999px; background:#0284c7; color:#fff; font:800 14px var(--sq-fuente,Inter,sans-serif); cursor:pointer; }  /* móvil: ahí no carga .pdb */
  #apFondo button:disabled { opacity:.4; cursor:default; }
  html.dark #apFondo .ap-caja { background:#111418; color:#f1f5f9; }
  html.dark #apFondo p { color:#cbd5e1; }
  html.dark #apFondo .ap-no { background:rgba(245,158,11,.18); color:#fde68a; }
  html.dark #apFondo label { background:rgba(255,255,255,.07); }
  `;

  function mostrar(f) {
    return new Promise((resolve) => {
      if (!document.getElementById('apEstilo')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'apEstilo', textContent: CSS }));
      const motivo = String(f.motivo || '').trim();
      const fondo = document.createElement('div');
      fondo.id = 'apFondo';
      fondo.innerHTML = `<div class="ap-caja" role="alertdialog" aria-modal="true" aria-labelledby="apTitulo" aria-describedby="apTexto">
        <span class="material-symbols-rounded ap-ico" aria-hidden="true">event_busy</span>
        <h2 id="apTitulo">${TITULOS[f.accion]}</h2>
        <p class="ap-no" id="apTexto">Tu SINBA-SIS de ${esc(MESES[f.mes - 1])} ${esc(f.anio)} NO se ha enviado ni está programado.</p>
        ${motivo ? `<p><b>Motivo:</b> ${esc(motivo)}</p>` : ''}
        <p>Tu captura quedó abierta: termina de registrar y envíalo tú cuando abra la ventana de envío. Si no puedes, avisa a tu municipal.</p>
        <label><input type="checkbox"> <span>Entiendo que NO se ha enviado y que me toca enviarlo.</span></label>
        <button type="button" class="pdb pdb--pri" disabled>Entendido</button>
      </div>`;
      const casilla = fondo.querySelector('input'), boton = fondo.querySelector('button');
      const previo = document.activeElement;
      // Sin Escape, sin clic fuera y sin «×»: la única salida es confirmar. El foco no sale del cuadro.
      const teclas = (ev) => {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return; }
        if (ev.key !== 'Tab') return;
        ev.preventDefault();
        (document.activeElement === casilla && !boton.disabled ? boton : casilla).focus();
      };
      casilla.addEventListener('change', () => { boton.disabled = !casilla.checked; });
      boton.addEventListener('click', () => {
        document.removeEventListener('keydown', teclas, true);
        fondo.remove();
        if (previo && previo.isConnected && previo.focus) previo.focus();
        resolve();
      });
      document.addEventListener('keydown', teclas, true);
      document.body.appendChild(fondo);
      casilla.focus();
    });
  }

  async function ensenar(lista) {
    for (const f of lista) {
      if (document.getElementById('apFondo')) return;
      await mostrar(f);
      await marcarVisto(f);
    }
  }

  async function revisar() {
    if (ocupado) return;
    ocupado = true;
    try {
      const lista = await pendientes();
      publicar(lista);
      await ensenar(await sinVerHoy(lista));
    } finally { ocupado = false; }
  }

  window.AvisoProgramacion = {
    revisar,
    vigentes: () => actuales.map((f) => ({ clave: `${f.captura_id}|${f.created_at}`, mes: MESES[f.mes - 1], anio: f.anio })),
    abrir: () => ensenar(actuales.slice(0, 1))
  };

  // Al haber sesión, cada 5 minutos y al volver a la pestaña (el municipal puede rechazar con la app abierta).
  let ultima = 0;
  const refrescar = () => {
    if (document.hidden || !db() || !perfil()) return;
    ultima = Date.now();
    revisar().catch(() => {});
  };
  let intentos = 0;
  const arranque = setInterval(() => {
    if (++intentos > 30 || ultima) { clearInterval(arranque); return; }
    refrescar();
  }, 2000);
  setInterval(refrescar, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (Date.now() - ultima > 60 * 1000) refrescar(); });
})();
