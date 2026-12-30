// 25: la configuracion de Playwright, el robot que usa tu Hub en un navegador de verdad
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    testMatch: '**/*.e2e.ts', // e2e.ts y no spect.ts: así neg test no las confunde con las suyas
    timeout: 30_000, // cada prueba tiene 30 segs
    retries: process.env['CI'] ? 1 : 0, // en el robot, si una falla, la intenta una vez más
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: 'http://localhost:4200', // así page.goto('/gastos') es http://localhost:4200/gastos
        trace: 'retain-on-failure', // si algo falla, guarda una "pelicula" de lo que pasó
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: '**/pwa.e2e.ts' },
        // 28 E4: tu Hub ya construido (ng build), como en GitHub Pages, con su service worker
        {
            name: 'pwa',
            // 30 E3: channel 'chromium' es el Chromium completo. E del siempre es una versión
            // recortada para pruebas, que no sabe de notificaciones
            use: { ...devices['Desktop Chrome'], channel: 'chromium', baseURL: 'http://localhost:4300' },
            testMatch: '**/pwa.e2e.ts',
        },
    ],
    // Prende tu Hub (ng serve) antes de las pruebas. Si ya lo tienes prendido, usa ese
    webServer: [
        {
            command: 'npx ng serve --port 4200',
            url: 'http://localhost:4200',
            reuseExistingServer: !process.env['CI'],
            timeout: 120_000,
        },
        // 28 E4: construye tu Hub y lo sirve tal cual en el puerto 4300 (ng serve no usa service worker)
        {
            command: 'npx ng build && npx http-server dist/mi-hub/browser -p 4300 -c-1 --silent',
            url: 'http://localhost:4300',
            reuseExistingServer: !process.env['CI'],
            timeout: 180_000,
        },
    ],
});