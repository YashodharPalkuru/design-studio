import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' } },
  use: { baseURL: 'http://localhost:4173', trace: 'off', colorScheme: 'dark' },
  webServer: { command: 'node e2e/server.mjs', url: 'http://localhost:4173/harness', reuseExistingServer: !process.env.CI },
  // Visual baselines are Chromium only. Interaction + axe run in all three engines.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 } },
    { name: 'firefox', testIgnore: /visual/, use: { ...devices['Desktop Firefox'], viewport: { width: 960, height: 640 } } },
    { name: 'webkit', testIgnore: /visual/, use: { ...devices['Desktop Safari'], viewport: { width: 960, height: 640 } } },
  ],
});
