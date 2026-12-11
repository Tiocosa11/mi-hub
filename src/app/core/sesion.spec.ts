import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { Sesion } from './sesion';

describe('Sesion', () => {
  let sesion: Sesion;
  let api: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    sesion = TestBed.inject(Sesion);
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    api.verify();
    localStorage.clear();
  });

  it('sin token guardado, no estás conectado', () => {
    expect(sesion.conectado()).toBe(false);
  });

  it('entrar manda un formulario a /token y guarda el token', () => {
    sesion.entrar('fede@ejemplo.com', 'contrasena123').subscribe();

    const peticion = api.expectOne('http://localhost:8000/token');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body.toString()).toBe('username=fede@ejemplo.com&password=contrasena123');
    peticion.flush({ access_token: 'abc', token_type: 'bearer' });

    expect(sesion.conectado()).toBe(true);
    expect(sesion.token()).toBe('abc');
    expect(localStorage.getItem('mi-hub-sesion')).toBe('abc');
  });

  it('salir borra el token', () => {
    localStorage.setItem('mi-hub-sesion', 'abc');
    const otra = TestBed.runInInjectionContext(() => new Sesion()); // una que nace con el token guardado
    expect(otra.conectado()).toBe(true);

    otra.salir();
    expect(otra.conectado()).toBe(false);
    expect(localStorage.getItem('mi-hub-sesion')).toBeNull();
  });
});