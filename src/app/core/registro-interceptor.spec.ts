import { TestBed } from '@angular/core/testing';
import { HttpHeaders, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs'; // 22 E4

import { registroInterceptor } from './registro-interceptor';

describe('registroInterceptor', () => {
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => registroInterceptor(req, next));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });
  // 22 E4: si la respuesta trae X-Tiempo, tambien lo anota
  it('anota cuanto tardó la API', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => { });
    const req = new HttpRequest('GET', 'http://localhost:8000/salud');
    const headers = new HttpHeaders({ 'X-Tiempo': '3.2ms' });
    interceptor(req, () => of(new HttpResponse({ status: 200, headers }))).subscribe();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('(API: 3.2ms)'));
    log.mockRestore();
  })
});
