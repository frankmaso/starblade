// Test end-to-end. Il gioco gira in Chromium con grafica software (swiftshader),
// quindi il tempo di gioco scorre più lento del tempo reale: i test aspettano
// condizioni (expect.poll), non tempi fissi.
import { defineConfig, devices } from '@playwright/test';

const args = ['--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];

export default defineConfig({
  testDir: 'tests',
  timeout: 180_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8123/starblade/',
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: { args },
  },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:8123/starblade/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 720 } } },
    // iPhone in orizzontale, ma con Chromium (in CI non installiamo WebKit)
    { name: 'telefono', use: { ...devices['iPhone 13 landscape'], browserName: 'chromium', defaultBrowserType: 'chromium' }, grep: /@telefono/ },
  ],
});
