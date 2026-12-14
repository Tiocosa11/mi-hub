import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { InventarioStore } from './inventario-store';
import { Articulo, NuevoArticulo } from './articulo';

const URL = 'http://localhost:8000/inventario';

// Un artículo de ejemplo para no repetirlo en cada prueba
const nuevoCafe: NuevoArticulo = { nombre: 'Café', categoria: 'despensa', cantidad: 1, minimo: 2, ubicacion: 'Alacena' };
const cafe: Articulo = { ...nuevoCafe, id: 'a', actualizado: '2026-12-14' };

describe('InventarioStore', () => {
  let store: InventarioStore;
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(InventarioStore); // al nacer, pide GET /inventario
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => api.verify());

  it('al nacer pide los artículos', () => {
    expect(store.cargando()).toBe(true);
    api.expectOne(URL).flush([cafe]);
    expect(store.cargando()).toBe(false);
    expect(store.buscar('a')?.nombre).toBe('Café');
  });

  it('ordena por nombre, de la A a la Z', () => {
    api.expectOne(URL).flush([
      { ...cafe, id: '1', nombre: 'Pilas' },
      { ...cafe, id: '2', nombre: 'Arroz' },
      { ...cafe, id: '3', nombre: 'Café' },
    ]);
    expect(store.articulos().map(a => a.nombre)).toEqual(['Arroz', 'Café', 'Pilas']);
  });

  it('porAcabarse solo trae los que llegaron a su mínimo', () => {
    api.expectOne(URL).flush([
      { ...cafe, id: '1', nombre: 'Café', cantidad: 1, minimo: 2 }, // se acaba
      { ...cafe, id: '2', nombre: 'Cloro', cantidad: 5, minimo: 1 }, // no
      { ...cafe, id: '3', nombre: 'Pilas', cantidad: 2, minimo: 2 }, // justo en el mínimo: sí
    ]);
    expect(store.porAcabarse().map(a => a.nombre)).toEqual(['Café', 'Pilas']);
  });

  it('agregar() regresa la petición, y al llegar el artículo ya tiene su id', () => {
    api.expectOne(URL).flush([]);

    let recibido: Articulo | undefined;
    store.agregar(nuevoCafe).subscribe(a => (recibido = a));
    const peticion = api.expectOne(URL);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(nuevoCafe);
    peticion.flush(cafe);

    expect(recibido?.id).toBe('a');
    expect(store.articulos().length).toBe(1);
  });

  it('ajustar() manda el +1/-1 y usa la cantidad que regresa la API', () => {
    api.expectOne(URL).flush([cafe]);

    store.ajustar('a', -1);
    const peticion = api.expectOne(`${URL}/a/ajustar`);
    expect(peticion.request.method).toBe('PATCH');
    expect(peticion.request.body).toEqual({ cuanto: -1 });
    peticion.flush({ ...cafe, cantidad: 0 });

    expect(store.buscar('a')?.cantidad).toBe(0);
  });

  it('actualizar() manda PUT y conserva el id', () => {
    api.expectOne(URL).flush([cafe]);

    store.actualizar('a', { ...nuevoCafe, nombre: 'Café de olla', cantidad: 3 });
    const peticion = api.expectOne(`${URL}/a`);
    expect(peticion.request.method).toBe('PUT');
    peticion.flush({ ...cafe, nombre: 'Café de olla', cantidad: 3 });

    expect(store.buscar('a')?.nombre).toBe('Café de olla');
    expect(store.buscar('a')?.cantidad).toBe(3);
  });

  it('eliminar() manda DELETE y lo quita', () => {
    api.expectOne(URL).flush([cafe]);

    store.eliminar('a');
    api.expectOne(`${URL}/a`).flush(null);

    expect(store.buscar('a')).toBeUndefined();
  });
});