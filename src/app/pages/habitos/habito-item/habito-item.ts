import { Component, computed, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { HabitoVista } from '../habito';

@Component({
  selector: 'app-habito-item',
  templateUrl: './habito-item.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './habito-item.css',
})
export class HabitoItem {
  // Datos que bajan del Padre
  readonly habito = input.required<HabitoVista>();
  readonly semana = input.required<string[]>();
  readonly seleccionado = input(false);

  // Eventos que suben al padre (todos mandan el id del habito)
  readonly alternarHoy = output<string>();
  readonly seleccionar = output<string>();
  readonly eliminar = output<string>();
  readonly renombrar = output<{ id: string; nombre: string }>();

  protected readonly editando = signal(false);
  protected guardarNombre(campo: HTMLInputElement): void {
    if (!this.editando()) return; // Evita guardar dos veces (Escape + blur)
    const nombre = campo.value.trim();
    if (nombre) this.renombrar.emit({ id: this.habito().id, nombre });
    this.editando.set(false);
  }

  protected readonly enRacha = computed(() => this.habito().racha >= 7);
}
