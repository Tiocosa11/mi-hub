import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Almacenamiento } from '../../core/almacenamiento';
import { Habito } from './habito';
import { claveFecha } from '../../core/fechas';

const CLAVE = 'habitos';

@Injectable({
  providedIn: 'root',
})
export class HabitosStore {
  private readonly almacenamiento = inject(Almacenamiento);
  private readonly hoy= claveFecha(new Date());

  // ESTADO FUENTE (privado)
  private readonly _habitos = signal<Habito[]>(this.almacenamiento.leer<Habito[]>(CLAVE, []));

  // Lo que ven los demás
  readonly habitos = this._habitos.asReadonly();
  readonly completadosHoy = computed(
    () => this._habitos().filter(h => h.completados.includes(this.hoy)).length
  );

  constructor() {
    effect(() => this.almacenamiento.guardar(CLAVE, this._habitos()));
  }

  agregar(nombre: string): void {
    const limpio = nombre.trim();
    if (!limpio) return;
    const nuevo: Habito = { id: crypto.randomUUID(), nombre: limpio, completados: [], creado: this.hoy };
    this._habitos.update(lista => [...lista, nuevo]);
  }

  alternar(id: string, dia: string): void {
    this._habitos.update(lista =>
      lista.map(h => {
        if (h.id !== id) return h;
        const yaEstaba = h.completados.includes(dia);
        return {
          ...h,
          completados: yaEstaba ? h.completados.filter(d => d !== dia) : [...h.completados, dia],
        };
      })
    );
  }

  eliminar(id: string): void {
    this._habitos.update(lista => lista.filter(h => h.id !== id));
  }
  
  renombrar(id: string, nombre: string): void {
    this._habitos.update(lista => lista.map(h => (h.id === id ? { ...h, nombre } : h)));
  }
}