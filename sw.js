/**
 * sw.js — Service Worker SIREVAQ
 * Cache-first para activos estáticos. Garantiza disponibilidad offline.
 * Versión: 2026.4
 */

const CACHE_NAME = 'js1-reportes-v2026-506';

// IMPORTANTE: index.html YA NO carga main.js/rda_ui.js/etc. sueltos -- desde que existe
// build-bundle.js carga dist/bundle-head.js y dist/bundle-body.js (empaquetados). Antes
// esta lista precacheaba los archivos sueltos (que ya nadie pide) y dejaba SIN respaldo
// offline a los bundles reales -- si la red fallaba justo al pedirlos, esos <script defer>
// simplemente no cargaban y decenas de funciones (RDA, Jeringas, Concentrado, etc.)
// quedaban indefinidas en silencio (ver Sentry SIREVAQ-X, "resetCsvUploadModal is not a
// function"). Se precachea la ruta SIN "?v=" a propósito: en producción siempre se pide
// con query string (cache-busting), así que Network-First primero intenta red y solo cae
// a este respaldo -- vía el fallback "ignoreSearch" del fetch handler de abajo -- cuando
// la red realmente falla.
const STATIC_ASSETS = [
  './carga_sirevaq.js?v=2027.1',
  './exito_sirevaq.js?v=2026.9',
  './',
  './index.html',
  './dialogos.css',
  './fuentes.css?v=1',
  './dialogos.js', './petalos_confeti.js?v=1',
  './style.css',
  './fondo_sirevaq.js',
  './tailwind_compiled.css',
  './dist/bundle-head.js',
  './dist/bundle-body.js',
  // Diseño actual y lo demás que carga index.html: sin respaldo, un fallo de red dejaba la pantalla anterior
  './sirevaq_storage.js',
  './sirevaq_utils.js',
  './dock_glass.css',
  './ayuda.css',
  './pildoras_botones.css',
  './responsivo_angosto.css',
  './admin_panel.css',
  './cabecera.css',
  './guias_contenido.js',
  './ayuda.js',
  './recorrido.js',
  './a11y_global.js',
  './recordar_panel.js',
  './nav_dock.js',
  './lotes_muestra.js',
  './avisos_muestra.js',
  './pulido_muestra.js',
  './suave_muestra.js',
  './pildoras_botones.js',
  './resumen_muestra.js',
  './previa_muestra.js',
  './header_muestra.js',
  './programaciones_bandeja.js',
  './aviso_programacion.js',
  './recap_anual.js',
  './tarjeta_aviso.js',
  './isla_muestra.js',
  './pildoras_muestra.js',
  './feedback_soporte.js',
  './asistente_alias.js',
  './asistente.js',
  './mobile.html',
  './mobile_style.css',
  './vendor/material-symbols-rounded-mobile.woff2',
  './mobile_main.js',
  './captura_semana.js',
  './mobile_supervision.js',
  './mobile_live_view.js',
  './mobile_supervision_ops.js',
  './mobile_supervision_rda.js',
  './mobile_supervision.css',
  './medal_badges.js',
  './hints.js?v=4',
  './vendor/supabase-js-2.117.2.js',
  './vendor/dexie-3.2.4.min.js',
  './vendor/lucide-1.52.0.min.js',
  './vendor/dayjs-1.11.10.min.js',
  './vendor/just-validate-4.3.0.min.js',
  './vendor/gsap-3.12.5.min.js',
  './vendor/qrcode-generator-2.0.4.js',
  './assets/weather/clear-day.svg',
  './assets/weather/clear-night.svg',
  './assets/weather/partly-cloudy-day.svg',
  './assets/weather/partly-cloudy-night.svg',
  './assets/weather/overcast.svg',
  './assets/weather/fog.svg',
  './assets/weather/drizzle.svg',
  './assets/weather/rain.svg',
  './assets/weather/snow.svg',
  './assets/weather/thunderstorms.svg',
  './assets/weather/thermometer.svg',
  './caducidad_lotes.js',
  './feedback_autoreply.js',
  './perfil_cuenta.js',
  './login_google.js',
  './calendario_capacitaciones.js',
  './diagnostico_unidad.js',
  './pasos.css?v=3',
  './red_frio_campos.js',
  './red_frio_export.js',
  './red_frio.js',
  './Formatos/red_frio_plantilla.xlsx',
  './zonas_panel.js',
  './zonas.html',
  './mi-unidad.html',
  './reloj_servidor.js?v=1',
  './mi_unidad.js',
  './volver.css',
  './zonas.css',
  './zonas_mapa.js',
  './zonas_herramientas.js',
  './zonas_diseno.js',
  './assets/zonas/resumen.json',
  './assets/zonas/escuelas.json',
  './site.webmanifest',
  './favicon.svg',
  './assets/marca/flor.png',
  './assets/marca/palabra_claro.png',
  './assets/marca/palabra_oscuro.png',
  './marca.css?v=1',
  './assets/Seseq_vertical_2025.png',
  './assets/Google-Drive-New-Icon-2026-PNG.png',
  './favicon.ico',
  './favicon-96x96.png',
  './apple-touch-icon.png',
  './web-app-manifest-192x192.png',
  './web-app-manifest-512x512.png',
];

