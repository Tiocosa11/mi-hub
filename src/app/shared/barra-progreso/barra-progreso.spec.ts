import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarraProgreso } from './barra-progreso';

describe('BarraProgreso', () => {
  let component: BarraProgreso;
  let fixture: ComponentFixture<BarraProgreso>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarraProgreso],
    }).compileComponents();

    fixture = TestBed.createComponent(BarraProgreso);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
