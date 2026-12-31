import { Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom, map, of } from 'rxjs';
import { environment } from '../../environments/environment';

// 30: los avisos (notificaciones) de ESTE dispositivo. Tu Mac y tu celular se prenden por separado
@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly http = inject(HttpClient);
  private readonly push = inject(SwPush);
  private readonly url = `${environment.apiUrl}/avisos`;

  // ¿Se puede aquí? Hace falta el service worker (con ng serve no hay) y que el navegador sepa.
  // En iPhone, Safari solo sabe si abres tu Hub desde su ícono en la pantalla de inicio
  readonly disponibles = this.push.isEnabled && 'PushManager' in window && 'Notification' in window;

  // SwPush avisa cada vez que este navegador se suscribe o se quita
  readonly prendidos = toSignal(
    this.disponibles ? this.push.subscription.pipe(map((s) => s !== null)) : of(false),
    { initialValue: false },
  );

  // La llave pública de tu API. null: todavía no llega (o tu API no la tiene)
  private readonly _clave = signal<string | null>(null);
  readonly clave = this._clave.asReadonly();

  // Se pide ANTES del clic: el iPhone solo deja preguntar justo cuando tocas el botón, y si ahí
  // hubiera que esperar a tu API (que a veces se está despertando), ya no contaría como toque
  async cargarClave(): Promise<void> {
    const { clave } = await firstValueFrom(this.http.get<{ clave: string }>(`${this.url}/clave`));
    this._clave.set(clave);
  }

  // 30 E4: a que hora llega el recordatorio (de tu cuenta: la misma en todos tus dispositivos)
  private readonly _hora = signal(20);
  readonly hora = this._hora.asReadonly();

  async cargarHora(): Promise<void> {
    const { hora } = await firstValueFrom(this.http.get<{ hora: number }>(`${this.url}/hora`));
    this._hora.set(hora);
  }

  async cambiarHora(hora: number): Promise<void> {
    await firstValueFrom(this.http.put(`${this.url}/hora`, { hora }));
    this._hora.set(hora);
  }

  // Pide permiso, se suscribe y se lo cuenta a tu API. Regresa false si dijiste que no
  async prender(): Promise<boolean> {
    const clave = this._clave();
    if (clave === null) return false;
    if ((await Notification.requestPermission()) !== 'granted') return false;

    const suscripcion = await this.push.requestSubscription({ serverPublicKey: clave });
    try {
      await firstValueFrom(this.http.put(`${this.url}/suscripcion`, suscripcion.toJSON()));
    } catch (error) {
      // Tu API no se enteró: mejor quitarla, para no decir "prendidos" sin que lleguen
      await this.push.unsubscribe();
      throw error;
    }
    return true;
  }

  async apagar(): Promise<void> {
    const suscripcion = await firstValueFrom(this.push.subscription);
    if (suscripcion === null) return;
    const params = { endpoint: suscripcion.endpoint };
    await firstValueFrom(this.http.delete(`${this.url}/suscripcion`, { params }));
    await this.push.unsubscribe();
  }

  // Regresa a cuántos dispositivos tuyos se mandó
  async probar(): Promise<number> {
    const respuesta = await firstValueFrom(
      this.http.post<{ enviados: number }>(`${this.url}/prueba`, null),
    );
    return respuesta.enviados;
  }
}

// 30: al salir de tu cuenta, este navegador deja de recibir avisos. Se hace directo con el
// navegador (sin SwPush ni tu API): cuando tu API intente mandarle uno, le dirán que ya no existe
// (410) y lo borra sola
export async function quitarSuscripcion(): Promise<void> {
  try {
    const registro = await navigator.serviceWorker?.getRegistration();
    const suscripcion = await registro?.pushManager?.getSubscription();
    await suscripcion?.unsubscribe();
  } catch {
    // Si el navegador no puede, no importa: que eso no te impida salir
  }
}