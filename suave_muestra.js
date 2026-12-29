/* MUESTRA: lo que queda aparte de pildoras_botones.css (los botones ya viven allí).
   Misma bandera que la botonera (?dock=1). Es solo estilo, más un detalle: el podio de Métricas se guarda
   cuando todos van empatados, porque ordenar empates como 1.º, 2.º y 3.º confunde. */
(function () {
  'use strict';
  try {
    const q = new URLSearchParams(location.search).get('dock');
    if (q === '0' || (q !== '1' && localStorage.getItem('sirevaq_dock') === '0')) return;   // diseño nuevo para todos; ?dock=0 lo apaga
  } catch (e) { return; }

  const LILA = 'background:#ede9fe!important;background-image:none!important;color:#4c1d95!important;border:1px solid #ddd6fe!important;box-shadow:none!important';
  const regla = (sel, tono) => `${sel}{${tono}} ${sel.split(', ').map((x) => x + ' *').join(', ')}{color:inherit!important;-webkit-text-fill-color:currentColor!important}`;

  const pagina = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  let css = '';

  if (pagina !== 'requisiciones' && pagina !== 'biovac_jurisdiccion') {
    // Los botones y fichas de acción ya los resuelve pildoras_botones.css (un solo sistema); aquí solo queda lo que no es botón
    css += regla('#panelINFLUENZAADMIN .cav-kpi.cav-kpi--main', LILA);
    // Frascos: sus tres vistas, sin la caja que las encerraba
    css += '#panelINFLUENZAADMIN #secInfluenzaFrascos > .tinv-fila{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
    css += '#panelINFLUENZAADMIN #dockFrascos{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
  }

  const estilo = document.createElement('style');
  estilo.textContent = css;

  function iniciar() {
    document.head.appendChild(estilo);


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
          nota.style.cssText = 'margin:0 0 14px;padding:12px 16px;border-radius:14px;background:#f1f5f9;color:#334155;font:600 13px var(--sq-fuente,Inter,sans-serif)';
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
