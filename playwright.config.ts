// 25: la configuracion de Playwright, el robot que usa tu Hub en un navegador de verdad
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    testMatch: '**/*.e2e.ts', // .e2e.ts y no spec.ts: así neg test no las confunde con las suyas
    timeout: 30_000, // cada prueba tiene 30 segs
    retries: process.env['CI'] ? 1 : 0, // en el robot, si una falla, la intenta una vez más
    reporter: [['list'], ['html', { open: 'never' }]],
    use : {
        baseURL: 'http://localhost:4200', // así page.goto('/gastos') es http://localhost:4200/gastos
        trace: 'retain-on-failure', // si algo falla, guarda una "pelicula" de lo que pasó
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    // Prende tu Hub (ng serve) antes de las pruebas. Si ya lo tienes prendido, usa ese
    webServer: {
        command: 'npx ng serve --port 4200',
        url: 'http://localhost:4200',
        reuseExistingServer: !process.env['CI'],
        timeout:120_000,
    },
});