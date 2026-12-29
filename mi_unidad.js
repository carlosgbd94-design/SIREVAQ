// Página «Mi unidad»: diagnóstico, plan de trabajo y, en temporada, red de frío. Usa la sesión de SIREVAQ.
(function () {
  'use strict';
  const ROLES = ['ADMIN', 'JURISDICCIONAL', 'VISUALIZADOR_JURISDICCIONAL', 'MUNICIPAL', 'UNIDAD', 'CARAVANAS'];
  const HOSPITALES = ['QTSSA001740', 'QTSSA002901'];
  const aviso = document.getElementById('aviso');
  const q = new URLSearchParams(location.search);
  const volver = q.get('de') === 'movil' ? 'mobile.html' : 'index.html';

  function fin(msg) {
    aviso.hidden = false;
    aviso.textContent = '';
    const p = document.createElement('div'); p.textContent = msg;
    const a = document.createElement('a'); a.href = volver; a.textContent = 'Volver a SIREVAQ'; a.className = 'sq-volver';
    aviso.append(p, a);
  }
  function toast(msg, kind) {
    const t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483600;padding:11px 20px;border-radius:999px;font:600 14px var(--sq-fuente,Inter,sans-serif);color:#fff;max-width:calc(100% - 32px);background:' + (kind === 'bad' ? '#b42318' : '#0f172a');
    document.body.append(t);
    setTimeout(() => t.remove(), kind === 'bad' ? 5000 : 2800);
  }

  async function arrancar() {
    let db, perfil, session;
    try {
      db = window.supabase.createClient('https://utclfqjietlxzlorxhrs.supabase.co', 'sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH');
      session = (await db.auth.getSession()).data.session;
      if (!session) { location.replace(volver); return; }
      const r = await db.from('perfiles').select('*').eq('id', session.user.id).maybeSingle();
      if (r.error) throw r.error;
      perfil = r.data;
    } catch (e) { console.warn('[MiUnidad]', e); fin('No se pudo abrir. Revisa tu conexión y vuelve a intentar.'); return; }
    if (!perfil || String(perfil.activo).toUpperCase() !== 'SI') { fin('Tu sesión no tiene acceso. Vuelve a SIREVAQ e inicia sesión.'); return; }
    const user = Object.assign({}, perfil, { rol: String(perfil.rol || '').toUpperCase(), email: session.user.email });
    if (!ROLES.includes(user.rol)) { fin('Tu perfil no tiene acceso a esta sección.'); return; }
    const cfg = { getClient: () => db, getUser: () => user, toast };
    const DU = window.DiagnosticoUnidad;
    DU.init(cfg);
    const esUnidad = user.rol === 'UNIDAD';
    const conFrio = esUnidad && !HOSPITALES.includes(String(user.clues || '').trim().toUpperCase()) && DU.temporadaFrio();
    const pedida = q.get('t');
    aviso.hidden = true;
    DU.open({
      clues: q.get('u') || undefined,
      pagina: {
        volver,
        vista: pedida || (user.rol === 'MUNICIPAL' && !q.get('u') ? 'unidades' : null),
        frio: conFrio ? (el) => { window.RedFrio.init(cfg); window.RedFrio.mount(el); } : null
      }
    });
  }
  arrancar();
})();
