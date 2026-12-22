import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PendientesStore } from './pendientes-store';

@Component({
  selector: 'app-pendientes',
  imports: [RouterLink],
  templateUrl: './pendientes.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './pendientes.css',
})
export class Pendientes {
  // Pedimos el servicio. Angular nos da SIEMPRE la misma instancia.
  protected readonly store = inject(PendientesStore);

  protected agregar(input: HTMLInputElement): void {
    this.store.agregar(input.value);
    input.value = '';
  }
}
