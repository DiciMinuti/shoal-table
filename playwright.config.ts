import { defineConfig } from '@playwright/test'
const port = Number(process.env.E2E_PORT ?? 5197)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 35000,
  retries: 0,
  use: {
    baseURL,
    locale: 'es-ES',
    viewport: { width: 390, height: 844 },
    trace: 'retain-on-failure',
  },
  webServer: {
    reuseExistingServer: false,
    command:
      'npm run build:lan && npm run preview -- --mode lan --host 127.0.0.1 --port ' +
      port +
      ' --strictPort',
    url: baseURL,
    timeout: 30000,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
