import { TestBed } from '@angular/core/testing';
import { Conexion } from './conexion';

describe('Conexion', () => {
    it('se entera cuando se va y cuando vuelve el internet', () => {
        const conexion = TestBed.inject(Conexion);
        expect(conexion.enLinea()).toBe(true);

        window.dispatchEvent(new Event('offline')); // lo que hace el navegador al perder la red
        expect(conexion.enLinea()).toBe(false);

        window.dispatchEvent(new Event('online'));
        expect(conexion.enLinea()).toBe(true);
    });
});