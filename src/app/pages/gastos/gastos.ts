import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { claveFecha } from '../habitos/fechas';
import { CATEGORIAS, Categoria, Gasto } from './gasto';
import { GastosStore } from './gastos-store';
import { noFutura } from './validadores';
import { NombreCategoriaPipe } from './nombre-categoria-pipe';
import { MontoAlto } from '../../shared/monto-alto';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { BarraProgreso } from '../../shared/barra-progreso/barra-progreso';

@Component({
  selector: 'app-gastos',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, NombreCategoriaPipe, MontoAlto, Tarjeta, BarraProgreso],
  templateUrl: './gastos.html',
  styleUrl: './gastos.css',
})
export class Gastos {
  // ––––––––––––––– DEPENDENDENCIAS –––––––––––––––
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly store = inject(GastosStore);

  protected readonly categorias = CATEGORIAS;

  // El formulario
  // Cada campo: [valor inicial, reglas] 
  protected readonly form = this.fb.group({
    concepto: ['', [Validators.required, Validators.maxLength(60)]],
      monto: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
      categoria: this.fb.control<Categoria>('comida', Validators.required),
      fecha: [claveFecha(new Date()), [Validators.required, noFutura]],
  });
  // Si estamos editando, el id del gasto; si no, null
  protected readonly editandoId = signal <string | null>(null);

  // ¿Ya intentó guardar? Para mostrar todos los errores aunque no haya tocado los campos
  protected readonly enviado = signal(false);

  // ======= FILTROS (estado de pantalla) =======
  protected readonly mesSeleccionado = signal(claveFecha(new Date()).slice(0, 7)); //'YYYY-MM'
  protected readonly categoriaSeleccionada = signal('todas');

  // Los gastos del mes elegido (todas las categorías)
  protected readonly delMes = computed(() =>
  this.store.gastos().filter(g => g.fecha.startsWith(this.mesSeleccionado()))
);
  
// lo que se ve en la lista: el mes y, si eligió una, la categoria
protected readonly filtrados = computed(() => {
  const cat = this.categoriaSeleccionada();
  return cat === 'todas' ? this.delMes() : this.delMes().filter(g => g.categoria === cat);
});

protected readonly totalFiltrado = computed(() =>
this.filtrados().reduce((suma, g) => suma + g.monto, 0)
);

// ========== RESUMEN POR CATEGORÍA (del mes elegido) =======
protected readonly resumen = computed (() => {
  const gastos = this.delMes();
  const total = gastos.reduce((suma, g) => suma + g.monto, 0);
  return this.categorias
    .map(c => {
      const suma = gastos.filter(g => g.categoria === c.id).reduce((s, g) => s + g.monto, 0);
      const porcentaje = total === 0 ? 0 : Math.round((suma / total) * 100);
      return { id: c.id, nombre: c.nombre, total: suma, porcentaje };
  })
  .filter(r => r.total > 0)
  .sort((a , b) => b.total - a.total);
});
  // ¿Mostramos el error de este campo?
  protected mostrarError(campo: 'concepto' | 'monto' | 'categoria' | 'fecha'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }
  // Guardar
  protected guardar(): void {
    this.enviado.set(true);
    if (this.form.invalid) return;

    const { concepto, monto, categoria, fecha } = this.form.getRawValue();
    const datos = { concepto: concepto.trim(), monto: monto ?? 0, categoria, fecha };

    const id = this.editandoId();
    if (id) {
      this.store.actualizar(id, datos);
    }else {
      this.store.agregar(datos);
    }
    this.cancelar();
  }

  // Llena el formulario con un gasto existente
  protected editar(g: Gasto): void{
    this.editandoId.set(g.id);
    this.form.setValue({ concepto: g.concepto, monto: g.monto, categoria: g.categoria, fecha: g.fecha });
  }

  // Deja el formulario limpio, con la fecha de hoy
  protected cancelar(): void {
    this.editandoId.set(null);
    this.form.reset();
    this.enviado.set(false);
  }
}