import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../habitos/fechas';
import { Gasto, NuevoGasto } from './gasto';

const CLAVE = 'gastos';

@Injectable({
  providedIn: 'root',
})
export class GastosStore {
  private readonly almacenamiento = inject(Almacenamiento);

  // ESTADO FUENTE (privado)<
  private readonly _gastos = signal<Gasto[]>(this.almacenamiento.leer<Gasto[]>(CLAVE, []));

  // LO QUE VEN LOS DEMÁS
  // Los más recientes primero
  readonly gastos = computed(() => 
    [...this._gastos()].sort((a,b) => b.fecha.localeCompare(a.fecha))
  );
  readonly totalDelMes = computed(() => {
    const mes = claveFecha(new Date()).slice(0, 7); // 'YYYY-MM'
    return this._gastos()
    .filter(g => g.fecha.startsWith(mes))
    .reduce((suma, g) => suma + g.monto, 0);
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