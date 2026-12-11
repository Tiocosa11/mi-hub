import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sesion } from './sesion';

// Módulo 20: si no has entrado, cualquier página del Hub te manda a /entrar
export const conSesion: CanActivateFn = () => {
    const sesion = inject(Sesion);
    return sesion.conectado() ? true : inject(Router).createUrlTree(['/entrar']);
};