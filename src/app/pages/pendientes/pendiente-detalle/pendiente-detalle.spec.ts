import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PendienteDetalle } from './pendiente-detalle';

describe('PendienteDetalle', () => {
  let component: PendienteDetalle;
  let fixture: ComponentFixture<PendienteDetalle>;

  beforeEach(async () => {
    localStorage.clear(); // cada prueba empieza sin pendientes guardados

    await TestBed.configureTestingModule({
      imports: [PendienteDetalle],
      providers: [provideRouter([])], // usa routerLink: necesita el router
    }).compileComponents();
    
    fixture = TestBed.createComponent(PendienteDetalle);
    component = fixture.componentInstance;
    // id es input.required: en la app lo pone la URL, aquí se lo damos a mano
    fixture.componentRef.setInput('id', 'no-existe');
    await fixture.whenStable();
  });

  it('se crea', () => {
    expect(component).toBeTruthy();
  });

  it('avisa cuando el pendiente no existe', () => {
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelector('h2')?.textContent).toContain('Ese pendiente no existe');
  });
});