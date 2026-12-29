import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { borrarDatosGuardados } from './datos-guardados'; // 28 E3
import { quitarSuscripcion } from './avisos'; // 30

// Lo que regresa tu API al entrar
interface RespuestaToken {
    access_token: string;
    token_type: string;
}

// Fuera del prefijo 'mi-hub:' a propósito: así "Descargar una copia" (Ajustes) nunca incluye tu sesión
const CLAVE = 'mi-hub-sesion';

// Módulo 20: quien entró. Guarda el token y lo de a quien lo pida (el interceptor)
@Injectable({
    providedIn: 'root',
})
export class Sesion {
    private readonly http = inject(HttpClient);

    // Arranca con el token guardado (si ya habías entrado antes en este navegador)
    private readonly _token = signal<string | null>(localStorage.getItem(CLAVE));
    readonly token = this._token.asReadonly();
    readonly conectado = computed(() => this._token() !== null);

    // OAuth2 pide los datos como formulario (username y password), no como JSON
    entrar(correo: string, contrasena: string): Observable<RespuestaToken>{
        const cuerpo = new HttpParams().set('username',correo).set('password', contrasena);
        return this.http.post<RespuestaToken>(`${environment.apiUrl}/token`, cuerpo).pipe(
            // tap: "cuano llegue la respuesta, haz esto también", sin cambiarla
            tap(respuesta => {
                localStorage.setItem(CLAVE, respuesta.access_token);
                this._token.set(respuesta.access_token);
            }),
        );
    }

    registrarse(correo: string, contrasena: string): Observable<unknown> {
        return this.http.post(`${environment.apiUrl}/registro`, { correo, contrasena });
    }

    // 20 E4: borra tu cuenta en la API (con tus pendientes y gastos)
    borrarCuenta(): Observable<unknown> {
        return this.http.delete(`${environment.apiUrl}/yo`);
    }
    // 25 E4: la API invalida TODOS tus tokens (módulo 24): en este y en cualquier otro dispositivo
    cerrarSesiones(): Observable<unknown> {
        return this.http.post(`${environment.apiUrl}/yo/cerrar-sesiones`, {});
    }

    async salir(): Promise<void> {
        localStorage.removeItem(CLAVE);
        this._token.set(null);
        await quitarSuscripcion(); // 30: este navegador ya no recibe tus avisos 
        await borrarDatosGuardados();
    }
}