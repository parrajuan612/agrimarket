import { defineConfig } from '@playwright/test';

const PUERTO = 3187;
const REMOTA = process.env.BASE_URL; // para probar la aplicación ya publicada (reinicia sus datos demo)

export default defineConfig({
  testDir: 'tests/e2e',
  testIgnore: process.env.CAPTURAS ? [] : ['**/capturas.spec.js'], // las capturas se piden aparte
  workers: 1, // comparten la misma base de datos
  reporter: 'list',
  use: { baseURL: REMOTA ?? `http://localhost:${PUERTO}`, channel: 'chrome', locale: 'es-CO', timezoneId: 'America/Bogota', trace: 'off' },
  projects: [
    { name: 'escritorio' },
    { name: 'celular', testMatch: '**/flujo.spec.js', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: REMOTA ? undefined : {
    command: 'node server/index.js',
    url: `http://localhost:${PUERTO}/api/salud`,
    env: { PORT: String(PUERTO), DB_PATH: 'test-results-db/e2e.db', DEMO: '1' },
    reuseExistingServer: false,
  },
});
