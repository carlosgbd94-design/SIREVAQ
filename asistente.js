/* Asistente de ayuda de SIREVAQ (muestra, perfil UNIDAD).
 *
 * No tiene botón propio: vive en el botón de Feedback que ya existe (#btnFeedbackFAB en escritorio y BIOVAC,
 * #btnFeedbackMobile en el móvil). Al tocarlo se abre «Ayuda y soporte»: primero se pregunta; si no resuelve,
 * un botón lleva al formulario de Feedback de siempre. Para quien no lo tiene encendido, el botón sigue igual.
 *
 * No usa ningún modelo de IA ni servicio de pago: busca la respuesta en la ayuda que la app ya tiene
 * (ayuda.js y guias_contenido.js) y en las respuestas que un revisor aprobó (tabla asistente_respuestas).
 * «Aprende» así: cada pregunta se guarda con 👍/👎; las que no se encontraron o dieron 👎 las ve un revisor,
 * escribe la respuesta correcta y desde ese momento sale primero. Sin datos de pacientes.
 *
 * Encendido: ?asistente=1 lo enciende en este navegador (se recuerda) y ?asistente=0 lo apaga.
 * Lo ven las cuentas UNIDAD y ADMIN (los demás siguen con el Feedback de antes); ADMIN y JURISDICCIONAL además tienen la pestaña «Por revisar».
 * La base de datos: supabase/asistente_ayuda.sql (si las tablas no existen, el asistente sigue contestando, sin guardar).
 */
