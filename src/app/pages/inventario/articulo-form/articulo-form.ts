import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals'; // 27
import { Router, RouterLink } from '@angular/router';
import { CATEGORIAS_ARTICULO, CategoriaArticulo } from '../articulo';
import { InventarioStore } from '../inventario-store';
import { ConCambios } from '../sin-guardar-guard'; // E4
import { mensajeError } from '../../../shared/mensaje-error'; // 27

@Component({
  selector: 'app-articulo-form',
  imports: [FormField, FormRoot, RouterLink], // 27
  templateUrl: './articulo-form.html',
  styleUrl: './articulo-form.css',
})
export class ArticuloForm implements ConCambios {
  // E4: ConCambios
  private readonly store = inject(InventarioStore);
  private readonly router = inject(Router);
  protected readonly categorias = CATEGORIAS_ARTICULO;

  // Llega de la URL solo al editar: /inventario/:id/editar
  // En /inventario/nuevo no hay id, por eso es input() y no input.required()
  readonly id = input<string>();
  protected readonly esNuevo = computed(() => !this.id());

  // 27: los datos del formulario viven en un signal (el "modelo")
  protected readonly articulo = signal({
    nombre: '',
    categoria: 'despensa' as CategoriaArticulo,
    cantidad: 1 as number | null, // 27: si borras el número, el input deja null
    minimo: 1 as number | null,
    ubicacion: '',
  });

  // 27: form() envuelve el modelo y le pone reglas. Al enviar (formRoot), si todo está bien, corre action
  protected readonly form = form(
    this.articulo,
    (a) => {
      required(a.nombre, { message: 'Escribe el nombre.' });
      maxLength(a.nombre, 40, { message: 'Máximo 40 caracteres.' });
      maxLength(a.ubicacion, 30, { message: 'Máximo 30 caracteres.' });
      required(a.cantidad, { message: 'Escribe una cantidad de 0 o más.' });
      min(a.cantidad, 0, { message: 'Escribe una cantidad de 0 o más.' });
      required(a.minimo, { message: 'Escribe un mínimo de 0 o más.' });
      min(a.minimo, 0, { message: 'Escribe un mínimo de 0 o más.' });
    },
    { name: 'articulo', submission: { action: async () => this.guardar() } },
  );

  protected readonly mensajeError = mensajeError; // 27: para usarla en el HTML
  protected readonly noExiste = signal(false);
  private guardado = false; // E4: al guardar ya no hay que preguntar

  // 21 E2: si recargas en /inventario/abc/editar, el articulo llega DESPUES (cuando la API contesta).
  //// Un effect vuelve a correr cuando cambia lo que lee (el id, la lista): llena el formulario cuando llegue
  protected readonly cargando = computed(() => !this.esNuevo() && this.store.cargando());
  private lleno = false;

  constructor() {
    effect(() => {
      const id = this.id();
      if (!id || this.lleno || this.store.cargando()) return; // nuevo, ya lleno, o todavía no llega
      const a = this.store.buscar(id);
      if (a) {
        this.articulo.set({
          nombre: a.nombre,
          categoria: a.categoria,
          cantidad: a.cantidad,
          minimo: a.minimo,
          ubicacion: a.ubicacion,
        });
        this.lleno = true; // una sola vez: sino, borraría lo que estés escribiendo
      } else {
        this.noExiste.set(true);
      }
    });
  }

  // E4: lo llama el guard antes de salir. Es público (sin protected) porque lo usa alguien de afuera
  hayCambios(): boolean {
    return this.form().dirty() && !this.guardado; // 27: dirty() es un signal
  }

  // 27: solo llega aquí si todo es válido (formRoot revisa antes)
  private guardar(): void {
    const { nombre, categoria, cantidad, minimo, ubicacion } = this.articulo();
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
      this.store
        .agregar(datos)
        .subscribe((nuevo) => this.router.navigate(['/inventario', nuevo.id]));
    }
  }
}