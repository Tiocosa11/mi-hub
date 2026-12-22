import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing'; // 17·E4
import { Router, provideRouter } from '@angular/router'; // 20 E4

import { Ajustes } from './ajustes';

describe('Ajustes', () => {
  let component: Ajustes;
  let fixture: ComponentFixture<Ajustes>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Ajustes],
      providers: [provideRouter([])], // 20 E4: Ajustes ya usa el router
    }).compileComponents();
  });

  // Lo que guardamos aquí no debe quedarse para otros archivos
  afterEach(() => localStorage.clear());

  async function crear() {
    fixture = TestBed.createComponent(Ajustes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  it('should create', async () => {
    await crear();
    expect(component).toBeTruthy();
  });

  // 17·E4
  it('sin pendientes viejos no muestra la tarjeta', async () => {
    await crear();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Pendientes de antes');
  });

  it('sube a la API los que faltan, no los hechos, y los quita de localStorage', async () => {
    localStorage.setItem('mi-hub:pendientes', JSON.stringify([
      { id: '1', texto: 'comprar camisas', hecho: false, creado: '2026-11-20' },
      { id: '2', texto: 'ya estaba hecho', hecho: true, creado: '2026-11-20' },
    ]));
    await crear();
    const api = TestBed.inject(HttpTestingController);
    api.expectOne(r => r.url.endsWith('/pendientes')).flush([]);  // la carga 

    const boton = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find(b => b.textContent?.includes('Subirlos')) as HTMLButtonElement;
    boton.click();

    const post = api.expectOne(r => r.method === 'POST');
    expect(post.request.body).toEqual({ texto: 'comprar camisas' });
    expect(localStorage.getItem('mi-hub:pendientes')).toBeNull();
  });

  // 19 E3
  it('sin gastos viejos no muestra su tarjeta', async () => {
    await crear();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Gastos de antes');
  });

  it('sube los gastos viejos sin su id, y solo los borra cuando le dices', async () => {
    localStorage.setItem('mi-hub:gastos', JSON.stringify([
      { id: 'x1', concepto: 'Tacos', monto: 85, categoria: 'comida', fecha: '2026-11-20' },
      { id: 'x2', concepto: 'Luz', monto: 250, categoria: 'servicios', fecha: '2026-11-28' },
    ]));
    await crear();
    const pantalla = fixture.nativeElement as HTMLElement;
    const boton = (texto: string) =>
      [...pantalla.querySelectorAll('button')].find(b => b.textContent?.includes(texto)) as HTMLButtonElement;

    boton('Subirlos').click();
    const posts = TestBed.inject(HttpTestingController).match(r => r.method === 'POST');
    expect(posts.map(p => p.request.body)).toEqual([
      { concepto: 'Tacos', monto: 85, categoria: 'comida', fecha: '2026-11-20' },
      { concepto: 'Luz', monto: 250, categoria: 'servicios', fecha: '2026-11-28' },
    ]);
    expect(localStorage.getItem('mi-hub:gastos')).not.toBeNull(); // todavía no se borran

    await fixture.whenStable();
    boton('Ya los vi').click();
    expect(localStorage.getItem('mi-hub:gastos')).toBeNull();
  });

  // 20 E4
  it('borrar la cuenta pregunta antes, manda DELETE /yo y cierra la sesión', async () => {
    localStorage.setItem('mi-hub-sesion', 'abc');
    await crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const pantalla = fixture.nativeElement as HTMLElement;
    const boton = (texto: string) =>
      [...pantalla.querySelectorAll('button')].find(b => b.textContent?.includes(texto)) as HTMLButtonElement;

    boton('Borrar mi cuenta').click();
    await fixture.whenStable();
    const api = TestBed.inject(HttpTestingController);
    api.expectNone('http://localhost:8000/yo'); // todavía no: primero "¿Seguro?"

    boton('Sí, borrar todo').click();
    const peticion = api.expectOne('http://localhost:8000/yo');
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null);

    expect(localStorage.getItem('mi-hub-sesion')).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/entrar']);
  })

  // 21·E3
  it('sube hábitos (con sus días) e inventario de antes, y solo los borra cuando le dices', async () => {
    localStorage.setItem('mi-hub:habitos', JSON.stringify([
      { id: 'h1', nombre: 'Leer', creado: '2026-11-01', completados: ['2026-11-02'] },
    ]));
    localStorage.setItem('mi-hub:inventario', JSON.stringify([
      { id: 'a1', nombre: 'Café', categoria: 'despensa', cantidad: 1, minimo: 2, ubicacion: 'Alacena', actualizado: '2026-11-20' },
    ]));
    await crear();
    const pantalla = fixture.nativeElement as HTMLElement;
    const boton = (texto: string) =>
      [...pantalla.querySelectorAll('button')].find(b => b.textContent?.includes(texto)) as HTMLButtonElement;
    const api = TestBed.inject(HttpTestingController);

    boton('Subir hábitos e inventario').click();
    expect(api.expectOne('http://localhost:8000/habitos/importar').request.body).toEqual([
      { nombre: 'Leer', creado: '2026-11-01', completados: ['2026-11-02'] },
    ]);
    const post = api.expectOne(r => r.method === 'POST' && r.url.endsWith('/inventario'));
    expect(post.request.body).toEqual({ nombre: 'Café', categoria: 'despensa', cantidad: 1, minimo: 2, ubicacion: 'Alacena' });
    expect(localStorage.getItem('mi-hub:habitos')).not.toBeNull(); // todavía no

    await fixture.whenStable();
    boton('Ya los vi').click();
    expect(localStorage.getItem('mi-hub:habitos')).toBeNull();
    expect(localStorage.getItem('mi-hub:inventario')).toBeNull();
  });
  // 25 E4
  it('cerrar sesión en todos lados manda POST /yo/cerrar-sesiones y te saca', async () => {
    localStorage.setItem('mi-hub-sesion', 'abc');
    await crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const pantalla = fixture.nativeElement as HTMLElement;
    const boton = [...pantalla.querySelectorAll('button')].find(b =>
      b.textContent?.includes('Cerrar sesión en todos lados'),
    ) as HTMLButtonElement;

    boton.click();
    const peticion = TestBed.inject(HttpTestingController).expectOne('http://localhost:8000/yo/cerrar-sesiones');
    expect(peticion.request.method).toBe('POST');
    peticion.flush(null);

    expect(localStorage.getItem('mi-hub-sesion')).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/entrar']);
  });
  // 26 E4
  it('dice la versión de tu Hub y la de Angular', async () => {
    await crear();
    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Mi Hub 1.0.0');
    expect(texto).toMatch(/Angular 22\./);
  });
});