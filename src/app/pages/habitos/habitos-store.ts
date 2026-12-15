import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs'; // 21 E3
import { environment } from '../../../environments/environment';
import { Habito } from './habito';
import { claveFecha } from '../../core/fechas';

@Injectable({
  providedIn: 'root',
})
export class HabitosStore {
  // Módulo 21: ya no es localStorage, es tu API
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/habitos`;
  private readonly hoy = claveFecha(new Date());

  // ESTADO FUENTE (privado)
  private readonly _habitos = signal<Habito[]>([]);
  private readonly _cargando = signal(true);
  private readonly _error = signal<string | null>(null);

  // Lo que ven los demás: igual que antes, mas cargando y error
  readonly habitos = this._habitos.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();
  readonly completadosHoy = computed(
    () => this._habitos().filter(h => h.completados.includes(this.hoy)).length
  );

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this._cargando.set(true);
    this._error.set(null);
    this.http.get<Habito[]>(this.url).subscribe({
      next: habitos => {
        this._habitos.set(habitos);
        this._cargando.set(false);
      },
      error: () => {
        this._error.set('No se pudieron cargar tus hábitos.');
        this._cargando.set(false);
      },
    });
  }

  agregar(nombre: string): void {
    const limpio = nombre.trim();
    if(!limpio) return;
    this.http.post<Habito>(this.url, { nombre: limpio }).subscribe({
      next: nuevo => this._habitos.update(lista => [...lista, nuevo]),
      error: () => this._error.set('Nose pudo guardar el hábito.'),
    });
  }

  // Optimista (como tu 17 E3): la palomita cambia YA, y si la API falla, regresa
  alternar(id: string, dia: string): void{
    const antes = this._habitos();
    const habito = antes.find(h => h.id === id);
    if(!habito) return;
    const yaEstaba = habito.completados.includes(dia);
    this._habitos.update(lista =>
      lista.map(h =>
        h.id !== id
        ? h
        : { ...h, completados: yaEstaba ? h.completados.filter(d => d !== dia) : [...h.completados, dia] }
      )
    );
    // Marcar es PUT; desmarcar es DELETE. La misma dirección: /habitos/{id}/dias/{dia}
    const peticion = yaEstaba
    ? this.http.delete(`${this.url}/${id}/dias/${dia}`)
    : this.http.put(`${this.url}/${id}/dias/${dia}`, null);
    peticion.subscribe({
      error: () => {
        this._habitos.set(antes);
        this._error.set('No se pudo cambiar el día.');
      },
    });
  }

  eliminar(id: string): void {
    this.http.delete(`${this.url}/${id}`).subscribe({
      next: () => this._habitos.update(lista => lista.filter(h => h.id !== id)),
      error: () => this._error.set('No se pudo borrar el hábito.'),
    });
  }

  renombrar(id: string, nombre: string): void {
    this.http.patch<Habito>(`${this.url}/${id}`, { nombre }).subscribe({
      next: cambiado => this._habitos.update(lista => lista.map(h => (h.id === id ? cambiado : h ))),
      error: () => this._error.set('No se pudo renombrar el hábito.'),
    });
  }

  // 21 E3: sube varios hábitos de golpe, con sus días (los de antes, de localStorage)
  importar(habitos: Omit<Habito, 'id'>[]): Observable<Habito[]> {
    return this.http.post<Habito[]>(`${this.url}/importar`, habitos).pipe(
      tap(nuevos => this._habitos.update(lista => [...lista, ...nuevos]))
    );
  }
}