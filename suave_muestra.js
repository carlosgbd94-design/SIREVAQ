/* MUESTRA: acciones en tonos suaves en todas las pantallas (sin bloques casi negros ni azul/morado fuerte).
   Misma bandera que la botonera (?dock=1). Es solo estilo, más un detalle: el podio de Métricas se guarda
   cuando todos van empatados, porque ordenar empates como 1.º, 2.º y 3.º confunde. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const CELESTE = 'background:#bae6fd!important;background-image:none!important;color:#075985!important;border:0!important;border-radius:999px!important;box-shadow:none!important';   // = .pdb--pri (pildoras_botones.css)
  const LILA = 'background:#ede9fe!important;background-image:none!important;color:#4c1d95!important;border:1px solid #ddd6fe!important;box-shadow:none!important';
  const regla = (sel, tono) => `${sel}{${tono}} ${sel.split(', ').map((x) => x + ' *').join(', ')}{color:inherit!important;-webkit-text-fill-color:currentColor!important}`;

  const pagina = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  let css = '';

  if (pagina === 'requisiciones') {
    css += regla('#pagina #btnAbrirExportar', CELESTE);
    css += regla('#pagina .btn.btn-primary', CELESTE);
    css += regla('#pagina #dockPasos .dock-btn.dock-guardar:not(.en-reposo)', CELESTE);
    css += regla('#pagina #dockPasos .dock-btn.dock-enviar', 'background:#fff!important;color:#0f172a!important;border:1px solid #94a3b8!important;box-shadow:none!important');
  } else if (pagina === 'biovac_jurisdiccion') {
    css += regla('body .btn-primario', CELESTE);
    css += regla('body .dock-sis .dock-btn.dock-guardar', CELESTE);
  } else {
    css += regla('#panelLOTES .lm-nuevo', CELESTE);
    css += regla('#panelINFLUENZAADMIN .vac-seg .vac-btn.activo', LILA);
    css += regla('#panelINFLUENZAADMIN .meta-exp-btn', LILA);
    css += regla('#panelINFLUENZAADMIN button[class*="bg-violet-6"], #panelINFLUENZAADMIN button[class*="bg-violet-7"], #panelINFLUENZAADMIN button[class*="bg-violet-8"], #panelINFLUENZAADMIN button[class*="bg-violet-9"]', LILA);
    css += regla('#panelINFLUENZAADMIN .cav-kpi.cav-kpi--main', LILA);
    // Frascos: sus tres vistas, sin la caja que las encerraba
    css += '#panelINFLUENZAADMIN #secInfluenzaFrascos > .tinv-fila{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
    css += '#panelINFLUENZAADMIN #dockFrascos{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
    css += '#panelINFLUENZAADMIN #dockFrascosTabs{background:#f1f5f9!important;border:0!important;border-radius:999px!important;box-shadow:none!important}';
    css += 'html.dark #panelINFLUENZAADMIN #dockFrascosTabs{background:rgba(255,255,255,.07)!important}';
  }

  const estilo = document.createElement('style');
  estilo.textContent = css;

  function iniciar() {
    document.head.appendChild(estilo);

    // Red de frío, Zonas y Capacitaciones viven en su propio árbol (shadow DOM).
    ['panelREDFRIO', 'panelZONAS', 'panelCALENDARIO'].forEach((id) => {
      const panel = document.getElementById(id);
      if (!panel) return;
      const aplicar = () => {
        const raiz = (panel.shadowRoot ? panel : [...panel.querySelectorAll('*')].find((n) => n.shadowRoot))?.shadowRoot;
        if (!raiz || raiz.getElementById('sv-suave')) return;
        const s = document.createElement('style');
        s.id = 'sv-suave';
        s.textContent = regla('.btn.pri', CELESTE);
        raiz.appendChild(s);
      };
      new MutationObserver(aplicar).observe(panel, { attributes: true, childList: true, subtree: true });
      aplicar();
    });

    // Podio de Métricas con todos empatados: se guarda y se dice por qué.
    let enCola = false;
    const revisarPodio = () => {
      enCola = false;
      document.querySelectorAll('.podium-container').forEach((podio) => {
        const cifras = [...podio.querySelectorAll('.podium-score')].map((n) => n.textContent.trim());
        const empate = cifras.length > 1 && cifras.every((c) => c === cifras[0]);
        let nota = podio.nextElementSibling;
        if (!nota || !nota.classList.contains('sv-empate')) nota = null;
        if (empate === (podio.style.display === 'none') && empate === !!nota) return;
        podio.style.display = empate ? 'none' : '';
        if (!empate) { nota?.remove(); return; }
        if (!nota) {
          nota = document.createElement('p');
          nota.className = 'sv-empate';
          nota.style.cssText = 'margin:0 0 14px;padding:12px 16px;border-radius:14px;background:#f1f5f9;color:#334155;font:600 13px Inter,sans-serif';
          podio.after(nota);
        }
        nota.textContent = `Todavía no hay podio: los primeros van empatados con ${cifras[0]}. Aparece en cuanto alguien se adelante.`;
      });
    };
    new MutationObserver(() => {
      if (enCola || !document.querySelector('.podium-container')) return;
      enCola = true;
      requestAnimationFrame(revisarPodio);
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
