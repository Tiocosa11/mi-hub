import { Component, inject, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Sesion } from '../../core/sesion';
import { PendientesStore } from '../pendientes/pendientes-store';
import { GastosStore } from '../gastos/gastos-store';
import { HabitosStore } from '../habitos/habitos-store'; // 21
import { InventarioStore } from '../inventario/inventario-store'; // 21

@Component({
  selector: 'app-entrar',
  imports: [ReactiveFormsModule],
  templateUrl: './entrar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './entrar.css',
})
export class Entrar {
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  private readonly pendientes = inject(PendientesStore);
  private readonly gastos = inject(GastosStore);
  private readonly habitos = inject(HabitosStore); // 21
  private readonly inventario = inject(InventarioStore); // 21
  private readonly fb = inject(NonNullableFormBuilder);

  // ¿Entrar con una cuenta que ya existe, o crear una?
  protected readonly modo = signal<'entrar' | 'registro'>('entrar');
  protected readonly error = signal('');
  protected readonly enviando = signal(false);

  // 20 E2: a dónde ibas antes de que te mandar aquí (llega de la URL: ?volver=/gastos)
  readonly volver = input<string>();

  protected readonly form = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected cambiarModo(): void {
    this.modo.update((m) => (m === 'entrar' ? 'registro' : 'entrar'));
    this.error.set('');
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { correo, contrasena } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set('');

    if (this.modo() === 'entrar') {
      this.entrar(correo, contrasena);
      return;
    }
    this.sesion.registrarse(correo, contrasena).subscribe({
      next: () => this.entrar(correo, contrasena), // recién creada la cuenta, entras solo
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        const mensajes: Record<number, string> = {
          409: 'Ya hay una cuenta con ese correo.',
          422: 'Esa contraseña es muy fácil de adivinar. Usa otra.', // 24 E2
        };
        this.error.set(mensajes[e.status] ?? 'No se pudo crear la cuenta.');
      },
    });
  }

  private entrar(correo: string, contrasena: string): void {
    this.sesion.entrar(correo, contrasena).subscribe({
      next: () => {
        // Los stores pidieron sus datos al nacer, sin token (y la API dijo 401). Ahora sí, con token
        this.pendientes.cargar();
        this.gastos.cargar();
        this.habitos.cargar(); // 21
        this.inventario.cargar(); // 21
        this.router.navigateByUrl(this.destino()); // 20 E2
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        // 20 E3: 429 = la API te frenó por demasiados intentos
        this.error.set(
          e.status === 429
            ? 'Demasiados intentos. Espera unos minutos.'
            : 'Correo o contraseña incorrectos.',
        );
      },
    });
  }

  // 20 E2: solo direccions de tu Hub ("/gastos"), nunca otro sitio ("//sitio-malo.com"):
  // si no, alguien padría mandarte un link a tu Hub que, al entrar, te lleve a una página falsa.
  private destino(): string {
    const volver = this.volver();
    return volver && volver.startsWith('/') && !volver.startsWith('//') ? volver : '/';
  }
}
