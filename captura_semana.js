/**
 * Calendario de la captura de consumibles y existencia de biológicos (escritorio y móvil).
 *
 * Desde el lunes 4-ene-2027 es UNA captura por semana (lunes a domingo), abierta cualquier día y fechada el viernes
 * de esa semana, como influenza; la semana que cae en dos meses cuenta para el mes de su viernes.
 * Lo anterior no cambia: se capturaba jueves y viernes, fechado el día de la captura.
 * La base repite la regla (supabase/captura_semanal.sql). Fechas en formato AAAA-MM-DD.
 */
(function (root) {
  "use strict";

  const DESDE = "2027-01-04";

  const aDate = (ymd) => new Date(`${String(ymd).slice(0, 10)}T12:00:00Z`);
  const suma = (ymd, n) => { const d = aDate(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dow = (ymd) => aDate(ymd).getUTCDay(); // 0 = domingo ... 5 = viernes
  const local = (ymd) => new Date(`${ymd}T12:00:00`); // para isMexicanHoliday, que lee la fecha local

  const esSemanal = (ymd) => String(ymd).slice(0, 10) >= DESDE;
  const lunes = (ymd) => suma(ymd, -((dow(ymd) + 6) % 7));
  const viernes = (ymd) => suma(lunes(ymd), 4);
  const domingo = (ymd) => suma(lunes(ymd), 6);

  /** Fecha con que se guarda y se busca la captura hecha el día `ymd`. */
  const fecha = (ymd) => (esSemanal(ymd) ? viernes(ymd) : String(ymd).slice(0, 10));

  /** Límite superior de una consulta «hasta hoy»: la captura de esta semana va fechada en su viernes. */
  const tope = (hoy) => (esSemanal(hoy) && viernes(hoy) > hoy ? viernes(hoy) : hoy);

  /** ¿Se puede capturar el día `ymd`? tipo: "CONS" | "BIO" (existencia). `feriado(Date)` solo cuenta antes del arranque. */
  function abierta(ymd, tipo, feriado) {
    if (esSemanal(ymd)) return true;
    const d = dow(ymd);
    if (d === 4 || d === 5) return true;
    if (d !== 3 || !feriado || !feriado(local(suma(ymd, 1)))) return false;
    return tipo === "CONS" || feriado(local(suma(ymd, 2)));
  }

  /**
   * Fechas que representan cada semana esperada entre `ini` y `fin`: los viernes; antes del arranque, los jueves
   * para consumibles. La semana en curso entra desde el lunes, si su viernes cae en el mismo mes que `fin`.
   */
  function anclas(ini, fin, tipo) {
    let hasta = fin;
    const v = viernes(fin);
    if (esSemanal(fin) && v > fin && v.slice(0, 7) === fin.slice(0, 7)) hasta = v;
    // Regla anterior: un jueves ya cuenta la existencia de ese viernes
    else if (!esSemanal(fin) && tipo === "BIO" && dow(fin) === 4) hasta = suma(fin, 1);
    const out = [];
    for (let d = ini; d <= hasta; d = suma(d, 1)) {
      const esperado = esSemanal(d) ? 5 : (tipo === "CONS" ? 4 : 5);
      if (dow(d) === esperado) out.push(d);
    }
    return out;
  }

  /** Las semanas que tocan en el mes «AAAA-MM» (el total contra el que se mide el cumplimiento). */
  function semanasDelMes(mes, tipo) {
    const [y, m] = mes.split("-").map(Number);
    const ultimo = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    return anclas(`${mes}-01`, ultimo, tipo).filter((d) => d.slice(0, 7) === mes);
  }

  /** Fechas en que puede estar guardada la captura de la semana de `ancla`. */
  function ventana(ancla, tipo, feriado) {
    if (esSemanal(ancla)) return [0, 1, 2, 3, 4, 5, 6].map((n) => suma(lunes(ancla), n));
    if (tipo === "CONS") {
      const out = [ancla, suma(ancla, 1)];
      if (feriado && feriado(local(ancla))) out.push(suma(ancla, -1));
      return out;
    }
    const jueves = suma(ancla, -1);
    const out = [ancla, jueves];
    if (feriado && feriado(local(ancla)) && feriado(local(jueves))) out.push(suma(jueves, -1));
    return out;
  }

  const api = { DESDE, esSemanal, lunes, viernes, domingo, fecha, tope, abierta, anclas, semanasDelMes, ventana };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CapturaSemanal = api;
})(typeof window !== "undefined" ? window : globalThis);
