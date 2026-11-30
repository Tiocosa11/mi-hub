import { sinGuardarGuard, ConCambios } from './sin-guardar-guard';

// El guard es una funcion normal: la llamamos directo.
// Al router le pasa más datos (la ruta, la URL...), pero el nuestro solo usa el componente
function preguntarAlSalir(componente: ConCambios) {
    return sinGuardarGuard(componente, null!, null!, null!);
}

describe('sinGuardarGuard', () =>{
    afterEach(() =>{
        vi.restoreAllMocks(); // quita los espías después de cada prueba
    });

    it('deja salir sin preguntar si no hay cambios', () => {
        const confirmar = vi.spyOn(window, 'confirm');

        expect(preguntarAlSalir({ hayCambios: () => false })).toBe(true);
        expect(confirmar).not.toHaveBeenCalled();
    });

    it('si hay cambios y le das Cancelar, no te deja salir', () => {
        const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);

        expect(preguntarAlSalir({ hayCambios: () => true })).toBe(false);
        expect(confirmar).toHaveBeenCalledOnce();
    });

    it('si hay cambios y le das Aceptar, te deja salir', () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true);

        expect(preguntarAlSalir({ hayCambios: () => true })).toBe(true);
    });
});