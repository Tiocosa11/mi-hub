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