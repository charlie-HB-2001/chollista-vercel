import { defineConfig, devices } from "@playwright/test";

const port = 3107;

/** Prueba la web compilada: antes hay que ejecutar `npm run build`. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  // Sin reintentos: una prueba que solo pasa a la segunda es un fallo que hay que ver.
  retries: 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "es-ES",
    screenshot: "only-on-failure",
    // Para usar un Chromium ya instalado en lugar del que descarga Playwright.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "movil", use: { ...devices["Pixel 7"] } },
    // Firefox y Safari (WebKit) se prueban en GitHub, que los instala.
    ...(process.env.CI
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"], launchOptions: {} } },
          { name: "iphone", use: { ...devices["iPhone 15"], launchOptions: {} } },
        ]
      : []),
  ],
  webServer: { command: `npm start -- -p ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false },
});
