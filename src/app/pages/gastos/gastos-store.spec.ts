import { TestBed } from '@angular/core/testing';

import { GastosStore } from './gastos-store';

describe('GastosStore', () => {
  let store: GastosStore;

  beforeEach(() => {
    // Hoy es 30 de noviembre de 2026
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 30, 12, 0));

    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(GastosStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('totalDelMes empieza en 0', () => {
    expect(store.totalDelMes()).toBe(0);
  });

  it('totalDelMes solo suma los gastos de este mes', () => {
    store.agregar({ concepto: 'Súper', monto: 500, categoria: 'comida', fecha: '2026-11-03' });
    store.agregar({ concepto: 'Luz', monto: 250.5, categoria: 'servicios', fecha: '2026-11-28' });
    store.agregar({ concepto: 'Gasolina', monto: 900, categoria: 'transporte', fecha: '2026-10-31' }); // octubre: no cuenta

    expect(store.totalDelMes()).toBe(750.5);
  });

  it('los gastos salen del más reciente al más viejo', () => {
    store.agregar({ concepto: 'Viejo', monto: 1, categoria: 'otros', fecha: '2026-11-01' });
    store.agregar({ concepto: 'Nuevo', monto: 1, categoria: 'otros', fecha: '2026-11-20' });

    expect(store.gastos().map(g => g.concepto)).toEqual(['Nuevo', 'Viejo']);
  });
});