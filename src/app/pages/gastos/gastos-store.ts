import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { claveFecha } from '../../core/fechas';
import { Gasto, NuevoGasto } from './gasto';

@Injectable({
  providedIn: 'root',
})
export class GastosStore {
  // ------ DEPENDENCIAS ------
  // Modulo 19 ya no es localStorage, es tu API (igual que PendientesStore)
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/gastos`;

  // ------- ESTADO FUENTE (privado) -------
  private readonly _gastos = signal<Gasto[]>([]);
  private readonly _cargando = signal (true);
  private readonly _error = signal<string | null>(null);

  // ----- Lo que ven los demás: igual que antes, más cargando y error ---------
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();

  // lo más recientes primero
  readonly gastos = computed (() =>
  [...this._gastos()].sort((a, b) => b.fecha.localeCompare(a.fecha))
  );

  readonly totalDelMes = computed (() => {
    const mes = claveFecha(new Date()).slice(0, 7); // 'YYYY-MM'
    return this._gastos()
    .filter(g =>g.fecha.startsWith(mes))
    .reduce((suma, g) => suma + g.monto, 0);
  });

  // los meses que tienen gastos (más el actual), del más nuevo al mas viejo
  readonly meses = computed(() =>{
    const actual = claveFecha(new Date()).slice(0, 7);
    const todos = new Set([actual, ...this._gastos().map(g => g.fecha.slice(0, 7))])
    return [...todos].sort().reverse();
  });

  // 14: el total de cada uno de los últimos 6 meses, del más viejo al actual
  readonly ultimosSeisMeses = computed(() => {
     const hoy = new Date();
     return Array.from({ length: 6 }, (_, i) => {
      // new Date(año, mes - 5 + i): JavaScript acomoda solo los meses negativos (año anterior)
      const mes = claveFecha(new Date(hoy.getFullYear(), hoy.getMonth() -5 + i, 1)).slice(0, 7);
      const total = this._gastos()
      .filter(g => g.fecha.startsWith(mes))
      .reduce((suma, g) => suma + g.monto, 0);
      return { mes, total };
     });
  });

  constructor () {
    // Al nacer el servicio, pide los gastos a la API
    this.cargar();
  }

  // ------- Metodos: la unica forma de cambiar los gastos, pasando por la API -------

  cargar(): void{
    this._cargando.set(true);
    this._error.set(null);
    this.http.get<Gasto[]>(this.url).subscribe({
      next: gastos => {
        this._gastos.set(gastos);
        this._cargando.set(false);
  },
  error: () => {
    this._error.set('No se pudieron cargar tus gastos. ¿Está corriendo la API?');
    this._cargando.set(false);
      },
    });
  }

  agregar(nuevo: NuevoGasto): void {
    this._error.set(null);
    // La API le pone el id y regresa el gasto completo
    this.http.post<Gasto>(this.url, nuevo).subscribe({
      next: gasto => this._gastos.update(lista => [...lista, gasto]),
      error: () => this._error.set('No se pudo guardar el gasto.'),
    });
  }

  actualizar(id: string, cambios: NuevoGasto): void {
    this._error.set(null);
    // PUT: mandamos el gasto completo, y ponemos lo que regresa la API
    this.http.put<Gasto>(`${this.url}/${id}`, cambios).subscribe({
      next: gasto => this._gastos.update(lista => lista.map(g => (g.id === id ? gasto : g))),
      error: () => this._error.set('No se pudo cambiar el gasto.'),
    });
  }

  // ------- 19 E4: borrar con "Deshacer" ------
  // el gasto desaparece YA, pero el DELETE se manda hasta 5 segs despues
  private readonly _borrado = signal<Gasto | null>(null);
  readonly borrado = this._borrado.asReadonly();
  private espera?: ReturnType<typeof setTimeout>;

  eliminar(id: string): void {
    const gasto = this._gastos().find(g => g.id === id);
    if (!gasto) return;
    this.confirmarBorrado();
    this._gastos.update(lista => lista.filter(g => g.id !== id));
    this._borrado.set(gasto);
    this.espera = setTimeout(() => this.confirmarBorrado(), 5000);
  }

  deshacer(): void {
    const gasto = this._borrado();
    if(!gasto) return;
    clearTimeout(this.espera);
    this._borrado.set(null);
    this._gastos.update(lista => [...lista, gasto]);
  }

  private confirmarBorrado(): void {
    const gasto = this._borrado();
    if(!gasto) return;
    clearTimeout(this.espera);
    this._borrado.set(null);
    this.http.delete(`${this.url}/${gasto.id}`).subscribe({
      error: () => {
        this._gastos.update(lista => [...lista, gasto]);
        this._error.set('No se pudo borrar el gasto.');
      },
    });
  }
}