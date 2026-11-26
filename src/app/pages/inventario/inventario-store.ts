import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../habitos/fechas';
import { Articulo, NuevoArticulo } from './articulo';

const CLAVE = 'inventario';

@Injectable({
  providedIn: 'root',
})
export class InventarioStore {
  private readonly almacenamiento = inject(Almacenamiento);

  // ESTADO FUENTE (privado)
  private readonly _articulos = signal<Articulo[]>(this.almacenamiento.leer<Articulo[]>(CLAVE, []));

  // LO QUE VEN LOS DEMÁS
  // Ordenados por nombre, de la A a la Z
  readonly articulos = computed(() =>
  [...this._articulos()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
);

// Los que ya llegaron a su mínimo
readonly porAcabarse = computed(() => this.articulos().filter(a => a.cantidad <= a.minimo));

constructor(){
  effect(() => this.almacenamiento.guardar(CLAVE, this._articulos()));
}

// READ: uno solo, por su id (o undefined si no existe)
buscar(id: string): Articulo | undefined {
  return this._articulos().find(ad => ad.id === id);
}

// CREATE: regresa el id nuevo, para poder ir a su detalle
agregar(nuevo: NuevoArticulo): string {
  const articulo: Articulo = { ...nuevo, id: crypto.randomUUID(), actualizado: claveFecha(new Date()) };
  this._articulos.update(lista => [...lista, articulo]);
  return articulo.id;
}

//Update: Reemplaza los datos y marca la fecha de hoy
actualizar(id:string, cambios: NuevoArticulo): void{
  const hoy =claveFecha(new Date());
  this._articulos.update(lista =>
    lista.map(a => (a.id === id ? { ...a, ...cambios, actualizado: hoy } :a))
  );
}

// UPDATE rápido desde la lista: +1 o -1, nunca menos de 0
ajustar(id: string, cuanto: number): void {
  const hoy = claveFecha(new Date());
  this._articulos.update(lista =>
    lista.map(a =>
      a.id === id ? { ...a, cantidad: Math.max(0, a.cantidad + cuanto), actualizado: hoy } : a
    )
  );
}

// DELETE
eliminar(id:string): void {
  this._articulos.update(lista => lista.filter(a => a.id !== id));
  }
}