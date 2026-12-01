import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';


import { Dashboard } from './dashboard';
import { destroyDetachedRouteHandle } from '@angular/router';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      // 13E3: internet "de mentiras": las peticiones se quedan esperando
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges(); // no usamos whenStables: esperaria a internet para siempre
  });
  
  it('should creare', () => {
    expect(component).toBeTruthy();
  });

  // 13E3
  it('mientras carga muestra los dos esqueletos', () => {
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelectorAll('.esqueleto').length).toBe(2);
    expect(pantalla.textContent).not.toContain('No se pudo');
  });

  // 13E3
  it('si el clima falla, quita su esqueleto y muestra el error', async () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('open-meteo')).flush('falló', { status: 500, statusText: 'Error' });
    http.expectOne(r => r.url.includes('frankfurter')); // el tipo de cambio sigue esperando 
    await fixture.whenStable();

    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelectorAll('.esqueleto').length).toBe(1);
    expect(pantalla.textContent).toContain('No se pudo cargar el clima'); 
  });
});