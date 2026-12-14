import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Articulo, NuevoArticulo } from './articulo';

@Injectable({
  providedIn: 'root',
})
export class InventarioStore {
  // Módulo 21: ya no es localStorage, es tu API
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/inventario`;

  // ESTADO FUENTE (privado)
  private readonly _articulos = signal<Articulo[]>([]);
  private readonly _cargando = signal(true);
  private readonly _error = signal<string | null>(null);

  // Lo que ven los demás: igual que antes, más cargando y error
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();

  // Ordenados por nombre, de la A a la Z
  readonly articulos = computed(() =>
    [...this._articulos()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  );

  // Los que ya llegaron a su mínimo
  readonly porAcabarse = computed(() => this.articulos().filter(a => a.cantidad <= a.minimo));

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this._cargando.set(true);
    this._error.set(null);
    this.http.get<Articulo[]>(this.url).subscribe({
      next: articulos => {
        this._articulos.set(articulos);
        this._cargando.set(false);
      },
      error: () => {
        this._error.set('No se pudo cargar tu inventario.');
        this._cargando.set(false);
      },
    });
  }

  // READ: uno solo, por su id(o undefined si no existe, o si todavia no llega la lista)
  buscar(id: string): Articulo | undefined {
    return this._articulos().find(a => a.id === id);
  }

  // CREATE: antes regresaba el id al instante. Ahora el id lo pone la API, así que regresa
  // la petición: quien llama se suscribe y, cuando llega el articulo, ya tiene su id
  agregar(nuevo: NuevoArticulo): Observable<Articulo> {
    return this.http.post<Articulo>(this.url, nuevo).pipe(
      tap(articulo => this._articulos.update(lista => [...lista, articulo]))
    );
  }

  // UPDATE: reemplaza los datos (la API pone la fecha de hoy)
  actualizar(id: string, cambios: NuevoArticulo): void {
    this.http.put<Articulo>(`${this.url}/${id}`, cambios).subscribe({
      next: articulo => this.reemplazar(articulo),
      error: () => this._error.set('No se pudo guardar el artículo.'),
    });
  }

  // Update: reemplaza los datos (la API pone la fecha de hoy)
  ajustar(id: string, cuanto: number): void {
    this.http.patch<Articulo>(`${this.url}/${id}/ajustar`, { cuanto }).subscribe({
      next: articulo => this.reemplazar(articulo),
      error: () => this._error.set('No se pudo cambiar la cantidad.'),
    });
  }

  // DELETE
  eliminar(id: string): void {
    this.http.delete(`${this.url}/${id}`).subscribe({
      next: () => this._articulos.update(lista => lista.filter(a => a.id !== id)),
      error: () => this._error.set('No se pudo borrar el articulo.'),
    });
  }

  private reemplazar(articulo: Articulo): void {
    this._articulos.update(lista => lista.map(a => (a.id === articulo.id ? articulo : a)));
  }
}