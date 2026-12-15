// ExcelJS y JSZip SOLO cuando se van a usar (BIOVAC y Jurisdicción). Antes entraban con <script defer> y el navegador las
// procesaba en cada apertura aunque nadie exportara. Mismo contrato que window.ensureLibsLoaded del portal (main.js), que
// es el que ya llaman sis_csv.js, paralelos_sis.js y conciliacion_biologico.js.
(function (root) {
  'use strict';
  if (root.ensureLibsLoaded) return;

  const LIBS = {
    exceljs: { url: 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js', global: 'ExcelJS' },
    jszip: { url: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', global: 'JSZip' }
  };
  const enCurso = {};

  function cargar(nombre) {
    const lib = LIBS[nombre];
    if (!lib) return Promise.reject(new Error('Librería desconocida: ' + nombre));
    if (root[lib.global]) return Promise.resolve();
    if (!enCurso[nombre]) {
      enCurso[nombre] = new Promise((ok, mal) => {
        const s = document.createElement('script');
        s.src = lib.url;
        s.onload = () => ok();
        s.onerror = () => {
          delete enCurso[nombre];   // sin conexión: el siguiente clic lo vuelve a intentar
          s.remove();
          mal(new Error('No cargó la librería de Excel. Revisa tu conexión e inténtalo de nuevo.'));
        };
        document.head.appendChild(s);
      });
    }
    return enCurso[nombre];
  }

  root.ensureLibsLoaded = (...nombres) => Promise.all(nombres.map(cargar));

  // Con la página ya quieta se DESCARGAN (sin ejecutarlas, no gasta procesador) para que el service worker las tenga
  // guardadas y exportar siga funcionando con la conexión caída.
  root.addEventListener('load', () => {
    const bajar = () => Object.values(LIBS).forEach((lib) => {
      const l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = lib.url;
      document.head.appendChild(l);
    });
    if (root.requestIdleCallback) root.requestIdleCallback(bajar, { timeout: 8000 });
    else setTimeout(bajar, 4000);
  });
})(window);
