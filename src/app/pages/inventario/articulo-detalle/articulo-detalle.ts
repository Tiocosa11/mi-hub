import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Articulo, NOMBRE_CATEGORIA } from '../articulo'; // E3: Articulo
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

  // El artículo con ese id (o undefined si no existe)
  protected readonly articulo = computed(() => this.store.buscar(this.id()));

  // Borrar pide confirmación: primer clic pregunta, segundo clic borra
  protected readonly confirmando = signal(false);

  protected eliminar(): void {
    this.store.eliminar(this.id());
    this.router.navigate(['/inventario']);
  }

  // E3: crea una copia y te lleva a editarla
  protected duplicar(a: Articulo): void {
    const nuevoId = this.store.agregar({
      nombre: `${a.nombre} (copia)`,
      categoria: a.categoria,
      cantidad: a.cantidad,
      minimo: a.minimo,
      ubicacion: a.ubicacion,
    });
    this.router.navigate(['/inventario', nuevoId, 'editar']);
  }
}