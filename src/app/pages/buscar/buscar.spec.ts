import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpTestingController } from '@angular/common/http/testing';

import { Buscar, normalizar } from './buscar';
import { GastosStore } from '../gastos/gastos-store';
import { PendientesStore } from '../pendientes/pendientes-store';
import { InventarioStore } from '../inventario/inventario-store';

describe('Buscar', () => {
  let fixture: ComponentFixture<Buscar>;
  let pantalla: HTMLElement;

  // Escribe en la caja como lo haría el usuario
  async function escribir(texto: string) {
    const caja = pantalla.querySelector('input') as HTMLInputElement;
    caja.value = texto;
    caja.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Buscar],
      providers: [provideRouter([])], // los resultados usan routerLink
    }).compileComponents();

    // 19: los gastos también vienen de la API
    TestBed.inject(GastosStore);
    TestBed.inject(HttpTestingController)
      .expectOne(r => r.url.endsWith('/gastos'))
      .flush([{ id: 'g1', concepto: 'Café de la mañana', monto: 45, categoria: 'comida', fecha: '2026-12-01' }]);
    // 17: los pendientes ya vienen de la API; aquí la API de mentiras responde la lista
    TestBed.inject(PendientesStore);
    TestBed.inject(HttpTestingController)
      .expectOne(r => r.url.endsWith('/pendientes'))
      .flush([{ id: 'p1', texto: 'Comprar cafe para la oficina', hecho: false, creado: '2026-12-01' }]);
    //21: el inventario también viene de la API
    TestBed.inject(InventarioStore);
    TestBed.inject(HttpTestingController)
    .expectOne(r => r.url.endsWith('/inventario'))
    .flush([{ id: 'i1', nombre: 'Cloro', categoria: 'limpieza', cantidad: 2, minimo: 1, ubicacion:  'Lavandería', actualizado: '2026-12-21'}]);

    fixture = TestBed.createComponent(Buscar);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  // Lo que guardamos aquí no debe quedarse para las pruebas de otros archivos
  afterEach(() => localStorage.clear());

  it('normalizar quita mayúsculas y acentos', () => {
    expect(normalizar('Café LAVANDERÍA')).toBe('cafe lavanderia');
  });

  it('con una sola letra todavía no busca', async () => {
    await escribir('c');
    expect(pantalla.querySelectorAll('.resultado').length).toBe(0);
  });

  it('"cafe" encuentra el gasto y el pendiente, con o sin acento', async () => {
    await escribir('cafe');
    const titulos = [...pantalla.querySelectorAll('h3')].map(h => h.textContent);
    expect(titulos).toEqual(['Gastos', 'Pendientes']);
    expect(pantalla.textContent).toContain('2 resultados');
  });

  it('también busca en la ubicación del inventario', async () => {
    await escribir('lavanderia');
    expect(pantalla.querySelector('.resultado .texto')?.textContent).toBe('Cloro');
  });

  // 14·E2
  it('si la URL trae ?q=cloro, busca eso al abrir', async () => {
    fixture.componentRef.setInput('q', 'cloro');
    await fixture.whenStable();
    expect((pantalla.querySelector('input') as HTMLInputElement).value).toBe('cloro');
    expect(pantalla.querySelector('.resultado .texto')?.textContent).toBe('Cloro');
  });

  it('si nada coincide, lo dice', async () => {
    await escribir('zzz');
    expect(pantalla.querySelector('.vacio')?.textContent).toContain('Nada coincide');
  });
});