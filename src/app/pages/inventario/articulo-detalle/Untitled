import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { ArticuloDetalle } from './articulo-detalle';
import { InventarioStore } from '../inventario-store';

describe('ArticuloDetalle', () => {
  let fixture: ComponentFixture<ArticuloDetalle>;
  let store: InventarioStore;
  let pantalla: HTMLElement;

  // Busca un botón por su texto
  function boton(texto: string): HTMLButtonElement {
    const todos = [...pantalla.querySelectorAll('button')];
    return todos.find(b => b.textContent?.trim() === texto)!;
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ArticuloDetalle],
      providers: [provideRouter([])],
    }).compileComponents();

    // PREPARAR: un artículo en el store, y el detalle abierto con su id
    store = TestBed.inject(InventarioStore);
    const id = store.agregar({ nombre: 'Café', categoria: 'despensa', cantidad: 1, minimo: 2, ubicacion: 'Alacena' });

    fixture = TestBed.createComponent(ArticuloDetalle);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('muestra el nombre y el aviso de que se está acabando', () => {
    expect(pantalla.querySelector('h2')?.textContent).toContain('Café');
    expect(pantalla.querySelector('.alerta')?.textContent).toContain('Se está acabando');
  });

  it('el primer clic en Eliminar solo pregunta', async () => {
    boton('Eliminar').click();
    await fixture.whenStable();

    expect(pantalla.textContent).toContain('¿Seguro?');
    expect(store.articulos().length).toBe(1); // todavía no borra nada
  });

  it('"Sí, eliminar" lo borra y te regresa a la lista', async () => {
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    boton('Eliminar').click();
    await fixture.whenStable();
    boton('Sí, eliminar').click();

    expect(store.articulos().length).toBe(0);
    expect(navegar).toHaveBeenCalledWith(['/inventario']);
  });

  it('si el id no existe, lo dice', async () => {
    fixture.componentRef.setInput('id', 'no-existe');
    await fixture.whenStable();

    expect(pantalla.querySelector('h2')?.textContent).toContain('Ese artículo no existe');
  });
});