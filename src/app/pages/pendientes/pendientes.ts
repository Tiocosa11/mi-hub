import { Component, inject } from '@angular/core';
import { PendientesStore } from './pendientes-store';

@Component({
  selector: 'app-pendientes',
  imports: [],
  templateUrl: './pendientes.html',
  styleUrl: './pendientes.css',
})
export class Pendientes {
  // Pedimos el servicio. Angular nos da SIEMPRE la misma instancia.
  protected readonly store = inject(PendientesStore);

  protected agregar(input: HTMLInputElement): void {
    this.store.agregar(input.value);
    input.value= '';
  }
}