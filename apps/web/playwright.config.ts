import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests on the built app, on a phone and on a desktop.
 * In CI they use Playwright's Chromium; on a Windows PC they reuse the installed Microsoft Edge.
 */
const local = !process.env.CI && process.platform === 'win32';
/** optional: a Chromium already on this machine, when Playwright's own is not installed */
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4174', channel: local ? 'msedge' : undefined, acceptDownloads: true, launchOptions },
  projects: [
    { name: 'telefono', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', channel: local ? 'msedge' : undefined, launchOptions } },
    { name: 'computer', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // a made-up Google client ID, so the Gmail parts show up; Google itself is faked in e2e/gmail.spec.ts
    env: { VITE_GOOGLE_CLIENT_ID: 'test-client.apps.googleusercontent.com' },
  },
});
