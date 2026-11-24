import { TestBed } from '@angular/core/testing';

import { HabitosStore } from './habitos-store';

describe('HabitosStore', () => {
  let service: HabitosStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HabitosStore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
