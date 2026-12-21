import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4321';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'html' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: url,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // Se prueba el sitio compilado, igual al que se publica.
    command: 'pnpm build && pnpm preview --port 4321',
    env: { SITE_URL: url },
    url,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
