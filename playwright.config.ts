import { defineConfig, devices } from '@playwright/test';

const PORT = 4183;
// Set E2E_BASE_URL (with a trailing slash) to run the same suite against a deployed site instead of the local build.
const LIVE = process.env.E2E_BASE_URL;

/** End-to-end tests run against the production build (`npm run build` first), the same files that get deployed. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // The accessibility sweep reloads the app and runs axe on eleven screens; give slow CI machines room.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  // Reduced motion keeps the opening animation out of the way; one test turns it back on to check it.
  use: { baseURL: LIVE ?? `http://localhost:${PORT}/`, trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: LIVE
    ? undefined
    : {
        command: `npm run preview -- --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
      },
});
