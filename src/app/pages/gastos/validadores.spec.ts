import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { claveFecha } from '../../core/fechas';
import { noFutura } from './validadores';

// 27 E2: la regla se prueba sola, con un formulatio chiquito y sin pantalla
describe('noFutura', () => {
    function conFecha(fecha: string) {
        return TestBed.runInInjectionContext(() => form(signal({ fecha }), (p) => noFutura(p.fecha)));
    }

    it('hoy y antes están bien', () => {
        expect(conFecha(claveFecha(new Date())).fecha().valid()).toBe(true);
        expect(conFecha('2026-01-15').fecha().valid()).toBe(true);
    });

    it('mañana no, y dice por qué', () => {
        const manana = new Date();
        manana.setDate(manana.getDate() + 1);
        const errores = conFecha(claveFecha(manana)).fecha().errors();
        expect(errores.map((e) => e.kind)).toEqual(['futura']);
        expect(errores[0].message).toBe('No puede ser una fecha futura.');
    });
});