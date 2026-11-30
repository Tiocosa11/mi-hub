import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { FechaRelativaPipe } from './fecha-relativa-pipe';

// Las pruebas no leen app.config.ts: el español se configura aquí también
registerLocaleData(localeEsMx);

describe('FechaRelativaPipe', () => {
  let pipe: FechaRelativaPipe;

  beforeEach(() => {
    // "Congela" el reloj: para esta prueba, hoy es 30 de noviembre de 2026 al mediodía
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 30, 12, 0));

    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }],
    });
    // El pipe usa inject(): hay que crearlo dentro de un contexto de inyección
    pipe = TestBed.runInInjectionContext(() => new FechaRelativaPipe());
  });

  afterEach(() => {
    vi.useRealTimers(); // regresa el reloj de verdad para las demás pruebas
  });

  it('hoy dice "Hoy"', () => {
    expect(pipe.transform('2026-11-30')).toBe('Hoy');
  });

  it('ayer dice "Ayer"', () => {
    expect(pipe.transform('2026-11-29')).toBe('Ayer');
  });

  it('hace 3 días dice "Hace 3 días"', () => {
    expect(pipe.transform('2026-11-27')).toBe('Hace 3 días');
  });

  it('más de una semana muestra la fecha corta', () => {
    expect(pipe.transform('2026-10-12')).toBe('12 oct');
  });
});