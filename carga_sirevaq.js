/* Pantalla de carga única de SIREVAQ: la flor, con sus cinco pétalos animados por separado.
   <carga-sirevaq></carga-sirevaq>          brisa; si pasan 4 s se vuelve floración (también al abrir la sesión)
   <carga-sirevaq avance="42">              ola de luz sobre los pétalos, con barra
   <carga-sirevaq de="idBarra"></carga-sirevaq> avance leído del ancho de esa barra
   <carga-sirevaq mini></carga-sirevaq>     flor pequeña dentro de un panel
   .cs-tarjeta                           la carga vive dentro de una tarjeta
   La clase .cs-pantalla marca las cargas a pantalla completa; #overlay (guardar, consultar) usa un halo
   difuminado sobre la app y, en pantallas angostas, una hoja desde abajo. */
(function () {
  if (!window.customElements || customElements.get('carga-sirevaq')) return;

  const css = document.createElement('style');
  css.textContent = `
    :root { --cs-fondo:#f3f4f6; --cs-tinta:#1c2530; --cs-suave:#64748b; --cs-riel:#e2e8f0; --cs-hoja:#fff;
            --cs-halo:255,255,255; --cs-velo:rgba(15,23,42,.38); }
    html.dark { --cs-fondo:#000; --cs-tinta:#f8fafc; --cs-suave:#a1a1aa; --cs-riel:#1e293b; --cs-hoja:#0b0f17;
                --cs-halo:30,46,72; --cs-velo:rgba(0,0,0,.72); }
    /* Centrada sobre el ancho completo: cuando aparece la barra de desplazamiento la carga no se mueve. */
    .cs-pantalla:not(#_):not(#__) { width:100vw !important; max-width:none !important; right:auto !important; }
    .cs-pantalla:not(#_):not(#__) { background:var(--cs-fondo) !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
    .cs-pantalla.cs-halo:not(#_):not(#__) { background:radial-gradient(ellipse farthest-corner at 50% 46%,
        rgba(var(--cs-halo),.94) 0,rgba(var(--cs-halo),.9) 12%,rgba(var(--cs-halo),.8) 24%,rgba(var(--cs-halo),.64) 37%,
        rgba(var(--cs-halo),.45) 50%,rgba(var(--cs-halo),.27) 64%,rgba(var(--cs-halo),.13) 78%,rgba(var(--cs-halo),.04) 90%,
        rgba(var(--cs-halo),0) 100%), var(--cs-velo) !important; }
    .cs-caja { display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;
               width:100%; max-width:460px; padding:24px; box-sizing:border-box; color:var(--cs-tinta); }
    .cs-caja > carga-sirevaq { order:-1; }
    .cs-caja .cs-titulo { font:600 19px/1.35 var(--sq-fuente-titulo,Poppins,sans-serif) !important; margin:8px 0 4px !important; color:var(--cs-tinta) !important; }
    .cs-caja .cs-texto { font:500 14px/1.5 var(--sq-fuente,Inter,sans-serif) !important; margin:0 !important; color:var(--cs-suave) !important; }
    .cs-caja .loading-progreso:not([hidden]) { display:block !important; width:100%; margin:0 !important; }
    .cs-pct.cs-pct.cs-pct { font:600 34px/1.15 var(--sq-fuente-titulo,Poppins,sans-serif) !important; margin:6px 0 0 !important; font-variant-numeric:tabular-nums; color:var(--cs-tinta); }
    .cs-halo .cs-marca { display:none; }
    .cs-marca { position:absolute; left:0; right:0; bottom:calc(18px + env(safe-area-inset-bottom)); text-align:center;
                font-size:12px; letter-spacing:3px; font-weight:600; color:var(--cs-suave); }
    @media (max-width:700px) {
      .cs-pantalla.cs-halo:not(#_):not(#__) { background:var(--cs-velo) !important; align-items:flex-end !important; }
      .cs-halo .cs-caja:not(#_) { background:var(--cs-hoja); border-radius:32px; margin:0 8px calc(8px + env(safe-area-inset-bottom)); width:auto; align-self:flex-end; flex:1; padding:12px 16px 22px; }

    }
  `;
  (document.head || document.documentElement).appendChild(css);

const DEFS="<defs><linearGradient id=\"ab_p1\" gradientUnits=\"userSpaceOnUse\" x1=\"113\" y1=\"130\" x2=\"369\" y2=\"699\"><stop offset=\"0.00\" stop-color=\"#3ba2d2\" /><stop offset=\"0.25\" stop-color=\"#3d93bd\" /><stop offset=\"0.50\" stop-color=\"#3c81a5\" /><stop offset=\"0.75\" stop-color=\"#346583\" /><stop offset=\"1.00\" stop-color=\"#2e4c64\" /></linearGradient><linearGradient id=\"ab_p5\" gradientUnits=\"userSpaceOnUse\" x1=\"903\" y1=\"128\" x2=\"651\" y2=\"688\"><stop offset=\"0.00\" stop-color=\"#ace0f9\" /><stop offset=\"0.25\" stop-color=\"#98d8f7\" /><stop offset=\"0.50\" stop-color=\"#84cff3\" /><stop offset=\"0.75\" stop-color=\"#69bbe3\" /><stop offset=\"1.00\" stop-color=\"#4ea4ce\" /></linearGradient><linearGradient id=\"ab_p2\" gradientUnits=\"userSpaceOnUse\" x1=\"360\" y1=\"124\" x2=\"388\" y2=\"400\"><stop offset=\"0.00\" stop-color=\"#55b9e7\" /><stop offset=\"0.25\" stop-color=\"#53b0db\" /><stop offset=\"0.50\" stop-color=\"#51a6cf\" /><stop offset=\"0.75\" stop-color=\"#509dc3\" /><stop offset=\"1.00\" stop-color=\"#4e93b6\" /></linearGradient><linearGradient id=\"ab_i12\" gradientUnits=\"userSpaceOnUse\" x1=\"332\" y1=\"291\" x2=\"436\" y2=\"706\"><stop offset=\"0.00\" stop-color=\"#358bb5\" /><stop offset=\"0.25\" stop-color=\"#30789e\" /><stop offset=\"0.50\" stop-color=\"#275e7e\" /><stop offset=\"0.75\" stop-color=\"#224964\" /><stop offset=\"1.00\" stop-color=\"#27455d\" /></linearGradient><linearGradient id=\"ab_p4\" gradientUnits=\"userSpaceOnUse\" x1=\"630\" y1=\"137\" x2=\"657\" y2=\"404\"><stop offset=\"0.00\" stop-color=\"#b8e5fc\" /><stop offset=\"0.25\" stop-color=\"#b0e3fc\" /><stop offset=\"0.50\" stop-color=\"#a7e0fb\" /><stop offset=\"0.75\" stop-color=\"#9dddfb\" /><stop offset=\"1.00\" stop-color=\"#94d9f9\" /></linearGradient><linearGradient id=\"ab_i45\" gradientUnits=\"userSpaceOnUse\" x1=\"608\" y1=\"322\" x2=\"682\" y2=\"690\"><stop offset=\"0.00\" stop-color=\"#90d8f9\" /><stop offset=\"0.25\" stop-color=\"#7ecef4\" /><stop offset=\"0.50\" stop-color=\"#6dbfe6\" /><stop offset=\"0.75\" stop-color=\"#5eb0d8\" /><stop offset=\"1.00\" stop-color=\"#51a0c8\" /></linearGradient><linearGradient id=\"ab_p3\" gradientUnits=\"userSpaceOnUse\" x1=\"509\" y1=\"352\" x2=\"509\" y2=\"737\"><stop offset=\"0.00\" stop-color=\"#d3ecf8\" /><stop offset=\"0.25\" stop-color=\"#afdcf1\" /><stop offset=\"0.50\" stop-color=\"#8dc9e5\" /><stop offset=\"0.75\" stop-color=\"#66adcf\" /><stop offset=\"1.00\" stop-color=\"#4794ba\" /></linearGradient><clipPath id=\"ab_cp2\"><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" /></clipPath><clipPath id=\"ab_cp4\"><path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" /></clipPath><mask id=\"ab_m3\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"1050\" height=\"870\"><rect width=\"1050\" height=\"870\" fill=\"#fff\" /><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"#000\" /></mask><clipPath id=\"ab_cp1\"><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" /></clipPath><clipPath id=\"ab_cp5\"><path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" /></clipPath><clipPath id=\"ab_kp1\"><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" /></clipPath><clipPath id=\"ab_kp2\"><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" /></clipPath><clipPath id=\"ab_kp3\"><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" /></clipPath><clipPath id=\"ab_kp4\"><path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" /></clipPath><clipPath id=\"ab_kp5\"><path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" /></clipPath><clipPath id=\"ab_sp1\"><path d=\"M66 73H517V479Q292 549 66 479Z\" /></clipPath><clipPath id=\"ab_sp2\"><path d=\"M285 83H511V483Q398 553 285 483Z\" /></clipPath><clipPath id=\"ab_sp3\"><path d=\"M435 301H586V566Q510 636 435 566Z\" /></clipPath><clipPath id=\"ab_sp4\"><path d=\"M497 83H736V483Q617 553 497 483Z\" /></clipPath><clipPath id=\"ab_sp5\"><path d=\"M498 71H949V479Q723 549 498 479Z\" /></clipPath><filter id=\"ab_b9\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\"><feGaussianBlur stdDeviation=\"9\" /></filter><filter id=\"ab_b4\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\"><feGaussianBlur stdDeviation=\"4\" /></filter><filter id=\"ab_b1\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\"><feGaussianBlur stdDeviation=\"1.1\" /></filter><linearGradient id=\"ab_gl\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".55\" /><stop offset=\".3\" stop-color=\"#fff\" stop-opacity=\".14\" /><stop offset=\".52\" stop-color=\"#fff\" stop-opacity=\"0\" /></linearGradient><linearGradient id=\"ab_sp\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".95\" /><stop offset=\".6\" stop-color=\"#fff\" stop-opacity=\".35\" /><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\" /></linearGradient><radialGradient id=\"ab_ca\" cx=\"50%\" cy=\"100%\" r=\"60%\"><stop offset=\"0\" stop-color=\"#E0F7FF\" stop-opacity=\".9\" /><stop offset=\"1\" stop-color=\"#7DD3FC\" stop-opacity=\"0\" /></radialGradient><filter id=\"ab_bl\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"110%\"><feGaussianBlur stdDeviation=\"2\" /></filter><filter id=\"ab_ds\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"150%\"><feDropShadow dx=\"0\" dy=\"10\" stdDeviation=\"11\" flood-color=\"#0F172A\" flood-opacity=\".32\" /></filter></defs>";
const SPR={"fp1": "<path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" fill=\"url(#ab_p1)\" />", "fp5": "<path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" fill=\"url(#ab_p5)\" />", "fp2": "<path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" fill=\"url(#ab_p2)\" />", "o12": "<path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" fill=\"url(#ab_i12)\" />", "fp4": "<path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" fill=\"url(#ab_p4)\" />", "o45": "<path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" fill=\"url(#ab_i45)\" />", "fp3": "<path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"url(#ab_p3)\" />", "gp1": "<g clip-path=\"url(#ab_kp1)\"><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" fill=\"none\" stroke=\"#06223F\" stroke-width=\"30\" stroke-opacity=\".38\" filter=\"url(#ab_b9)\" transform=\"translate(-14.4 -8)\" /><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"20\" stroke-opacity=\".26\" filter=\"url(#ab_b9)\" /><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0C563.6 471.7 315.4 231.4 72.0 78.0Z\" fill=\"url(#ab_gl)\" transform=\"translate(0 0)\" clip-path=\"url(#ab_sp1)\" /><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0\" fill=\"none\" stroke=\"url(#ab_sp)\" stroke-width=\"4.5\" stroke-linecap=\"round\" transform=\"translate(9 6)\" filter=\"url(#ab_b1)\" /><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"11\" transform=\"translate(17.099999999999998 12)\" filter=\"url(#ab_b4)\" /></g><path d=\"M72.0 78.0C60.2 375.6 252.9 646.1 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.45\" stroke-width=\"4\" stroke-linecap=\"round\" />", "gp5": "<g clip-path=\"url(#ab_kp5)\"><path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" fill=\"none\" stroke=\"#06223F\" stroke-width=\"30\" stroke-opacity=\".38\" filter=\"url(#ab_b9)\" transform=\"translate(14.4 -8)\" /><path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"20\" stroke-opacity=\".26\" filter=\"url(#ab_b9)\" /><path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0C772.1 665.5 924.0 362.8 944.0 76.0Z\" fill=\"url(#ab_gl)\" transform=\"translate(0 0)\" clip-path=\"url(#ab_sp5)\" /><path d=\"M944.0 76.0C924.0 362.8 772.1 665.5 503.0 790.0\" fill=\"none\" stroke=\"url(#ab_sp)\" stroke-width=\"4.5\" stroke-linecap=\"round\" transform=\"translate(-9 6)\" filter=\"url(#ab_b1)\" /><path d=\"M944.0 76.0C924.0 362.8 772.1 665.5 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"11\" transform=\"translate(-17.099999999999998 12)\" filter=\"url(#ab_b4)\" /></g><path d=\"M944.0 76.0C924.0 362.8 772.1 665.5 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.45\" stroke-width=\"4\" stroke-linecap=\"round\" />", "gp2": "<g clip-path=\"url(#ab_kp2)\"><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" fill=\"none\" stroke=\"#06223F\" stroke-width=\"30\" stroke-opacity=\".38\" filter=\"url(#ab_b9)\" transform=\"translate(-14.4 -8)\" /><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"20\" stroke-opacity=\".26\" filter=\"url(#ab_b9)\" /><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0C514.8 539.0 498.3 273.2 308.0 88.0Z\" fill=\"url(#ab_gl)\" transform=\"translate(0 0)\" clip-path=\"url(#ab_sp2)\" /><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0\" fill=\"none\" stroke=\"url(#ab_sp)\" stroke-width=\"4.5\" stroke-linecap=\"round\" transform=\"translate(9 6)\" filter=\"url(#ab_b1)\" /><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"11\" transform=\"translate(17.099999999999998 12)\" filter=\"url(#ab_b4)\" /></g><path d=\"M308.0 88.0C253.4 336.3 323.2 607.9 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.7\" stroke-width=\"5\" stroke-linecap=\"round\" />", "gp4": "<g clip-path=\"url(#ab_kp4)\"><path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" fill=\"none\" stroke=\"#06223F\" stroke-width=\"30\" stroke-opacity=\".38\" filter=\"url(#ab_b9)\" transform=\"translate(14.4 -8)\" /><path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"20\" stroke-opacity=\".26\" filter=\"url(#ab_b9)\" /><path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0C717.1 638.9 766.6 330.3 708.0 88.0Z\" fill=\"url(#ab_gl)\" transform=\"translate(0 0)\" clip-path=\"url(#ab_sp4)\" /><path d=\"M708.0 88.0C766.6 330.3 717.1 638.9 503.0 790.0\" fill=\"none\" stroke=\"url(#ab_sp)\" stroke-width=\"4.5\" stroke-linecap=\"round\" transform=\"translate(-9 6)\" filter=\"url(#ab_b1)\" /><path d=\"M708.0 88.0C766.6 330.3 717.1 638.9 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"11\" transform=\"translate(-17.099999999999998 12)\" filter=\"url(#ab_b4)\" /></g><path d=\"M708.0 88.0C766.6 330.3 717.1 638.9 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.7\" stroke-width=\"5\" stroke-linecap=\"round\" />", "gp3": "<g clip-path=\"url(#ab_kp3)\"><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"none\" stroke=\"#06223F\" stroke-width=\"30\" stroke-opacity=\".38\" filter=\"url(#ab_b9)\" transform=\"translate(-12.8 -8)\" /><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"none\" stroke=\"#fff\" stroke-width=\"20\" stroke-opacity=\".26\" filter=\"url(#ab_b9)\" /><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"url(#ab_gl)\" transform=\"translate(0 0)\" clip-path=\"url(#ab_sp3)\" /><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0\" fill=\"none\" stroke=\"url(#ab_sp)\" stroke-width=\"4.5\" stroke-linecap=\"round\" transform=\"translate(8 6)\" filter=\"url(#ab_b1)\" /><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"11\" transform=\"translate(15.2 12)\" filter=\"url(#ab_b4)\" /></g><g clip-path=\"url(#ab_kp3)\"><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"url(#ab_ca)\" /></g><path d=\"M508.0 306.0C402.6 449.8 433.6 638.5 503.0 790.0C598.1 651.2 613.2 444.4 508.0 306.0Z\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".88\" stroke-width=\"6\" stroke-linejoin=\"round\" />", "xp2": "<path d=\"M308.0 88.0C498.3 273.2 514.8 539.0 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.4\" stroke-width=\"3\" stroke-linecap=\"round\" />", "xp4": "<path d=\"M708.0 88.0C527.2 279.4 497.3 536.5 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.4\" stroke-width=\"3\" stroke-linecap=\"round\" />", "c12": "<path d=\"M72.0 78.0C315.4 231.4 563.6 471.7 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.28\" stroke-width=\"3\" stroke-linecap=\"round\" />", "c45": "<path d=\"M944.0 76.0C699.1 229.5 492.2 487.4 503.0 790.0\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\"0.28\" stroke-width=\"3\" stroke-linecap=\"round\" />"};

const PX=340, PY=263, VX=-110, VY=-80, VW=1240, K=PX/VW;      // lienzo y vista sobre la flor original
const P={x:503,y:790};                                          // base común de los pétalos
const IDS=['p1','p2','p3','p4','p5'];                           // de izquierda a derecha
const ANG=[-0.545,-0.272,0.008,0.284,0.553];                    // inclinación de reposo de cada pétalo
const CEN=[{x:270,y:450},{x:390,y:430},{x:505,y:550},{x:635,y:430},{x:745,y:450}];
const img={};
function cargar(n){return new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=PX;c.height=PY;c.getContext('2d').drawImage(i,0,0,PX,PY);img[n]=c;ok()};
  i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VX} ${VY} ${VW} ${VW*PY/PX}" width="${PX}" height="${PY}">${DEFS}${SPR[n]}</svg>`)})}

/* ---------- composición: la misma pila de capas que la flor original, pero cada pétalo se mueve solo ---------- */
const aux=document.createElement('canvas');aux.width=PX;aux.height=PY;const ax=aux.getContext('2d');
const tx=x=>(x-VX)*K, ty=y=>(y-VY)*K;
function poner(g,e){           // e: {r,s,sx,sy,dx,dy,k,px,py}
  const px=tx(e.px??P.x), py=ty(e.py??P.y);
  g.setTransform(1,0,0,1,px+(e.dx||0)*K,py+(e.dy||0)*K);
  g.rotate(e.r||0);
  if(e.k) g.transform(1,0,e.k,1,0,0);        // flexión: la punta se vence con el viento, la base queda fija
  g.scale((e.s??1)*(e.sx??1),(e.s??1)*(e.sy??1));
  g.translate(-px,-py);
}
function capa(g,n,e){ if(!(e.a>0.005))return; poner(g,e); g.globalAlpha=Math.min(1,e.a); g.drawImage(img[n],0,0); }
function cruce(g,nombre,arriba,abajo,eArr,eAb,fuera){   // parte de un pétalo que se ve a través de otro
  const a=Math.min(eArr.a,eAb.a); if(!(a>0.005)||!img[nombre])return;
  ax.setTransform(1,0,0,1,0,0);ax.globalCompositeOperation='source-over';ax.globalAlpha=1;ax.clearRect(0,0,PX,PY);
  poner(ax,eArr);ax.drawImage(img[nombre],0,0);
  ax.globalCompositeOperation='destination-in';poner(ax,eAb);ax.drawImage(img['f'+abajo],0,0);
  if(fuera){ax.globalCompositeOperation='destination-out';poner(ax,fuera);ax.drawImage(img.fp3,0,0);}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=Math.min(1,a);g.drawImage(aux,0,0);
}
function filoInterior(g,n,e,e3){
  if(!(e.a>0.005)||!img[n])return;
  ax.setTransform(1,0,0,1,0,0);ax.globalCompositeOperation='source-over';ax.globalAlpha=1;ax.clearRect(0,0,PX,PY);
  poner(ax,e);ax.drawImage(img[n],0,0);
  if(e3.a>0.5){ax.globalCompositeOperation='destination-out';poner(ax,e3);ax.drawImage(img.fp3,0,0);}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=Math.min(1,e.a);g.drawImage(aux,0,0);
}
function pintar(g,est){
  const [e1,e2,e3,e4,e5]=est;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,PX,PY);
  capa(g,'fp1',e1);capa(g,'fp5',e5);
  capa(g,'fp2',e2);cruce(g,'o12','p1','p2',e1,e2);
  capa(g,'fp4',e4);cruce(g,'o45','p5','p4',e5,e4);
  capa(g,'fp3',e3);
  capa(g,'gp1',e1);capa(g,'gp5',e5);capa(g,'gp2',e2);capa(g,'gp4',e4);capa(g,'gp3',e3);
  filoInterior(g,'xp2',e2,e3);filoInterior(g,'xp4',e4,e3);
  cruce(g,'c12','p1','p2',e1,e2,e3);cruce(g,'c45','p5','p4',e5,e4,e3);
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const tramo=(p,a,b)=>clamp((p-a)/(b-a));
const suave=x=>x*x*(3-2*x);
const salida=x=>1-Math.pow(1-x,3);
const rebote=x=>{const c=1.5;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const ciclo=(t,d)=>(t%d)/d;
const ORDEN_CENTRO=[2,1,0,1,2];   // distancia al pétalo del centro



  const F = { brisa: null, flor: null };
  F.brisa = (t, i) => { const v = Math.sin(t * 1.9 - i * .45); return { r: v * .05 * (1 + Math.abs(i - 2) * .25), k: -Math.sin(t * 1.9 - i * .45 - .8) * .055 }; };
  F.flor = (t, i) => { const p = ciclo(t, 3), d = ORDEN_CENTRO[i]; const e = rebote(tramo(p, .02 + d * .13, .34 + d * .13)), sale = suave(tramo(p, .82, .99));
    return { s: Math.max(.01, e * (1 - sale * .85)), sx: .35 + .65 * salida(tramo(p, .1 + d * .13, .5 + d * .13)), r: -ANG[i] * (1 - salida(tramo(p, .05 + d * .13, .55 + d * .13))), a: tramo(p, .02 + d * .13, .14 + d * .13) * (1 - sale) }; };
  const BASE = { r: 0, k: 0, s: 1, sx: 1, sy: 1, dx: 0, dy: 0, a: 1 };
  const mezcla = (x, y, w) => { const o = {}; for (const c in BASE) o[c] = (x[c] ?? BASE[c]) * (1 - w) + (y[c] ?? BASE[c]) * w; return o; };
  // Brisa que, pasados 4 s, se convierte en floración (arranca con la flor ya abierta: sin salto).
  F.mixta = (t, i) => { const w = suave(tramo(t, 4, 5.6)), b = F.brisa(t, i); return w <= 0 ? b : mezcla(b, F.flor(t - 4 + 1.2, i), w); };
  // Ola: una onda de luz recorre los cinco pétalos (para las cargas con porcentaje).
  F.ola = (t, i) => { const h = Math.pow(Math.max(0, Math.cos(t * 3.6 - i * .85)), 4); return { s: 1 + .09 * h, a: .38 + .62 * h }; };

  let pintadas = null;   // los pétalos se rasterizan una sola vez y los comparten todas las cargas
  const sprites = () => pintadas || (pintadas = Promise.all(Object.keys(SPR).map(cargar)).then(() => true));

  class CargaSirevaq extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' }).innerHTML = `<style>
          :host { display:block; width:min(260px, 68vw); margin:0 auto; flex:none; }
          :host([mini]) { width:96px; }
          :host-context(.cs-tarjeta), :host(.cs-tarjeta) { width:min(180px, 60vw); }
          canvas { display:block; width:100%; height:auto; aspect-ratio:${PX}/${PY}; }
          .b { width:min(220px,80%); height:6px; margin:12px auto 0; border-radius:9px; background:var(--cs-riel,#e2e8f0); overflow:hidden; }
          .b[hidden] { display:none; }
          .b i { display:block; height:100%; width:0; border-radius:9px; background:linear-gradient(90deg,#1e3a5f,#38bdf8); }
        </style><canvas width="${PX}" height="${PY}" aria-hidden="true"></canvas><div class="b" hidden><i></i></div>`;
        this._g = this.shadowRoot.querySelector('canvas').getContext('2d');
        this._barra = this.shadowRoot.querySelector('.b');
      }
      this._pantalla = this.hasAttribute('mini') ? null : this.closest('.cs-pantalla');
      this._quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this._abiertaAntes = false;
      let listas = false;
      sprites().then(() => { listas = true; });
      const paso = () => {
        if (!this.isConnected) return;
        // Oculta (pantalla cerrada): no dibuja; solo vuelve a mirar de vez en cuando.
        if (!this._visible()) {
          this._abiertaAntes = false;
          this._espera = setTimeout(paso, 100);
          return;
        }
        if (!this._abiertaAntes) this._abre();
        // 30 cuadros por segundo: en PCs sin aceleración la carga no debe robarle tiempo al trabajo.
        if (listas && (this._quieto || performance.now() - this._antes >= 30)) this._pintar(performance.now());
        if (this._quieto && listas) this._espera = setTimeout(paso, 400);
        else this._cuadro = requestAnimationFrame(paso);
      };
      clearTimeout(this._espera); cancelAnimationFrame(this._cuadro);
      this._espera = setTimeout(paso, 0);
    }

    disconnectedCallback() { clearTimeout(this._espera); cancelAnimationFrame(this._cuadro); }

    _visible() {
      const p = this._pantalla;
      if (p) {
        if (p.classList.contains('hidden')) return false;
        if ((p.id === 'overlay' || p.id === 'progressOverlay') && !p.classList.contains('show')) return false;
        if ((p.id === 'loadingOverlay' || p.id === 'exportOverlay') && !p.classList.contains('abierto')) return false;
      }
      return this.checkVisibility
        ? this.checkVisibility({ visibilityProperty: true, opacityProperty: true, checkVisibilityCSS: true, checkOpacity: true })
        : this.getClientRects().length > 0;
    }

    // Cada vez que la carga aparece: el reloj vuelve a cero y se elige cómo se ve.
    _abre() {
      this._abiertaAntes = true;
      this._inicio = this._antes = performance.now();
      this._p = 0;
      const p = this._pantalla;
      const titulo = p && p.querySelector('.cs-titulo');
      this._arranque = !!p && (p.id === 'premiumLoadingScreen' || (p.id === 'overlay' && /^(Inicializando|Iniciando|Conectando)$/.test(titulo ? titulo.textContent.trim() : '')));
      // classList.toggle solo si cambia: quien observa la clase no debe entrar en ciclo.
      const halo = !!p && p.id === 'overlay' && !this._arranque;
      if (p && p.classList.contains('cs-halo') !== halo) p.classList.toggle('cs-halo', halo);
    }

    // El avance sale del atributo o del ancho de la barra que ya actualiza cada exportación (de="id").
    _avance() {
      if (this.hasAttribute('de')) {
        const barra = this.getRootNode().getElementById(this.getAttribute('de'));
        const n = barra ? parseFloat(barra.style.width) : NaN;
        return n > 0 ? Math.min(100, n) / 100 : null;
      }
      const v = this.getAttribute('avance');
      return v === null ? null : Math.max(0, Math.min(100, Number(v) || 0)) / 100;
    }

    _pintar(ahora) {
      const t = (ahora - this._inicio) / 1000, dt = Math.min(.05, (ahora - this._antes) / 1000);
      this._antes = ahora;
      const meta = this._avance(), hay = meta !== null;
      if (this._barra.hidden === hay) this._barra.hidden = !hay;
      let f;
      if (hay) {
        this._p += (meta - this._p) * Math.min(1, dt * 8);
        const p = this._p;
        this._barra.firstChild.style.width = (p * 100).toFixed(1) + '%';
        f = F.ola;
      } else {
        f = this.hasAttribute('mini') ? F.brisa : F.mixta;
      }
      pintar(this._g, IDS.map((_, i) => (this._quieto ? { a: 1 } : { a: 1, ...f(t, i) })));
    }
  }
  customElements.define('carga-sirevaq', CargaSirevaq);
})();
