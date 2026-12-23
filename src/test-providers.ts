import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideServiceWorker } from '@angular/service-worker'; // 28 E2

// Modulo 17: en TODAS las pruebas, HttpClient le habla a una API de mentira
// Ninguna prueba sale a internet ni necesita tu API prendida.
// 28 E2: el service worker, apagado (en las pruebas no hay). Así SwUpdate existe, pero nunca avisa nada
export default [
    provideHttpClient(withXhr()),
    provideHttpClientTesting(),
    provideServiceWorker('ngsw-worker.js', { enabled: false }),
];