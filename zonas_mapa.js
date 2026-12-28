
let D = null, E = null;
const PALSAT = ['#fde047','#c4b5fd','#fca5a5','#7dd3fc','#f9a8d4','#e2e8f0','#6ee7b7','#fdba74','#93c5fd','#5eead4'];   // sobre la imagen satelital los tonos fuertes se pierden
const PAL = ['#d99a0b','#7c5ce6','#d9463e','#0ea5e9','#db2777','#64748b','#10b981','#b45309','#2563eb','#0f9d8a'];
const DARK = document.documentElement.classList.contains('dark');
const $ = s => document.querySelector(s);
const nf = n => Math.round(n).toLocaleString('es-MX');
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const claveNom = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const sum = a => a.reduce((x,y)=>x+y,0);
const IC_GO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
const IC_X = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/></svg>';
const st = {clues:null, w:'edad', sel:null, pend:null, edit:null, f:'todas', q:''};
// Ícono de centro de salud: punto pequeño de lejos, cruz médica al acercar (clase z-cerca en el mapa); 'yo' = tu unidad, 'vec' = vecinos
// zona libre del mapa: el panel flotante (escritorio) o la hoja inferior (teléfono) tapan una parte; lo que se enfoque debe quedar en el resto
window.ZPAD = (extraAbajo = 0) => {
  const w = window.innerWidth, ph = (document.querySelector('.side') || {}).offsetWidth || 0, sinPanel = document.body.classList.contains('sin-panel');
  if (w > 980) return { paddingTopLeft: [(sinPanel ? 0 : ph + 24) + 24, 150], paddingBottomRight: [84, 84 + extraAbajo] };
  return { paddingTopLeft: [16, 118], paddingBottomRight: [60, 168 + extraAbajo] };
};
const CRUZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3.5h4V10h6.5v4H14v6.5h-4V14H3.5v-4H10z"/></svg>';
const icoCentro = (clase='') => L.divIcon({ className:'cs-ico '+clase, html:'<i>'+CRUZ+'</i>', iconSize:[0,0] });
let store = {}, map, drawn, drawnMulti, draftLayer, pinLayer, comLayer, unitMk, uniLayer, agebLayer, mzLayer, layerDe = {}, trazo = null;

const U = () => D.unidades.find(u=>u.clues===st.clues);
const EU = () => E.unidades[st.clues];
const cols = () => (store[st.clues] = store[st.clues]||[]);
const uid = () => 'c' + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

