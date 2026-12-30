// 28 E4: tu Hub construido, con su service worker. ¿Se puede instalar? ¿Abre sin internet?
import { expect, test } from '@playwright/test';

test('tu Hub se puede instalar y abre sin internet', async ({ page, context }) => {
    test.setTimeout(60_000); // la primera vez, el service worker tarda en descargar todo

    await page.goto('/');

    // El manifest: con esto el navegador ofrece "Instalar"
    const manifest = await (await page.request.get('/manifest.webmanifest')).json();
    expect(manifest.name).toBe('Mi Hub');
    expect(manifest.display).toBe('standalone');

    // ngsw.json dice cuántos archivos de tu Hub debe guardar el service worker ("app")
    const ngsw = await (await page.request.get('/ngsw.json')).json();
    const total = ngsw.assetGroups.find((g: { name: string }) => g.name === 'app').urls.length;

    // Espera a que ya los tenga todos en su caché
    await expect
        .poll(
            () =>
                page.evaluate(async () => {
                    const nombre = (await caches.keys()).find((n) => n.endsWith(':assets:app:cache'));
                    return nombre ? (await (await caches.open(nombre)).keys()).length : 0;
                }),
            { timeout: 45_000 },
        )
        .toBe(total);

    // Sin internet, recarga: el service worker te da tu Hub de lo que guardó
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Entra a tu Hub' })).toBeVisible();
    await expect(page.getByText('Sin conexión a internet.')).toBeVisible();
});

// 30 E3: hacemos de Google: le entregamos un aviso a tu service worker, como llegaría de verdad
test('cuando llegue un aviso, tu service worker lo enseña', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);

    // CDP: el idioma con el que las herramientas de Chrome le hablan al navegador
    const chrome = await context.newCDPSession(page);
    const registro = new Promise<string>((listo) => {
        chrome.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
            if (registrations.length > 0) listo(registrations[0].registrationId);
        });
    });
    await chrome.send('ServiceWorker.enable');

    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
    });

    const aviso = { title: 'Mi Hub', body: 'Te faltan: 2 pendientes.', tag: 'recordatorio' };
    await chrome.send('ServiceWorker.deliverPushMessage', {
        origin: 'http://localhost:4300',
        registrationId: await registro,
        data: JSON.stringify({ notification: aviso }),
    });

    await expect
        .poll(() =>
            page.evaluate(async () => {
                const sw = await navigator.serviceWorker.ready;
                return (await sw.getNotifications()).map(({ title, body, tag }) => ({ title, body, tag }));
            }),
        )
        .toEqual([aviso]);
});