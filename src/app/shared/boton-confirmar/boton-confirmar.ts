import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';

// Un botón que pregunta "¿Seguro?" antes de hacer algo que no se puede deshacer.
// Uso: <app-boton-confirmar (confirmado)="eliminar()" />
@Component({
  selector: 'app-boton-confirmar',
  templateUrl: './boton-confirmar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './boton-confirmar.css',
})
export class BotonConfirmar {
  // Los textos se pueden cambiar desde el padre; si no, dicen esto
  readonly texto = input('Eliminar');
  readonly textoConfirmar = input('Sí, eliminar');

  // Avisa al padre cuando el usuario ya confirmó
  readonly confirmado = output<void>();

  // Estado de pantalla: ¿estamos preguntando?
  protected readonly preguntando = signal(false);

  protected confirmar(): void {
    this.preguntando.set(false);
    this.confirmado.emit();
  }
}
