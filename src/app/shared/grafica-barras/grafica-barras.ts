import { Component, computed, input, output, ChangeDetectionStrategy } from '@angular/core';
import { DecimalPipe } from '@angular/common';

// Una barra de la gráfica
export interface Barra {
  etiqueta: string; // lo que se lee abajo, por ejemplo 'nov'
  valor: number; // de esto depende la altura
}

@Component({
  selector: 'app-grafica-barras',
  imports: [DecimalPipe],
  templateUrl: './grafica-barras.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './grafica-barras.css',
})
export class GraficaBarras {
  // Las barras, en el orden en que se dibujan
  readonly datos = input.required<Barra[]>();
  // Lo que va antes de cada numero, por ejemplo '$'
  readonly prefijo = input('');
  // 14E4 lo que va despues, por ejemplo '%'
  readonly sufijo = input('');
  // Avisa al padre que barra tocaron: su posicion (0, 1, 2 ...)
  readonly elegir = output<number>();

  // La barra mas alta mide 100%, las demas, en porporcion
  protected readonly alturas = computed(() => {
    const maximo = Math.max(0, ...this.datos().map((b) => b.valor));
    return this.datos().map((b) => (maximo === 0 ? 0 : Math.round((b.valor / maximo) * 100)));
  });
}
