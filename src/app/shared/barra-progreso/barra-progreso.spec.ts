import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarraProgreso } from './barra-progreso';

describe('BarraProgreso', () => {
  let fixture: ComponentFixture<BarraProgreso>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarraProgreso],
    }).compileComponents();

    fixture = TestBed.createComponent(BarraProgreso);
    // porcentaje es input.required: hay que darselo antes de pintar
    fixture.componentRef.setInput('porcentaje', 40);
    await fixture.whenStable();
  });

  it('el relleno mide lo que dice porcentaje', () => {
    const relleno = (fixture.nativeElement as HTMLElement).querySelector('.relleno') as HTMLElement;
    expect(relleno.style.width).toBe('40%');
  });

  it('se actualiza cuando cambia el input', async () => {
  fixture.componentRef.setInput('porcentaje', 75);
  await fixture.whenStable();
  const relleno = (fixture.nativeElement as HTMLElement).querySelector('.relleno') as HTMLElement;
  expect(relleno.style.width).toBe('75%');
  });
});