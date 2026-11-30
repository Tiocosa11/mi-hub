import { TestBed } from '@angular/core/testing';
import { CanDeactivateFn } from '@angular/router';

import { sinGuardarGuard } from './sin-guardar-guard';

describe('sinGuardarGuard', () => {
  const executeGuard: CanDeactivateFn<unknown> = (...guardParameters) =>
    TestBed.runInInjectionContext(() => sinGuardarGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
