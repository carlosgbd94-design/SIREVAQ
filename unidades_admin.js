/**
 * unidades_admin.js — Panel Admin › Unidades: bajas con fecha, reactivación, cambio de CLUES y ruta de requisiciones.
 * Las operaciones viven en la base (supabase/unidades_admin.sql): aquí solo se piden y se muestran.
 * Las poblaciones se siguen cargando por Excel desde Indicadores RDA.
 */
(function () {
  const RUTAS = ['RUTA 1', 'RUTA 2', 'RUTA 3', 'CARAVANAS'];
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  // CLUES con reglas escritas en el código (hospitales, oficinas, frasco abierto, prioritarios)
  const CON_REGLA_PROPIA = ['QTSSA001740', 'QTSSA002901', 'QTSSA012154', 'QTSSA001863', 'QTSSA012923', 'QTSSA012982'];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmmAa = (iso) => `${MESES[Number(iso.slice(5, 7)) - 1]}-${iso.slice(2, 4)}`;
  const aviso = (m, ok) => window.showToast && window.showToast(m, ok, ok ? 'good' : 'bad');
  const raiz = () => document.getElementById('unidadesAdmin');
  // El municipal de Querétaro solo asigna rutas; bajas y CLUES son del administrador (la base también lo exige)
  const soloRutas = () => String(window.USER?.rol || '').toUpperCase() !== 'ADMIN';

  let E = { unidades: [], bajas: new Map(), filtro: 'activas', buscar: '', abierta: null, revision: null };

  async function cargar() {
    const caja = raiz();
    if (!caja) return;
    try {
      const [u, b] = await Promise.all([
        window.supabase.from('unidades').select('clues, unidad, municipio, activo, ruta_requi').order('clues'),
        window.supabase.from('unidades_bajas').select('clues, desde, hasta'),
      ]);
      if (u.error) throw u.error;
      if (b.error) throw b.error;
      E.unidades = (u.data || []).filter((x) => !soloRutas() || x.municipio === 'QUERETARO');
      const sub = document.getElementById('unSubtitulo');
      if (sub && soloRutas()) sub.textContent = 'Ruta de reparto de cada unidad. Para bajas o cambios de CLUES, pídelos al administrador.';
      E.bajas = new Map((b.data || []).filter((x) => !x.hasta).map((x) => [x.clues, x.desde]));
      pintarMarco();
    } catch (e) {
      console.error('[unidades_admin]', e);
      caja.innerHTML = `<p class="adm-nota">No se pudieron cargar las unidades: ${esc(e.message)}</p>`;
    }
  }

  const activa = (u) => u.activo === 'SI';

  function visibles() {
    const q = E.buscar.trim().toUpperCase();
    return E.unidades
      .filter((u) => E.filtro === 'todas' || (E.filtro === 'activas') === activa(u))
      .filter((u) => !q || `${u.unidad} ${u.clues} ${u.municipio}`.toUpperCase().includes(q))
      .sort((a, b) => String(a.municipio).localeCompare(String(b.municipio)) || a.clues.localeCompare(b.clues));
  }

  function detalle(u) {
    if (E.abierta?.clues !== u.clues) return '';
    if (E.abierta.que === 'baja') {
      const mes = new Date().toLocaleDateString('en-CA').slice(0, 7);
      return `<div class="un-detalle">
        <label>Primer mes que ya no opera <input type="month" class="adm-in" id="unMes" value="${mes}" max="${mes}"></label>
        <p class="adm-nota">Lo capturado antes sigue contando en indicadores y reportes. Deja de aparecer para capturar, pedir y entregar.</p>
        <button type="button" class="adm-btn dng" data-accion="confirmar-baja">Dar de baja</button></div>`;
    }
    const rev = E.revision;
    const total = rev ? Object.values(rev.tablas).reduce((a, b) => a + b, 0) : 0;
    const propia = CON_REGLA_PROPIA.includes(u.clues) || u.municipio === 'QUERETARO';
    return `<div class="un-detalle">
      <label>CLUES nuevo <input type="text" class="adm-in" id="unClues" maxlength="11" placeholder="QTSSA000000" autocomplete="off" value="${esc(rev?.nuevo || '')}"></label>
      <button type="button" class="adm-btn sec" data-accion="revisar-clues">Revisar</button>
      ${rev ? `<p class="adm-nota">Se moverían <b>${total.toLocaleString('es-MX')}</b> registros de ${Object.keys(rev.tablas).length} tablas de ${u.clues} a ${rev.nuevo}. La cuenta de acceso conserva su usuario.</p>
      ${propia ? '<p class="an-alerta">Esta unidad aparece escrita en formatos o reglas del código (metas de Influenza y COVID, rutas u hospitales). Avísame para actualizarlos.</p>' : ''}
      <button type="button" class="adm-btn dng" data-accion="confirmar-clues">Cambiar CLUES</button>` : ''}</div>`;
  }

  function fila(u) {
    const desde = E.bajas.get(u.clues);
    const estado = activa(u) ? '<span class="un-estado si">Activa</span>'
      : `<span class="un-estado no">${desde ? 'Baja desde ' + mmmAa(desde) : 'Inactiva'}</span>`;
    const ruta = u.municipio === 'QUERETARO'
      ? `<select class="adm-in un-ruta" aria-label="Ruta de ${esc(u.unidad)}"><option value="">Sin ruta</option>${RUTAS.map((r) => `<option${r === u.ruta_requi ? ' selected' : ''}>${r}</option>`).join('')}</select>`
      : '<span></span>';
    return `<li class="un-fila" data-clues="${u.clues}">
      <div class="un-que"><b>${esc(u.unidad)}</b><span>${u.clues}</span></div>
      ${estado}${ruta}
      ${soloRutas() ? '' : `<div class="un-acciones">
        <button type="button" class="adm-btn sec" data-accion="${activa(u) ? 'baja' : 'reactivar'}">${activa(u) ? 'Dar de baja' : 'Reactivar'}</button>
        <button type="button" class="adm-btn sec" data-accion="clues">CLUES</button>
      </div>`}${detalle(u)}</li>`;
  }

  function pintarLista() {
    const lista = document.getElementById('unLista');
    if (!lista) return;
    let municipio = null;
    lista.innerHTML = visibles().map((u) => {
      const titulo = u.municipio !== municipio ? `<li class="un-muni">${esc(municipio = u.municipio)}</li>` : '';
      return titulo + fila(u);
    }).join('') || '<li class="adm-nota">Sin unidades que coincidan.</li>';
  }

  function pintarMarco() {
    const caja = raiz();
    const n = (f) => E.unidades.filter(f).length;
    const chips = [['activas', 'Activas', n(activa)], ['inactivas', 'Inactivas', n((u) => !activa(u))], ['todas', 'Todas', E.unidades.length]];
    caja.innerHTML = `<div class="adm-barra">
        <div class="flex items-center gap-2 flex-wrap">${chips.map(([id, t, c]) => `<button type="button" class="un-chip${E.filtro === id ? ' on' : ''}" data-filtro="${id}" aria-pressed="${E.filtro === id}">${t} <i>${c}</i></button>`).join('')}</div>
        <input type="search" class="adm-in adm-buscar" id="unBuscar" placeholder="Buscar por nombre, CLUES o municipio…" aria-label="Buscar unidad" autocomplete="off" value="${esc(E.buscar)}">
      </div><ul class="un-lista" id="unLista"></ul>`;
    pintarLista();
  }

  async function rpc(nombre, args) {
    const { data, error } = await window.supabase.rpc(nombre, args);
    if (error) throw error;
    return data;
  }

  async function accion(que, u) {
    if (que === 'baja' || que === 'clues') {
      E.abierta = E.abierta?.clues === u.clues && E.abierta.que === que ? null : { clues: u.clues, que };
      E.revision = null;
      return pintarLista();
    }
    if (que === 'reactivar') {
      if (!(await window.showConfirmDialog('Reactivar unidad', `${u.unidad} (${u.clues}) volverá a aparecer para capturar y pedir.`))) return;
      await rpc('unidad_reactivar', { p_clues: u.clues });
      aviso(`${u.unidad} reactivada.`, true);
    }
    if (que === 'confirmar-baja') {
      const mes = document.getElementById('unMes').value;
      if (!mes) return aviso('Elige el mes de baja.', false);
      if (!(await window.showConfirmDialog('Dar de baja', `${u.unidad} (${u.clues}) deja de operar desde ${mmmAa(mes + '-01')}.`))) return;
      await rpc('unidad_dar_baja', { p_clues: u.clues, p_desde: `${mes}-01` });
      aviso(`${u.unidad} dada de baja desde ${mmmAa(mes + '-01')}.`, true);
    }
    if (que === 'revisar-clues') {
      const nuevo = document.getElementById('unClues').value.trim().toUpperCase();
      const r = await rpc('unidad_cambiar_clues', { p_viejo: u.clues, p_nuevo: nuevo, p_simular: true });
      E.revision = { nuevo, tablas: r.tablas };
      return pintarLista();
    }
    if (que === 'confirmar-clues') {
      const nuevo = E.revision.nuevo;
      if (document.getElementById('unClues').value.trim().toUpperCase() !== nuevo) return aviso('Cambiaste el CLUES: vuelve a revisar.', false);
      if (!(await window.showConfirmDialog('Cambiar CLUES', `Todo el historial de ${u.unidad} pasa de ${u.clues} a ${nuevo}. No se puede deshacer con un botón.`))) return;
      await rpc('unidad_cambiar_clues', { p_viejo: u.clues, p_nuevo: nuevo, p_simular: false });
      aviso(`${u.unidad} ahora es ${nuevo}.`, true);
    }
    E.abierta = null;
    E.revision = null;
    await cargar();
  }

  const intentar = async (fn) => {
    try { await fn(); } catch (e) { console.error('[unidades_admin]', e); aviso(e.message || 'No se pudo completar.', false); }
  };

  document.addEventListener('click', (ev) => {
    const caja = raiz();
    if (!caja || !caja.contains(ev.target)) return;
    const boton = ev.target.closest('button');
    if (!boton) return;
    if (boton.dataset.filtro) { E.filtro = boton.dataset.filtro; return pintarMarco(); }
    const clues = boton.closest('[data-clues]')?.dataset.clues;
    const u = E.unidades.find((x) => x.clues === clues);
    if (u && boton.dataset.accion) intentar(() => accion(boton.dataset.accion, u));
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'unBuscar') { E.buscar = ev.target.value; pintarLista(); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!t.classList?.contains('un-ruta') || !raiz()?.contains(t)) return;
    const u = E.unidades.find((x) => x.clues === t.closest('[data-clues]').dataset.clues);
    intentar(async () => {
      try {
        await rpc('unidad_asignar_ruta', { p_clues: u.clues, p_ruta: t.value || null });
      } catch (e) {
        t.value = u.ruta_requi || '';
        throw e;
      }
      u.ruta_requi = t.value || null;
      aviso(`Ruta de ${u.unidad} guardada.`, true);
    });
  });

  window.unidadesAdminAbrir = cargar;
})();
