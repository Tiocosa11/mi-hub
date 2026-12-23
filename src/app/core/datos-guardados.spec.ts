import { borrarDatosGuardados } from './datos-guardados';

describe('borrarDatosGuardados', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('borra lo que se guardó de tu API, y deja el Hub mismo', async () => {
        // Unas cachés de mentira: una de tu API (data) y una del Hub (assets)
        const borrar = vi.fn(async () => true);
        vi.stubGlobal('caches', {
            keys: async () => ['ngsw:/:1:data:api:cache', 'ngsw:/:abc:assets:app:cache'],
            delete: borrar,
        });

        await borrarDatosGuardados();

        expect(borrar).toHaveBeenCalledTimes(1);
        expect(borrar).toHaveBeenCalledWith('ngsw:/:1:data:api:cache');
    });
    
    it('si el navegador no tiene cachés, no truena', async () => {
        await expect(borrarDatosGuardados()).resolves.toBeUndefined();
    });
});