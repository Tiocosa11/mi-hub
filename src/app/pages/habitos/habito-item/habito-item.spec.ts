import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HabitoItem } from './habito-item';
import { HabitoVista } from '../habito';

describe('HabitoItem', () => {
  let fixture: ComponentFixture<HabitoItem>;

  // Un hábito de prueba con todo lo que pide HabitoVista
  const agua: HabitoVista = {
    id: 'h1',
    nombre: 'Tomar agua',
    completados: ['2026-11-29', '2026-11-30'],
    creado: '2026-11-01',
    hechoHoy: true,
    racha: 2,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitoItem],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitoItem);
    // habito y semana son input.required: hay que dárselos antes de pintar
    fixture.componentRef.setInput('habito', agua);
    fixture.componentRef.setInput('semana', ['2026-11-28', '2026-11-29', '2026-11-30']);
    await fixture.whenStable();
  });

  it('muestra el nombre y la racha', () => {
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelector('button.nombre')?.textContent).toContain('Tomar agua');
    expect(pantalla.querySelector('.racha')?.textContent).toContain('2 dias');
  });

  it('pinta un cuadrito por dia de la semana, marcados los que cumplio', () => {
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelectorAll('.dia').length).toBe(3);
    expect(pantalla.querySelectorAll('.dia.hecho').length).toBe(2);
  });
});