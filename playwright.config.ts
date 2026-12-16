import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // One worker: parallel headless WebGL contexts contend for the GPU, and the
  // frame-time collapse makes game time drift from wall time, flaking timed
  // gameplay phases and screenshot baselines.
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    // BASE_URL을 주면 이미 띄운 서버(예: 배포 빌드)를 검사합니다.
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:5188/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: 'npm run dev',
    // 테스트 도중 파일이 바뀌면 개발 서버가 페이지를 새로고침해 진행 중인 테스트가 깨지므로 파일 감시를 끕니다.
    env: { NO_WATCH: '1' },
    url: 'http://127.0.0.1:5188',
    // Reuse a dev server that is already running for the canvas inspector;
    // CI always starts a fresh one.
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
  projects: [
    {
      name: 'desktop-chrome',
      testMatch: /(escape|leaderboard|tutorial)\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        // devices['Desktop Chrome'] sets no channel, so Playwright launches the
        // bundled headless shell, which has no GPU backend and falls back to
        // SwiftShader (CPU) — roughly 4x slower raster and meaningless FPS.
        // The full Chromium build renders headless on the real GPU.
        channel: 'chromium',
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      // iPhone viewport, DPR and touch on the same GPU-backed Chromium as the
      // inspector. devices['iPhone 13'] alone selects WebKit, which needs its
      // own browser download and renders headless without the GPU. Confirm
      // Safari-specific behavior on a real device.
      name: 'mobile-chrome',
      testMatch: /layout\.spec\.ts/,
      use: {
        ...devices['iPhone 13'],
        defaultBrowserType: 'chromium',
        channel: 'chromium',
      },
    },
  ],
});
