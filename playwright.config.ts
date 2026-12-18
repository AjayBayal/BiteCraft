import { defineConfig, devices } from '@playwright/test'

const port = process.env.BITECRAFT_TEST_PORT ?? '4173'
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  timeout: 45_000,
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
})