// ── INSTALACIÓN: Pre-cachear activos estáticos ──────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando y cacheando activos estáticos...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cada asset tiene su propio .catch() para que un fallo no aborte la instalación
      return Promise.all(
        STATIC_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[SW] No se pudo cachear: ${url}`, err);
          })
        )
      );
    }).catch((err) => {
      // caches.open puede rechazar (cuota llena, modo privado, almacenamiento bloqueado).
      // El precacheo es solo un respaldo offline: nunca debe hacer fallar la instalación.
      console.warn('[SW] Precacheo omitido:', err);
    }).then(() => {
      console.log('[SW] Instalación completa. Activando inmediatamente...');
      return self.skipWaiting();
    })
  );
});

// ── ACTIVACIÓN: Limpiar cachés obsoletas ────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activado. Limpiando cachés antiguas...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log(`[SW] Eliminando caché obsoleta: ${name}`);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ── FETCH: Estrategia Network-First con caché como respaldo ─────────────────
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Ignorar solicitudes a Supabase, CDNs, y extensiones del navegador
  if (
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('cdnjs.cloudflare.com') ||
    url.hostname.includes('unpkg.com') ||
    url.hostname.includes('raw.githubusercontent.com') ||
    url.hostname.includes('sentry-cdn.com') ||
    url.hostname.includes('sentry.io') ||
    url.hostname.includes('posthog.com') ||
    url.protocol === 'chrome-extension:'
  ) {
    return; // Dejar que el navegador maneje estas peticiones directamente
  }

  // Solo manejar solicitudes GET
  if (event.request.method !== 'GET') return;

  // Librerías de terceros copiadas al proyecto: el nombre lleva la versión (nunca cambian de contenido),
  // así que se sirven de la caché sin esperar a la red. Si no están guardadas, se piden y se guardan.
  if (url.origin === self.location.origin && /\/vendor\/[^/]+\.js$/.test(url.pathname)) {
    event.respondWith(
      caches.match(event.request).catch(() => null).then((hit) => hit || fetch(event.request).then((res) => {
        if (res && res.ok) {
          const copia = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copia)).catch(() => { });
        }
        return res;
      }))
    );
    return;
  }

  event.respondWith(
    // Estrategia: Network First → Caché como respaldo
    // Las páginas (y los datos de Zonas, que no llevan ?v=) se revalidan siempre con el servidor: si no, el navegador
    // puede devolver de su caché una copia vieja de una dirección como zonas.html?u=… o index.html?zonas=1
    fetch(event.request, (event.request.mode === 'navigate' || url.pathname.includes('/assets/zonas/')) ? { cache: 'no-cache' } : undefined)
      .then((networkResponse) => {
        // Si la red responde bien, actualizar caché y devolver respuesta
        if (networkResponse && networkResponse.ok) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Sin red: servir desde caché con matching robusto
        return caches.open(CACHE_NAME).then(async (cache) => {
          // 1. Intento exacto
          let cached = await cache.match(event.request);
          if (cached) return cached;

          // 2. Ignorar query string (activos versionados como main.js?v=XXXX)
          cached = await cache.match(event.request, { ignoreSearch: true });
          if (cached) return cached;

          // 3. Para navegación SPA: buscar index.html por URL absoluta
          if (event.request.mode === 'navigate') {
            const scope = self.registration.scope;
            cached = await cache.match(new URL('./index.html', scope).href);
            if (cached) return cached;

            cached = await cache.match(new URL('./', scope).href);
            if (cached) return cached;
          }

          return new Response('', { status: 404, statusText: 'Offline' });
        });
      })
  );
});
