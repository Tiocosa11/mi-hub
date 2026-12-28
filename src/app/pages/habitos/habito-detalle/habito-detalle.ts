import { Component, input, output } from '@angular/core';
import { HabitoConEstadisticas } from '../habito';
import { Tarjeta } from '../../../shared/tarjeta/tarjeta';
import { desdeClave } from '../../../core/fechas'; // 29 E3

@Component({
  selector: 'app-habito-detalle',
  imports: [Tarjeta],
  templateUrl: './habito-detalle.html',
  styleUrl: './habito-detalle.css',
})
export class HabitoDetalle {
  // Datos que bajan
  readonly habito = input.required<HabitoConEstadisticas>();
  readonly dias = input.required<string[]>();
  readonly hoy = input.required<string>();

  // EVENTO QUE SUBE: manda el dia al que le dieron clic
  readonly alternarDia = output<string>();
  // 29 E3: "1" y no "01", para que lo que se ve esté dentro del nombre ("martes, 1 de diciembre")
  protected numeroDia(dia: string): number {
    return desdeClave(dia).getDate();
  }

  // 29 E3: el nombre completo del día, para el lector de pantalla: "lunes, 30 de noviembre"
  protected nombreDia(dia: string): string {
    const nombre = desdeClave(dia).toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return dia === this.hoy() ? `${nombre} (hoy)`: nombre;
  }
}
