/*
 * Genera assets/zonas/escuelas.json con las escuelas de educación básica, media superior, especial y
 * combinadas (SCIAN 6111) y las guarderías (6244) del DENUE de Querétaro.
 *
 *   DENUE_TOKEN=<token> node scripts/denue_escuelas.js
 *
 * El token (gratis, https://www.inegi.org.mx/app/api/denue/tokenVerify/tokenverify.html) se lee del entorno:
 * NO se guarda en el archivo generado ni en git. Los datos son públicos (INEGI).
 */
const fs = require('fs');
const path = require('path');

const TOKEN = process.env.DENUE_TOKEN;
if (!TOKEN) { console.error('Falta DENUE_TOKEN'); process.exit(1); }
const BASE = 'https://www.inegi.org.mx/app/api/denue/v1/consulta';
const TIPOS = ['Preescolar', 'Primaria', 'Secundaria', 'Media superior', 'Educación especial', 'Varios niveles', 'Guardería'];

function tipoDe(clase) {
  const c = String(clase);
  if (c === '624411' || c === '624412') return 6;
  if (c.startsWith('61111')) return 0;
  if (c.startsWith('61112')) return 1;
  if (c.startsWith('61113') || c.startsWith('61114')) return 2;
  if (c.startsWith('61115') || c.startsWith('61116')) return 3;
  if (c.startsWith('61117')) return 5;
  if (c.startsWith('61118')) return 4;
  return -1;
}

async function pagina(ruta, ini, fin) {
  const r = await fetch(`${BASE}/BuscarAreaAct/22/0/0/0/0/0/${ruta}/0/0/${ini}/${fin}/0/${TOKEN}`);
  if (!r.ok) throw new Error(`DENUE ${r.status}`);
  const t = await r.text();
  return t.trim() ? JSON.parse(t) : [];
}
async function todo(ruta) {
  let out = [];
  for (let ini = 1; ; ini += 1000) {
    const p = await pagina(ruta, ini, ini + 999);
    out = out.concat(p);
    if (p.length < 1000) return out;
  }
}

(async () => {
  const bruto = [...await todo('611/0'), ...await todo('624/6244')];
  const vistos = new Set(), d = [];
  for (const x of bruto) {
    const t = tipoDe(x.CLASE_ACTIVIDAD_ID);
    const lat = Number(x.Latitud), lng = Number(x.Longitud);
    if (t < 0 || !isFinite(lat) || !isFinite(lng) || vistos.has(x.Id)) continue;
    vistos.add(x.Id);
    const calle = [x.Tipo_vialidad, x.Calle, x.Num_Exterior].filter(Boolean).join(' ').trim();
    d.push([+lat.toFixed(6), +lng.toFixed(6), t, /sector público|del sector público/i.test(x.Clase_actividad) || /público/i.test(x.Clase_actividad) ? 1 : 0,
      String(x.Nombre || x.Razon_social || '').trim(), String(x.Colonia || '').trim(), calle,
      String(x.Estrato || '').trim(), String(x.Telefono || '').trim(), String(x.Fecha_Alta || '').trim()]);
  }
  d.sort((p, q) => p[0] - q[0] || p[1] - q[1] || String(p[4]).localeCompare(String(q[4])));   // orden estable entre corridas
  // d[i] = [lat, lng, tipo, pública(1)/privada(0), nombre, colonia, calle, personal ocupado (estrato), teléfono, fecha de alta]
  const salida = { generado: new Date().toISOString().slice(0, 10), fuente: 'INEGI, DENUE', tipos: TIPOS, d };
  const destino = path.join(__dirname, '..', 'assets', 'zonas', 'escuelas.json');
  fs.writeFileSync(destino, JSON.stringify(salida));
  const por = {}; d.forEach((r) => { por[TIPOS[r[2]]] = (por[TIPOS[r[2]]] || 0) + 1; });
  console.log(`${d.length} establecimientos →`, destino, por);
})().catch((e) => { console.error(e); process.exit(1); });
