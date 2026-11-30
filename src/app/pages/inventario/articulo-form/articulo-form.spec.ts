import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router'; // M10

import { ArticuloForm } from './articulo-form';

describe('ArticuloForm', () => {
  let component: ArticuloForm;
  let fixture: ComponentFixture<ArticuloForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloForm],
      providers: [provideRouter([])], // M10: usa routerLink, necesita el router
    }).compileComponents();

    fixture = TestBed.createComponent(ArticuloForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });
  
  it('should create', () =>{
    expect(component).toBeTruthy();
  });
});