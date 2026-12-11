import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { sesionInterceptor } from './sesion-interceptor';
import { Sesion } from './sesion';

describe('sesionInterceptor', () => {
  let enviada: HttpRequest<unknown> | null;

  // Corre el interceptor con una petición, y un "next" de mentiras que guarda lo que le llegó
  function pasar(url: string, respuesta: 'ok' | 401 = 'ok') {
    enviada = null;
    const req = new HttpRequest('GET', url);
    TestBed.runInInjectionContext(() =>
      sesionInterceptor(req, r => {
        enviada = r;
        return respuesta === 'ok'
          ? of(new HttpResponse({ status: 200 }))
          : throwError(() => new HttpErrorResponse({ status: 401, url }));
      }),
    ).subscribe({ error: () => {} });
  }

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mi-hub-sesion', 'abc'); // ya entraste
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => localStorage.clear());

  it('a tu API le pone el token', () => {
    pasar('http://localhost:8000/pendientes');
    expect(enviada?.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('a otras APIs (el clima) no les pone el token', () => {
    pasar('https://api.open-meteo.com/v1/forecast');
    expect(enviada?.headers.has('Authorization')).toBe(false);
  });

  it('si tu API dice 401, cierra la sesión y te manda a /entrar', () => {
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    pasar('http://localhost:8000/pendientes', 401);

    expect(TestBed.inject(Sesion).conectado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/entrar']);
  });

  it('sin token, un 401 no te mueve (de eso se encarga el guard)', () => {
    localStorage.clear(); // no has entrado
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    pasar('http://localhost:8000/pendientes', 401);
    expect(navegar).not.toHaveBeenCalled();
  });
});