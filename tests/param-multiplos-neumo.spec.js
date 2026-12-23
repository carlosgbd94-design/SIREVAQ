// Parámetros de biológico: el Promedio propuesto solo puede ser pedible (múltiplos de 10 o 5)
// y Neumo 13/20 se miden como familia (se reparten a la vez). Reglas puras: se carga param_calculator.js en Node.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function cargar() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'param_calculator.js'), 'utf8');
  const win = {};
  const ctx = { window: win, document: { addEventListener() {}, getElementById() { return null; } }, console };
  vm.createContext(ctx);
  // las const/function de nivel superior quedan en el contexto: las exponemos con un epílogo
  vm.runInContext(src + '\n;this.__spm = { OFFICIAL_BIO_ORDER, SPM_COL_EXISTENCIA, spmSenalesExistencia, spmMultiploPedido, spmRedondearAMultiplo, spmMaxConMultiplo };', ctx);
  return ctx.__spm;
}

test.describe('múltiplos de pedido y Neumo 13/20', () => {
  const S = cargar();

  test('el motor calcula VSR y Hepatitis A (no se quedan en promedio 0)', () => {
    expect(S.OFFICIAL_BIO_ORDER).toContain('VSR');
    expect(S.OFFICIAL_BIO_ORDER).toContain('HEPATITIS A');
    expect(S.SPM_COL_EXISTENCIA.VSR).toBe('vsr');
    expect(S.SPM_COL_EXISTENCIA['HEPATITIS A']).toBe('hepatitis_a');
  });

  test('múltiplos por biológico', () => {
    for (const b of ['HEXAVALENTE', 'NEUMOCOCICA 13', 'NEUMOCOCICA 20', 'Neumocócica 20']) expect(S.spmMultiploPedido(b)).toBe(10);
    for (const b of ['SRP', 'ROTAVIRUS']) expect(S.spmMultiploPedido(b)).toBe(5);
    for (const b of ['TD', 'BCG', 'SR', 'VSR']) expect(S.spmMultiploPedido(b)).toBe(1);
  });

  test('40→41 se vuelve 50; 81 se vuelve 90; lo ya múltiplo no cambia', () => {
    expect(S.spmRedondearAMultiplo(41, 'HEXAVALENTE')).toBe(50);
    expect(S.spmRedondearAMultiplo(81, 'HEXAVALENTE')).toBe(90);
    expect(S.spmRedondearAMultiplo(80, 'HEXAVALENTE')).toBe(80);
    expect(S.spmRedondearAMultiplo(13, 'SRP')).toBe(15);
    expect(S.spmRedondearAMultiplo(39, 'ROTAVIRUS')).toBe(40);
    expect(S.spmRedondearAMultiplo(13, 'TD')).toBe(13);
    expect(S.spmRedondearAMultiplo(0, 'HEXAVALENTE')).toBe(0);
  });

  test('el máximo deja pasar existencia + pedido (hasta múltiplo-1 de más)', () => {
    expect(S.spmMaxConMultiplo(81, 90, 'HEXAVALENTE')).toBe(99);
    expect(S.spmMaxConMultiplo(200, 90, 'HEXAVALENTE')).toBe(200);
    expect(S.spmMaxConMultiplo(30, 15, 'SRP')).toBe(30);
    expect(S.spmMaxConMultiplo(5, 3, 'TD')).toBe(5);
  });

  test('sin Neumo 13 pero con Neumo 20 no es desabasto; sin ninguna de las dos sí', () => {
    const filas = (n13, n20) => [1, 2, 3, 4].map((i) => ({ fecha: `2026-11-0${i}`, neumococica_13: n13, neumococica_20: n20 }));
    const conCubierta = S.spmSenalesExistencia(filas(0, 25), 'NEUMOCOCICA 13', 50, 30);
    expect(conCubierta.mesesSinExistencia).toBe(0);
    const sinNada = S.spmSenalesExistencia(filas(0, 0), 'NEUMOCOCICA 13', 50, 30);
    expect(sinNada.mesesSinExistencia).toBeGreaterThan(0);
  });
});
