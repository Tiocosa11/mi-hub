import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { ArticuloForm } from './articulo-form';
import { InventarioStore } from '../inventario-store';

describe('ArticuloForm', () => {
  let fixture: ComponentFixture<ArticuloForm>;
  let store: InventarioStore;
  let navegar: ReturnType<typeof vi.spyOn>;

  function pantalla(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }
  function campo(nombre: string): HTMLInputElement {
    return pantalla().querySelector(`[formcontrolname=${nombre}]`) as HTMLInputElement;
  }
  // Da clic en el botón de enviar del formulario
  async function enviar() {
    (pantalla().querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ArticuloForm],
      providers: [provideRouter([])],
    }).compileComponents();

    store = TestBed.inject(InventarioStore);
    // Espía navigate para que no navegue de verdad, y para saber a dónde iba
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ArticuloForm);
  });

  it('nuevo: sin nombre no guarda y muestra el error', async () => {
    await fixture.whenStable();

    await enviar();

    expect(pantalla().textContent).toContain('Escribe el nombre.');
    expect(store.articulos().length).toBe(0);
    expect(navegar).not.toHaveBeenCalled();
  });

  it('nuevo: con nombre lo agrega y te lleva a su detalle', async () => {
    await fixture.whenStable();
    campo('nombre').value = 'Café';
    campo('nombre').dispatchEvent(new Event('input')); // así se entera el formulario

    await enviar();

    const [cafe] = store.articulos();
    expect(cafe.nombre).toBe('Café');
    expect(navegar).toHaveBeenCalledWith(['/inventario', cafe.id]);
  });

  it('editar: llena el formulario con el artículo', async () => {
    const id = store.agregar({ nombre: 'Cloro', categoria: 'limpieza', cantidad: 4, minimo: 1, ubicacion: 'Lavandería' });

    fixture.componentRef.setInput('id', id); // antes de whenStable, para que ngOnInit ya lo vea
    await fixture.whenStable();

    expect(campo('nombre').value).toBe('Cloro');
    expect(campo('cantidad').value).toBe('4');
    expect(pantalla().querySelector('h2')?.textContent).toContain('Editar artículo');
  });
});