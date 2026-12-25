import { defineConfig, devices } from "@playwright/test";

const port = 3108;

/** Lo ejecuta e2e-panel/run.sh, que prepara la base de datos y la compilación. */
export default defineConfig({
  testDir: ".",
  outputDir: "../test-results/panel",
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Las pruebas comparten base de datos y van en orden.
  workers: 1,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    locale: "es-ES",
    screenshot: "only-on-failure",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: `npm start -- -p ${port}`, cwd: "..", url: `http://localhost:${port}/admin/entrar`, reuseExistingServer: false, env: { NODE_OPTIONS: "--import ./e2e-panel/telegram-falso.mjs" } },
});