(function (root) {
  'use strict';

  // ───────────────────────────── Búsqueda (sin DOM, se prueba en Node) ─────────────────────────────
  const VACIAS = new Set(('de la el en y a los las un una unos unas que es por con para se su sus al lo del como mi mis me te tu tus si no mas pero o u ya ' +
    'esta este esto ese eso esa hay son ser puedo puede pueden hacer hago hacerlo quiero necesito donde cual cuales qué ' +
    'sobre sin muy tambien entre desde le les nos mio mia yo ver tengo tiene tienen').split(/\s+/));
  // Cómo habla la gente → cómo dice la ayuda. Se aplica a la pregunta y al texto, así que ambos lados coinciden.
  const GRUPOS = [
    ['enviar', 'mandar', 'mando', 'mande', 'subir', 'envio', 'enviado', 'enviada', 'enviare', 'mando'],
    ['editar', 'corregir', 'modificar', 'cambiar', 'arreglar', 'rectificar', 'equivoque', 'equivocado', 'equivoco', 'error', 'errores', 'mal'],
    ['eliminar', 'borrar', 'quitar', 'cancelar'],
    ['cerrar', 'cierro', 'cierra', 'cierre', 'cerrado', 'cerrada', 'termina', 'terminar', 'termino', 'acaba', 'acabo', 'acabar'],
    ['biologico', 'vacuna', 'vacunas', 'biologicos', 'inmunobiologico', 'producto'],
    ['dictamen', 'arf', 'canje', 'caduco', 'caducado', 'descompuesto', 'echo', 'perdio', 'merma'],
    ['internet', 'conexion', 'wifi', 'luz', 'apagon', 'cayo', 'cae', 'caida', 'offline', 'red'],
    ['sis', 'sinba', 'sis06p', 'sis-06-p'],
    ['paloteo', 'paloteos', 'sis06p'],
    ['coincide', 'coinciden', 'cuadra', 'cuadran', 'igual', 'iguales', 'diferente', 'diferentes', 'diferencia', 'diferencias', 'concilia', 'conciliar', 'conciliacion'],
    ['fecha', 'dia', 'dias', 'hasta', 'cuando', 'plazo', 'ventana', 'calendario', 'abre', 'abrir', 'abierto'],
    ['bloqueado', 'bloquea', 'bloquear', 'candado', 'gris', 'apagado', 'deshabilitado', 'inactivo', 'prende', 'prendido', 'enciende', 'encendido'],
    ['semana', 'semanal', 'semanas'],
    ['pediatrica', 'pediatrico', 'ninos', 'nino', 'infantil', 'pequenos'],
    ['dosis', 'dosificacion', 'aplicadas', 'aplicada', 'apliques', 'aplique', 'aplicar', 'aplico', 'vacune', 'vacunar', 'vacunamos', 'vacunado'],
    ['existencia', 'existencias', 'inventario', 'stock', 'quedan', 'tengo', 'tienen'],
    ['pedido', 'pedir', 'pido', 'solicitar', 'solicito', 'solicitud', 'solicitas', 'requisicion'],
    ['responsable', 'nombre', 'capturista'],
    ['jeringa', 'jeringas', 'aguja', 'agujas', 'insumo', 'insumos', 'consumibles', 'consumible'],
    ['desinfectante', 'pinol', 'limpiador', 'multilimpiador', 'limpieza'],
    ['guardar', 'guardo', 'guardado', 'guarda', 'salvar'],
    ['descargar', 'descargo', 'bajar', 'exportar', 'excel', 'archivo', 'imprimir', 'pdf'],
    ['historial', 'anterior', 'anteriores', 'pasado', 'previos', 'antiguos']
  ];
  const SINONIMOS = {};
  GRUPOS.forEach((g) => g.forEach((w) => { if (!(w in SINONIMOS)) SINONIMOS[w] = g[0]; }));

  function normalizar(texto) {
    return String(texto == null ? '' : texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  // Raíz sencilla: palabras de 5+ letras se cortan a 4 (enviar/envío/enviado → envi), suficiente para la ayuda de la app.
  function raiz(p) {
    const s = SINONIMOS[p] || SINONIMOS[p.replace(/(es|s)$/, '')] || p;
    return s.length >= 6 ? s.slice(0, 5) : s;
  }
  function palabrasDe(texto) { return normalizar(texto).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4); }
  // ¿a lo más k letras de diferencia (cambiada, sobrante, faltante o intercambiada)?
  function cerca(a, b, k) {
    if (Math.abs(a.length - b.length) > k) return false;
    const m = a.length, n = b.length;
    let previa = Array.from({ length: n + 1 }, (_, j) => j), antes = null;
    for (let i = 1; i <= m; i++) {
      const fila = [i];
      for (let j = 1; j <= n; j++) {
        let v = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (antes && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1);
        fila.push(v);
      }
      antes = previa; previa = fila;
    }
    return previa[n] <= k;
  }
  // Corrige faltas de ortografía contra las palabras que la ayuda sí conoce («enbio» → «envio», «konfirmar» → «confirmar»).
  function corregir(w, vocab) {
    if (!vocab || vocab.has(w) || w.length < 5 || VACIAS.has(w) || SINONIMOS[w]) return w;
    const k = w.length >= 8 ? 2 : 1;
    let mejor = null;
    vocab.forEach((v) => { if (!mejor && cerca(w, v, k)) mejor = v; });
    return mejor || w;
  }
  function tokens(texto, vocab) {
    const ws = normalizar(texto).split(/[^a-z0-9ñ]+/).filter((t) => t && !VACIAS.has(t) && (t.length > 1 || /\d/.test(t)));
    const arreglar = vocab && ws.length <= 8;          // en mensajes largos la gente escribe bien y se corregiría de más
    return ws.map((w) => raiz(arreglar ? corregir(w, vocab) : w));
  }

  // Trozos de ayuda: un renglón de la ayuda (item, paso o nota) con su título y de qué ayuda viene.
  // Guías pensadas para la unidad. Las del municipio, la jurisdicción y Requisiciones no se le ofrecen a una unidad
  // (salvo que su pregunta las nombre).
  const CLAVES_UNIDAD = new Set(['cap_sr', 'cap_cons', 'cap_bio', 'cap_pinol', 'influenza_captura', 'sinba', 'sis06p', 'movimiento', 'ceh', 'influenza', 'guia_sis']);
  const PIDE_OTRO_NIVEL = /municip|jurisd|requisic|csv|concentrad|seguimiento|hospital|surtid/;

  function construirCorpus(ayuda, guias) {
    const claves = new Set([...Object.keys(ayuda || {}), ...Object.keys(guias || {})]);
    const trozos = [];
    claves.forEach((clave) => {
      if (clave === 'novedades') return;      // «¿Qué hay de nuevo?» es un aviso, no una respuesta de ayuda
      const def = (guias && guias[clave]) || (ayuda && ayuda[clave]);
      if (!def || typeof def !== 'object') return;
      const titulo = def.titulo || clave;
      const bloques = [];
      if (Array.isArray(def.pasos)) def.pasos.forEach((p, i) => (p.bloques || []).forEach((b) => bloques.push({ b, paso: i, pasoTitulo: p.titulo })));
      else (def.bloques || []).forEach((b) => bloques.push({ b, paso: 0, pasoTitulo: '' }));
      bloques.forEach(({ b, paso, pasoTitulo }) => {
        if (!b || !b.texto) return;
        if (b.tipo !== 'item' && b.tipo !== 'paso' && b.tipo !== 'nota') return;
        const nombre = b.nombre || '';
        trozos.push({
          tipo: 'ayuda', clave, paso, nombre, deUnidad: CLAVES_UNIDAD.has(clave), texto: String(b.texto),
          nombreNorm: normalizar(nombre).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim(),
          fuente: [titulo, pasoTitulo && pasoTitulo !== titulo ? pasoTitulo : '', nombre].filter(Boolean).join(' › '),
          // El nombre y el título pesan más que el cuerpo: quien pregunta suele nombrar la cosa.
          pesados: tokens(nombre + ' ' + (pasoTitulo || '') + ' ' + titulo),
          cuerpo: tokens(nombre + ' ' + b.texto),
          palabras: palabrasDe(titulo + ' ' + pasoTitulo + ' ' + nombre + ' ' + b.texto)
        });
      });
    });
    return trozos;
  }

  // «Alias»: cómo pregunta la gente de verdad. Cada entrada { d: parte de la fuente, q: [preguntas] } suma esas
  // palabras al renglón de ayuda que corresponde (con el peso del título) y recuerda la frase completa.
  function aplicarAlias(trozos, lista) {
    (lista || []).forEach((a) => {
      const d = normalizar(a.d);
      if (!d) return;
      trozos.forEach((t) => {
        if (t.tipo !== 'ayuda' || !normalizar(t.fuente).includes(d)) return;
        (a.q || []).forEach((q) => {
          t.pesados = t.pesados.concat(tokens(q));
          t.palabras = (t.palabras || []).concat(palabrasDe(q));
          (t.frases = t.frases || []).push(normalizar(q).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim());
        });
      });
    });
    return trozos;
  }

  function indexar(trozos) {
    const df = new Map();
    let largo = 0;
    trozos.forEach((t) => {
      t.tf = new Map();
      t.pesados.forEach((p) => t.tf.set(p, (t.tf.get(p) || 0) + 3));
      t.cuerpo.forEach((p) => t.tf.set(p, (t.tf.get(p) || 0) + 1));
      t.len = t.pesados.length * 3 + t.cuerpo.length;
      largo += t.len;
      t.tf.forEach((_v, p) => df.set(p, (df.get(p) || 0) + 1));
    });
    const vocab = new Set();
    trozos.forEach((t) => (t.palabras || []).forEach((w) => vocab.add(w)));
    return { trozos, df, n: trozos.length, prom: trozos.length ? largo / trozos.length : 1, vocab };
  }

  // BM25. La confianza compara contra lo máximo que podría sacar la pregunta: así se puede decir «no lo sé».
  function buscar(indice, pregunta, opciones) {
    const op = opciones || {};
    const q = [...new Set(tokens(pregunta, indice.vocab))];
    const frase = ' ' + normalizar(pregunta).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    if (!q.length || !indice.n) return [];
    const k1 = 1.4, b = 0.75;
    const idf = (p) => Math.log(1 + (indice.n - (indice.df.get(p) || 0) + 0.5) / ((indice.df.get(p) || 0) + 0.5));
    // Lo máximo que podría sacar: solo cuentan las 6 palabras más informativas que la ayuda conoce (un mensaje largo
    // no se castiga por sus saludos), más un poco por las desconocidas (señal de que habla de otra cosa).
    const conocidas = q.filter((p) => indice.df.get(p)).map((p) => idf(p) * (k1 + 1)).sort((a, b) => b - a);
    const desconocidas = q.filter((p) => !indice.df.get(p)).length;
    const maximo = (conocidas.slice(0, 6).reduce((a, b) => a + b, 0) + Math.min(desconocidas, 3) * 0.5 * (conocidas[0] || 1)) || 1;
    const res = [];
    const pideOtro = PIDE_OTRO_NIVEL.test(normalizar(pregunta));
    indice.trozos.forEach((t) => {
      if (op.rol === 'UNIDAD' && t.tipo === 'ayuda' && !t.deUnidad && !pideOtro) return;
      let s = 0, aciertos = 0;
      q.forEach((p) => {
        const f = t.tf.get(p);
        if (!f) return;
        aciertos++;
        s += idf(p) * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (t.len / indice.prom))));
      });
      if (!aciertos) return;
      let confianza = s / maximo;
      const raras = q.filter((p) => t.tf.has(p) && (indice.df.get(p) || 0) <= indice.n * 0.06).length;
      if (t.nombreNorm && t.nombreNorm.length >= 6 && frase.includes(' ' + t.nombreNorm + ' ')) confianza = Math.max(confianza * 3, UMBRAL + 0.3);   // la pregunta nombra el renglón tal cual
      if (t.frases && t.frases.some((f) => f.length >= 10 && frase.trim() === f)) confianza = Math.max(confianza * 3, UMBRAL + 0.5);   // la misma pregunta que ya se enseñó
      if (t.tipo === 'aprobada') confianza *= 1.6;               // lo que un revisor aprobó va primero
      if (t.pantalla && op.pantalla && t.pantalla === op.pantalla) confianza *= 1.15;
      if (confianza < 0.5 && !raras) return;                  // palabras muy comunes solas no bastan para contestar
      res.push({ trozo: t, confianza, aciertos });
    });
    res.sort((x, y) => y.confianza - x.confianza);
    return res.slice(0, op.max || 3);
  }
  const UMBRAL = 0.22;

  const Nucleo = { normalizar, tokens, construirCorpus, aplicarAlias, indexar, buscar, UMBRAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Nucleo;
  if (typeof document === 'undefined') return;

  // ───────────────────────────── Interfaz ─────────────────────────────
  const CLAVE_LS = 'sirevaq_asistente';
  const DISPARADORES = '#btnFeedbackFAB, #btnFeedbackMobile';
  const SUGERENCIAS = ['¿Cómo envío el SINBA-SIS?', '¿Cómo capturo la existencia?', '¿Qué es «Sin movimiento»?', '¿Cómo reporto Influenza?'];
  const IC_CERRAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const IC_ENVIAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const ESTILO = `
    html body .as-panel[hidden], html body .as-panel [hidden] { display: none !important; }
    html body .as-panel { position: fixed !important; right: 16px; bottom: var(--as-abajo, 84px); z-index: 10040; width: min(400px, calc(100vw - 32px)); height: max(340px, min(560px, calc(100dvh - var(--as-abajo, 84px) - 96px)));
      display: flex; flex-direction: column; border-radius: 28px; overflow: hidden; background: #fff; color: #0f172a; box-shadow: 0 24px 60px -24px rgba(15,23,42,.45); border: 1px solid rgba(15,23,42,.08); font-family: var(--sq-fuente,Inter,sans-serif); }
    html.dark body .as-panel { background: #0b0f17; color: #e2e8f0; border-color: rgba(255,255,255,.1); }
    html body .as-panel.as-abre { animation: as-sube .28s cubic-bezier(.2,.9,.25,1.1) both; }
    @keyframes as-sube { from { opacity: 0; transform: translate3d(0,14px,0) scale(.97); } to { opacity: 1; transform: none; } }
    @media (max-width: 760px) { html body .as-panel { left: 8px; right: 8px; width: auto; bottom: calc(var(--as-abajo, 84px) + env(safe-area-inset-bottom, 0px)); } }
    html body .as-panel button:focus-visible, html body .as-panel input:focus-visible, html body .as-panel textarea:focus-visible { outline: 3px solid #38bdf8 !important; outline-offset: 2px; }
    .as-cab { display: flex; align-items: center; gap: 10px; padding: 14px 14px 10px 18px; }
    .as-cab h2 { margin: 0; flex: 1; font: 700 16px/1.2 var(--sq-fuente-titulo,Poppins,sans-serif); }
    .as-cab small { display: block; font: 400 12px/1.3 var(--sq-fuente,Inter,sans-serif); opacity: .65; }
    html body .as-panel .as-icono { width: 36px !important; height: 36px !important; min-width: 0 !important; min-height: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 9999px !important; background: transparent !important; color: inherit !important; display: grid !important; place-items: center; cursor: pointer; box-shadow: none !important; }
    html body .as-panel .as-icono:hover { background: rgba(100,116,139,.16) !important; }
    .as-tabs { display: flex; gap: 6px; padding: 0 14px 8px; }
    html body .as-panel .as-tab { height: 32px !important; min-height: 0 !important; width: auto !important; padding: 0 14px !important; border: 0 !important; border-radius: 9999px !important; display: inline-flex; align-items: center; justify-content: center; line-height: 1; font: 600 13px var(--sq-fuente,Inter,sans-serif) !important; background: rgba(100,116,139,.14) !important; color: inherit !important; cursor: pointer; }
    html body .as-panel .as-tab[aria-selected="true"] { background: #0f172a !important; color: #fff !important; }
    html.dark body .as-panel .as-tab[aria-selected="true"] { background: #e2e8f0 !important; color: #0f172a !important; }
    .as-msgs { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 4px 14px 10px; display: flex; flex-direction: column; gap: 10px; }
    .as-msg { max-width: 92%; padding: 10px 14px; border-radius: 20px; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; }
    .as-msg.as-yo { align-self: flex-end; background: #0f172a; color: #fff; }
    html.dark .as-msg.as-yo { background: #e2e8f0; color: #0f172a; }
    .as-msg.as-bot { align-self: flex-start; background: rgba(100,116,139,.14); }
    .as-msg strong { display: block; margin-bottom: 2px; }
    .as-fuente { margin-top: 6px; font-size: 12px; opacity: .65; }
    .as-fila { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    html body .as-panel .as-pill { height: 32px !important; min-height: 0 !important; width: auto !important; padding: 0 12px !important; border: 1px solid rgba(100,116,139,.35) !important; border-radius: 9999px !important; display: inline-flex; align-items: center; justify-content: center; line-height: 1; font: 500 13px var(--sq-fuente,Inter,sans-serif) !important; background: transparent !important; color: inherit !important; cursor: pointer; text-align: center; }
    html body .as-panel .as-pill:hover { background: rgba(100,116,139,.16) !important; }
    html body .as-panel .as-pill[disabled] { opacity: .5; cursor: default; }
    .as-form { display: flex; gap: 8px; padding: 6px 14px 4px; }
    html body .as-panel .as-form input { flex: 1 1 auto; min-width: 0; height: 44px !important; padding: 0 16px !important; border-radius: 9999px !important; border: 1px solid rgba(100,116,139,.4) !important; background: transparent !important; color: inherit !important; font: 400 15px var(--sq-fuente,Inter,sans-serif) !important; box-shadow: none !important; }
    html body .as-panel .as-form .as-icono { background: #0f172a !important; color: #fff !important; width: 44px !important; height: 44px !important; }
    html.dark body .as-panel .as-form .as-icono { background: #e2e8f0 !important; color: #0f172a !important; }
    .as-pie { display: flex; justify-content: center; padding: 4px 14px calc(12px + env(safe-area-inset-bottom, 0px)); }
    .as-rev { padding: 4px 14px 14px; overflow-y: auto; flex: 1 1 auto; display: flex; flex-direction: column; gap: 10px; }
    .as-rev .as-item { padding: 12px 14px; border-radius: 20px; background: rgba(100,116,139,.12); font-size: 14px; }
    .as-rev textarea { width: 100%; box-sizing: border-box; min-height: 64px; margin-top: 8px; padding: 10px 14px; border-radius: 18px; border: 1px solid rgba(100,116,139,.4); background: transparent; color: inherit; font: 14px var(--sq-fuente,Inter,sans-serif); resize: vertical; }
    .as-vacio { opacity: .65; font-size: 14px; padding: 8px 4px; }
    @media (prefers-reduced-motion: reduce) { html body .as-panel.as-abre { animation: none; } }
  `;

  let indice = null, aprobadas = [], aprendidas = [], montado = null, origen = null, dejarPasar = false;

  function perfilActual() {
    /* global USER, estado */
    try { if (typeof USER !== 'undefined' && USER) return USER; } catch (e) { /* sin sesión */ }
    try { if (typeof estado !== 'undefined' && estado.perfil) return estado.perfil; } catch (e) { /* sin sesión */ }
    return root.SIREVAQ_PERFIL || root.USER || {};
  }
  function encendido() {
    try {
      const q = new URLSearchParams(location.search).get('asistente');
      if (q === '1') localStorage.setItem(CLAVE_LS, '1');
      else if (q === '0') localStorage.removeItem(CLAVE_LS);
      return localStorage.getItem(CLAVE_LS) === '1';
    } catch (e) { return false; }
  }
  const rolDe = () => String(perfilActual().rol || '').toUpperCase();
  const puedeVer = () => encendido() && ['UNIDAD', 'ADMIN'].includes(rolDe());
  const esRevisor = () => ['ADMIN', 'JURISDICCIONAL'].includes(rolDe());
  // En index.html window.supabase ya es el cliente; en mobile.html y biovac.html es la librería y la página lo presta.
  const db = () => {
    if (root.supabase && typeof root.supabase.from === 'function') return root.supabase;
    return (typeof root.asistenteDb === 'function' && root.asistenteDb()) || null;
  };
  const pantalla = () => (location.pathname.split('/').pop() || 'index.html') + (location.hash || '');

  function armarIndice() {
    const A = root.Ayuda && root.Ayuda.contenido;
    const G = root.GuiasContenido;
    const trozos = aplicarAlias(construirCorpus(A, G), (root.AsistenteAlias || []).concat(aprendidas));
    aprobadas.forEach((r) => trozos.push({
      tipo: 'aprobada', clave: '', paso: 0, nombre: '', texto: r.respuesta, fuente: 'Respuesta aprobada', pantalla: r.pantalla || '',
      pesados: tokens(r.pregunta), cuerpo: tokens(r.pregunta)
    }));
    indice = indexar(trozos);
  }

  async function cargarAprobadas() {
    const c = db();
    if (!c) return;
    try {
      const { data, error } = await c.from('asistente_respuestas').select('pregunta,respuesta,pantalla').eq('activo', true).limit(500);
      if (!error && Array.isArray(data)) { aprobadas = data; armarIndice(); }
    } catch (e) { /* sin tablas: sigue con la ayuda */ }
  }

  // Lo que otras personas ya marcaron «Me sirvió» (dos cuentas distintas, ver supabase/asistente_aprendizaje.sql):
  // enseña formas de preguntar nuevas SIN crear respuestas nuevas; la respuesta sigue siendo el texto de la guía.
  async function cargarAprendidas() {
    const c = db();
    if (!c || typeof c.rpc !== 'function') return;
    try {
      const { data, error } = await c.rpc('asistente_aprendido');
      if (!error && Array.isArray(data)) {
        aprendidas = data.filter((r) => r && r.pregunta && r.fuente).map((r) => ({ d: String(r.fuente), q: [String(r.pregunta)] }));
        armarIndice();
      }
    } catch (e) { /* sin la función: sigue con lo enseñado a mano */ }
  }

  async function guardarPregunta(pregunta, resultado) {
    const c = db();
    if (!c) return null;
    const p = perfilActual();
    try {
      const { data, error } = await c.from('asistente_preguntas').insert({
        rol: rolDe(), clues: p.clues || null, pantalla: pantalla(), pregunta: String(pregunta).slice(0, 300),
        fuente: resultado ? resultado.trozo.fuente : null, encontro: !!resultado
      }).select('id').single();
      return error || !data ? null : data.id;
    } catch (e) { return null; }
  }
  async function valorar(id, util) {
    const c = db();
    if (!c || !id) return;
    try { await c.from('asistente_preguntas').update({ util }).eq('id', id); } catch (e) { /* sin tablas */ }
  }

  function el(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }

  // El Feedback de siempre: se vuelve a tocar el botón original dejándolo pasar.
  function abrirFeedbackOriginal() {
    const b = origen && origen.isConnected ? origen : document.querySelector(DISPARADORES);
    if (!b) return;
    cerrar(false);
    dejarPasar = true;
    try { b.click(); } finally { dejarPasar = false; }
  }

  function montar() {
    if (montado) return;
    const estilo = document.createElement('style');
    estilo.id = 'asistenteEstilo';
    estilo.textContent = ESTILO;
    document.head.appendChild(estilo);

    const panel = el('section', 'as-panel');
    panel.id = 'asistentePanel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'asistenteTitulo');

    const cab = el('div', 'as-cab');
    const tit = el('h2');
    tit.id = 'asistenteTitulo';
    tit.append('Ayuda y soporte');
    tit.appendChild(el('small', '', 'Pregunta aquí; si no basta, repórtalo'));
    const x = el('button', 'as-icono');
    x.type = 'button';
    x.setAttribute('aria-label', 'Cerrar');
    x.innerHTML = IC_CERRAR;
    cab.append(tit, x);

    const tabs = el('div', 'as-tabs');
    tabs.setAttribute('role', 'tablist');
    const tabChat = el('button', 'as-tab', 'Preguntar');
    tabChat.type = 'button'; tabChat.setAttribute('role', 'tab'); tabChat.setAttribute('aria-selected', 'true');
    const tabRev = el('button', 'as-tab', 'Por revisar');
    tabRev.type = 'button'; tabRev.setAttribute('role', 'tab'); tabRev.setAttribute('aria-selected', 'false'); tabRev.hidden = true;
    tabs.append(tabChat, tabRev);

    const msgs = el('div', 'as-msgs');
    msgs.setAttribute('role', 'log');
    msgs.setAttribute('aria-live', 'polite');
    const rev = el('div', 'as-rev');
    rev.hidden = true;

    const form = el('form', 'as-form');
    const entrada = el('input');
    entrada.type = 'text'; entrada.maxLength = 300; entrada.autocomplete = 'off';
    entrada.setAttribute('aria-label', 'Escribe tu pregunta');
    entrada.placeholder = 'Escribe tu duda…';
    const enviar = el('button', 'as-icono');
    enviar.type = 'submit';
    enviar.setAttribute('aria-label', 'Enviar pregunta');
    enviar.innerHTML = IC_ENVIAR;
    form.append(entrada, enviar);

    const pie = el('div', 'as-pie');
    const reportar = el('button', 'as-pill', 'Reportar un problema o sugerencia');
    reportar.type = 'button';
    reportar.addEventListener('click', abrirFeedbackOriginal);
    pie.appendChild(reportar);

    panel.append(cab, tabs, msgs, rev, form, pie);
    document.body.appendChild(panel);
    montado = { panel, msgs, rev, form, pie, entrada, tabChat, tabRev };

    x.addEventListener('click', () => cerrar(true));
    panel.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); cerrar(true); } });
    form.addEventListener('submit', (ev) => { ev.preventDefault(); const t = entrada.value.trim(); if (t) { entrada.value = ''; preguntar(t); } });

    const ver = (cual) => {
      const chat = cual === 'chat';
      msgs.hidden = !chat; form.hidden = !chat; pie.hidden = !chat; rev.hidden = chat;
      tabChat.setAttribute('aria-selected', String(chat)); tabRev.setAttribute('aria-selected', String(!chat));
      if (!chat) pintarRevision();
    };
    tabChat.addEventListener('click', () => ver('chat'));
    tabRev.addEventListener('click', () => ver('rev'));
    document.addEventListener('mousedown', (ev) => {
      // tocar fuera cierra, salvo el propio botón (que alterna) y la ventana de guía que se abre desde aquí
      if (panel.hidden || panel.contains(ev.target) || (origen && origen.contains(ev.target)) || ev.target.closest('#ayudaOverlay')) return;
      cerrar(false);
    });
  }

  // El panel nace pegado al botón de Feedback (esquina inferior derecha en escritorio, hoja en el móvil).
  function colocar() {
    const p = montado.panel;
    const r = origen && origen.isConnected ? origen.getBoundingClientRect() : null;
    if (innerWidth < 761) {                       // móvil: hoja pegada abajo, sin depender de dónde esté el botón
      p.style.setProperty('--as-abajo', '12px');
      p.style.removeProperty('right');
      return;
    }
    const abajoDelTodo = r && r.height && r.top > innerHeight * 0.5;   // solo se pega al botón si es el flotante de la esquina
    p.style.setProperty('--as-abajo', (abajoDelTodo ? Math.max(16, Math.round(innerHeight - r.top + 10)) : 84) + 'px');
    if (abajoDelTodo) p.style.setProperty('right', Math.max(8, Math.round(innerWidth - r.right)) + 'px');
    else p.style.removeProperty('right');
  }

  function abrir(desde) {
    montar();
    origen = desde || origen;
    // En el móvil el botón vive dentro del menú de perfil, que va por encima de todo: se cierra para que se vea el panel.
    const perfil = origen && origen.closest('#profileDropdown');
    if (perfil) { perfil.classList.add('hidden'); document.getElementById('btnProfileToggle')?.classList.remove('btn-active'); }
    colocar();
    const p = montado.panel;
    p.hidden = false;
    p.classList.remove('as-abre'); void p.offsetWidth; p.classList.add('as-abre');
    montado.tabRev.hidden = !esRevisor();
    if (origen) origen.setAttribute('aria-expanded', 'true');
    if (!indice) armarIndice();
    if (!montado.msgs.childElementCount) saludo();
    // Con pantalla táctil no se enfoca la caja: el teclado saldría solo y taparía las preguntas frecuentes.
    if (matchMedia('(pointer: coarse)').matches) { p.tabIndex = -1; p.focus({ preventScroll: true }); }
    else montado.entrada.focus();
    cargarAprobadas();
    cargarAprendidas();
  }
  function cerrar(devolverFoco) {
    if (!montado || montado.panel.hidden) return;
    montado.panel.hidden = true;
    if (origen) { origen.setAttribute('aria-expanded', 'false'); if (devolverFoco && origen.isConnected) origen.focus(); }
  }

  function burbuja(clase) { const b = el('div', 'as-msg ' + clase); montado.msgs.appendChild(b); return b; }
  function abajo() { montado.msgs.scrollTop = montado.msgs.scrollHeight; }

  function saludo() {
    const b = burbuja('as-bot');
    b.textContent = 'Hola, soy el asistente de SIREVAQ. Escribe tu duda con tus palabras o toca una pregunta frecuente.';
    const fila = el('div', 'as-fila');
    SUGERENCIAS.forEach((s) => {
      const p = el('button', 'as-pill', s);
      p.type = 'button';
      p.addEventListener('click', () => preguntar(s));
      fila.appendChild(p);
    });
    b.appendChild(fila);
  }

  async function preguntar(texto) {
    burbuja('as-yo').textContent = texto;
    if (!indice) armarIndice();
    const res = buscar(indice, texto, { max: 3, pantalla: pantalla(), rol: rolDe() });
    const mejor = res[0] && res[0].confianza >= UMBRAL ? res[0] : null;
    const b = burbuja('as-bot');
    if (!mejor) {
      b.textContent = 'No encontré una respuesta segura en la ayuda. Intenta con otras palabras (por ejemplo «enviar», «existencia», «lote») o reporta tu problema.';
      const fila = el('div', 'as-fila');
      const fb = el('button', 'as-pill', 'Reportar un problema');
      fb.type = 'button';
      fb.addEventListener('click', abrirFeedbackOriginal);
      fila.appendChild(fb);
      b.appendChild(fila);
      guardarPregunta(texto, null);
      abajo();
      return;
    }
    const t = mejor.trozo;
    if (mejor.confianza < 0.5) b.appendChild(el('div', 'as-fuente', 'No estoy seguro, pero esto puede ayudarte:'));
    if (t.nombre) b.appendChild(el('strong', '', t.nombre));
    b.appendChild(document.createTextNode(t.texto));
    b.appendChild(el('div', 'as-fuente', 'Fuente: ' + t.fuente));
    const fila = el('div', 'as-fila');
    const ayuda = root.Ayuda;
    if (t.clave && ayuda && typeof ayuda.abrir === 'function') {
      const ir = el('button', 'as-pill', 'Ver la guía');
      ir.type = 'button';
      ir.addEventListener('click', () => ayuda.abrir(t.clave, t.paso));
      fila.appendChild(ir);
    }
    const idPromesa = guardarPregunta(texto, mejor);
    const si = el('button', 'as-pill', 'Me sirvió');
    const no = el('button', 'as-pill', 'No es esto');
    [si, no].forEach((bt) => { bt.type = 'button'; });
    const marcar = async (util) => {
      si.disabled = no.disabled = true;
      (util ? si : no).setAttribute('aria-pressed', 'true');
      valorar(await idPromesa, util);
      if (!util) b.appendChild(el('div', 'as-fuente', 'Gracias, lo revisaremos para mejorar la respuesta.'));
    };
    si.addEventListener('click', () => marcar(true));
    no.addEventListener('click', () => marcar(false));
    fila.append(si, no);
    b.appendChild(fila);
    const otras = res.slice(1).filter((r) => r.confianza >= UMBRAL && r.trozo.fuente !== t.fuente);
    if (otras.length) {
      const f2 = el('div', 'as-fila');
      otras.forEach((r) => {
        const p = el('button', 'as-pill', r.trozo.nombre || r.trozo.fuente.split(' › ').pop());
        p.type = 'button';
        p.addEventListener('click', () => preguntar(r.trozo.nombre || texto));
        f2.appendChild(p);
      });
      b.appendChild(el('div', 'as-fuente', 'También podría ser:'));
      b.appendChild(f2);
    }
    abajo();
  }

  // ───────────────────────────── Revisión (ADMIN / JURISDICCIONAL) ─────────────────────────────
  async function pintarRevision() {
    const r = montado.rev;
    r.textContent = '';
    const c = db();
    if (!c) { r.appendChild(el('p', 'as-vacio', 'Sin conexión con la base de datos.')); return; }
    r.appendChild(el('p', 'as-vacio', 'Cargando…'));
    let data = [];
    try {
      const res = await c.from('asistente_preguntas').select('id,pregunta,fuente,encontro,util,pantalla,created_at')
        .or('encontro.eq.false,util.eq.false').order('created_at', { ascending: false }).limit(30);
      data = res.data || [];
    } catch (e) { /* sin tablas */ }
    r.textContent = '';
    if (!data.length) { r.appendChild(el('p', 'as-vacio', 'No hay preguntas por revisar.')); return; }
    data.forEach((q) => {
      const it = el('div', 'as-item');
      it.appendChild(el('strong', '', q.pregunta));
      it.appendChild(el('div', 'as-fuente', (q.encontro ? 'Marcada como no útil · ' + (q.fuente || '') : 'Sin respuesta') + ' · ' + (q.pantalla || '')));
      const ta = el('textarea');
      ta.maxLength = 2000;
      ta.setAttribute('aria-label', 'Respuesta correcta para: ' + q.pregunta);
      ta.placeholder = 'Escribe la respuesta correcta…';
      const fila = el('div', 'as-fila');
      const ok = el('button', 'as-pill', 'Aprobar respuesta');
      ok.type = 'button';
      ok.addEventListener('click', async () => {
        const txt = ta.value.trim();
        if (!txt) { ta.focus(); return; }
        ok.disabled = true;
        const { error } = await c.from('asistente_respuestas').insert({ pregunta: q.pregunta, respuesta: txt, pantalla: q.pantalla || null });
        if (error) { ok.disabled = false; ok.textContent = 'No se pudo guardar'; return; }
        aprobadas.push({ pregunta: q.pregunta, respuesta: txt, pantalla: q.pantalla || '' });
        armarIndice();
        await c.from('asistente_preguntas').update({ util: true }).eq('id', q.id);
        it.remove();
      });
      fila.appendChild(ok);
      it.append(ta, fila);
      r.appendChild(it);
    });
  }

  // ───────────────────────────── Arranque ─────────────────────────────
  // Se intercepta el botón de Feedback ya existente (antes que su propio manejador) solo si el asistente está encendido.
  document.addEventListener('click', (ev) => {
    if (dejarPasar) return;
    const b = ev.target && ev.target.closest && ev.target.closest(DISPARADORES);
    if (!b || !puedeVer()) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (montado && !montado.panel.hidden && origen === b) cerrar(true); else abrir(b);
  }, true);

  // El botón avisa de lo que hace ahora.
  function etiquetar() {
    if (!puedeVer()) return;
    document.querySelectorAll(DISPARADORES).forEach((b) => {
      b.title = 'Ayuda y soporte';
      b.setAttribute('aria-label', 'Ayuda y soporte');
      b.setAttribute('aria-haspopup', 'dialog');
      const txt = b.querySelector('span:not(.material-symbols-rounded)');
      if (b.id === 'btnFeedbackMobile' && txt) txt.textContent = 'Ayuda y soporte';
    });
  }
  function iniciar() { [400, 1500, 4000, 9000].forEach((ms) => setTimeout(etiquetar, ms)); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  root.Asistente = Object.assign({}, Nucleo, { pantalla, armarIndice, preguntar, _estado: () => ({ montado: !!montado, aprobadas: aprobadas.length, aprendidas: aprendidas.length }) });
})(typeof window !== 'undefined' ? window : globalThis);
