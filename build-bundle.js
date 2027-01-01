/**
 * Junta y comprime (sin reescribir nada) los scripts locales de SIREVAQ.
 *
 * Que SI hace: concatenar los archivos en el MISMO orden en que hoy se cargan
 * en index.html, y correr el minificador de esbuild (quita espacios/comentarios
 * y acorta nombres de variables locales). Nada de conversion a TypeScript, nada
 * de módulos ES, nada de cambiar la sintaxis del código.
 *
 * Que NO hace: no toca index.html. El resultado se escribe en dist/ y hay que
 * verificarlo (ver index.bundled-test.html + npm test) antes de usarlo en produccion.
 */
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const DIST_DIR = path.join(__dirname, 'dist');

// Mismo orden exacto en el que index.html los carga hoy (ver <head>, linea ~362-371).
// pdf_assets.js (imagenes base64 del PDF de Resguardo) se excluye a proposito:
// main.js ahora lo carga bajo demanda (ver ensurePdfAssetsLoaded) solo cuando
// se exporta ese PDF, en vez de pesar en el bundle de cada carga de la app.
const GROUP_HEAD = [
  'offline_db.js',
  'medal_badges.js',
  'stock_predictor.js',
  'export_manager.js',
  'pinol_assets.js',
  'feedback_autoreply.js',
  'perfil_cuenta.js',
  'calendario_capacitaciones.js',
  'red_frio_campos.js', // Diagnóstico de red de frío: campos y reglas (antes que export y panel)
  'red_frio_export.js',
  'red_frio.js',
  'zonas_panel.js', // panel Zonas: comunidades y colonias de cada unidad (el mapa es zonas.html)
  'desabasto_center.js', // antes que main.js: main.js usa window.DesabastoCenter al cargar
  'pinol_ruta.js', // armador de la ruta de Pinol; main.js lo usa solo al operar, no al cargar
  'clima_fuente.js', // antes que main.js: de dónde sale el clima (con respaldo si un servicio falla)
  'esqueleto.js', // antes que main.js: carga con la forma de la pantalla (cargaEnPanel)
  'caducidad_lotes.js', // cuándo mostrar el día de caducidad en la captura de existencias (móvil lo carga suelto)
  'captura_semana.js', // captura semanal de consumibles y existencias (antes que main.js; móvil lo carga suelto)
  'main.js',
  'dock_glass.js',
  'influenza_reglas.js',
  'influenza_reparto.js',
  'covid_frascos.js',
  'covid_captura.js',
  'covid_captura_ui.js',
  'influenza_metas_export.js',
  'influenza_meta_logro_export.js',
  'covid_metas_export.js',
  'influenza_module.js',
  'captura_insights.js',
  'captura_insights_ui.js',
  'pedido_municipal.js', // captura municipal del pedido de una unidad (no cuenta como su cumplimiento); main.js lo usa en el Resumen de captura
  'sis_csv.js',
  'sis_export_module.js',
  'sis_aviso_envio.js',
];

// Mismo orden exacto en el que index.html los carga hoy (final del <body>, linea ~7752-7755).
const GROUP_BODY = [
  'rda_calculator.js',
  'rda_parser.js',
  'proyeccion_consumo.js', // antes que param_calculator.js: el modo «Proyección inteligente» lo usa
  'param_calculator.js',
  'jeringas_calculator.js',
  'auditoria_console.js',
  'rda_analisis.js', // lectura analítica del avance RDA (puro, también lo prueba Node)
  'rda_lectura_ui.js',
  'rda_pdf.js', // dibujo vectorial del PDF de Indicadores (antes de rda_ui)
  'rda_ui.js',
  'unidades_admin.js', // Admin › Unidades (bajas, CLUES, rutas)
  'sis_anio_nuevo.js', // asistente de año nuevo del Mapeador SIS (lectura del CE-H pura; Node la prueba)
  'concentrado_motor.js', // cálculo puro del panel Concentrado de Aplicaciones (también lo prueba Node)
  'concentrado_ui.js',
];

// Scripts grandes de BIOVAC y Jurisdicción: cada uno se minifica POR SEPARADO (no se concatenan, así el orden y los
// nombres globales quedan igual) y biovac.html / biovac_jurisdiccion.html cargan la copia de dist/biovac/.
// Si editas uno de estos, corre `node build-bundle.js` (tests/dist-al-dia.spec.js falla si dist/ quedó atrasado).
const SUELTOS_BIOVAC = [
  'biovac_ui.js',
  'sis06p_biovac_module.js',
  'municipal_guiado.js',
  'sis06p_dashboard_module.js',
  'sis06p_concentrado_municipal_module.js',
  'biovac_export_excel.js',
  'conciliacion_biologico.js',
  'tutoriales_sis.js',
  'diagnostico_sis.js',
  'biovac_jurisdiccion_ui.js',
];

