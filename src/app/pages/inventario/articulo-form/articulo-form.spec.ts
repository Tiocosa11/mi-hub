import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {HttpTestingController } from '@angular/common/http/testing'; // 21

import { ArticuloForm } from './articulo-form';
import { InventarioStore } from '../inventario-store';

describe('ArticuloForm', () => {
  let fixture: ComponentFixture<ArticuloForm>;
  let store: InventarioStore;
  let navegar: ReturnType<typeof vi.spyOn>;
  let api: HttpTestingController; // 21

  function pantalla(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }
  function campo(nombre: string): HTMLInputElement {
    return pantalla().querySelector(`[name="articulo.${nombre}"]`) as HTMLInputElement; // 27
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
    api = TestBed.inject(HttpTestingController); // 21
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

  // 27: si borras un número, el modelo queda en null, y required() lo detecta
  it('nuevo: si borras la cantidad, te pide escribirla', async () => {
    await fixture.whenStable();
    campo('nombre').value = 'Café';
    campo('nombre').dispatchEvent(new Event('input'));
    campo('cantidad').value = '';
    campo('cantidad').dispatchEvent(new Event('input'));

    await enviar();

    expect(pantalla().textContent).toContain('Escribe una cantidad de 0 o más.');
    api.expectNone((r) => r.method === 'POST');
  });
  
  it('nuevo: con nombre lo agrega y te lleva a su detalle', async () => {
    await fixture.whenStable();
    campo('nombre').value = 'Café';
    campo('nombre').dispatchEvent(new Event('input')); // así se entera el formulario

    await enviar();

    // 21: manda POST, y navega hasta que la API regresa el artículo con su id 
    const post = api.expectOne(r => r.method === 'POST');
    expect(post.request.body.nombre).toBe('Café');
    expect(navegar).not.toHaveBeenCalled();
    post.flush({ ...post.request.body, id: 'nuevo-id', actualizado: '2026-12-14' });
    expect(navegar).toHaveBeenCalledWith(['/inventario', 'nuevo-id']);
  });

  it('editar: llena el formulario con el artículo', async () => {
    // 21: el artículo llega de la API (la lista de la carga inicial)
    api.expectOne(r => r.method === 'GET').flush([
      { id: 'c1', nombre: 'Cloro', categoria: 'limpieza', cantidad: 4, minimo: 1, ubicacion: 'Lavandería', actualizado: '2026-12-14' },
    ]);

    fixture.componentRef.setInput('id', 'c1');

    await fixture.whenStable();

    expect(campo('nombre').value).toBe('Cloro');
    expect(campo('cantidad').value).toBe('4');
    expect(pantalla().querySelector('h2')?.textContent).toContain('Editar artículo');
  });

  // 21 E2
  it('editar después de recargar: espera a la API y luego llena el formulario', async () => {
    fixture.componentRef.setInput('id', 'c1'); // la lista todavía no llega
    await fixture.whenStable();
    expect(pantalla().textContent).toContain('Cargando artículo...');
    expect(pantalla().textContent).not.toContain('Ese artículo no existe');

    api.expectOne(r => r.method === 'GET').flush([
      
    ])
  })
});