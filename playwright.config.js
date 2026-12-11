import { defineConfig } from '@playwright/test';

const PUERTO = 3187;

export default defineConfig({
  testDir: 'tests/e2e',
  testIgnore: process.env.CAPTURAS ? [] : ['**/capturas.spec.js'], // las capturas se piden aparte
  workers: 1, // comparten la misma base de datos
  reporter: 'list',
  use: { baseURL: `http://localhost:${PUERTO}`, channel: 'chrome', locale: 'es-CO', timezoneId: 'America/Bogota', trace: 'off' },
  webServer: {
    command: 'node server/index.js',
    url: `http://localhost:${PUERTO}/api/salud`,
    env: { PORT: String(PUERTO), DB_PATH: 'test-results-db/e2e.db', DEMO: '1' },
    reuseExistingServer: false,
  },
});
