import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing'; // 17·E4

import { Ajustes } from './ajustes';

describe('Ajustes', () => {
  let component: Ajustes;
  let fixture: ComponentFixture<Ajustes>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Ajustes],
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
    api.expectOne(r => r.method === 'GET').flush([]); // la carga inicial del store

    const boton = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find(b => b.textContent?.includes('Subirlos')) as HTMLButtonElement;
    boton.click();

    const post = api.expectOne(r => r.method === 'POST');
    expect(post.request.body).toEqual({ texto: 'comprar camisas' });
    expect(localStorage.getItem('mi-hub:pendientes')).toBeNull();
  });
});