import { Component, input } from '@angular/core';

@Component({
  selector: 'app-barra-progreso',
  templateUrl: './barra-progreso.html',
  styleUrl: './barra-progreso.css',
})
export class BarraProgreso {
  // Obligatorio: el padre siempre tiene que mandarlo
  readonly porcentaje = input.required<number>();
  // Opcional si el padre no lo manda usa el verde del tema
  readonly color = input('var(--color-exito)');
}
