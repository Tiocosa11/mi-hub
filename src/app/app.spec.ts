import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SwUpdate, VersionEvent } from '@angular/service-worker'; // 28 E2
import { Subject } from 'rxjs'; // 28 E2
import { App } from './app';
import { Sesion } from './core/sesion'; // 30 E1

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear(); // 13·E4: cada prueba arranca sin tema guardado
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])], // el menu usa routerLink: necesita el router
    }).compileComponents();
  });

  it('se crea', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra el logo y las 8 secciones del menu', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;

    expect(pantalla.querySelector('h1')?.textContent).toContain('Mi Hub');
    expect(pantalla.querySelectorAll('nav a').length).toBe(8);
  });

  // 13·E4
  it('el botón de tema cambia a oscuro y lo recuerda', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;
    const html = document.documentElement;

    expect(html.dataset['tema']).toBe('claro');

    (pantalla.querySelector('button.tema') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(html.dataset['tema']).toBe('oscuro');
    expect(localStorage.getItem('mi-hub:tema')).toBe('"oscuro"');
    expect(pantalla.querySelector('button.tema')?.textContent).toContain('Modo claro');
  });
  // 28 E1
  it('sin internet, lo dice arriba; y cuando vuelve, se quita', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).not.toContain('Sin conexión');

    window.dispatchEvent(new Event('offline'));
    await fixture.whenStable();
    expect(pantalla.querySelector('.banda')?.textContent).toContain('Sin conexión a internet.');

    window.dispatchEvent(new Event('online'));
    await fixture.whenStable();
    expect(pantalla.textContent).not.toContain('Sin conexión');
  });
  // 28 E2: un SwUpdate de mentira, al que le decimos cuándo "llega" una versión nueva
  it('cuando hay versión nueva, lo dice y ofrece actualizar', async () => {
    const eventos = new Subject<VersionEvent>();
    TestBed.overrideProvider(SwUpdate, { useValue: { isEnabled: true, versionUpdates: eventos } });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).not.toContain('versión nueva');

    // Primero encuentra una (todavía no está lista), y luego ya la descargó
    eventos.next({ type: 'VERSION_DETECTED', version: { hash: 'nueva' } });
    await fixture.whenStable();
    expect(pantalla.textContent).not.toContain('versión nueva');

    eventos.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'vieja' },
      latestVersion: { hash: 'nueva' },
    });
    await fixture.whenStable();
    expect(pantalla.querySelector('.banda')?.textContent).toContain('Hay una versión nueva de tu Hub.');
    expect(pantalla.querySelector('.banda button')?.textContent).toContain('Actualizar');
  });
  // 29 E2: colapsado, en pantalla solo hay letras y flechas, pero cada cosa conserva su nombre
  it('con el menú colapsado, cada liga y botón conserva su nombre', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;
    const colapsar = pantalla.querySelector('button.colapsar') as HTMLButtonElement;
    expect(colapsar.getAttribute('aria-expanded')).toBe('true');

    colapsar.click();
    await fixture.whenStable();

    expect(colapsar.getAttribute('aria-expanded')).toBe('false');
    expect(colapsar.getAttribute('aria-label')).toBe('Expandir menú');
    const nombres = [...pantalla.querySelectorAll('nav a')].map((a) => a.getAttribute('aria-label'));
    expect(nombres).toEqual([
      'Inicio',
      'Buscar',
      'Gastos',
      'Hábitos',
      'Pendientes',
      'Dashboard',
      'Inventario',
      'Ajustes',
    ]);
  });

  // 30 E1
  it('pone en el ícono cuántos pendientes faltan, y solo quita al salir', async () => {
    const setAppBadge = vi.fn(async () => { });
    Object.defineProperty(navigator, 'setAppBadge', { value: setAppBadge, configurable: true });
    localStorage.setItem('mi-hub-sesion', 'token-de-prueba');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(setAppBadge).not.toHaveBeenCalled(); // la lista todavía no llega


    TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:8000/pendientes')
      .flush([
        { id: '1', texto: 'Pagar la luz', hecho: false, creado: '2026-12-29' },
        { id: '2', texto: 'Comprar pan', hecho: true, creado: '2026-12-29' },
      ]);
    await fixture.whenStable();
    expect(setAppBadge).toHaveBeenLastCalledWith(1);

    TestBed.inject(Sesion).salir();
    await fixture.whenStable();
    expect(setAppBadge).toHaveBeenLastCalledWith(0);
    Reflect.deleteProperty(navigator, 'setAppBadge');
  });
});