import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])], // el menu usa routerLink: necesita el router
    }).compileComponents();
  });

  it('se crea', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra el logo y las 7 secciones del menu', async () =>{
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;

    expect(pantalla.querySelector('h1')?.textContent).toContain('Mi Hub');
    expect(pantalla.querySelectorAll('nav a').length).toBe(7);
  });
});