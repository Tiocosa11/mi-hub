import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NOMBRE_CATEGORIA } from '../articulo';
import { InventarioStore } from '../inventario-store';

@Component({
  selector: 'app-articulo-detalle',
  imports: [RouterLink, DatePipe],
  templateUrl: './articulo-detalle.html',
  styleUrl: './articulo-detalle.css',
})
export class ArticuloDetalle {
  protected readonly store = inject(InventarioStore);
  private readonly router = inject(Router);
  protected readonly nombreCategoria = NOMBRE_CATEGORIA;

  // Llega de la URL: /inventario/:id
  readonly id = input.required<string>();

  // El articulo con ese ID (o undefined si no existe)
  protected readonly articulo = computed(() => this.store.buscar(this.id()));

  // Borrar pide confirmación: primer clic pregunta, segundo click borra
  protected readonly confirmando = signal(false);

  protected eliminar(): void {
    this.store.eliminar(this.id());
    this.router.navigate(['/inventario']);
  }
}