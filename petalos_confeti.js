// Celebración de SIREVAQ: el confeti de siempre, con pétalos del logo en sus tonos de azul en lugar de cuadros.
// Cada pétalo toma su propio camino, así que ningún festejo se repite.
// Ocupa el lugar de canvas-confetti (mismo window.confetti(opciones) y confetti.create), así que
// quien ya celebraba no cambia. Sin GPU: cada pétalo se dibuja una vez y luego solo se copia.
(() => {
  // Formas y cajas del logo (las mismas de fondo_sirevaq.js)
  const FORMAS = [
    ['M72 78C60.2 375.6 252.9 646.1 503 790C563.6 471.7 315.4 231.4 72 78Z', 62, 70, 505, 730],
    ['M944 76C699.1 229.5 492.2 487.4 503 790C772.1 665.5 924 362.8 944 76Z', 495, 68, 460, 730],
    ['M308 88C253.4 336.3 323.2 607.9 503 790C514.8 539 498.3 273.2 308 88Z', 278, 80, 236, 720],
    ['M508 306C402.6 449.8 433.6 638.5 503 790C598.1 651.2 613.2 444.4 508 306Z', 425, 298, 156, 500]
  ];
  // tonos del ícono (favicon.svg), de claro a profundo
  const COLORES = [['#ace0f9', '#69bbe3'], ['#98d8f7', '#4ea4ce'], ['#84cff3', '#4e93b6'], ['#55b9e7', '#358bb5'],
    ['#3ba2d2', '#30789e'], ['#509dc3', '#346583'], ['#358bb5', '#275e7e'], ['#3c81a5', '#2e4c64']];
  const ALTO = 96;

  let sprites = null;
  const dibujar = () => COLORES.flatMap(([a, b]) => FORMAS.map(([d, x, y, w, h]) => {
    const c = document.createElement('canvas');
    c.height = ALTO; c.width = Math.ceil(ALTO * w / h);
    const g = c.getContext('2d'), k = ALTO / h;
    g.scale(k, k); g.translate(-x, -y);
    const t = g.createLinearGradient(0, y, 0, y + h);
    t.addColorStop(0, a); t.addColorStop(1, b);
    g.fillStyle = t;
    const p = new Path2D(d);
    g.fill(p);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2 / k;
    g.stroke(p);
    return c;
  }));

  const azar = (a, b) => a + Math.random() * (b - a);
  const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];

  function crear(lienzo) {
    let vivos = [], cuadro = 0, antes = 0;
    const ctx = lienzo.getContext('2d');

    const medir = () => {
      const r = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(window.innerWidth * r), h = Math.round(window.innerHeight * r);
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    const limpiar = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzo.width, lienzo.height); };

    // Mismo movimiento que canvas-confetti: salen disparados, frenan, caen y se desvanecen
    const paso = (ahora) => {
      const n = Math.min(3, (ahora - antes) / 16.7 || 1); antes = ahora;
      limpiar(); medir();
      vivos = vivos.filter((p) => (p.t += n) < p.vida);
      for (const p of vivos) {
        p.x += Math.cos(p.rumbo) * p.v * n;
        p.y += (Math.sin(p.rumbo) * p.v + 3) * n;
        p.v *= Math.pow(0.9, n);
        p.vaiven += p.ritmo * n;
        p.giro += p.vueltas * n;
        const w = p.alto * p.img.width / p.img.height;
        ctx.save();
        ctx.globalAlpha = 1 - p.t / p.vida;
        ctx.translate(p.x + 10 * Math.cos(p.vaiven), p.y + 10 * Math.sin(p.vaiven));
        ctx.rotate(p.giro);
        ctx.scale(0.6 + 0.7 * Math.abs(Math.cos(p.vaiven * 0.8)), 1);   // el pétalo se voltea al caer
        ctx.drawImage(p.img, -w / 2, -p.alto / 2, w, p.alto);
        ctx.restore();
      }
      if (vivos.length) cuadro = requestAnimationFrame(paso);
      else { cuadro = 0; limpiar(); }
    };

    const lanzar = (o = {}) => {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      sprites = sprites || dibujar();
      const origen = Object.assign({ x: 0.5, y: 0.5 }, o.origin);
      const angulo = (o.angle ?? 90) * Math.PI / 180, apertura = (o.spread ?? 45) * Math.PI / 180;
      const fuerza = o.startVelocity ?? 45;
      const cuantos = Math.min(o.particleCount ?? 50, 150);
      for (let i = 0; i < cuantos; i++) {
        vivos.push({
          img: uno(sprites),
          x: origen.x * window.innerWidth, y: origen.y * window.innerHeight,
          rumbo: -angulo + azar(-0.5, 0.5) * apertura, v: fuerza * 0.5 + azar(0, fuerza),
          alto: azar(18, 32) * (o.scalar ?? 1),
          giro: azar(0, 6.28), vueltas: azar(-0.08, 0.08), vaiven: azar(0, 6.28), ritmo: azar(0.05, 0.11),
          t: 0, vida: o.ticks ?? 200
        });
      }
      if (!cuadro) { antes = performance.now(); medir(); cuadro = requestAnimationFrame(paso); }
    };
    lanzar.reset = () => { vivos = []; if (cuadro) cancelAnimationFrame(cuadro); cuadro = 0; limpiar(); };
    return lanzar;
  }

  let propio = null;
  const confetti = (o) => {
    if (!propio) {
      const c = document.createElement('canvas');
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:999999';
      document.body.appendChild(c);
      propio = crear(c);
    }
    propio(o);
  };
  confetti.create = (lienzo) => crear(lienzo);
  confetti.reset = () => { if (propio) propio.reset(); };
  window.confetti = confetti;
})();
