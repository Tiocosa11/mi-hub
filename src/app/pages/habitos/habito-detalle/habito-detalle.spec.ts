import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HabitoDetalle } from './habito-detalle';
import { HabitoConEstadisticas } from '../habito';

describe('HabitoDetalle', () => {
  let fixture: ComponentFixture<HabitoDetalle>;

  const agua: HabitoConEstadisticas = {
    id: 'h1',
    nombre: 'Tomar agua',
    completados: ['2026-11-29', '2026-11-30'],
    creado: '2026-11-01',
    racha: 2,
    mejor: 5,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitoDetalle],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitoDetalle);
    // los tres son input.required
    fixture.componentRef.setInput('habito', agua);
    fixture.componentRef.setInput('dias', ['2026-11-28', '2026-11-29', '2026-11-30']);
    fixture.componentRef.setInput('hoy', '2026-11-30');
    await fixture.whenStable();
  });

  it('muestra racha, mejor racha y dias en total', () => {
    const valores = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.valor')].map(v => 
      v.textContent?.trim()
    );
    expect(valores).toEqual(['2', '5', '2',]);
  });

  it('marca el dia de hoy en el calendario', () => {
    const hoy = (fixture.nativeElement as HTMLElement).querySelector('.celda.hoy');
    expect(hoy?.textContent?.trim()).toBe('30');
  });
  // 29 E3: lo que oye el lector de pantalla en cada día del calendario
  it('cada día dice su fecha completa y si está hecho', () => {
    const celdas = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.celda')];
    expect(celdas.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'true']);
    expect(celdas[0].getAttribute('aria-label')).toBe('sábado, 28 de noviembre');
    expect(celdas[2].getAttribute('aria-label')).toBe('lunes, 30 de noviembre (hoy)');
  });
});