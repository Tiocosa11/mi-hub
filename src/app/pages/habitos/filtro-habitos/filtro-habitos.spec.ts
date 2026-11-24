import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FiltroHabitos } from './filtro-habitos';

describe('FiltroHabitos', () => {
  let component: FiltroHabitos;
  let fixture: ComponentFixture<FiltroHabitos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FiltroHabitos],
    }).compileComponents();

    fixture = TestBed.createComponent(FiltroHabitos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
