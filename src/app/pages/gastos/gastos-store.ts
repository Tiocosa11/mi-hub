import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../../core/fechas';
import { Gasto, NuevoGasto } from './gasto';

const CLAVE = 'gastos';

@Injectable({
  providedIn: 'root',
})
export class GastosStore {
  private readonly almacenamiento = inject(Almacenamiento);

  // Estado fuente (privado)<
  private readonly _gastos = signal<Gasto[]>(this.almacenamiento.leer<Gasto[]>(CLAVE, []));

  // lo que ven los demas
  // los más recientes primero
  readonly gastos = computed(()=>
    [...this._gastos()].sort((a, b) => b.fecha.localeCompare(a.fecha))
  );
  readonly totalDelMes = computed(() => {
    const mes = claveFecha(new Date()).slice(0, 7); // 'YYYY-MM'
    return this._gastos()
    .filter(g => g.fecha.startsWith(mes))
    .reduce((suma, g) => suma + g.monto, 0);
  });

  // Los Meses que tienen gastos (más el actual), del más nuevo al más viejo
  // Por ejemplo: (2026, 11)
  readonly meses = computed(() => {
    const actual = claveFecha(new Date()).slice(0, 7);
    const todos = new Set([actual, ...this._gastos().map(g => g.fecha.slice(0, 7))]);
    return [...todos].sort().reverse();
  });

  // 14: el total de cada uno de los últimos 6 meses, del más viejo al actual
  // Por ejemplo: [{mes:2026-07, total: 3200 }, ..., { mes: '2026-07', total: 850 }]
  readonly ultimosSeisMeses = computed(() => {
    const hoy = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      // new Date(año, mes -5 + i ): JavaScript acomoda solo los meses negativos (año anterior)
      const mes = claveFecha(new Date(hoy.getFullYear(), hoy.getMonth() - 5 + i, 1)).slice(0, 7); 
      const total = this._gastos()
        .filter(g => g.fecha.startsWith(mes))
        .reduce((suma, g) => suma + g.monto, 0);
      return { mes, total };
    });
  });

  constructor() {
    effect(() => this.almacenamiento.guardar(CLAVE, this._gastos()));
  }

  agregar(nuevo: NuevoGasto): void {
    const gasto: Gasto = { id: crypto.randomUUID(), ...nuevo};
    this._gastos.update(lista => [...lista, gasto]);
  }

  actualizar(id: string, cambios: NuevoGasto): void{
    this._gastos.update(lista => lista.map(g => (g.id === id ? { ...g, ...cambios } : g )));
  }

  eliminar(id: string): void {
    this._gastos.update(lista => lista.filter(g => g.id !== id));
  }
}