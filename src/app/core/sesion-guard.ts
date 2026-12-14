import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sesion } from './sesion';

// Módulo 20: sí no has entrado, cualquier página del Hub te manda a /entrar
// 20 E2: y le dice a dónde ibas: /entrar?volver=/gastos
export const conSesion: CanActivateFn = (_ruta, estado) => {
    const sesion = inject(Sesion);
    return sesion.conectado()
    ? true: 
    inject(Router).createUrlTree(['/entrar'], { queryParams: { volver: estado.url } });
};