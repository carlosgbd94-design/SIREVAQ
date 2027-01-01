// Desde el lunes 4-ene-2027 consumibles y existencias son UNA captura por semana (lunes a domingo, fechada el
// viernes), como influenza. Antes de esa semana la regla de jueves y viernes se sigue calculando igual.
const { test, expect } = require('@playwright/test');

async function abrir(page, ahora) {
  await page.clock.setFixedTime(new Date(`${ahora}T12:00:00`));
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof getConsumiblesStatus === 'function' && !!window.CapturaSemanal);
}

test.beforeEach(async ({ page }) => { await abrir(page, '2027-01-18'); });

for (const [dia, fecha] of [
  ['lunes', '2027-01-04'], ['martes', '2027-01-12'], ['miércoles', '2027-01-13'], ['jueves', '2027-01-14'],
  ['viernes', '2027-01-15'], ['sábado', '2027-01-16'], ['domingo', '2027-01-17'],
]) {
  test(`${dia}: consumibles abierto y fechado el viernes de su semana`, async ({ page }) => {
    const s = await page.evaluate((f) => getConsumiblesStatus(f, ''), fecha);
    const viernes = { '2027-01-04': '2027-01-08' }[fecha] || '2027-01-15';
    expect(s).toMatchObject({ canCaptureConsumibles: true, consumiblesCaptureDate: viernes });
  });
}

test('el fin de semana anterior al arranque sigue cerrado', async ({ page }) => {
  for (const f of ['2027-01-02', '2027-01-03']) {
    expect((await page.evaluate((x) => getConsumiblesStatus(x, ''), f)).canCaptureConsumibles).toBe(false);
  }
});

test('la fecha con que se guarda: viernes desde el arranque, la del día antes', async ({ page }) => {
  expect(await page.evaluate(() => ['2026-12-31', '2027-01-03', '2027-01-04', '2027-01-10', '2027-03-29']
    .map(CapturaSemanal.fecha))).toEqual(['2026-12-31', '2027-01-03', '2027-01-08', '2027-01-08', '2027-04-02']);
});

test('semanas esperadas: lo anterior cuenta igual; lo nuevo cuenta viernes', async ({ page }) => {
  const r = await page.evaluate(() => {
    const m = (mes) => ({ cons: CapturaSemanal.semanasDelMes(mes, 'CONS'), bio: CapturaSemanal.semanasDelMes(mes, 'BIO') });
    return { dic: m('2026-12'), ene: m('2027-01') };
  });
  expect(r.dic.cons).toEqual(['2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31']);
  expect(r.dic.bio).toEqual(['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25']);
  expect(r.ene.cons).toEqual(['2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29']);
  expect(r.ene.bio).toEqual(['2027-01-01', '2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29']);
});

test('un lunes ya cuenta la semana en curso (la captura queda fechada en viernes)', async ({ page }) => {
  expect(await page.evaluate(() => CapturaSemanal.anclas('2027-01-01', '2027-01-11', 'CONS')))
    .toEqual(['2027-01-08', '2027-01-15']);
  expect(await page.evaluate(() => CapturaSemanal.tope('2027-01-11'))).toBe('2027-01-15');
  expect(await page.evaluate(() => CapturaSemanal.tope('2026-12-30'))).toBe('2026-12-30');
});

test('la ventana de cada semana: lunes a domingo, o la regla anterior', async ({ page }) => {
  const r = await page.evaluate(() => ({
    nueva: CapturaSemanal.ventana('2027-01-15', 'CONS', isMexicanHoliday),
    cons: CapturaSemanal.ventana('2026-12-17', 'CONS', isMexicanHoliday),
    bio: CapturaSemanal.ventana('2026-12-18', 'BIO', isMexicanHoliday),
  }));
  expect(r.nueva).toEqual(['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17']);
  expect(r.cons).toEqual(['2026-12-17', '2026-12-18']);
  expect(r.bio).toEqual(['2026-12-18', '2026-12-17']);
});

test('la exportación propone la semana completa', async ({ page }) => {
  expect(await page.evaluate(() => getConsumiblesOperationalRangeClient('2027-01-11')))
    .toEqual({ fechaInicio: '2027-01-11', fechaFin: '2027-01-17' });
});

test('el botón de guardar existencia no se bloquea un lunes', async ({ page }) => {
  expect(await page.evaluate(() => CapturaSemanal.abierta('2027-01-18', 'BIO', isMexicanHoliday))).toBe(true);
  expect(await page.evaluate(() => CapturaSemanal.abierta('2026-12-21', 'BIO', isMexicanHoliday))).toBe(false);
});

test('Administración ya no ofrece aperturas extraordinarias de consumibles ni existencias', async ({ page }) => {
  await expect(page.locator('#btnSaveConsOverride, #btnSaveExistenciaOverride')).toHaveCount(0);
});

test.describe('móvil', () => {
  test('carga la misma regla', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-18T12:00:00'));
    await page.goto('/mobile.html');
    await page.waitForFunction(() => !!window.CapturaSemanal);
    expect(await page.evaluate(() => CapturaSemanal.abierta('2027-01-18', 'CONS', () => false))).toBe(true);
  });
});
