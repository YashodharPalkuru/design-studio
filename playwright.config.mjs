import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI also writes JSON so scripts/visual-report.mjs can build the PR comment and the diff artifact.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }], ['json', { outputFile: 'reports/results.json' }]] : 'list',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' } },
  use: { baseURL: 'http://localhost:4173', trace: 'off', colorScheme: 'dark' },
  webServer: { command: 'node e2e/server.mjs', url: 'http://localhost:4173/harness', reuseExistingServer: !process.env.CI },
  // Desktop: interaction + axe + zoom in Chromium, Firefox and WebKit. Visual baselines: desktop Chromium and iPhone WebKit.
  // Mobile projects emulate viewport, touch and user agent. They are not real devices: see docs/testing/.
  projects: [
    { name: 'chromium', testIgnore: /mobile\.spec/, use: { ...devices['Desktop Chrome'], viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 } },
    { name: 'firefox', testIgnore: /visual|mobile\.spec|zoom/, use: { ...devices['Desktop Firefox'], viewport: { width: 960, height: 640 } } },
    { name: 'webkit', testIgnore: /visual|mobile\.spec/, use: { ...devices['Desktop Safari'], viewport: { width: 960, height: 640 } } },
    // iPhone 15 on WebKit (Safari's engine). Scale 1 keeps baseline images small; layout is in CSS px either way.
    { name: 'mobile-safari', testIgnore: /zoom/, use: { ...devices['iPhone 15'], deviceScaleFactor: 1 } },
    // 360px wide: the most common Android width in India. Chromium engine, touch, mobile user agent.
    { name: 'mobile-android', testIgnore: /visual|zoom/, use: { ...devices['Galaxy S24'] } },
  ],
});
