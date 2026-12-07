import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router'; // M10
import { HttpTestingController } from '@angular/common/http/testing'; // 17·E1

import { Bienvenida } from './bienvenida';

describe('Bienvenida', () => {
  let component: Bienvenida;
  let fixture: ComponentFixture<Bienvenida>;

   beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Bienvenida],
      providers: [provideRouter([])], // M10: usa routerLink, necesita el router
    }).compileComponents();

    fixture = TestBed.createComponent(Bienvenida);
    component = fixture.componentInstance;
    await fixture.whenStable();
   });

   it('should create', () => {
    expect(component).toBeTruthy();
   });

   // 17 E1
   it('dice Cargando mientras la API no response, y luego los pendientes', async () => {
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).toContain('Cargando...');

    TestBed.inject(HttpTestingController)
      .expectOne(r => r.url.endsWith('/pendientes'))
      .flush([{ id: 'a', texto: 'Pagar la luz', hecho: false, creado: '2026-12-01' }]);
    await fixture.whenStable();

    expect(pantalla.textContent).not.toContain('Cargando...');
    expect(pantalla.textContent).toContain('Pagar la luz');
   });
});