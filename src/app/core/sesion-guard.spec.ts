import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { conSesion } from './sesion-guard';

// 20 E2
describe('conSesion', () => {
    function revisar(url: string) {
        return TestBed.runInInjectionContext(() =>
            conSesion({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
        );
    }

    beforeEach(() => {
        localStorage.clear();
        TestBed.configureTestingModule({ providers: [provideRouter([])]});
    });

    afterEach(() => localStorage.clear());
    it('sin sesión te manda a /entrar, diciendo a dónde ibas', () => {
        const resultado = revisar('/gastos') as UrlTree;
        expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/entrar?volver=%2Fgastos');
    });

    it('con sesión te deja pasar', () => {
        localStorage.setItem('mi-hub-sesion', 'abc');
        expect(revisar('/gastos')).toBe(true);
    });
});