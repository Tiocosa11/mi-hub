import { TestBed } from '@angular/core/testing';

import { GastosStore } from './gastos-store';

describe('GastosStore', () => {
  let service: GastosStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GastosStore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
