import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HabitoDetalle } from './habito-detalle';

describe('HabitoDetalle', () => {
  let component: HabitoDetalle;
  let fixture: ComponentFixture<HabitoDetalle>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitoDetalle],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitoDetalle);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
