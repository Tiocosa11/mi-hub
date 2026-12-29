import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject } from 'rxjs';

import { Avisos, quitarSuscripcion } from './avisos';

const URL_AVISOS = 'http://localhost:8000/avisos';

// Lo que da el navegador al suscribirse, de mentiras
const SUSCRIPCION = {
  endpoint: 'https://web.push.apple.com/abc',
  toJSON: () => ({
    endpoint: 'https://web.push.apple.com/abc',
    keys: { p256dh: 'llave', auth: 'secreto' },
  }),
} as unknown as PushSubscription;

// Un SwPush de mentiras, que se acuerda de si está suscrito
class PushDeMentiras {
  readonly isEnabled = true;
  readonly subscription = new BehaviorSubject<PushSubscription | null>(null);
  readonly requestSubscription = vi.fn(async () => {
    this.subscription.next(SUSCRIPCION);
    return SUSCRIPCION;
  });
  readonly unsubscribe = vi.fn(async () => this.subscription.next(null));
}

// Deja que corra lo que está después de cada await
const esperar = () => new Promise((listo) => setTimeout(listo));

describe('Avisos', () => {
  let push: PushDeMentiras;
  let api: HttpTestingController;

  // El navegador de las pruebas (jsdom) no tiene notificaciones: le ponemos unas de mentiras
  function crear(permiso: NotificationPermission): Avisos {
    vi.stubGlobal('PushManager', class {});
    vi.stubGlobal('Notification', { requestPermission: async () => permiso });
    push = new PushDeMentiras();
    TestBed.configureTestingModule({ providers: [{ provide: SwPush, useValue: push }] });
    api = TestBed.inject(HttpTestingController);
    return TestBed.inject(Avisos);
  }

  async function conClave(permiso: NotificationPermission): Promise<Avisos> {
    const avisos = crear(permiso);
    const cargando = avisos.cargarClave();
    api.expectOne(`${URL_AVISOS}/clave`).flush({ clave: 'BPublica' });
    await cargando;
    return avisos;
  }

  afterEach(() => {
    api?.verify();
    vi.unstubAllGlobals();
  });

  it('sin PushManager (Safari sin instalar) no están disponibles', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: SwPush, useValue: new PushDeMentiras() }],
    });
    const avisos = TestBed.inject(Avisos);
    expect(avisos.disponibles).toBe(false);
    expect(avisos.prendidos()).toBe(false);
  });

  it('prender: pide permiso, se suscribe con la clave y se lo cuenta a la API', async () => {
    const avisos = await conClave('granted');
    const prendiendo = avisos.prender();
    await esperar();

    expect(push.requestSubscription).toHaveBeenCalledWith({ serverPublicKey: 'BPublica' });
    const peticion = api.expectOne(`${URL_AVISOS}/suscripcion`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual(SUSCRIPCION.toJSON());
    peticion.flush(null);

    expect(await prendiendo).toBe(true);
    expect(avisos.prendidos()).toBe(true);
  });

  it('si dices que no, ni se suscribe', async () => {
    const avisos = await conClave('denied');
    expect(await avisos.prender()).toBe(false);
    expect(push.requestSubscription).not.toHaveBeenCalled();
  });

  it('si la API falla, quita la suscripción', async () => {
    const avisos = await conClave('granted');
    const prendiendo = avisos.prender();
    await esperar();
    api
      .expectOne(`${URL_AVISOS}/suscripcion`)
      .flush(null, { status: 500, statusText: 'Internal Server Error' });

    await expect(prendiendo).rejects.toBeTruthy();
    expect(avisos.prendidos()).toBe(false);
  });

  it('apagar: lo borra de la API y del navegador', async () => {
    const avisos = crear('granted');
    push.subscription.next(SUSCRIPCION);
    const apagando = avisos.apagar();
    await esperar();

    const peticion = api.expectOne((r) => r.method === 'DELETE');
    expect(peticion.request.params.get('endpoint')).toBe('https://web.push.apple.com/abc');
    peticion.flush(null);
    await apagando;
    expect(push.unsubscribe).toHaveBeenCalled();
    expect(avisos.prendidos()).toBe(false);
  });
});

describe('quitarSuscripcion', () => {
  afterEach(() => vi.unstubAllGlobals());

  function navegadorCon(unsubscribe: () => Promise<boolean>) {
    const registro = { pushManager: { getSubscription: async () => ({ unsubscribe }) } };
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => registro } });
  }

  it('quita la suscripción de este navegador', async () => {
    const unsubscribe = vi.fn(async () => true);
    navegadorCon(unsubscribe);
    await quitarSuscripcion();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('si no se puede, no truena: no te impide salir', async () => {
    navegadorCon(async () => {
      throw new Error('sin red');
    });
    await expect(quitarSuscripcion()).resolves.toBeUndefined();
  });
});