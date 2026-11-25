import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { claveFecha } from '../habitos/fechas';
import { CATEGORIAS, Categoria, Gasto } from './gasto';
import { GastosStore } from './gastos-store';
import { noFutura } from './validadores';

@Component({
  selector: 'app-gastos',
  imports: [ReactiveFormsModule, CurrencyPipe],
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

  protected nombreCategoria(id: Categoria): string {
    return this.categorias.find(c => c.id === id)?.nombre ?? id;
  }
}