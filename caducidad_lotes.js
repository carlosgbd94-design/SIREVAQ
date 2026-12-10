// Caducidad de lotes en la captura de existencias (escritorio y celular). Dos lotes que caducan el mismo mes
// se veían iguales (DIC-26), aunque uno ya hubiera caducado: aquí se decide cuándo hace falta mostrar el día.
(function (global) {
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const DIAS_CERCA = 60;
  const partes = (cad) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(cad || ''));

  // Días que faltan para el último día de uso (0 = caduca hoy, negativo = ya caducó). null si no es fecha completa.
  function dias(cad, hoy = new Date()) {
    const p = partes(cad);
    if (!p) return null;
    return Math.round((Date.UTC(+p[1], p[2] - 1, +p[3]) - Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 86400000);
  }

  function fecha(cad) {
    const p = partes(cad);
    return p ? `${p[3]}-${MESES[p[2] - 1]}-${p[1].slice(2)}` : String(cad || '—');
  }

  // El día hace falta si ya caducó o caduca pronto, o si otro lote de la misma lista cae en el mismo mes otro día.
  function conDia(cad, otras, hoy) {
    const d = dias(cad, hoy);
    if (d === null) return false;
    return d <= DIAS_CERCA || (otras || []).some((o) => o && o !== cad && String(o).slice(0, 7) === cad.slice(0, 7) && partes(o));
  }

  const caducado = (cad, hoy) => { const d = dias(cad, hoy); return d !== null && d < 0; };

  // Los <option> muestran el día solo con la lista abierta: cerrada, la casilla del lote es angosta y se cortaría.
  function etiquetarOpciones(select, hoy) {
    const ops = Array.from(select.options).filter((o) => o.dataset.cad);
    const otras = ops.map((o) => o.dataset.cad);
    ops.forEach((o) => {
      const cad = o.dataset.cad;
      o.dataset.corto = o.dataset.corto || o.textContent;
      o.dataset.largo = conDia(cad, otras, hoy)
        ? `${o.dataset.corto} · ${fecha(cad)}${caducado(cad, hoy) ? ' · CADUCADO' : ''}`
        : o.dataset.corto;
    });
    if (select.dataset.cadEnlazado) return;
    select.dataset.cadEnlazado = '1';
    const poner = (clave) => () => Array.from(select.options).forEach((o) => { if (o.dataset[clave]) o.textContent = o.dataset[clave]; });
    ['pointerdown', 'focus', 'keydown'].forEach((ev) => select.addEventListener(ev, poner('largo')));
    ['change', 'blur'].forEach((ev) => select.addEventListener(ev, poner('corto')));
  }

  const api = { dias, fecha, conDia, caducado, etiquetarOpciones };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.CaducidadLotes = api;
})(typeof window !== 'undefined' ? window : globalThis);
