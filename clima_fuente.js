/**
 * clima_fuente.js — De dónde sale el clima de la cabecera (escritorio y móvil).
 * Open-Meteo tiene un límite diario por red: si responde que se agotó, se usa MET Norway. La lectura se guarda
 * unos minutos para pedirla una sola vez entre recargas y pestañas, y la última sirve de respaldo si ambos fallan.
 */
(function () {
  const LLAVE = 'sirevaq_clima';
  const FRESCO = 20 * 60000, VIEJO = 3 * 3600000;
  const LAT = 20.5881, LON = -100.3899;

  const pedir = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  async function openMeteo() {
    const c = (await pedir(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current_weather=true&timezone=America/Mexico_City`)).current_weather;
    return { temp: Math.round(c.temperature), code: c.weathercode, isDay: c.is_day === 1, viento: Math.round(c.windspeed || 0) };
  }

  // Nombre de cielo de MET ("partlycloudy_night", "lightrainshowers_day") → código WMO que ya entiende la app.
  function codigoWMO(s) {
    if (s.includes('thunder')) return 95;
    if (s.includes('snow') || s.includes('sleet')) return 71;
    if (s.includes('rain')) return s.includes('showers') ? 80 : 61;
    return ({ clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45 })[s.split('_')[0]] ?? 2;
  }

  async function metNorway() {
    const d = (await pedir(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${LAT}&lon=${LON}`)).properties.timeseries;
    const t = d.find((x) => Date.parse(x.time) >= Date.now() - 3600000) || d[0];
    const cielo = String(t.data.next_1_hours?.summary?.symbol_code || t.data.next_6_hours?.summary?.symbol_code || '');
    const hora = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Mexico_City' }));
    return {
      temp: Math.round(t.data.instant.details.air_temperature),
      code: codigoWMO(cielo),
      isDay: cielo.endsWith('_night') ? false : cielo.endsWith('_day') ? true : hora >= 7 && hora < 19,
      viento: Math.round((t.data.instant.details.wind_speed || 0) * 3.6),
    };
  }

  const leer = () => { try { return JSON.parse(localStorage.getItem(LLAVE)); } catch (_) { return null; } };
  let enCurso = null;

  async function consultar() {
    const guardado = leer();
    const edad = guardado ? Date.now() - guardado.t : Infinity;
    if (edad >= 0 && edad < FRESCO) return guardado.c;
    for (const fuente of [openMeteo, metNorway]) {
      try {
        const c = await fuente();
        if (!Number.isFinite(c.temp)) continue;
        try { localStorage.setItem(LLAVE, JSON.stringify({ t: Date.now(), c })); } catch (_) { }
        return c;
      } catch (e) {
        console.warn(`Clima (${fuente.name}):`, e.message);
      }
    }
    return edad >= 0 && edad < VIEJO ? guardado.c : null;
  }

  // Devuelve { temp, code, isDay, viento } o null. Varias llamadas a la vez comparten la misma consulta.
  window.SirevaqClimaFuente = () => enCurso || (enCurso = consultar().finally(() => { enCurso = null; }));
})();
