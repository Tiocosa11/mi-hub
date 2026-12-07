import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { PendientesStore } from './pendientes-store';
import { Pendiente } from './pendiente';

describe('PendientesStore', () => {
  let store: PendientesStore;
  let api: HttpTestingController;

  const luz: Pendiente = { id: 'a', texto: 'Pagar la luz', hecho: false, creado: '2026-12-01' };
  const pan: Pendiente = { id: 'b', texto: 'Comprar pan', hecho: true, creado: '2026-12-01' };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(PendientesStore); // al nacer, pide GET /pendientes
    api = TestBed.inject(HttpTestingController);
  });

  // Si quedó una petición sin contestar que no esperábamos, la prueba falla
  afterEach(() => api.verify());

  it('al nacer pide la lista y la guarda', () => {
    expect(store.cargando()).toBe(true);

    const peticion = api.expectOne('http://localhost:8000/pendientes');
    expect(peticion.request.method).toBe('GET');
    peticion.flush([luz, pan]);

    expect(store.cargando()).toBe(false);
    expect(store.lista()).toEqual([luz, pan]);
    expect(store.faltan()).toBe(1);
  });

  it('si la API no responde, avisa con un error', () => {
    api.expectOne('http://localhost:8000/pendientes').error(new ProgressEvent('error'));

    expect(store.cargando()).toBe(false);
    expect(store.error()).toContain('No se pudo conectar');
  });

  it('agregar manda POST y suma lo que regresa la API', () => {
    api.expectOne('http://localhost:8000/pendientes').flush([]);

    store.agregar('  Pagar la luz  ');
    const peticion = api.expectOne('http://localhost:8000/pendientes');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ texto: 'Pagar la luz' });
    peticion.flush(luz);

    expect(store.lista()).toEqual([luz]);
  });

  it('si la API dice 409, avisa que ya existe', () => {
    api.expectOne('http://localhost:8000/pendientes').flush([luz]);

    store.agregar('pagar la luz');
    api.expectOne('http://localhost:8000/pendientes')
      .flush({ detail: 'Ya tienes ese pendiente' }, { status: 409, statusText: 'Conflict' });

    expect(store.error()).toBe('Ya tienes ese pendiente.');
    expect(store.lista()).toEqual([luz]);
  });

  it('alternar manda PATCH con lo contrario y usa lo que regresa la API', () => {
    api.expectOne('http://localhost:8000/pendientes').flush([luz]);

    store.alternar('a');
    const peticion = api.expectOne('http://localhost:8000/pendientes/a');
    expect(peticion.request.method).toBe('PATCH');
    expect(peticion.request.body).toEqual({ hecho: true });
    peticion.flush({ ...luz, hecho: true });

    expect(store.lista()[0].hecho).toBe(true);
  });

  // 17 E3
  it('alternar cambia la pantalla al instante y regresa si la API falla', () => {
    api.expectOne('http://localhost:8000/pendientes').flush([luz]);

    store.alternar('a');
    expect(store.lista()[0].hecho).toBe(true); // ya cambió, sin esperar

    api.expectOne('http://localhost:8000/pendientes/a').flush(null, { status: 500, statusText: 'Error' });
    expect(store.lista()[0].hecho).toBe(false);
    expect(store.error()).toBe('No se pudo cambiar el pendiente.');
  });

  // 18 E2
  it('si la API tarda más de 3 segundos, avisa que se está despertando', () => {
    api.expectOne('http://localhost:8000/pendientes').flush([]); // la carga del beforeEach

    vi.useFakeTimers(); // un reloj de mentiras que nosotros adelantamos
    store.cargar();
    vi.advanceTimersByTime(2999);
    expect(store.lenta()).toBe(false); // todavía no

    vi.advanceTimersByTime(1);
    expect(store.lenta()).toBe(true); // ya pasaron 3 segundos

    api.expectOne('http://localhost:8000/pendientes').flush([luz]);
    expect(store.lenta()).toBe(false);
    expect(store.lista()).toEqual([luz]);
    vi.useRealTimers(); // regresa el reloj de verdad para las demás pruebas
  });
});