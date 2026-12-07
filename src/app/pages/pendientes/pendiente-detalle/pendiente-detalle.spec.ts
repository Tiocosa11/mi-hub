import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpTestingController } from '@angular/common/http/testing'; // 17·E2

import { PendienteDetalle } from './pendiente-detalle';

describe('PendienteDetalle', () => {
  let component: PendienteDetalle;
  let fixture: ComponentFixture<PendienteDetalle>;
  let pantalla: HTMLElement;

  // 17·E2: la API de mentiras contesta la lista que le demos
  async function responderLista(lista: unknown[]) {
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/pendientes')).flush(lista);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendienteDetalle],
      providers: [provideRouter([])], // usa routerLink: necesita el router
    }).compileComponents();

    fixture = TestBed.createComponent(PendienteDetalle);
    component = fixture.componentInstance;
    // id es input.required: en la app lo pone la URL, aquí se lo damos a mano
    fixture.componentRef.setInput('id', 'a');
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('se crea', () => {
    expect(component).toBeTruthy();
  });

  // 17·E2
  it('mientras carga no dice que no existe', () => {
    expect(pantalla.textContent).toContain('Cargando…');
    expect(pantalla.textContent).not.toContain('no existe');
  });

  it('muestra el pendiente cuando llega', async () => {
    await responderLista([{ id: 'a', texto: 'Pagar la luz', hecho: false, creado: '2026-12-01' }]);
    expect(pantalla.querySelector('h2')?.textContent).toContain('Pagar la luz');
  });

  it('avisa cuando el pendiente no existe', async () => {
    await responderLista([]);
    expect(pantalla.querySelector('h2')?.textContent).toContain('Ese pendiente no existe');
  });
});