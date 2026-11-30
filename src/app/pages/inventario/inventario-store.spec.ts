import { TestBed } from '@angular/core/testing';

import { InventarioStore } from './inventario-store';
import { NuevoArticulo } from './articulo';

// Un artículo de ejemplo para no repetirlo en cada prueba
const cafe: NuevoArticulo = {
  nombre: 'Café',
  categoria: 'despensa',
  cantidad: 1,
  minimo: 2,
  ubicacion: 'Alacena',
};

describe('InventarioStore', () => {
  let store: InventarioStore;

  beforeEach(() => {
    localStorage.clear(); // cada prueba empieza con el inventario vacío
    TestBed.configureTestingModule({});
    store = TestBed.inject(InventarioStore);
  });

  it('empieza vacío', () => {
    expect(store.articulos()).toEqual([]);
  });

  it('agregar() regresa el id y el artículo se puede buscar con él', () => {
    const id = store.agregar(cafe);

    expect(store.articulos().length).toBe(1);
    expect(store.buscar(id)?.nombre).toBe('Café');
  });

  it('ordena por nombre, de la A a la Z', () => {
    store.agregar({ ...cafe, nombre: 'Pilas' });
    store.agregar({ ...cafe, nombre: 'Arroz' });
    store.agregar({ ...cafe, nombre: 'Café' });

    expect(store.articulos().map(a => a.nombre)).toEqual(['Arroz', 'Café', 'Pilas']);
  });

  it('ajustar() nunca baja de 0', () => {
    const id = store.agregar({ ...cafe, cantidad: 1 });

    store.ajustar(id, -1);
    store.ajustar(id, -1);

    expect(store.buscar(id)?.cantidad).toBe(0);
  });

  it('porAcabarse solo trae los que llegaron a su mínimo', () => {
    store.agregar({ ...cafe, nombre: 'Café', cantidad: 1, minimo: 2 }); // se acaba
    store.agregar({ ...cafe, nombre: 'Cloro', cantidad: 5, minimo: 1 }); // no
    store.agregar({ ...cafe, nombre: 'Pilas', cantidad: 2, minimo: 2 }); // justo en el mínimo: sí

    expect(store.porAcabarse().map(a => a.nombre)).toEqual(['Café', 'Pilas']);
  });

  it('actualizar() cambia los datos y conserva el id', () => {
    const id = store.agregar(cafe);

    store.actualizar(id, { ...cafe, nombre: 'Café de olla', cantidad: 3 });

    expect(store.buscar(id)?.nombre).toBe('Café de olla');
    expect(store.buscar(id)?.cantidad).toBe(3);
  });

  it('eliminar() lo quita', () => {
    const id = store.agregar(cafe);

    store.eliminar(id);

    expect(store.buscar(id)).toBeUndefined();
    expect(store.articulos().length).toBe(0);
  });

  it('guarda en localStorage', () => {
    store.agregar(cafe);
    TestBed.tick(); // corre los effects pendientes (el que guarda)

    const guardado = JSON.parse(localStorage.getItem('mi-hub:inventario') ?? '[]');
    expect(guardado.length).toBe(1);
    expect(guardado[0].nombre).toBe('Café');
  });
});