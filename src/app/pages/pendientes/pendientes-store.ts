import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Pendiente } from './pendiente';

@Injectable({
  providedIn: 'root',
})
export class PendientesStore {
  // ––––– DEPENDENCIAS –––––
  // Módulo 17: ya no es localStorage, es tu API
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pendientes`;

  // ––––– ESTADO FUENTE (privado: solo este servicio lo cambia) –––––
  private readonly _lista = signal<Pendiente[]>([]);
  private readonly _cargando = signal(true);
  private readonly _error = signal<string | null>(null);
  private readonly _lenta = signal(false); //18 E2

  // ––––– Lo que ven los demás (solo lectura): igual que antes, más cargando y error –––––
  readonly lista = this._lista.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();
  readonly lenta = this._lenta.asReadonly(); // 18 E2
  readonly faltan = computed(() => this._lista().filter(p => !p.hecho).length);
  readonly hechos = computed(() => this._lista().length - this.faltan());
  readonly proximos = computed(() => this._lista().filter(p => !p.hecho).slice(0, 3));

  constructor() {
    // Al nacer el servicio, pide la lista a la API
    this.cargar();
  }

  // ––––– Métodos: la única forma de cambiar la lista, ahora pasando por la API –––––

  cargar(): void {
    this._cargando.set(true);
    this._error.set(null);
    this._lenta.set(false);
    // 18 E2: si en 3 segundos no contesta, avisamos que la API se esta despertando
    const aviso = setTimeout(() => this._lenta.set(true), 3000);
    this.http.get<Pendiente[]>(this.url).subscribe({
      next: lista => {
        clearTimeout(aviso);
        this._lista.set(lista);
        this._lenta.set(false);
        this._cargando.set(false);
      },
      error: () => {
        clearTimeout(aviso);
        this._error.set('No se pudo conectar con la API. ¿Está corriendo?');
        this._lenta.set(false);
        this._cargando.set(false);
      },
    });
  }

  agregar(texto: string): void {
    const limpio = texto.trim();
    if (!limpio) return;
    this._error.set(null);
    // La API le pone id y fecha; la lista se actualiza hasta que responde
    this.http.post<Pendiente>(this.url, { texto: limpio }).subscribe({
      next: nuevo => this._lista.update(lista => [...lista, nuevo]),
      error: (e: HttpErrorResponse) =>
        this._error.set(e.status === 409 ? 'Ya tienes ese pendiente.' : 'No se pudo guardar el pendiente.'),
    });
  }

  alternar(id: string): void {
    const antes = this._lista();
    const actual = antes.find(p => p.id === id);
    if (!actual) return;
    // 17·E3: optimista. Cambia la pantalla YA, sin esperar a la API...
    this._lista.update(lista => lista.map(p => (p.id === id ? { ...p, hecho: !p.hecho } : p)));
    this.http.patch<Pendiente>(`${this.url}/${id}`, { hecho: !actual.hecho }).subscribe({
      // ...y si la API falla, regresa la lista como estaba
      error: () => {
        this._lista.set(antes);
        this._error.set('No se pudo cambiar el pendiente.');
      },
    });
  }

  eliminar(id: string): void {
    this.http.delete(`${this.url}/${id}`).subscribe({
      next: () => this._lista.update(lista => lista.filter(p => p.id !== id)),
      error: () => this._error.set('No se pudo borrar el pendiente.'),
    });
  }

  limpiarHechos(): void {
    // La ruta del E2 del Módulo 16
    this.http.delete(`${this.url}/hechos`).subscribe({
      next: () => this._lista.update(lista => lista.filter(p => !p.hecho)),
      error: () => this._error.set('No se pudieron borrar los hechos.'),
    });
  }
}