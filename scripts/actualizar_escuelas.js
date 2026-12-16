/*
 * Actualiza assets/zonas/escuelas.json de punta a punta (lo usa el flujo programado
 * .github/workflows/actualizar_escuelas.yml, y se puede correr a mano):
 *
 *   DENUE_TOKEN=<token> node scripts/actualizar_escuelas.js
 *
 *  1) Baja de los datos abiertos del SIGED (SEP) el Formato 911 «inicio de cursos» MÁS RECIENTE de educación básica
 *     y de media superior, y el Catálogo de Centros de Trabajo (partes 17 a 32, trae Querétaro).
 *  2) Consulta el DENUE de INEGI (scripts/denue_escuelas.js) con el token.
 *  3) Une la matrícula a cada escuela (scripts/sep_matricula.js).
 *  Si cualquier paso falla, termina con error y NO deja el archivo a medias (se restaura el original).
 *  Si hay cambios reales (sin contar la fecha de generación) escribe `cambio=true` en $GITHUB_OUTPUT.
 *
 * Requiere `unzip` en el sistema (viene en los ejecutores de GitHub y en Git para Windows).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const DESTINO = path.join(RAIZ, 'assets', 'zonas', 'escuelas.json');
const API = 'https://api.siged.sep.gob.mx/CoreServices/servicios/archivo/buscarArchivos/grupo=';
const UA = { 'User-Agent': 'Mozilla/5.0' };

// El servidor del SIGED envía su certificado sin el intermedio (Node no lo completa solo, el navegador sí):
// se añade el intermedio público de Entrust. La verificación TLS sigue activa. Vence el 10-dic-2027.
// Origen: http://crt.sectigo.com/EntrustOVTLSIssuingRSACA2.crt
const tls = require('tls');
tls.setDefaultCACertificates([
  ...tls.getCACertificates('default'),
  fs.readFileSync(path.join(__dirname, 'certs', 'entrust-ov-tls-issuing-rsa-ca-2.pem'), 'utf8'),
]);

// el servidor de la SEP a veces corta la conexión: se reintenta
async function pedir(url) {
  let ultimo;
  for (let i = 1; i <= 4; i++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return r; ultimo = new Error(`HTTP ${r.status}`); }
    catch (e) { ultimo = new Error(`${e.message}${e.cause ? ' (' + (e.cause.code || e.cause.message) + ')' : ''}`); }
    console.warn(`Intento ${i} falló: ${ultimo.message}`);
    await new Promise((ok) => setTimeout(ok, 3000 * i));
  }
  throw ultimo;
}
async function listar(grupo) {
  const r = await pedir(`${API}${grupo}&id=`);
  return (await r.json()).datos || [];
}
async function bajarZip(grupo, archivo, carpeta) {
  const r = await pedir(`${API}${grupo}&id=${archivo.idFile}`);
  const j = (await r.json()).datos[0];
  const zip = path.join(carpeta, 'archivo.zip');
  fs.writeFileSync(zip, Buffer.from(j.base64, 'base64'));
  execFileSync('unzip', ['-o', '-q', zip, '-d', carpeta]);
  fs.rmSync(zip);
  const csv = [];
  (function ver(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) ver(p); else if (/\.csv$/i.test(e.name)) csv.push(p); }); })(carpeta);
  if (csv.length !== 1) throw new Error(`${archivo.name}: se esperaba 1 CSV y hay ${csv.length}`);
  return csv[0];
}
const cicloDe = (n) => { const m = String(n).match(/inicio de cursos (\d{4})-(\d{4})/i); return m ? Number(m[1]) : null; };
function masReciente(lista, prefijo) {
  const c = lista.filter((a) => new RegExp(`^${prefijo} inicio de cursos .* CSV\\.zip$`, 'i').test(a.name) && cicloDe(a.name))
    .sort((a, b) => cicloDe(b.name) - cicloDe(a.name));
  if (!c.length) throw new Error(`No hay archivo ${prefijo} del 911 en el SIGED`);
  return c[0];
}
// compara sin la fecha de generación y sin depender del orden en que INEGI devuelve los registros
const sinFecha = (t) => { const j = JSON.parse(t); delete j.generado; j.d = j.d.map((x) => JSON.stringify(x)).sort(); return JSON.stringify(j); };

(async () => {
  if (!process.env.DENUE_TOKEN) throw new Error('Falta DENUE_TOKEN');
  const original = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sep911-'));
  try {
    const lista911 = await listar('DATABI911');
    const eb = masReciente(lista911, 'EB'), ems = masReciente(lista911, 'EMS');
    const cat = (await listar('CCTS')).find((a) => /17_32_CSV\.zip$/i.test(a.name));
    if (!cat) throw new Error('No hay catálogo 17_32 CSV en el SIGED');
    const ciclo = `${cicloDe(eb.name)}-${cicloDe(eb.name) + 1}`;
    if (cicloDe(ems.name) !== cicloDe(eb.name)) console.warn(`Aviso: básica es ${eb.name} y media superior ${ems.name} (ciclos distintos)`);
    console.log(`Ciclo más reciente: ${ciclo} (${eb.name}; ${ems.name}; ${cat.name})`);
    const dir = (n) => { const d = path.join(tmp, n); fs.mkdirSync(d); return d; };
    const cEB = await bajarZip('DATABI911', eb, dir('eb'));
    const cEMS = await bajarZip('DATABI911', ems, dir('ems'));
    const cCAT = await bajarZip('CCTS', cat, dir('cat'));

    execFileSync(process.execPath, [path.join(__dirname, 'denue_escuelas.js')], { stdio: 'inherit', env: process.env });
    execFileSync(process.execPath, [path.join(__dirname, 'sep_matricula.js'), cEB, cEMS, cCAT, ciclo], { stdio: 'inherit' });

    const nuevo = fs.readFileSync(DESTINO, 'utf8');
    const J = JSON.parse(nuevo);
    if (!J.d || J.d.length < 500) throw new Error(`Resultado sospechoso (${J.d && J.d.length} establecimientos)`);
    const cambio = original === null || sinFecha(original) !== sinFecha(nuevo);
    console.log(cambio ? 'Hay cambios en escuelas.json' : 'Sin cambios (solo la fecha)');
    if (!cambio && original !== null) fs.writeFileSync(DESTINO, original);   // no ensuciar el repositorio por una fecha
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `cambio=${cambio}\nciclo=${ciclo}\n`);
  } catch (e) {
    if (original !== null) fs.writeFileSync(DESTINO, original);
    throw e;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e.message || e); process.exit(1); });
