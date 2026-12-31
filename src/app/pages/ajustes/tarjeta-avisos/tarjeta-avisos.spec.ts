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
      hora: signal(20), // 30 E4
      cargarHora: vi.fn(async () => { }), // 30 E4
      cambiarHora: vi.fn(async (_hora: number) => { }), // 30 E4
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

  // 30 E4
  it('cambiar la hora la guarda; y si la API falla, regresa a la de antes', async () => {
    const avisos = avisosDeMentiras();
    avisos.prendidos.set(true);
    const { pantalla } = await crear(avisos);
    const caja = pantalla.querySelector('select') as HTMLSelectElement;
    expect(caja.selectedOptions[0].textContent?.trim()).toBe('8 p.m.');

    const elegir = async (hora: string) => {
      caja.value = hora;
      caja.dispatchEvent(new Event('change'));
      await new Promise((listo) => setTimeout(listo));
    };
    avisos.cambiarHora.mockImplementationOnce(async (hora) => avisos.hora.set(hora));
    await elegir('7');
    expect(avisos.cambiarHora).toHaveBeenCalledWith(7);
    expect(pantalla.textContent).toContain('Hora guardada.');

    avisos.cambiarHora.mockRejectedValueOnce(new Error('sin conexión'));
    await elegir('12');
    expect(caja.value).toBe('7');
    expect(pantalla.textContent).toContain('No se pudo cambiar la hora.');
  });
});