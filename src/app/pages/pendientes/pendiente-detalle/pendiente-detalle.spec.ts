import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendienteDetalle } from './pendiente-detalle';

describe('PendienteDetalle', () => {
  let component: PendienteDetalle;
  let fixture: ComponentFixture<PendienteDetalle>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendienteDetalle],
    }).compileComponents();

    fixture = TestBed.createComponent(PendienteDetalle);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
