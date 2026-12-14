import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing'; // 21

import { Habitos } from './habitos';
import { HabitosStore } from './habitos-store';

describe('Habitos', () => {
  let component: Habitos;
  let fixture: ComponentFixture<Habitos>;
  let pantalla: HTMLElement;

  // El nombre del hábito que se ve marcado como seleccionado
  function seleccionado(): string | undefined {
    return pantalla.querySelector('.habito.seleccionado .nombre')?.textContent?.trim();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Habitos],
    }).compileComponents();

    // 21: los hábitos vienen de la API; aquí la de mentiras responde la lista
    TestBed.inject(HabitosStore);
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/habitos')).flush([
      { id: 'h1', nombre: 'Leer', creado: '2026-12-01', completados: [] },
      { id: 'h2', nombre: 'Correr', creado: '2026-12-01', completados: [] },
    ]);

    fixture = TestBed.createComponent(Habitos);
    component = fixture.componentInstance;
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  // Lo que guardamos aquí no debe quedarse para las pruebas de otros archivos
  afterEach(() => localStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Repaso 14: el seleccionado se tiene que notar en la lista
  it('marca como seleccionado el que se ve en el panel, y cambia al darle clic a otro', async () => {
    expect(seleccionado()).toBe('Leer');

    const nombres = pantalla.querySelectorAll('.habito .nombre') as NodeListOf<HTMLElement>;
    nombres[1].click(); // Correr
    await fixture.whenStable();

    expect(seleccionado()).toBe('Correr');
    expect(pantalla.querySelector('app-habito-detalle h3')?.textContent).toContain('Correr');
  });
});