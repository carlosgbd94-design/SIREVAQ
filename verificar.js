// El código viaja en el fragmento (#), que el navegador no manda en la URL ni queda en bitácoras del servidor.
(() => {
  const app = document.getElementById('app');
  const ICONO = {
    valido: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    sustituido: '<path d="M12 7v6M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    invalido: '<path d="M7 7l10 10M17 7 7 17"/>'
  };
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const fecha = (iso) => new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' }).format(new Date(iso));

  const fijo = (t) => String(t).replace(/No\. /g, 'No.\u00a0');   // que «No. 1» no se parta

  function estado(tipo, titulo, texto, folio) {
    const s = el('section', null, `tarjeta centro ${tipo}`);
    const a = el('div', null, 'anillo'); a.setAttribute('aria-hidden', 'true'); a.innerHTML = `<svg viewBox="0 0 24 24">${ICONO[tipo]}</svg>`;
    s.append(a, el('h1', titulo), el('p', texto));
    if (folio) s.append(el('span', `FOLIO ${folio}`, 'folio'));
    return s;
  }
  function datos(titulo, filas) {
    const s = el('section', null, 'tarjeta'), dl = el('dl');
    filas.forEach(([k, v, ancho]) => { const d = el('div', null, ancho ? 'todo' : ''); d.append(el('dt', k), el('dd', String(v))); dl.append(d); });
    s.append(el('h2', titulo), dl); return s;
  }
  function firmas(cadena) {
    const s = el('section', null, 'tarjeta'), ol = el('ol');
    cadena.forEach((p) => { const li = el('li'), d = el('div'); d.append(el('b', p.paso), el('span', p.nombre), el('span', fijo(p.cargo))); if (p.cuando) d.append(el('span', fecha(p.cuando), 'cuando')); const marca = el('i'); marca.setAttribute('aria-hidden', 'true'); marca.innerHTML = `<svg viewBox="0 0 24 24">${ICONO.valido}</svg>`; li.append(marca, d); ol.append(li); });
    s.append(el('h2', 'Firmas del documento'), ol); return s;
  }

  async function verifica() {
    const codigo = location.hash.slice(1);
    let r;
    try {
      // la llave publicable es pública; la función solo responde a quien trae el código de 43 caracteres del QR
      const resp = await fetch('https://utclfqjietlxzlorxhrs.supabase.co/rest/v1/rpc/plan_sello_verificar', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH' }, body: JSON.stringify({ p_codigo: codigo }), cache: 'no-store' });
      if (!resp.ok) throw new Error('El servicio no respondió.');
      r = await resp.json();
    } catch (e) {
      app.replaceChildren(estado('sustituido', 'No se pudo verificar', `${e.message || 'Revisa tu conexión.'} Esto no dice si el documento es falso o auténtico.`));
      return;
    }
    if (r.estado === 'invalido') {
      app.replaceChildren(estado('invalido', 'Documento no válido', 'Este código no corresponde a ningún documento firmado, o fue alterado. No lo aceptes como oficial.'));
      return;
    }
    const d = r.documento, ok = r.estado === 'valido';
    app.replaceChildren(
      ok ? estado('valido', 'Documento válido', 'Fue firmado digitalmente en SIREVAQ y este es su sello vigente.', r.folio)
        : estado('sustituido', r.folioVigente ? 'Sello sustituido' : 'Sello anulado', r.folioVigente ? `Este sello dejó de tener validez el ${fecha(r.anuladoEl)}. El vigente es el folio ${r.folioVigente}: pide la versión actual.` : `Este sello se anuló el ${fecha(r.anuladoEl)}: el plan fue devuelto para corrección.`, r.folio),
      datos('Compara con el documento impreso', [['Documento', `${d.tipo} ${d.anio}`, true], ['Unidad', d.unidad, true], ['CLUES', d.clues], ['Municipio', d.municipio], ['Actividades del cronograma', d.actividades], ['Personal de vacunación', d.personal], ['Objetivo', d.objetivo, true]].filter((f) => f[1] != null && f[1] !== '')),
      firmas(r.cadena),
      el('p', 'Si algún dato de arriba no coincide con el papel, el documento fue alterado aunque el código QR sea auténtico.', 'aviso')
    );
  }
  addEventListener('hashchange', verifica);
  verifica();
})();
