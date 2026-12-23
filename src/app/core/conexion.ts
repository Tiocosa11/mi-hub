import { Injectable, signal } from '@angular/core';

// 28 E1: ¿hay internet? El navegador avisa con dos eventos, "online" y "offline".
// Los pasamos a un signal, para que la pantalla se entere sola
@Injectable({ providedIn: 'root' })
export class Conexion {
    readonly enLinea = signal(navigator.onLine);

    constructor() {
        window.addEventListener('online', () => this.enLinea.set(true));
        window.addEventListener('offline', () => this.enLinea.set(false));
    }
}