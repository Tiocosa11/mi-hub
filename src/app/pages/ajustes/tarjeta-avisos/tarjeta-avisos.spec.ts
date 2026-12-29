import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Avisos } from '../../../core/avisos';
import { TarjetaAvisos } from './tarjeta-avisos';

describe('TarjetaAvisos', () => {
  // El servicio, de mentiras: aquí solo probamos lo que se ve
  function avisosDeMentiras() {
    return {
      disponibles: true,
      prendidos: signal(false),
      clave: signal<string | null>('BPublica'),
      cargarClave: vi.fn(async () => { }),
      prender: vi.fn(async () => true),
      apagar: vi.fn(async () => { }),
      probar: vi.fn(async () => 2),
    };
  }

  async function crear(avisos: ReturnType<typeof avisosDeMentiras>) {
    TestBed.configureTestingModule({ providers: [{ provide: Avisos, useValue: avisos }] });
    const fixture = TestBed.createComponent(TarjetaAvisos);
    const pantalla = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const clic = async (texto: string) => {
      const boton = [...pantalla.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(texto),
      ) as HTMLButtonElement;
      boton.click();
      await new Promise((listo) => setTimeout(listo));
      await fixture.whenStable();
    };
    return { pantalla, clic };
  }

  it('donde no se puede, dice cómo instalarlo en iPhone', async () => {
    const avisos = { ...avisosDeMentiras(), disponibles: false };
    const { pantalla } = await crear(avisos);
    expect(pantalla.textContent).toContain('Agregar a');
    expect(pantalla.querySelector('button')).toBeNull();
    expect(avisos.cargarClave).not.toHaveBeenCalled();
  });

  it('si la API no tiene su llave, lo dice y no deja prender', async () => {
    const avisos = avisosDeMentiras();
    avisos.clave.set(null);
    avisos.cargarClave.mockRejectedValue(new Error('503'));
    const { pantalla } = await crear(avisos);
    expect(pantalla.textContent).toContain('Tu API todavía no puede mandar avisos.');
    expect(pantalla.querySelector('button')?.disabled).toBe(true);
  });

  it('prender, y si no das permiso, te dice qué hacer', async () => {
    const avisos = avisosDeMentiras();
    const { pantalla, clic } = await crear(avisos);
    await clic('Prender');
    expect(pantalla.textContent).toContain('Listo. Mándate uno de prueba.');

    avisos.prender.mockResolvedValue(false);
    await clic('Prender');
    expect(pantalla.textContent).toContain('No diste permiso.');
  });

  it('ya prendidos: mandar uno de prueba dice a cuántos dispositivos', async () => {
    const avisos = avisosDeMentiras();
    avisos.prendidos.set(true);
    const { pantalla, clic } = await crear(avisos);
    await clic('Mandar uno de prueba');
    expect(pantalla.textContent).toContain('Va en camino a 2 dispositivos.');
    await clic('Apagar');
    expect(pantalla.textContent).toContain('Este dispositivo ya no recibe avisos.');
  });
});