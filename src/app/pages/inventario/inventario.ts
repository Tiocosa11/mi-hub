import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORIAS_ARTICULO, NOMBRE_CATEGORIA } from './articulo';
import { InventarioStore } from './inventario-store';

@Component({
  selector: 'app-inventario',
  imports: [RouterLink],
  templateUrl: './inventario.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './inventario.css',
})
export class Inventario {
  protected readonly store = inject(InventarioStore);
  protected readonly categorias = CATEGORIAS_ARTICULO;
  protected readonly nombreCategoria = NOMBRE_CATEGORIA;

  // ======= FILTROS (estado de pantalla) =======
  protected readonly busqueda = signal('');
  protected readonly categoriaSeleccionada = signal('todas');
  protected readonly soloPorAcabarse = signal(false); // E1

  // Lo que se ve en la lista
  protected readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const cat = this.categoriaSeleccionada();
    const solo = this.soloPorAcabarse(); // E1
    return this.store.articulos().filter(
      (a) =>
        (cat === 'todas' || a.categoria === cat) &&
        (a.nombre.toLowerCase().includes(texto) || a.ubicacion.toLowerCase().includes(texto)) &&
        (!solo || a.cantidad <= a.minimo), // E1: si está marcado, solo los que se acaban
    );
  });
}
