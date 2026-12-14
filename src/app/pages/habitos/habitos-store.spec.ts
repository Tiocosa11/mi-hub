import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { HabitosStore } from './habitos-store';
import { Habito } from './habito';

const URL = 'http://localhost:8000/habitos';
const leer: Habito = { id: 'h1', nombre: 'Leer', creado: '2026-12-01', completados: ['2026-12-13'] };

describe('HabitosStore', () => {
  let store: HabitosStore;
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(HabitosStore); // al nacer, pide GET /habitos
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => api.verify());

  it('al nacer pide los hábitos', () => {
    api.expectOne(URL).flush([leer]);
    expect(store.habitos()).toEqual([leer]);
    expect(store.cargando()).toBe(false);
  });

  it('agregar manda POST con el nombre limpio', () => {
    api.expectOne(URL).flush([]);

    store.agregar('  Leer  ');
    const peticion = api.expectOne(URL);
    expect(peticion.request.body).toEqual({ nombre: 'Leer' });
    peticion.flush({ ...leer, completados: [] });

    expect(store.habitos().map(h => h.nombre)).toEqual(['Leer']);
  });

  it('alternar un día sin marcar: lo marca al instante y manda PUT', () => {
    api.expectOne(URL).flush([leer]);

    store.alternar('h1', '2026-12-14');
    expect(store.habitos()[0].completados).toEqual(['2026-12-13', '2026-12-14']); // ya, sin esperar

    const peticion = api.expectOne(`${URL}/h1/dias/2026-12-14`);
    expect(peticion.request.method).toBe('PUT');
    peticion.flush(null);
  });

  it('alternar un día marcado: manda DELETE, y si la API falla, regresa', () => {
    api.expectOne(URL).flush([leer]);

    store.alternar('h1', '2026-12-13');
    expect(store.habitos()[0].completados).toEqual([]);

    const peticion = api.expectOne(`${URL}/h1/dias/2026-12-13`);
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null, { status: 500, statusText: 'Error' });

    expect(store.habitos()[0].completados).toEqual(['2026-12-13']);
    expect(store.error()).toBe('No se pudo cambiar el día.');
  });
});