// ---------- geometria
function inRing(lat, lng, r){ let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i], b=r[j];
  if(((a[1]>lng)!==(b[1]>lng)) && (lat < (b[0]-a[0])*(lng-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
function area(r){ let s=0; for(let i=0,j=r.length-1;i<r.length;j=i++) s+=(r[j][1]*r[i][0]-r[i][1]*r[j][0]); return Math.abs(s/2); }
const ringsOf = c => c.rings || [c.ring];
function bbox(r){ let a=1e9,b=1e9,c=-1e9,d=-1e9; r.forEach(p=>{a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1]);}); return [a,b,c,d]; }
const SRC = () => D.pts.concat(D.locs);
function compute(list){
  const P = list.map(c=>({id:c.id, rs:ringsOf(c).map(r=>({r,bb:bbox(r)})), ar:sum(ringsOf(c).map(area)), viv:0, p02:0, sp02:0, sp35:0, pobsin:0, n:0}));
  if(!P.length) return {};
  for(const p of SRC()){
    let best=null;
    for(const q of P){ const [lat,lng]=[p[1],p[0]];
      if(q.rs.some(o=>lat>=o.bb[0]&&lat<=o.bb[2]&&lng>=o.bb[1]&&lng<=o.bb[3]&&inRing(lat,lng,o.r)) && (!best||q.ar<best.ar)) best=q; }
    if(best){ best.viv+=p[2]; best.p02+=p[3]; best.sp02+=p[3]*p[5]/100; best.sp35+=p[4]*p[5]/100; best.pobsin+=p[6]*p[5]/100; best.n++; }
  }
  return Object.fromEntries(P.map(q=>[q.id,q]));
}
function lrm(vals, total){ const s=sum(vals); if(!total||!s) return vals.map(()=>0);
  const q=vals.map(v=>v/s*total), f=q.map(Math.floor); let r=Math.round(total-sum(f));
  q.map((v,i)=>[v-f[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,r).forEach(([,i])=>f[i]++); return f; }

// ---------- reparto: ERO (poblacion oficial por localidad) + colonias dibujadas dentro de la ciudad
function zonas(){
  const u=U(), e=EU(), drawnList=cols(), sd=compute(drawnList);
  const rows=e.filas.map((r,i)=>Object.assign({i},r));
  const A=sum(rows.map(r=>r.a||0))||1;
  const divs=rows.filter(r=>r.d&&!r.g).sort((a,b)=>b.a-a.a);
  const host=drawnList.length?divs[0]:null;
  const cov=host?sum(drawnList.map(c=>sd[c.id].pobsin))/host.a:1;   // cobertura de lo dibujado frente a la rebanada urbana del ERO
  const Z=[];
  rows.forEach(r=>{
    const share=(r.a||0)/A;
    if(host && r.i===host.i && cov<0.8){
      // cobertura baja: cada colonia recibe solo lo que le toca por su población real; el resto queda sin delimitar
      drawnList.forEach(c=>{ const f=share*sd[c.id].pobsin/host.a; Z.push({tipo:'COL',id:c.id,nombre:c.nombre,row:r,sd:sd[c.id],sh:{m1:f,a1:f,a4:f},prov:true}); });
      const rest=share*(1-cov); Z.push({tipo:'CIU',id:'r'+r.i,nombre:r.n+' · resto sin delimitar',row:r,sh:{m1:rest,a1:rest,a4:rest},resto:true});
    } else if(host && r.i===host.i){
      const W=g=>drawnList.map(c=>{const s=sd[c.id]; return st.w==='viv'?s.viv:(g==='a4'?s.sp35:s.sp02);});
      const w={m1:W('m1'),a1:W('a1'),a4:W('a4')}, sm={m1:sum(w.m1)||1,a1:sum(w.a1)||1,a4:sum(w.a4)||1};
      drawnList.forEach((c,k)=>Z.push({tipo:'COL',id:c.id,nombre:c.nombre,row:r,sd:sd[c.id],sh:{m1:share*w.m1[k]/sm.m1,a1:share*w.a1[k]/sm.a1,a4:share*w.a4[k]/sm.a4}}));
    } else{ const ciu=r.d&&!r.g; Z.push({tipo:ciu?'CIU':'LOC',id:'r'+r.i,nombre:ciu?r.n+' · parte que atiende la unidad':r.n,row:r,sh:{m1:share,a1:share,a4:share}}); }
  });
  [['m1',0],['a1',1],['a4',2]].forEach(([g,gi])=>{ const P=u.pob[gi]; const q=lrm(Z.map(z=>P*z.sh[g]),P); Z.forEach((z,k)=>{(z.est=z.est||{})[g]=q[k];}); });
  return {Z,A,host,cov,sd,e};
}

// ---------- mapa
function initMap(){
  map = L.map('map',{preferCanvas:true,zoomControl:false,zoomSnap:.25,zoomDelta:.5,wheelPxPerZoomLevel:90}).setView([20.6,-100.4],11);
  L.control.zoom({position:'bottomright',zoomInTitle:'Acercar',zoomOutTitle:'Alejar'}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© colaboradores de OpenStreetMap · INEGI · Servicios de Salud del Estado de Querétaro'}).addTo(map);
  agebLayer = L.geoJSON(D.agebs,{style:{color:DARK?'#94a3b8':'#64748b',weight:1,fill:false,dashArray:'3 3'},
    onEachFeature:(f,l)=>l.bindTooltip(`AGEB ${f.properties.a} · ${nf(f.properties.v)} viv`,{sticky:true})});
  mzLayer = L.layerGroup(); map.createPane('paneMz').style.zIndex=390; window.mzCv=L.canvas({padding:.3,pane:'paneMz'});   // plano propio y bajo el de las colonias: su canvas no debe tapar sus clics
  uniLayer = L.layerGroup(); D.unidades.filter(u=>!u.mov).forEach(u=>L.marker([u.lat,u.lon],{icon:icoCentro(),bubblingMouseEvents:true,keyboard:false}).bindTooltip(u.unidad,{direction:'top',offset:[0,-8]}).addTo(uniLayer));
  uniLayer.addTo(map);
  const zc=()=>map.getContainer().classList.toggle('z-cerca',map.getZoom()>=14); map.on('zoomend',zc); zc();
  comLayer = L.featureGroup().addTo(map);
  draftLayer = L.featureGroup().addTo(map);
  pinLayer = L.layerGroup().addTo(map);
  drawn = new L.FeatureGroup().addTo(map);
  drawnMulti = new L.FeatureGroup().addTo(map);
  const T=L.drawLocal;
  T.draw.handlers.polygon.tooltip={start:'Clic en una esquina de la colonia',cont:'Clic en la siguiente esquina',end:'Clic en el primer punto para cerrar'};
  // En pantallas táctiles Leaflet.draw 1.0.4 duplica cada toque y cierra el contorno antes de tiempo
  L.Draw.Polyline.prototype._onTouch = L.Util.falseFn;
  map.on(L.Draw.Event.CREATED,e=>{ const nombre=st.pend||'Colonia nueva'; const c={id:uid(),nombre,ero:nombre,ring:ringOf(e.layer),ok:true};
    st.pend=null; trazo=null; cols().push(c); saveStore(); const it=items().todos.find(x=>x.m&&x.m.id===c.id); st.sel=it?it.key:claveDe(c); paint(true); enfocar(); });
  map.on(L.Draw.Event.DRAWSTOP,()=>{ trazo=null; st.pend=null; pintarAccion(); pintarHint(); });
  map.on('zoomend moveend',vis); vis();
}
const ringOf = l => { let r=l.getLatLngs(); if(Array.isArray(r[0])) r=r[0]; return r.map(p=>[+p.lat.toFixed(6),+p.lng.toFixed(6)]); };
function vis(){ const z=map.getZoom(); const on=$('#vMz').checked && z>=14;
  mzLayer.clearLayers();
  if(on){ if(!map.hasLayer(mzLayer)) mzLayer.addTo(map);
    const bd=map.getBounds().pad(.25), ink=DARK?'#f8fafc':'#0f172a';   // solo las manzanas a la vista
    D.pts.forEach(p=>{ if(bd.contains([p[1],p[0]])) L.circleMarker([p[1],p[0]],{renderer:window.mzCv,radius:Math.max(2,Math.min(7,Math.sqrt(p[2])/1.6)),weight:0,fillColor:ink,fillOpacity:.38,interactive:false}).addTo(mzLayer); }); }
  else if(map.hasLayer(mzLayer)) map.removeLayer(mzLayer);
  if($('#vAgeb').checked){ if(!map.hasLayer(agebLayer)) agebLayer.addTo(map);} else if(map.hasLayer(agebLayer)) map.removeLayer(agebLayer);
  if($('#vUni').checked){ if(!map.hasLayer(uniLayer)) uniLayer.addTo(map);} else if(map.hasLayer(uniLayer)) map.removeLayer(uniLayer); }

// ---------- qué colonias tiene la unidad y en qué estado está cada una
//   ok = lista · rev = borrador guardado sin confirmar · bor = borrador sin usar · pin = por dibujar (con punto de referencia) · pend = por dibujar
const EST_TXT = { ok:'Lista', rev:'Revisar borrador', bor:'Revisar borrador', pin:'Por dibujar', pend:'Por dibujar' };
const geoDe = c => c.d ? JSON.stringify(c.d.r) : c.o ? JSON.stringify(c.o) : '';
const GLIFO = {
  ok:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="currentColor"/><path d="M5.2 9.2l2.6 2.6 5-5.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bor:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3.2 2.6"/></svg>',
  pin:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="9" r="2.8" fill="currentColor"/></svg>',
  pend:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2"/></svg>' };
GLIFO.rev = GLIFO.bor;
const estHtml = k => `<span class="est ${k}">${GLIFO[k]}${EST_TXT[k]}</span>`;
const claveDe = c => 'm'+c.id;
function items(){
  const e=EU(), list=cols(), por=new Map(list.map(m=>[claveNom(m.ero||m.nombre),m])), usadas=new Set(), mismos={};
  e.colonias.forEach(c=>{ const g=geoDe(c); if(g) (mismos[g]=mismos[g]||[]).push(c.n); });
  const delEro=e.colonias.map((c,i)=>{ const m=por.get(claveNom(c.n)); if(m) usadas.add(m.id);
    const k=m?((m.ok||!m.src)?'ok':'rev'):(c.d||c.o)?'bor':c.pt?'pin':'pend';
    return {key:'i'+i,i,c,m,k,nombre:c.n,gemelas:(mismos[geoDe(c)]||[]).filter(n=>n!==c.n)}; });
  const extras=list.filter(m=>!usadas.has(m.id)).map(m=>({key:claveDe(m),m,k:(m.ok||!m.src)?'ok':'rev',nombre:m.nombre,extra:true,gemelas:[]}));
  return {delEro,extras,todos:[...delEro,...extras]};
}
const itemSel = I => I.todos.find(x=>x.key===st.sel)||null;

// ---------- pintar
function paint(redraw=true, fit=false){
  const u=U(), R=zonas(), Z=R.Z, e=R.e, I=items();
  window.__R=R;
  window.__Z=Z; window.__I=I;
  if(redraw){
    comLayer.clearLayers();
    Z.filter(z=>z.tipo==='LOC' && z.row.g).forEach(z=>{
      const g=z.row.g, col='#0f9d8a';
      const lay = g.type==='Point' ? L.circleMarker([g.coordinates[1],g.coordinates[0]],{radius:Math.max(6,Math.min(18,Math.sqrt(z.row.a||1)/3)),color:'#fff',weight:2,fillColor:col,fillOpacity:.9})
                                   : L.geoJSON({type:'Feature',geometry:g},{style:{color:col,weight:2,fillColor:col,fillOpacity:.25}});
      lay.bindTooltip(`${esc(z.nombre)} (comunidad con límite de INEGI)`,{sticky:true}); comLayer.addLayer(lay); });
    drawn.clearLayers(); drawnMulti.clearLayers(); draftLayer.clearLayers(); pinLayer.clearLayers(); layerDe={};
    I.todos.forEach((it,n)=>{
      const SAT=!!window.__zSat, col=SAT?PALSAT[n%PALSAT.length]:PAL[n%PAL.length], pick=()=>{ if(!st.pend && !st.edit) elegir(it.key); };
      if(it.m){ const rs=ringsOf(it.m), multi=rs.length>1, borr=it.k==='rev';
        const l=L.polygon(multi?rs.map(r=>[r]):rs[0],{color:col,weight:(borr?2:2.5)+(SAT?1.5:0),dashArray:borr?'6 4':null,fillColor:col,fillOpacity:SAT?.4:.26}); l._cid=it.m.id;
        l.bindTooltip(esc(it.nombre),{sticky:true}); l.on('click',pick); (multi?drawnMulti:drawn).addLayer(l); layerDe[it.key]=l; }
      else if(it.k==='bor'){ const rs=it.c.d?it.c.d.r:[it.c.o.slice(0,-1)];
        const l=L.polygon(rs.length>1?rs.map(r=>[r]):rs[0],{color:SAT?'#7dd3fc':'#0284c7',weight:SAT?3.5:2,dashArray:'6 4',fillColor:'#0ea5e9',fillOpacity:SAT?.3:.14});
        l.bindTooltip(esc(it.nombre)+' · borrador',{sticky:true}); l.on('click',pick); draftLayer.addLayer(l); layerDe[it.key]=l; }
      else if(it.k==='pin'){ const l=L.circleMarker(it.c.pt,{radius:7,color:'#fff',weight:2,fillColor:'#d99a0b',fillOpacity:1});
        l.bindTooltip(esc(it.nombre)+(it.c.cp?' · CP '+it.c.cp+' (aproximado)':''),{sticky:true}); l.on('click',pick); pinLayer.addLayer(l); layerDe[it.key]=l; } });
    if(unitMk) map.removeLayer(unitMk);
    unitMk=L.marker([u.lat,u.lon],{icon:icoCentro(u.mov?'yo mov':'yo'),bubblingMouseEvents:true,keyboard:false,zIndexOffset:900}).bindTooltip(u.mov?u.unidad+' (centro de su ruta)':u.unidad,{direction:'top',offset:[0,-12]}).addTo(map);
  }
  resaltar();
  pintarGuia(I); pintarChips(I); pintarLista(I); pintarAccion(I,Z); pintarHint(); pintarPoblacion(Z,e,u);
  if(window.ZonasHerr) ZonasHerr.alPintar(I);   // herramientas extra del mapa (zonas_herramientas.js)
  if(fit) fitUnit();
}
function resaltar(){
  const hay=!!st.sel;
  Object.entries(layerDe).forEach(([k,l])=>{ const on=k===st.sel;
    if(l.getLatLngs){ const b=l._b||(l._b={w:l.options.weight,f:l.options.fillOpacity});
      l.setStyle({weight:on?5:(hay?1.2:b.w),fillOpacity:on?.42:(hay?.04:b.f),opacity:on?1:(hay?.4:1)}); }
    else l.setStyle({radius:on?11:(hay?5:7),fillOpacity:hay&&!on?.4:1,opacity:hay&&!on?.5:1});
    if(on&&l.bringToFront) l.bringToFront(); });
}
function enfocar(){ const l=layerDe[st.sel]; if(!l){ fitUnit(); return; }
  const m=$('#modo'), abajo=(m.hidden||getComputedStyle(m).position!=='absolute')?0:m.offsetHeight+24;
  const b=l.getBounds?l.getBounds().pad(.35):l.getLatLng().toBounds(500);
  const pz=ZPAD(Math.min(abajo,map.getSize().y*.4));
  map.flyToBounds(b,Object.assign({maxZoom:17,duration:.75,easeLinearity:.2},pz)); pulso(); }
let pulsoId=0;
function pulso(){
  const l=layerDe[st.sel]; if(!l||!l.setStyle||!l.getLatLngs||window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const id=++pulsoId, w0=5, t0=performance.now();
  (function paso(t){ if(id!==pulsoId||layerDe[st.sel]!==l) return; const k=(t-t0)/1100;
    if(k>=1){ l.setStyle({weight:w0,fillOpacity:.42}); return; }
    const o=Math.sin(k*Math.PI*2*2)*.5+.5; l.setStyle({weight:w0+o*3.5,fillOpacity:.42+o*.14}); requestAnimationFrame(paso); })(t0);
}
function elegir(key){
  cancelarTrazo(); const habiaAjuste=!!st.edit; st.edit=null; st.sel=key;
  if(key) $('#queEs').open=false;
  paint(habiaAjuste); enfocar(); verFila();
  if(key && window.innerWidth<=980) $('.mapcard').scrollIntoView({block:'start',behavior:'smooth'});
}
function verFila(){ const f=$('.fila.on'), l=f&&f.closest('.lst'); if(!l) return;
  const a=f.getBoundingClientRect(), b=l.getBoundingClientRect(); if(a.top<b.top||a.bottom>b.bottom) l.scrollTop+=a.top-b.top-(b.height-a.height)/2; }
function cancelarTrazo(){ if(trazo){ try{ trazo.disable(); }catch(e){} } trazo=null; st.pend=null; }
function fitUnit(){ const u=U(), e=EU(); let b=L.latLngBounds([[u.lat,u.lon],[u.lat,u.lon]]);
  [draftLayer,drawn,drawnMulti].forEach(g=>{ if(g.getLayers().length) b.extend(g.getBounds()); });
  // los puntos de referencia lejanos no deben alejar el mapa: solo entran los que caen cerca de lo ya dibujado
  const cerca=b.pad(.6); pinLayer.getLayers().forEach(x=>{ if(cerca.contains(x.getLatLng())) b.extend(x.getLatLng()); });
  if(!e.colonias.length && comLayer.getLayers().length) b.extend(comLayer.getBounds());
  if(b.getSouthWest().equals(b.getNorthEast())) map.setView([u.lat,u.lon],14,{animate:false}); else map.fitBounds(b.pad(.12),Object.assign({animate:false},ZPAD())); }

function pintarGuia(I){
  const n=I.delEro.length, ok=I.delEro.filter(x=>x.k==='ok').length, conf=I.delEro.filter(x=>x.k==='bor'||x.k==='rev').length, dib=n-ok-conf;
  $('#gT').textContent=U().unidad;
  $('#listaCard').hidden=!n && !I.extras.length;
  $('#queEs').hidden=!n; $('#ayudaBtn').hidden=!n; $('#anillo').hidden=!n; $('.cuenta').hidden=!n; $('#guia .bar').hidden=!n;
  if(!n){ $('#gP').textContent=EU().filas.length?'Esta unidad solo atiende comunidades que ya tienen su límite oficial de INEGI. No hay colonias que dibujar.':'La microrregionalización 2025 no asigna colonias a esta unidad.'; $('#pobCard').open=true; return; }
  $('#nOk').textContent=ok; $('#nConf').textContent=conf; $('#nDib').textContent=dib;
  $('#bOk').style.width=(100*ok/n)+'%';
  const pc=Math.round(100*ok/n); $('#anillo').style.setProperty('--p',pc); $('#anilloTxt').textContent=pc+'%'; $('#anillo').setAttribute('aria-label',`${ok} de ${n} colonias listas`);
  $('#gP').innerHTML=ok===n?`<b>Terminaste:</b> las ${n} colonias están listas.`:`<b>${ok} de ${n}</b> colonias listas.`;
}
function pintarChips(I){
  const n=I.delEro.length, c=k=>I.delEro.filter(x=>k.includes(x.k)).length;
  const defs=[['todas','Todas',n],['conf','Por revisar',c(['bor','rev'])],['dib','Por dibujar',c(['pin','pend'])],['ok','Listas',c(['ok'])]];
  $('#chips').innerHTML=defs.map(([k,t,v])=>`<button type="button" class="filtro" data-f="${k}" aria-pressed="${st.f===k}">${t}<b>${v}</b></button>`).join('');
}
const filaHtml = it => { const notas=[];
  if(it.k==='bor'&&it.c.d&&it.c.d.an) notas.push(`en INEGI aparece como «${esc(it.c.d.an)}»`);
  if(it.k==='bor'&&it.gemelas.length) notas.push(`mismo borrador que «${esc(it.gemelas.join('», «'))}»`);
  return `<button type="button" class="fila ${st.sel===it.key?'on':''}" data-sel="${esc(it.key)}" aria-pressed="${st.sel===it.key}"><span class="nom">${esc(it.nombre)}${notas.length?`<small>${notas.join(' · ')}</small>`:''}</span>${estHtml(it.k)}</button>`; };
const enBusqueda = it => !st.q || claveNom(it.nombre).includes(claveNom(st.q));
const directos = I => I.delEro.filter(x=>x.k==='bor' && !x.gemelas.length);   // borradores que se pueden confirmar de golpe
function pintarLista(I){
  const f=st.f, pasa=it=>f==='todas'||(f==='conf'&&(it.k==='bor'||it.k==='rev'))||(f==='dib'&&(it.k==='pin'||it.k==='pend'))||(f==='ok'&&it.k==='ok');
  const filas=I.delEro.filter(it=>pasa(it)&&enBusqueda(it)), lst=$('#lst'), arriba=lst.scrollTop;
  const foco=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.sel:null;
  lst.innerHTML=filas.map(filaHtml).join('') || `<div class="vacio">${st.q?'Ninguna colonia coincide con la búsqueda.':I.delEro.length?'No hay colonias en este grupo.':''}</div>`;
  lst.scrollTop=arriba;
  const extras=I.extras.filter(enBusqueda), nb=directos(I).length;
  let ex='';
  if(extras.length) ex+=`<h3>Agregadas por tu unidad</h3><div class="lst">${extras.map(filaHtml).join('')}</div>`;
  if(!RO){ ex+=`<button type="button" class="btn sec mini" data-act="agregar">Agregar una colonia que no está en la lista</button>`;
    if(nb>1) ex+=`<button type="button" class="enlace" data-act="todos">Confirmar ${nb} borradores sin revisarlos</button>`; }
  $('#extra').innerHTML=ex;
  if(foco){ const b=document.querySelector(`.fila[data-sel="${foco}"]`); if(b) b.focus({preventScroll:true}); }
}
const siguientePorRevisar = I => { const l=I.delEro, i=l.findIndex(x=>x.key===st.sel);
  for(let n=1;n<=l.length;n++){ const x=l[(i+n+l.length)%l.length]; if((x.k==='bor'||x.k==='rev') && x.key!==st.sel) return x; } return null; };
function pintarAccion(I,Z){
  I=I||window.__I; Z=Z||window.__Z; const box=$('#accion'); const it=itemSel(I);
  const b=(act,txt,cls)=>RO?'':`<button type="button" class="btn ${cls||''}" data-act="${act}">${txt}</button>`;
  const cerrar='<button type="button" class="btn ghost" data-cerrar>Cerrar</button>';
  const solo=RO?'<p class="nota">Tu perfil es de consulta: puedes ver la información, pero no cambiarla.</p>':'';
  const W=(eti,h,cuerpo)=>`<p class="eti">${eti}</p><h3>${h}</h3>${cuerpo}`;
  const modo=(kick,nombre,linea,botones)=>{ const m=$('#modo'); m.hidden=!kick;
    m.innerHTML=kick?`<div class="q"><span class="kick">${kick}</span><b>${nombre}</b>${linea?`<small>${linea}</small>`:''}</div><div class="btns">${botones}</div>`:'';
    $('.mapcard').classList.toggle('editando',!!kick); };
  const nombre=it?esc(it.nombre):'';
  const gemela=it&&it.gemelas.length?`«${esc(it.gemelas.join('», «'))}»`:'';
  if(st.pend){ box.dataset.k='dib';
    modo('Modo dibujo',`«${esc(st.pend)}»`,'Clic en cada esquina de la colonia. Al final pulsa Terminar.',b('terminar','Terminar','pri')+b('deshacer','Quitar último punto')+b('cancelar','Cancelar','ghost'));
    box.innerHTML=W('Estás dibujando',`Dibujando «${esc(st.pend)}»`,`<ol><li>Haz <b>clic en cada esquina</b> de la colonia, en el mapa.</li><li>Si te equivocas, pulsa <b>Quitar último punto</b>.</li><li>Con tres puntos o más, pulsa <b>Terminar</b>.</li></ol>`); return; }
  if(st.edit){ box.dataset.k='aj';
    modo('Modo ajuste',`«${nombre}»`,'Arrastra los puntos blancos del contorno.',b('guardarAjuste','Guardar ajuste','pri')+b('descartarAjuste','Descartar','ghost'));
    box.innerHTML=W('Estás ajustando',`Ajustando «${nombre}»`,'<p>Arrastra cada punto blanco hasta donde va. Los puntos más tenues, a la mitad de cada lado, agregan una esquina.</p>'); return; }
  if(!it){ modo(null); const nb=I.delEro.filter(x=>x.k==='bor'||x.k==='rev').length;
    box.dataset.k='nada'; box.innerHTML=W('Siguiente paso','Elige una colonia',`<p>Toca una colonia de la lista, o su contorno o punto en el mapa. Aquí te digo qué hacer con ella.</p>${nb&&!RO?`<p class="aviso">${nb===1?'Hay <b>1</b> colonia con borrador':`Hay <b>${nb}</b> colonias con borrador`} por revisar. Es lo más rápido: solo comparas y confirmas.</p>${b('sig','Revisar la primera','pri')}`:''}${solo}`); return; }
  box.dataset.k=it.k;
  if(it.k==='bor'||it.k==='rev'){ const an=it.k==='bor'&&it.c.d&&it.c.d.an;
    const fuente=(it.m?it.m.src==='osm':!it.c.d)?'de OpenStreetMap':'del directorio de negocios de INEGI';
    modo('Modo revisión · borrador',`«${nombre}»`,gemela?`Ojo: ${gemela} tiene este mismo contorno.`:'¿El contorno punteado se parece a la colonia real?',b(it.k==='bor'?'conf':'confm','Sí, confirmar','pri')+b(it.k==='bor'?'dib':'dibm','No, la dibujo yo')+cerrar);
    box.innerHTML=W('Revisa el borrador',`Revisa «${nombre}»`,`<p>En el mapa, el contorno de <b>línea punteada</b> es un borrador calculado con datos ${fuente}. Compáralo con la colonia real y usa los botones que están sobre el mapa.</p>${an?`<p class="aviso">En INEGI esta colonia aparece como «${esc(an)}». Confirma que es la misma.</p>`:''}${gemela?`<p class="aviso">${gemela} tiene exactamente el mismo borrador. Si son colonias distintas, confirma solo la que corresponde y dibuja la otra.</p>`:''}${solo}`); return; }
  if(it.k==='pin'||it.k==='pend'){
    modo('Falta dibujarla',`«${nombre}»`,it.k==='pin'?'El punto naranja es solo una referencia aproximada.':'Todavía no sabemos dónde está: búscala en el mapa.',b('dib','Empezar a dibujar','pri')+cerrar);
    box.innerHTML=W('Falta dibujarla',`Dibuja «${nombre}»`,`${it.k==='pin'?`<p>El <b>punto naranja</b> del mapa es solo una referencia aproximada${it.c.cp?` (código postal ${esc(it.c.cp)})`:''}: la colonia está cerca de ahí.</p>`:'<p>Todavía no sabemos dónde está. Búscala en el mapa (puedes acercar y alejar).</p>'}${RO?'':'<ol><li>Pulsa <b>Empezar a dibujar</b> (sobre el mapa).</li><li>Haz <b>clic en cada esquina</b> de la colonia.</li><li>Pulsa <b>Terminar</b>.</li></ol>'}${solo}`); return; }
  const z=it.m&&Z.find(z=>z.tipo==='COL'&&z.id===it.m.id), sig=siguientePorRevisar(I), simple=it.m&&!!it.m.ring;
  const repetida=it.gemelas.length&&it.m&&I.delEro.some(x=>x.key!==it.key&&x.m&&JSON.stringify(ringsOf(x.m))===JSON.stringify(ringsOf(it.m)));
  modo('Colonia lista ✓',`«${nombre}»`,repetida?`Ojo: ${gemela} tiene este mismo contorno.`:'',(sig?b('sig','Siguiente por revisar','pri'):'')+(simple?b('ajustar','Ajustar contorno'):'')+b('quitar','Quitar','d')+cerrar);
  box.innerHTML=W('Marcada',`«${nombre}» está lista ✓`,`${z?`<p>Población estimada: <b>${z.est.m1}</b> menores de 1 año · <b>${z.est.a1}</b> de 1 año · <b>${z.est.a4}</b> de 4 años${z.prov?' (cifra provisional: faltan colonias por marcar)':''}.</p>`:''}${repetida?`<p class="aviso">${gemela} quedó con el mismo contorno: la población se le asigna solo a una. Quita o corrige la que no corresponda.</p>`:''}${!RO&&!simple?'<p class="nota">Este contorno tiene varias partes. Para corregirlo, pulsa Quitar y dibújalo de nuevo.</p>':''}${solo}`);
}
function pintarHint(){
  $('#maphint').textContent=st.pend?'Dibujando: clic en cada esquina; al final, Terminar.':st.edit?'Ajustando el contorno.':'Toca un contorno o un punto del mapa para elegir una colonia, o búscala en la lista.';
}
function pintarPoblacion(Z,e,u){
  $('#tiles').innerHTML=[[u.pob[0],'Menor de 1 año'],[u.pob[1],'1 año'],[u.pob[2],'4 años']].map(([b,s])=>`<div class="tile"><span class="v">${nf(b)}</span><span class="l">${s}</span></div>`).join('');
  const nombre=z=>z.tipo==='LOC'?z.nombre:z.tipo==='CIU'?(z.resto?'Resto de la ciudad (sin marcar)':z.nombre):z.nombre;
  $('#tabla tbody').innerHTML=Z.map(z=>`<tr><td>${esc(nombre(z))}</td><td>${z.est.m1}</td><td>${z.est.a1}</td><td>${z.est.a4}</td></tr>`).join('');
  const R=window.__R, aplica=!!(R&&R.host&&R.cov>=0.8&&cols().length>1);   // solo cambia algo cuando lo dibujado cubre la ciudad
  $('#sW').hidden=!aplica; if(aplica) seg($('#sW'),{edad:'Repartir por niños sin IMSS/ISSSTE',viv:'Repartir por viviendas'},'w');
  $('#tot').textContent=cols().length?'Las cifras suman exactamente la población oficial de la unidad.':'Aún no hay colonias confirmadas: la parte de la ciudad se muestra junta.';
}
function seg(el,opts,k){ el.innerHTML=Object.entries(opts).map(([v,t])=>`<button type="button" aria-pressed="${st[k]===v}" data-v="${v}">${t}</button>`).join(''); el.onclick=ev=>{const b=ev.target.closest('button'); if(!b) return; st[k]=b.dataset.v; paint(false);}; }
// una sola parte se guarda como «ring» (así se puede ajustar sin recargar la página)
function sugerida(c){ if(c.d) return Object.assign({id:uid(),nombre:c.n,ero:c.n,src:'denue',an:c.d.an||undefined,ok:true}, c.d.r.length===1?{ring:c.d.r[0]}:{rings:c.d.r}); if(c.o) return {id:uid(),nombre:c.n,ero:c.n,ring:c.o.slice(0,-1),src:'osm',ok:true}; return null; }

// ---------- acciones
function trazar(nombre){ if(RO) return; cancelarTrazo();
  trazo=new L.Draw.Polygon(map,{allowIntersection:false,showArea:false,drawError:{color:'#d9463e',message:'Las líneas no pueden cruzarse'},shapeOptions:{weight:3,color:'#d99a0b'}});
  st.pend=nombre; trazo.enable(); pintarAccion(); pintarHint();
  map.invalidateSize(); $('.mapcard').scrollIntoView({block:'start',behavior:'smooth'}); }
function quitarM(m){ store[st.clues]=cols().filter(k=>k.id!==m.id); saveStore(); }
function preguntar({titulo,texto,ok,peligro,campo}){
  return new Promise(res=>{ const d=$('#dlg');
    d.innerHTML=`<form method="dialog"><h3>${esc(titulo)}</h3>${texto?`<p>${esc(texto)}</p>`:''}${campo?`<input type="text" maxlength="160" required autocomplete="off" aria-label="${esc(campo)}" placeholder="${esc(campo)}">`:''}<div class="btns"><button class="btn ${peligro?'peligro':'pri'}" value="si">${esc(ok)}</button><button class="btn sec" value="no" formnovalidate>Cancelar</button></div></form>`;
    d.returnValue='';
    d.addEventListener('close',()=>res(d.returnValue==='si'?(campo?d.querySelector('input').value.trim():true):null),{once:true});
    d.showModal(); });
}
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-cerrar]')){ elegir(null); return; }
  const fb=e.target.closest('[data-f]'); if(fb){ st.f=fb.dataset.f; $('#lst').scrollTop=0; pintarChips(window.__I); pintarLista(window.__I); return; }
  const sl=e.target.closest('[data-sel]'); if(sl){ elegir(sl.dataset.sel); return; }
  const a=e.target.closest('[data-act]'); if(!a || RO) return;
  const I=items(), it=itemSel(I), act=a.dataset.act;
  if(act==='sig'){ const x=siguientePorRevisar(I); if(x) elegir(x.key); }
  else if(act==='conf'&&it&&it.k==='bor'){ const n=sugerida(it.c); cols().push(n); saveStore(); st.sel=it.key; paint(true); enfocar(); }
  else if(act==='confm'&&it&&it.m){ it.m.ok=true; saveStore(); paint(true); }
  else if(act==='dib'&&it&&!it.m) trazar(it.c.n);
  else if(act==='dibm'&&it&&it.m){ const nombre=it.m.ero||it.m.nombre; quitarM(it.m); paint(true); trazar(nombre); }
  else if(act==='terminar'&&trazo){ if((trazo._markers||[]).length<3){ estado('Marca al menos tres puntos antes de terminar.', true); return; } estado(''); trazo.completeShape(); }
  else if(act==='deshacer'&&trazo) trazo.deleteLastVertex();
  else if(act==='cancelar'){ cancelarTrazo(); pintarAccion(); pintarHint(); }
  else if(act==='ajustar'&&it&&it.m&&it.m.ring){ const l=layerDe[st.sel]; if(!l) return; st.edit=it.m.id; l.setStyle({dashArray:null,fillOpacity:.2,weight:3}); l.editing.enable(); pintarAccion(); pintarHint(); map.fitBounds(l.getBounds().pad(.08),Object.assign({maxZoom:18},ZPAD($('#modo').offsetHeight))); }
  else if(act==='guardarAjuste'&&it&&it.m&&st.edit){ const l=layerDe[st.sel]; it.m.ring=ringOf(l); l.editing.disable(); st.edit=null; saveStore(); paint(true); enfocar(); }
  else if(act==='descartarAjuste'){ const l=layerDe[st.sel]; if(l&&l.editing) l.editing.disable(); st.edit=null; paint(true); enfocar(); }
  else if(act==='quitar'&&it&&it.m){ if(await preguntar({titulo:`¿Quitar el contorno de «${it.nombre}»?`,texto:'Podrás volver a marcarla después.',ok:'Quitar contorno',peligro:true})){ quitarM(it.m); paint(true); enfocar(); } }
  else if(act==='todos'){ const falt=directos(I);
    if(falt.length && await preguntar({titulo:`¿Confirmar ${falt.length} borradores sin revisarlos?`,texto:'Los contornos son una estimación y pueden estar mal. Los que se repiten entre dos colonias no se incluyen: esos revísalos uno por uno.',ok:'Confirmar todos'})){
      falt.forEach(x=>{ const n=sugerida(x.c); if(n) cols().push(n); }); saveStore(); st.sel=null; paint(true,true); } }
  else if(act==='agregar'){ const nombre=await preguntar({titulo:'¿Cómo se llama la colonia?',texto:'Después la dibujas en el mapa.',ok:'Empezar a dibujar',campo:'Nombre de la colonia'});
    if(!nombre) return;
    const ya=items().todos.find(x=>claveNom(x.nombre)===claveNom(nombre));
    if(ya){ estado(`«${ya.nombre}» ya está en la lista.`, true); elegir(ya.key); } else { st.sel=null; paint(false); trazar(nombre.slice(0,160)); } }
});
$('#buscar').addEventListener('input',e=>{ st.q=e.target.value.trim(); $('#lst').scrollTop=0; pintarLista(window.__I); });
try{ if(localStorage.getItem('zonas-queEs')==='1') $('#queEs').open=true; }catch(e){}
$('#queEs').addEventListener('toggle',()=>{ $('#ayudaBtn').setAttribute('aria-expanded',String($('#queEs').open)); try{ localStorage.setItem('zonas-queEs',$('#queEs').open?'1':'0'); }catch(e){} });
$('#ayudaBtn').addEventListener('click',()=>{ const q=$('#queEs'); q.open=!q.open; if(q.open) q.scrollIntoView({block:'nearest',behavior:'smooth'}); });
['vAgeb','vMz','vUni'].forEach(id=>$('#'+id).addEventListener('change',vis));
$('#uni').addEventListener('change',async e=>{ cancelarTrazo(); st.clues=e.target.value; st.sel=null; st.edit=null; st.q=''; st.f='todas'; $('#buscar').value=''; if(!(await cargarUnidad(st.clues))) return; paint(true,true); });
$('#theme').addEventListener('click',()=>{ try{ localStorage.setItem('sirevaq-theme', DARK?'light':'dark'); }catch(e){} location.reload(); });
$('#clr').addEventListener('click',async()=>{ $('#mas').open=false; if(RO) return; if(!cols().length){ estado('Esta unidad no tiene colonias marcadas.'); return; }
  if(await preguntar({titulo:`¿Quitar las ${cols().length} colonias marcadas en ${U().unidad}?`,texto:'Esto no se puede deshacer.',ok:'Quitar todo',peligro:true})){ cancelarTrazo(); st.edit=null; store[st.clues]=[]; saveStore(); st.sel=null; paint(true); } });
document.addEventListener('click',e=>{ const m=$('#mas'); if(m.open && !m.contains(e.target)) m.open=false; });
$('#exp').addEventListener('click',()=>{ $('#mas').open=false;
  const out={version:1,fecha:new Date().toISOString().slice(0,10),unidades:{}};
  Object.entries(store).forEach(([cl,list])=>{ if(!list.length) return; const u=D.unidades.find(u=>u.clues===cl);
    out.unidades[cl]={unidad:u?u.unidad:cl,colonias:list.map(c=>({nombre:c.nombre,geojson:{type:'Feature',properties:{nombre:c.nombre},geometry:ringsOf(c).length>1?{type:'MultiPolygon',coordinates:ringsOf(c).map(r=>[[...r.map(p=>[p[1],p[0]]),[r[0][1],r[0][0]]]])}:{type:'Polygon',coordinates:[[...ringsOf(c)[0].map(p=>[p[1],p[0]]),[ringsOf(c)[0][0][1],ringsOf(c)[0][0][0]]]]}},ero:c.ero||null,src:c.src||null,ok:!!c.ok}))}; });
  dl('colonias_dibujadas.json',JSON.stringify(out,null,1),'application/json'); });
$('#csv').addEventListener('click',()=>{ $('#mas').open=false; const u=U(), Z=zonas().Z;
  const h=['Unidad','Tipo','Zona','Sin seguridad social (microrregionalización 2025)','Habitantes (microrregionalización 2025)','<1 año','1 año','4 años','Ruta (subsede/LAI)','Centro de salud más cercano'];
  const rows=Z.map(z=>[u.unidad,z.tipo==='COL'?'Colonia (marcada)':z.tipo==='CIU'?'Ciudad (sin marcar)':'Comunidad INEGI',z.nombre,Math.round(z.row.a),Math.round(z.row.p),z.est.m1,z.est.a1,z.est.a4,z.row.ru||'',z.row.cs||'']);
  dl(`poblacion_zonas_${u.clues}.csv`,aCsv([h,...rows]),'text/csv'); });
$('#lista').addEventListener('click',()=>{ $('#mas').open=false; const u=U(), e=EU(), I=items();
  const rows=[]; e.filas.forEach(f=>{ rows.push([u.unidad,(f.d&&!f.g)?'Zona urbana':'Comunidad'+(f.ru?' ('+f.ru+')':''),f.n,Math.round(f.p),(f.d&&!f.g)?'Se reparte entre las colonias':'Automática (límite de INEGI)']); });
  I.todos.forEach(x=>rows.push([u.unidad,x.extra?'Colonia agregada':'Colonia',x.nombre,'',EST_TXT[x.k]]));
  const h=['Unidad','Tipo','Nombre','Habitantes (microrregionalización 2025)','Estado'];
  dl(`lo_que_le_toca_${u.clues}.csv`,aCsv([h,...rows]),'text/csv'); });
function celda(v){ let s=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; }
const aCsv = filas => '\ufeff'+filas.map(a=>a.map(celda).join(',')).join('\n');
function dl(name,txt,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }

// ---------- SIREVAQ: sesión, permisos y guardado en la base (tabla zonas_colonias)
const SB_URL = 'https://utclfqjietlxzlorxhrs.supabase.co';
const SB_KEY = 'sb_publishable_0QwQuFL1ruoURS8zkBl_Uw_bLH1X0ZH';
const TABLA = 'zonas_colonias';
const ROLES_LEEN = ['ADMIN', 'JURISDICCIONAL', 'VISUALIZADOR_JURISDICCIONAL', 'MUNICIPAL', 'UNIDAD', 'CARAVANAS'];
const ROLES_ESCRIBEN = ['ADMIN', 'JURISDICCIONAL', 'MUNICIPAL', 'UNIDAD', 'CARAVANAS'];
const ROL_TXT = { ADMIN: 'Administrador', JURISDICCIONAL: 'Jurisdicción', VISUALIZADOR_JURISDICCIONAL: 'Solo lectura', MUNICIPAL: 'Municipal', UNIDAD: 'Unidad', CARAVANAS: 'Caravanas' };
let db = null, ME = null, RO = false;
const synced = {};              // clues -> Map(id -> firma) de lo que ya está en la base
const dirty = new Set();
let timer = null, volando = null, apagar = null;

const normM = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
const sig = c => JSON.stringify([c.nombre, c.ero || null, c.src || null, !!c.ok, ringsOf(c)]);
const filaDe = (c, clues) => ({ id: c.id, clues, nombre: String(c.nombre || '').slice(0, 160) || 'Colonia', ero: c.ero || null, src: c.src || null, ok: !!c.ok,
  geom: { rings: ringsOf(c) }, updated_by: (ME && ME.usuario) || null });
function deFila(r) {
  const rs = (r.geom && r.geom.rings) || [];
  const c = { id: r.id, nombre: r.nombre, ero: r.ero || undefined, src: r.src || undefined, ok: r.ok || undefined };
  return rs.length > 1 ? Object.assign(c, { rings: rs }) : Object.assign(c, { ring: rs[0] || [] });
}
function estado(msg, mal) {
  const s = $('#sync'); if (!s) return; clearTimeout(apagar);
  s.textContent = msg || ''; s.classList.toggle('err', !!mal);
  if (msg && !/^(Guardando|Cargando|No se pudo guardar)/.test(msg)) apagar = setTimeout(() => { s.textContent = ''; s.classList.remove('err'); }, mal ? 5000 : 2500);
}

function noCargo() {
  $('#app').hidden = true; const c = $('#cargando'); c.hidden = false;
  c.innerHTML = '<div><p>No se pudieron cargar las colonias de la unidad. Revisa tu conexión.</p><button type="button" class="btn" id="reint">Reintentar</button> <a class="sq-volver" href="index.html?zonas=1">Volver a SIREVAQ</a></div>';
  $('#reint').addEventListener('click', () => location.reload());
}
// Si la lectura falla no se deja marcar: se vería todo vacío y se duplicarían colonias
async function cargarUnidad(clues) {
  if (store[clues] && synced[clues]) return true;
  estado('Cargando colonias…');
  const { data, error } = await db.from(TABLA).select('id,nombre,ero,src,ok,geom').eq('clues', clues).order('created_at').limit(1000);
  if (error) { estado(''); noCargo(); return false; }
  store[clues] = (data || []).map(deFila);
  synced[clues] = new Map(store[clues].map(c => [c.id, sig(c)]));
  estado('');
  return true;
}
function saveStore() {
  if (RO || !st.clues) return;
  dirty.add(st.clues); estado('Guardando…');
  clearTimeout(timer); timer = setTimeout(vaciar, 700);
}
function vaciar() {
  if (volando) return volando;
  clearTimeout(timer);
  volando = (async () => {
    let fallo = false;
    while (dirty.size && !fallo) {
      const clues = dirty.values().next().value; dirty.delete(clues);
      const foto = (store[clues] || []).map(c => ({ id: c.id, firma: sig(c), fila: filaDe(c, clues) }));
      const prev = synced[clues] || new Map();
      const subir = foto.filter(x => prev.get(x.id) !== x.firma).map(x => x.fila);
      const ids = new Set(foto.map(x => x.id));
      const borrar = [...prev.keys()].filter(id => !ids.has(id));
      try {
        if (subir.length) { const { error } = await db.from(TABLA).upsert(subir, { onConflict: 'id' }); if (error) throw error; }
        if (borrar.length) { const { error } = await db.from(TABLA).delete().eq('clues', clues).in('id', borrar); if (error) throw error; }
        synced[clues] = new Map(foto.map(x => [x.id, x.firma]));
      } catch (e) { fallo = true; dirty.add(clues); console.warn('zonas: no se pudo guardar', e); }
    }
    volando = null;
    if (fallo) { estado('No se pudo guardar. Se reintentará; no cierres la página.', true); timer = setTimeout(vaciar, 8000); }
    else estado('Guardado en SIREVAQ');
  })();
  return volando;
}
const pendiente = () => !RO && (dirty.size > 0 || !!volando);
window.addEventListener('online', () => { if (dirty.size) vaciar(); });
window.addEventListener('beforeunload', e => { if (pendiente()) { e.preventDefault(); e.returnValue = ''; } });
// «Volver» termina de guardar antes de salir
$('#volver').addEventListener('click', async e => {
  if (!pendiente()) return;
  e.preventDefault(); const destino = e.currentTarget.href;
  await vaciar(); if (!pendiente()) location.href = destino;
});

function misMunicipios(p) {
  let raw = p.municipios_allowed || p.municipio_asignado || p.municipio || '';
  if (typeof raw === 'string') raw = raw.replace(/[\[\]"]/g, '').split(',');
  return (raw || []).map(normM).filter(m => m && m !== '*');
}
async function unidadesPermitidas() {
  const muns = [...new Set(D.unidades.map(u => u.mun))];
  const todas = D.unidades.filter(u => E.unidades[u.clues]).sort((a, b) => muns.indexOf(a.mun) - muns.indexOf(b.mun) || String(a.clues).localeCompare(String(b.clues)));
  const r = ME.rol;
  if (r === 'UNIDAD' || r === 'CARAVANAS') return todas.filter(u => u.clues === ME.clues);
  if (r === 'MUNICIPAL') {
    const mm = misMunicipios(ME); let porClues = null;
    try { const { data } = await db.from('unidades').select('clues,municipio').in('clues', todas.map(u => u.clues)); if (data && data.length) porClues = new Map(data.map(x => [x.clues, normM(x.municipio)])); } catch (e) { /* se usa el municipio de los datos */ }
    return todas.filter(u => { const m = porClues ? porClues.get(u.clues) : normM(u.mun); return m && mm.some(x => m === x || m.includes(x) || x.includes(m)); });
  }
  return todas;
}

// ---------- arranque
async function arrancar() {
  const fin = (msg) => { const c = $('#cargando'); c.textContent = msg; };
  try {
    db = window.supabase.createClient(SB_URL, SB_KEY);
    const { data: { session } } = await db.auth.getSession();
    if (!session) { location.replace('index.html'); return; }
    const { data: p, error: pe } = await db.from('perfiles').select('id,usuario,rol,clues,activo,municipio,municipio_asignado,municipios_allowed').eq('id', session.user.id).maybeSingle();
    if (pe || !p || String(p.activo).toUpperCase() !== 'SI') { fin('Tu sesión no tiene acceso. Vuelve a SIREVAQ e inicia sesión.'); return; }
    ME = Object.assign({}, p, { rol: String(p.rol || '').toUpperCase() });
    if (!ROLES_LEEN.includes(ME.rol)) { fin('Tu perfil no tiene acceso a esta sección.'); return; }
    RO = !ROLES_ESCRIBEN.includes(ME.rol);
    document.body.classList.toggle('ro', RO);
    if (RO) $('#clr').hidden = true;   // solo consulta: ni siquiera se ofrece «Quitar todo lo dibujado»
    const rt = $('#rolTag'); rt.hidden = false; rt.textContent = (ROL_TXT[ME.rol] || ME.rol) + (RO ? ' · solo consulta' : '');
    const base = 'assets/zonas/'; const pedir = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(f); return r.json(); };
    [D, E] = await Promise.all([pedir('dibujo.json'), pedir('ero.json')]);
  } catch (e) { console.warn(e); fin('No se pudieron cargar los datos. Revisa tu conexión y vuelve a intentar.'); return; }
  const lista = await unidadesPermitidas();
  if (!lista.length) { $('#cargando').innerHTML = '<div><p>La microrregionalización 2025 no asigna colonias a las unidades de tu perfil.</p><a class="sq-volver" href="index.html?zonas=1">Volver a SIREVAQ</a></div>'; return; }
  initMap();
  const por = {}; lista.forEach(u => (por[u.mun] = por[u.mun] || []).push(u));
  $('#uni').innerHTML = Object.entries(por).map(([m, l]) => `<optgroup label="${esc(m)}">${l.map(u => `<option value="${u.clues}">${esc(u.unidad)}</option>`).join('')}</optgroup>`).join('');
  let q = null; try { q = new URLSearchParams(location.search).get('u'); } catch (e) { /* sin parámetro */ }
  st.clues = (q && lista.some(u => u.clues === q.toUpperCase())) ? q.toUpperCase() : lista[0].clues;
  $('#uni').value = st.clues;
  if (lista.length === 1) $('#uni').disabled = true;
  if (!(await cargarUnidad(st.clues))) return;
  $('#cargando').hidden = true; $('#app').hidden = false;
  map.invalidateSize(); paint(true, true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
