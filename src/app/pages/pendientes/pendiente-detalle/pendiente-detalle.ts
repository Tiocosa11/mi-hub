import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PendientesStore } from '../pendientes-store';

@Component({
  selector: 'app-pendiente-detalle',
  imports: [RouterLink],
  templateUrl: './pendiente-detalle.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './pendiente-detalle.css',
})
export class PendienteDetalle {
  protected readonly store = inject(PendientesStore);

  // Llega de la URL: /pendientes/:id
  readonly id = input.required<string>();

  // Busca el pendiente con eses id (o undefined si no existe)
  protected readonly pendiente = computed(() => this.store.lista().find((p) => p.id === this.id()));
}
