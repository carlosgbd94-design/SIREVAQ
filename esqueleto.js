/* Carga «respiración»: mientras llegan los datos, la pantalla conserva su forma con el texto tapado y
   late suave. Reemplaza al velo de pantalla completa en lo que se pide solo o al cambiar un filtro.
   cargaEnPanel(idDelPanel, tarea) devuelve lo mismo que la tarea.
   Anti-parpadeo: si el dato llega en menos de ESPERA no se muestra nada; si se muestra, dura al menos MINIMO. */
(function () {
  'use strict';
  const ESPERA = 180, MINIMO = 450;

  // Qué partes de cada panel se tapan (encabezados y filtros se quedan) y cuántos renglones de relleno
  // lleva una tabla que todavía no tiene datos.
  const PANELES = {
    panelCaptureSummary: {
      areas: ['#captureInsights', '#capturadasTbody', '#faltantesTbody', '#capturadasCountLabel', '#faltantesCountLabel'],
      filas: { capturadasTbody: 4, faltantesTbody: 4 }
    },
    panelHISTORY: { areas: ['#historyTbody', '#panelHISTORY .dashboardKpis'], filas: { historyTbody: 7 } }
  };
  const CAJAS = '.ci-chip, .rm-estado, .rm-chip, .rank-badge';
  const ICONOS = '.material-symbols-rounded, .ci-ico, svg, img';
  const ANCHOS = [72, 54, 84, 62, 46, 76];

  const barra = (ancho) => `<span class="esq-barra" style="width:${ancho}%"></span>`;

  // Renglones con la forma de la tabla, para cuando aún no hay nada que tapar.
  function filas(tbody, cuantas) {
    const cabeza = tbody.closest('table') && tbody.closest('table').tHead;
    const columnas = (cabeza && cabeza.rows[0] && cabeza.rows[0].cells.length) || 4;
    let html = '';
    for (let f = 0; f < cuantas; f++) {
      html += '<tr class="esq-fila">';
      for (let c = 0; c < columnas; c++) html += `<td>${barra(ANCHOS[(f + c) % ANCHOS.length])}</td>`;
      html += '</tr>';
    }
    return html;
  }

  const sinDatos = (tbody) => !tbody.querySelector('tr > td + td');

  // Envuelve cada texto para que la barra mida lo mismo que la palabra y nada brinque al llegar el dato.
  function tapar(area, deshacer) {
    const textos = [];
    const recorre = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    while (recorre.nextNode()) {
      const n = recorre.currentNode;
      if (n.nodeValue.trim() && !n.parentElement.closest(ICONOS + ', ' + CAJAS + ', option, style')) textos.push(n);
    }
    for (const n of textos) {
      const s = document.createElement('span');
      s.className = 'esq-t';
      n.parentNode.insertBefore(s, n);
      s.appendChild(n);
      deshacer.push(() => { if (s.parentNode) { while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s); s.remove(); } });
    }
    const marca = (selector, clase) => area.querySelectorAll(selector).forEach((el) => {
      el.classList.add(clase);
      deshacer.push(() => el.classList.remove(clase));
    });
    marca(CAJAS, 'esq-caja');
    marca(ICONOS, 'esq-ico');
  }

  function poner(panel, estado) {
    const conf = PANELES[panel.id];
    if (!conf) return;
    estado.desde = performance.now();
    for (const selector of conf.areas) {
      const area = document.querySelector(selector);
      if (!area) continue;
      const cuantas = conf.filas[area.id];
      if (cuantas && sinDatos(area)) {
        const antes = area.innerHTML;
        area.innerHTML = filas(area, cuantas);
        estado.deshacer.push(() => { if (area.querySelector('.esq-fila')) area.innerHTML = antes; });
      } else if (area.id === 'captureInsights' && !area.children.length) {
        area.innerHTML = '<div class="esq-fichas">' + '<span class="esq-barra"></span>'.repeat(4) + '</div>';
        estado.deshacer.push(() => { const f = area.querySelector(':scope > .esq-fichas'); if (f) f.remove(); });
      } else {
        tapar(area, estado.deshacer);
      }
      area.classList.add('esq');
      area.setAttribute('aria-busy', 'true');
      estado.areas.push(area);
    }
  }

  function quitar(estado) {
    estado.deshacer.splice(0).reverse().forEach((f) => f());
    estado.areas.splice(0).forEach((area) => {
      area.classList.remove('esq');
      area.removeAttribute('aria-busy');
      area.classList.add('esq-entra');
      setTimeout(() => area.classList.remove('esq-entra'), 300);
    });
    estado.desde = 0;
  }

  const primeraVez = (panel) => {
    const conf = PANELES[panel.id];
    return !!conf && Object.keys(conf.filas).some((id) => { const t = document.getElementById(id); return t && sinDatos(t); });
  };

  window.cargaEnPanel = async function (panelId, tarea) {
    const panel = document.getElementById(panelId);
    if (!panel || !PANELES[panelId]) return tarea();

    const estado = panel._esq || (panel._esq = { cargas: 0, reloj: 0, desde: 0, areas: [], deshacer: [] });
    estado.cargas++;
    // La primera vez no hay nada que conservar: la forma aparece de inmediato.
    if (!estado.desde && !estado.reloj) {
      if (primeraVez(panel)) poner(panel, estado);
      else estado.reloj = setTimeout(() => { estado.reloj = 0; poner(panel, estado); }, ESPERA);
    }

    try {
      return await tarea();
    } finally {
      if (estado.desde) {
        const falta = MINIMO - (performance.now() - estado.desde);
        if (falta > 0) await new Promise((r) => setTimeout(r, falta));
      }
      // Quien llama pinta justo después, sin que el navegador alcance a dibujar en medio.
      if (--estado.cargas === 0) {
        clearTimeout(estado.reloj); estado.reloj = 0;
        quitar(estado);
      }
    }
  };

  // Renglones de relleno para las tablas que pintan su propia carga (Usuarios, Pinol).
  window.Esqueleto = {
    tabla(idTbody, cuantas) {
      const tbody = document.getElementById(idTbody);
      return tbody ? filas(tbody, cuantas).replace(/class="esq-fila"/g, 'class="esq-fila esq"') : '';
    },
    usuarios(cuantos) {
      let html = '<div role="status" aria-label="Cargando usuarios">';
      for (let i = 0; i < cuantos; i++) {
        html += `<div class="sgb-row sgb-body-row esq" aria-hidden="true">
          <div class="sgb-cell usr-quien"><span class="usr-avatar esq-barra"></span><span class="usr-textos">${barra(ANCHOS[i % 6])}${barra(40)}</span></div>
          <div class="sgb-cell">${barra(ANCHOS[(i + 2) % 6])}${barra(50)}</div>
          <div class="sgb-cell usr-marcas">${barra(60)}</div><div class="sgb-actions"></div></div>`;
      }
      return html + '</div>';
    }
  };
})();
