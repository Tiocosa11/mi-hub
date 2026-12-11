import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sesion } from './sesion';

// Módulo 20: a cada petición a TU API le pone el token, y si la API dice 401, a entrar otra vez
export const sesionInterceptor: HttpInterceptorFn = (req, next) => {
    const sesion = inject(Sesion);
    const router = inject(Router);

    // Solo a tu API: el clima y el tipo de cambio (Dashboard) no tienen por qué ver tu token
    const aMiApi = req.url.startsWith(environment.apiUrl);
    const token = sesion.token();
    const conToken = aMiApi && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(conToken).pipe(
        catchError((error: HttpErrorResponse) => {
            // 401 con token: venció o ya no sirve. (Sin token, de eso se encarga el guard;
            // y en /token, 401 es "contraseña incorrecta")
            if (error.status === 401 && aMiApi && token && !req.url.endsWith('/token')) {
                sesion.salir();
                router.navigate(['/entrar']);
            }
            return throwError(() => error); // el error sigue su camino (el store lo muestra)
        }),
    );
};