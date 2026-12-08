import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { GastosStore } from './gastos-store';
import { Gasto } from './gasto';

describe('GastosStore', () => {
  let store: GastosStore;
  let api: HttpTestingController;
  const URL = 'http://localhost:8000/gastos';

  const despensa: Gasto = { id: 'a', concepto: 'Súper', monto: 500, categoria: 'comida', fecha: '2026-11-03' };
  const luz: Gasto = { id: 'b', concepto: 'Luz', monto: 250.5, categoria: 'servicios', fecha: '2026-11-28' };
  const gasolina: Gasto = { id: 'c', concepto: 'Gasolina', monto: 900, categoria: 'transporte', fecha: '2026-10-31' };

  beforeEach(() => {
    // Hoy es 30 de noviembre de 2026
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 30, 12, 0));

    TestBed.configureTestingModule({});
    store = TestBed.inject(GastosStore); // al nacer, pide GET /gastos
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    api.verify();
    vi.useRealTimers();
  });

  it('al nacer pide los gastos y los guarda', () => {
    expect(store.cargando()).toBe(true);
    api.expectOne(URL).flush([despensa, luz]);
    expect(store.cargando()).toBe(false);
    expect(store.gastos().length).toBe(2);
  });

  it('si la API no responde, avisa con un error', () => {
    api.expectOne(URL).error(new ProgressEvent('error'));
    expect(store.cargando()).toBe(false);
    expect(store.error()).toContain('No se pudieron cargar');
  });

  it('totalDelMes solo suma los gastos de este mes', () => {
    api.expectOne(URL).flush([despensa, luz, gasolina]); // gasolina es de octubre: no cuenta
    expect(store.totalDelMes()).toBe(750.5);
  });

  it('los gastos salen del más reciente al más viejo', () => {
    api.expectOne(URL).flush([gasolina, despensa, luz]);
    expect(store.gastos().map(g => g.concepto)).toEqual(['Luz', 'Súper', 'Gasolina']);
  });

  it('agregar manda POST y suma lo que regresa la API', () => {
    api.expectOne(URL).flush([]);

    const { id, ...nuevo } = luz; // todo menos el id
    store.agregar(nuevo);
    const peticion = api.expectOne(URL);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(nuevo);
    peticion.flush(luz);

    expect(store.gastos()).toEqual([luz]);
  });

  // Repaso 14: editar un gasto lo cambia, no lo borra
  it('actualizar manda PUT y cambia el gasto, no lo borra', () => {
    api.expectOne(URL).flush([despensa]);

    const cambios = { concepto: 'Súper del mes', monto: 650, categoria: 'comida' as const, fecha: '2026-11-03' };
    store.actualizar('a', cambios);
    const peticion = api.expectOne(`${URL}/a`);
    expect(peticion.request.method).toBe('PUT');
    peticion.flush({ id: 'a', ...cambios });

    expect(store.gastos().map(g => `${g.concepto} ${g.monto}`)).toEqual(['Súper del mes 650']);
  });

  it('eliminar manda DELETE y lo quita', () => {
    api.expectOne(URL).flush([despensa, luz]);

    store.eliminar('a');
    const peticion = api.expectOne(`${URL}/a`);
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null);

    expect(store.gastos()).toEqual([luz]);
  });
});