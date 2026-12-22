import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { HabitoConEstadisticas } from '../habito';
import { Tarjeta } from '../../../shared/tarjeta/tarjeta';

@Component({
  selector: 'app-habito-detalle',
  imports: [Tarjeta],
  templateUrl: './habito-detalle.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './habito-detalle.css',
})
export class HabitoDetalle {
  // Datos que bajan
  readonly habito = input.required<HabitoConEstadisticas>();
  readonly dias = input.required<string[]>();
  readonly hoy = input.required<string>();

  // EVENTO QUE SUBE: manda el dia al que le dieron clic
  readonly alternarDia = output<string>();
}
