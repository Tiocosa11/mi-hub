import { Component, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormField,
  FormRoot,
  TreeValidationResult,
  email,
  form,
  hidden,
  minLength,
  required,
  validate,
} from '@angular/forms/signals'; // 27 E1, E3, E4
import { firstValueFrom } from 'rxjs'; // 27 E1
import { Router } from '@angular/router';
import { Sesion } from '../../core/sesion';
import { PendientesStore } from '../pendientes/pendientes-store';
import { GastosStore } from '../gastos/gastos-store';
import { HabitosStore } from '../habitos/habitos-store'; // 21
import { InventarioStore } from '../inventario/inventario-store'; // 21
import { mensajeError } from '../../shared/mensaje-error'; // 27 E1

@Component({
  selector: 'app-entrar',
  imports: [FormField, FormRoot], // 27 E1
  templateUrl: './entrar.html',
  styleUrl: './entrar.css',
})
export class Entrar {
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);
  private readonly pendientes = inject(PendientesStore);
  private readonly gastos = inject(GastosStore);
  private readonly habitos = inject(HabitosStore); // 21
  private readonly inventario = inject(InventarioStore); // 21

  // ¿Entrar con una cuenta que ya existe, o crear una?
  protected readonly modo = signal<'entrar' | 'registro'>('entrar');
  protected readonly error = signal('');

  // 20 E2: a dónde ibas antes de que te mandar aquí (llega de la URL: ?volver=/gastos)
  readonly volver = input<string>();

  // 27 E1: el modelo y sus reglas. Mientras action no termina, form().submitting() es true
  protected readonly cuenta = signal({ correo: '', contrasena: '', repetir: '' }); // 27 E3: repetir
  protected readonly form = form(
    this.cuenta,
    (c) => {
      required(c.correo, { message: 'Escribe un correo válido.' });
      email(c.correo, { message: 'Escribe un correo válido.' });
      required(c.contrasena, { message: 'Mínimo 8 caracteres.' });
      minLength(c.contrasena, 8, { message: 'Mínimo 8 caracteres.' });
      // 27 E3: al entrar, "repetir" se esconde, y un campo escondido no cuenta para saber si está bien
      hidden(c.repetir, () => this.modo() === 'entrar');
      required(c.repetir, { message: 'Escríbela otra vez.' });
      // valueOf lee OTRO campo: así comparas los dos
      validate(c.repetir, ({ value, valueOf }) =>
        value() === valueOf(c.contrasena)
          ? null
          : { kind: 'distinta', message: 'No es igual a la contraseña.' },
      );
    },
    {
      name: 'cuenta',
      submission: {
        action: () => this.enviar(),
        // 29 E1: si algo está mal, el cursor se va al primer campo con error (así no tienes que buscarlo)
        onInvalid: (f) => f().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );
  protected readonly mensajeError = mensajeError;

  protected cambiarModo(): void {
    this.modo.update((m) => (m === 'entrar' ? 'registro' : 'entrar'));
    this.error.set('');
  }

  // 27 E1: async = "esta función espera cosas". firstValueFrom convierte la petición en una
  // promesa, y await la espera. Si la API contesta con error, salta al catch
  // 27 E4: lo que regresa action son errores "del servidor": cada uno va al campo que dice fieldTree
  private async enviar(): Promise<TreeValidationResult> {
    const { correo, contrasena } = this.cuenta();
    this.error.set('');

    if (this.modo() === 'registro') {
      try {
        await firstValueFrom(this.sesion.registrarse(correo, contrasena));
      } catch (e) {
        const estado = (e as HttpErrorResponse).status;
        // 27 E4: el error sale junto al campo que hay que corregir
        if (estado === 409) {
          return {
            kind: 'ocupado',
            message: 'Ya hay una cuenta con ese correo.',
            fieldTree: this.form.correo,
          };
        }
        if (estado === 422) {
          return {
            kind: 'facil',
            message: 'Esa contraseña es muy fácil de adivinar. Usa otra.', // 24 E2
            fieldTree: this.form.contrasena,
          };
        }
        this.error.set('No se pudo crear la cuenta.');
        return null;
      }
    }

    try {
      await firstValueFrom(this.sesion.entrar(correo, contrasena)); // recién creada la cuenta, entras solo
    } catch (e) {
      // 20 E3: 429 = la API te frenó por demasiados intentos
      this.error.set(
        (e as HttpErrorResponse).status === 429
          ? 'Demasiados intentos. Espera unos minutos.'
          : 'Correo o contraseña incorrectos.',
      );
      return null;
    }

    // Los stores pidieron sus datos al nacer, sin token (y la API dijo 401). Ahora sí, con token
    this.pendientes.cargar();
    this.gastos.cargar();
    this.habitos.cargar(); // 21
    this.inventario.cargar(); // 21
    this.router.navigateByUrl(this.destino()); // 20 E2
    return null; // 27 E4: null = sin errores
  }

  // 20 E2: solo direccions de tu Hub ("/gastos"), nunca otro sitio ("//sitio-malo.com"):
  // si no, alguien padría mandarte un link a tu Hub que, al entrar, te lleve a una página falsa.
  private destino(): string {
    const volver = this.volver();
    return volver && volver.startsWith('/') && !volver.startsWith('//') ? volver : '/';
  }
}