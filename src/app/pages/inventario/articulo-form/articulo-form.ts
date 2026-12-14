import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CATEGORIAS_ARTICULO, CategoriaArticulo } from '../articulo';
import { InventarioStore } from '../inventario-store';
import { ConCambios } from '../sin-guardar-guard'; // E4

@Component({
  selector: 'app-articulo-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './articulo-form.html',
  styleUrl: './articulo-form.css',
})
export class ArticuloForm implements OnInit, ConCambios { // E4: ConCambios
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly store = inject(InventarioStore);
  private readonly router = inject(Router);
  protected readonly categorias = CATEGORIAS_ARTICULO;

  // Llega de la URL solo al editar: /inventario/:id/editar
  // En /inventario/nuevo no hay id, por eso es input() y no input.required()
  readonly id = input<string>();
  protected readonly esNuevo = computed(() => !this.id());

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    categoria: this.fb.control<CategoriaArticulo>('despensa'),
    cantidad: this.fb.control<number | null>(1, [Validators.required, Validators.min(0)]),
    minimo: this.fb.control<number | null>(1, [Validators.required, Validators.min(0)]),
    ubicacion: ['', Validators.maxLength(30)],
  });

  protected readonly enviado = signal(false);
  protected readonly noExiste = signal(false);
  private guardado = false; // E4: al guardar ya no hay que preguntar

  // Los inputs de la URL ya tienen valor aquí (en el constructor todavía no)
  ngOnInit(): void {
    const id = this.id();
    if (!id) return; // es nuevo: el formulario se queda con sus valores iniciales

    const a = this.store.buscar(id);
    if (a) {
      this.form.setValue({
        nombre: a.nombre,
        categoria: a.categoria,
        cantidad: a.cantidad,
        minimo: a.minimo,
        ubicacion: a.ubicacion,
      });
    } else {
      this.noExiste.set(true);
    }
  }

  // E4: lo llama el guard antes de salir. Es público (sin protected) porque lo usa alguien de afuera
  hayCambios(): boolean {
    return this.form.dirty && !this.guardado;
  }

  protected mostrarError(campo: 'nombre' | 'cantidad' | 'minimo' | 'ubicacion'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }

  protected guardar(): void {
    this.enviado.set(true);
    if (this.form.invalid) return;

    const { nombre, categoria, cantidad, minimo, ubicacion } = this.form.getRawValue();
    const datos = {
      nombre: nombre.trim(),
      categoria,
      cantidad: cantidad ?? 0,
      minimo: minimo ?? 0,
      ubicacion: ubicacion.trim(),
    };

    this.guardado = true; // E4
    const id = this.id();
    if (id) {
      this.store.actualizar(id, datos);
      this.router.navigate(['/inventario', id]);
    } else {
      // 21: el id nlo pone la API. Nos suscribimos, y cuando llega el artículo, vamos a su detalle
      this.store.agregar(datos).subscribe(nuevo => this.router.navigate(['/inventario', nuevo.id]));
    }
  }
}