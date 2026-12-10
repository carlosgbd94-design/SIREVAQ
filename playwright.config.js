const { defineConfig, devices } = require('@playwright/test');

// Carga variables de entorno desde ".env" (archivo local, nunca subido a git).
// Si el archivo no existe todavia, simplemente no se cargan credenciales
// y las pruebas que las necesiten se saltan solas (ver tests/rls-*.spec.js).
try {
  process.loadEnvFile('.env');
} catch {
  // No existe .env todavia: normal si aun no configuraste la cuenta de prueba.
}

module.exports = defineConfig({
  testDir: './tests',
  /* Maximum time one test can run for. */
  timeout: 30 * 1000,
  expect: {
    timeout: 5000
  },
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    // Las pruebas no deben gastar el límite diario de los servicios del clima de la red donde corren
    // (ya dejaron sin clima a la app real). Quien necesite una respuesta la simula con page.route.
    launchOptions: { args: ['--host-resolver-rules=MAP api.open-meteo.com 0.0.0.0, MAP api.met.no 0.0.0.0'] },
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'http://localhost:3005',

    /* El recorrido del diseño nuevo no se abre solo encima de las pantallas que se prueban
       (tests/recorrido.spec.js lo cubre aparte, en su propia página). */
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:3005', localStorage: [{ name: 'sirevaq_sin_recorrido', value: '1' }] }] },

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npx serve . -p 3005',
    port: 3005,
    reuseExistingServer: !process.env.CI,
  },
});
