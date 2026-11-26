import { TestBed } from '@angular/core/testing';

import { InventarioStore } from './inventario-store';

describe('InventarioStore', () => {
  let service: InventarioStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InventarioStore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
