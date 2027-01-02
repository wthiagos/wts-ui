const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  outputDir: './playwright-report/test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report/html', open: 'never' }],
  ],
  globalSetup: './e2e/global-setup.cjs',
  use: {
    baseURL: 'http://127.0.0.1:4321',
    headless: true,
    locale: 'en-US',
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium-edge',
      use: { browserName: 'chromium', channel: 'msedge', hasTouch: true },
    },
    {
      name: 'firefox',
      use: { browserName: 'firefox' },
    },
  ],
  webServer: {
    command: 'node scripts/build.mjs && node scripts/serve.mjs',
    url: 'http://127.0.0.1:4321/playground/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