async function minificarSuelto(file) {
  const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
  const { code } = await esbuild.transform(source, {
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    pure: ['console.log', 'console.debug', 'console.info'],
  });
  return code;
}

function concatGroup(files) {
  return files
    .map((file) => {
      const content = fs.readFileSync(path.join(__dirname, file), 'utf8');
      // ";\n" entre archivos evita que un archivo sin punto y coma final
      // se pegue con una linea del siguiente (Automatic Semicolon Insertion).
      return `/* ---- ${file} ---- */\n${content}\n;`;
    })
    .join('\n');
}

// Escritura atomica (archivo temporal + rename): un servidor local (Live Server) que sirva el bundle mientras
// se reconstruye ya no entrega un archivo a medias («Unexpected end of input»).
// En Windows el rename falla con EPERM si un servidor local (Live Server, npx serve) o el antivirus tiene el destino
// abierto: se reintenta, luego se copia encima y, si tampoco se puede, el build FALLA (antes quedaba el bundle viejo en
// dist/ y el cambio no llegaba al navegador sin ningun aviso).
const escribirAtomico = (destino, contenido) => {
  const tmp = `${destino}.tmp`;
  fs.writeFileSync(tmp, contenido);
  let ultimo = null;
  for (let i = 0; i < 4; i++) {
    try { fs.renameSync(tmp, destino); return; } catch (e) {
      ultimo = e;
      if (e.code !== 'EPERM' && e.code !== 'EBUSY') throw e;
      const hasta = Date.now() + 250 * (i + 1);
      while (Date.now() < hasta) { /* espera corta antes de reintentar */ }
    }
  }
  try {
    fs.copyFileSync(tmp, destino);
    fs.unlinkSync(tmp);
  } catch (e) {
    throw new Error(`No se pudo actualizar ${destino} (${ultimo && ultimo.code}). Cierra el servidor local que lo tiene abierto y vuelve a correr el build: SIN esto el navegador sigue con el bundle anterior.`);
  }
};
async function buildGroup(name, files) {
  const source = concatGroup(files);
  const result = await esbuild.transform(source, {
    minify: true,
    // Sin "target": esbuild no baja de version ni reescribe sintaxis,
    // solo minifica (espacios, comentarios, nombres de variables locales).
    sourcefile: name,
    sourcemap: 'external',
    legalComments: 'none',
    // Quita solo console.log/debug/info de produccion (ruido y fuga de datos en la
    // consola del usuario); warn/error se conservan para diagnostico y Sentry.
    pure: ['console.log', 'console.debug', 'console.info'],
  });

  escribirAtomico(path.join(DIST_DIR, `${name}.js.map`), result.map);
  escribirAtomico(path.join(DIST_DIR, `${name}.js`), `${result.code}
//# sourceMappingURL=${name}.js.map`);

  const originalSize = Buffer.byteLength(source, 'utf8');
  const finalSize = Buffer.byteLength(result.code, 'utf8');
  console.log(
    `[build-bundle] ${name}.js: ${files.length} archivos, ${(originalSize / 1024).toFixed(0)} KB -> ${(finalSize / 1024).toFixed(0)} KB`
  );
}

async function main() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  await buildGroup('bundle-head', GROUP_HEAD);
  await buildGroup('bundle-body', GROUP_BODY);
  fs.mkdirSync(path.join(DIST_DIR, 'biovac'), { recursive: true });
  for (const file of SUELTOS_BIOVAC) {
    const code = await minificarSuelto(file);
    escribirAtomico(path.join(DIST_DIR, 'biovac', file), code);
    console.log(`[build-bundle] biovac/${file}: ${(fs.statSync(path.join(__dirname, file)).size / 1024).toFixed(0)} KB -> ${(Buffer.byteLength(code) / 1024).toFixed(0)} KB`);
  }
  console.log('[build-bundle] Listo. Revisa dist/. index.html de produccion NO fue tocado.');
}

module.exports = { SUELTOS_BIOVAC, minificarSuelto };

if (require.main === module) {
  main().catch((err) => {
    console.error('[build-bundle] Error:', err);
    process.exit(1);
  });
}
