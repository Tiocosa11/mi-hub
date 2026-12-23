// 28 E3: el service worker guarda en "cachés" del navegador lo que te contestó tu API.
// Al salir, se borra, para que otra persona en esta compu no vea tus datos sin internet.
// Las de tu API se llaman algo como "ngsw:/:1:data:api:cache" (las del Hub mismo no se tocan)
export async function borrarDatosGuardados(): Promise<void> {
    if(!('caches' in globalThis)) return; // en las pruebas (y navegadores muy viejos) no hay 
    const nombres = await caches.keys();
    await Promise.all(nombres.filter((n) => n.includes(':data:')).map((n) => caches.delete(n)));
}