import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: './coverage.mjs',
  workers: 1,
  timeout: 45_000,
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }], ['html', { open: 'never' }]],
  use: { baseURL: process.env.PARTUNI_WEB_URL ?? 'http://127.0.0.1:18081', trace: 'retain-on-failure' },
  projects: [
    { name: 'API', testMatch: '**/api.spec.mjs' },
    {
      name: 'Chromium', testMatch: '**/ui{,-flows}.spec.mjs',
      use: { ...devices['Desktop Chrome'], channel: process.env.PARTUNI_BROWSER_CHANNEL },
    },
  ],
});
