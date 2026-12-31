// Fondo único de SIREVAQ: los pétalos del logo sueltos, iguales en todas las pantallas.
// Entran una sola vez al abrir la app y después no se mueven. La excepción son los inicios de sesión,
// donde se mecen (pedido del usuario): solo mientras se ven, nunca detrás de la carga ni dentro de la app.
// Se carga justo después de <body>. Es quieto (la PC no tiene GPU y el vidrio de las píldoras se
// recalcula si algo se mueve detrás); los pétalos solo se acomodan una vez, al abrir la app.
// Un panel con color propio (p. ej. el azul del inicio de sesión) pide los mismos pétalos con
// <div data-sq-petalos="oscuro"></div>.
(() => {
  // Formas del logo: pétalo y su caja dentro del dibujo de la flor
  const FORMAS = [
    ['M72 78C60.2 375.6 252.9 646.1 503 790C563.6 471.7 315.4 231.4 72 78Z', '62 70 505 730', '#7cc4ea', '#3f93c4'],
    ['M944 76C699.1 229.5 492.2 487.4 503 790C772.1 665.5 924 362.8 944 76Z', '495 68 460 730', '#c4e8fb', '#86cbee'],
    ['M308 88C253.4 336.3 323.2 607.9 503 790C514.8 539 498.3 273.2 308 88Z', '278 80 236 720', '#9bd6f6', '#5cb0de'],
    ['M708 88C527.2 279.4 497.3 536.5 503 790C717.1 638.9 766.6 330.3 708 88Z', '492 80 256 720', '#d8f0fd', '#a9dcf6'],
    ['M508 306C402.6 449.8 433.6 638.5 503 790C598.1 651.2 613.2 444.4 508 306Z', '425 298 156 500', '#eef9ff', '#8fcdef']
  ];
  // [forma, centro x %, centro y %, alto vmax, giro, opacidad]
  const PETALOS = [
    // orillas
    [0, 2, 92, 30, 48, .65], [2, 11, 80, 14, 62, .65], [4, 4, 63, 7, 74, .8], [3, 14, 52, 6, 96, .5], [3, 84, 68, 9, 58, .5],
    [2, 91, 52, 15, 46, .65], [4, 88, 34, 7, 30, .8], [3, 96, 27, 22, 38, .65], [1, 101, 66, 32, 30, .55],
    [3, 2, 40, 9, 20, .55], [4, 9, 30, 5, 55, .45], [1, 7, 70, 6, -55, .7], [2, 93, 14, 8, 35, .5], [4, 91, 76, 5, -110, .45], [3, 88, 92, 7, -65, .6],
    // centro, más tenues
    [4, 22, 22, 5, -35, .5], [2, 33, 40, 8, 55, .4], [3, 19, 66, 9, 70, .45], [4, 42, 74, 5, 100, .5], [1, 49, 25, 6, 40, .4],
    [3, 57, 55, 11, 48, .35], [4, 64, 17, 4, -60, .5], [2, 71, 72, 8, 30, .45], [4, 77, 36, 6, 75, .5], [3, 29, 85, 6, 62, .45], [2, 66, 90, 5, 80, .45]
  ];

  const CSS = `
  #sqFondo{position:fixed;inset:0;z-index:-3;overflow:hidden;pointer-events:none;background:#ecf1f7;
    --sqf-mascara:linear-gradient(transparent 80px,#000 220px)}
  html.dark #sqFondo{background:#000}
  #sqFondo>.sqf-campo{position:absolute;inset:0;-webkit-mask-image:var(--sqf-mascara);mask-image:var(--sqf-mascara)}
  [data-sq-petalos]{position:absolute;inset:0;overflow:hidden;pointer-events:none}
  .sqf-p{position:absolute;overflow:visible;translate:-50% -50%;transform:rotate(var(--g));opacity:var(--o)}
  html.dark #sqFondo .sqf-p{opacity:calc(var(--o) * .9)}
  html.dark #sqFondo .sqf-p stop[offset="0"],[data-sq-petalos="oscuro"] stop[offset="0"]{stop-color:#1b567e}
  html.dark #sqFondo .sqf-p stop[offset="1"],[data-sq-petalos="oscuro"] stop[offset="1"]{stop-color:#08263a}
  html.dark #sqFondo .sqf-filo,[data-sq-petalos="oscuro"] .sqf-filo{stroke:#7ecef4;stroke-opacity:.32}
  .sqf-entra .sqf-p{animation:sqf-entra 1.1s cubic-bezier(.2,.8,.3,1) var(--d) backwards}
  @keyframes sqf-entra{from{opacity:0;transform:translate(-4vw,5vh) rotate(calc(var(--g) - 28deg))}}
  @media (max-width:640px){#sqFondo .sqf-p{opacity:calc(var(--o) * .8)}}
  @media (prefers-reduced-motion:reduce){.sqf-entra .sqf-p{animation:none}}
  /* Inicios de sesión. Al ocultarse el acceso queda en display:none y la animación deja de correr. Sin :has(). */
  html:not(.auth-pending) [data-sq-petalos] .sqf-p,#sqFondo.sqf-mece .sqf-p{animation:sqf-mece var(--t) ease-in-out var(--r) infinite alternate}
  @keyframes sqf-mece{from{transform:translate(-6px,8px) rotate(calc(var(--g) - 9deg))}to{transform:translate(6px,-10px) rotate(calc(var(--g) + 9deg))}}
  html.perf-lite .sqf-p{animation:none!important}
  @media (prefers-reduced-motion:reduce){.sqf-p{animation:none!important}}
  @media print{#sqFondo,[data-sq-petalos]{display:none}}`;

  // Cada pétalo lleva su propio degradado: uno compartido fallaría si vive en un panel oculto
  let serie = 0;
  const petalo = ([k, x, y, alto, giro, op], i) => {
    const [d, caja, a, b] = FORMAS[k], [, , w, h] = caja.split(' ').map(Number), id = 'sqf' + (serie++);
    return `<svg class="sqf-p" viewBox="${caja}" style="left:${x}%;top:${y}%;width:${(alto * w / h).toFixed(2)}vmax;height:${alto}vmax;--g:${giro}deg;--o:${op};--d:${i * 30}ms;--t:${(3.5 + (i * 7 % 10) * .3).toFixed(1)}s;--r:-${(i * 13 % 17) * .4}s">` +
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
      `<path d="${d}" transform="translate(-7,-9)" fill="#1d4e74" opacity=".07"/>` +
      `<path class="sqf-filo" d="${d}" fill="url(#${id})" opacity=".92" stroke="#fff" stroke-opacity=".75" stroke-width="2.5"/></svg>`;
  };
  const campo = () => PETALOS.map(petalo).join('');

  // data-tema="sistema": páginas sin selector de tema (privacidad) siguen el del equipo
  if (document.currentScript && document.currentScript.dataset.tema === 'sistema') {
    document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
  }

  const estilo = document.createElement('style');
  estilo.textContent = CSS;
  document.head.appendChild(estilo);

  const fondo = document.createElement('div');
  fondo.id = 'sqFondo';
  fondo.setAttribute('aria-hidden', 'true');
  fondo.innerHTML = `<div class="sqf-campo">${campo()}</div>`;
  try {
    // Solo al abrir la app (no al entrar a Movimiento, Requisiciones, Zonas…), y la clase se quita al terminar
    // para que nada pueda volver a reproducir la entrada.
    const inicio = /(^|\/)(index\.html|mobile\.html)?$/.test(location.pathname);
    if (inicio && !sessionStorage.getItem('sirevaq_fondo_visto')) {
      fondo.className = 'sqf-entra';
      sessionStorage.setItem('sirevaq_fondo_visto', '1');
      setTimeout(() => fondo.classList.remove('sqf-entra'), 2200);
    }
  } catch (e) { /* sin almacenamiento: sin animación */ }
  document.body.prepend(fondo);

  const paneles = () => document.querySelectorAll('[data-sq-petalos]:empty').forEach((el) => {
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = campo();
  });
  // Celular: el acceso no tiene panel propio; se mece el fondo mientras #loginScreen esté a la vista.
  addEventListener('load', () => {
    const acceso = document.getElementById('loginScreen');
    if (!acceso) return;
    const mecer = () => fondo.classList.toggle('sqf-mece', !acceso.classList.contains('hidden'));
    new MutationObserver(mecer).observe(acceso, { attributes: true, attributeFilter: ['class'] });
    setTimeout(mecer, 1500);
  });
  window.sqPetalos = paneles; // index.html lo llama junto a su panel, para que salgan con el formulario
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paneles);
  else paneles();
})();
