import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core'; // E4: ya no se usa signal
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Articulo, NOMBRE_CATEGORIA } from '../articulo'; // E3: Articulo
import { InventarioStore } from '../inventario-store';
import { BotonConfirmar } from '../../../shared/boton-confirmar/boton-confirmar'; // E4

@Component({
  selector: 'app-articulo-detalle',
  imports: [RouterLink, DatePipe, BotonConfirmar],
  templateUrl: './articulo-detalle.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './articulo-detalle.css',
})
export class ArticuloDetalle {
  protected readonly store = inject(InventarioStore);
  private readonly router = inject(Router);
  protected readonly nombreCategoria = NOMBRE_CATEGORIA;

  // Llega de la URL: /inventario/:id
  readonly id = input.required<string>();

  // El articulo con ese id( o undefined si no existe)
  protected readonly articulo = computed(() => this.store.buscar(this.id()));

  // E4: el "¿Seguro?" ahora lo maneja <app-boton-confirmar>

  protected eliminar(): void {
    this.store.eliminar(this.id());
    this.router.navigate(['/inventario']);
  }

  // E3: crea una copia y te lleva a editarla
  protected duplicar(a: Articulo): void {
    this.store
      .agregar({
        nombre: `${a.nombre} (copia)`,
        categoria: a.categoria,
        cantidad: a.cantidad,
        minimo: a.minimo,
        ubicacion: a.ubicacion,
      })
      // 21: cuando la API regresa la copia (con su id), a editarla
      .subscribe((copia) => this.router.navigate(['/inventario', copia.id, 'editar']));
  }
}
