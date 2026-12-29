const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Exportar mientras la vista cargaba sacaba las cifras del esquema anterior con el título del nuevo
const src = fs.readFileSync(path.join(__dirname, '..', 'rda_ui.js'), 'utf8').replace(/\r\n/g, '\n');
const ini = src.indexOf('let _rdaEnCurso');
const tramo = src.slice(ini, src.indexOf('async function _rdaPintar', ini));

function montar() {
    const pendientes = [], pintados = [];
    let esquema = 'basico';
    const pintar = () => new Promise((listo) => { const e = esquema; pendientes.push(() => { pintados.push(e); listo(); }); });
    const api = new Function('_rdaPintar', tramo + 'return { renderDashboard, _rdaVistaLista };')(pintar);
    return { ...api, pendientes, pintados, cambiar: (e) => { esquema = e; return api.renderDashboard(); } };
}
const tic = () => new Promise((r) => setTimeout(r, 0));

test('los pintados van de uno en uno y lo último elegido es lo que queda', async () => {
    const v = montar();
    v.cambiar('meta'); v.cambiar('adultos'); v.cambiar('mayores');
    let lista = false;
    v._rdaVistaLista().then(() => { lista = true; });
    await tic();
    expect(v.pendientes.length).toBe(1);
    expect(lista).toBe(false);
    v.pendientes.shift()(); await tic();
    expect(lista).toBe(false);
    expect(v.pendientes.length).toBe(1);
    v.pendientes.shift()(); await tic();
    expect(v.pintados).toEqual(['meta', 'mayores']);
    expect(lista).toBe(true);
});
