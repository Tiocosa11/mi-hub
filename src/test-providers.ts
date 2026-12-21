import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

//Módulo 17: en TODAS las pruebas, HttpClient le habla a una API de mentira
// Ninguna prueba sale a internet ni necesita tu API prendida.
export default [provideHttpClient(withXhr()), provideHttpClientTesting()];
