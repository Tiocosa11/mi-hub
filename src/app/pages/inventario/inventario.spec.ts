import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Inventario } from './inventario';
import { InventarioStore } from './inventario-store';

describe('Inventario', () => {
  let fixture: ComponentFixture<Inventario>;
  let pantalla: HTMLElement;

  // Los nombres que se ven en la lista, en orden
  function nombresEnLista(): string[] {
    return [...pantalla.querySelectorAll('.articulo .nombre')].map(n => n.textContent?.trim() ?? '');
  }

  // Escribe en la caja de búsqueda como lo haría el usuario
  async function buscar(texto: string) {
    const caja = pantalla.querySelector('input[type=search]') as HTMLInputElement;
    caja.value = texto;
    caja.dispatchEvent(new Event('input')); // dispara el (input) del template
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Inventario],
      providers: [provideRouter([])],
    }).compileComponents();

    const store = TestBed.inject(InventarioStore);
    store.agregar({ nombre: 'Café', categoria: 'despensa', cantidad: 1, minimo: 2, ubicacion: 'Alacena' });
    store.agregar({ nombre: 'Cloro', categoria: 'limpieza', cantidad: 4, minimo: 1, ubicacion: 'Lavandería' });
    store.agregar({ nombre: 'Arroz', categoria: 'despensa', cantidad: 3, minimo: 1, ubicacion: 'Alacena' });

    fixture = TestBed.createComponent(Inventario);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('muestra todos, ordenados por nombre', () => {
    expect(nombresEnLista()).toEqual(['Arroz', 'Café', 'Cloro']);
  });

  it('la búsqueda filtra por ubicación', async () => {
    await buscar('alac');
    expect(nombresEnLista()).toEqual(['Arroz', 'Café']);
  });

  it('la búsqueda no distingue mayúsculas', async () => {
    await buscar('CLORO');
    expect(nombresEnLista()).toEqual(['Cloro']);
  });

  it('si nada coincide, lo dice', async () => {
    await buscar('zzz');
    expect(pantalla.querySelector('.vacio')?.textContent).toContain('Nada coincide');
  });
});