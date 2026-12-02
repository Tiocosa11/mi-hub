import { Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';

// Una barra de la grafica
export interface Barra {
  etiqueta: string;
  valor: number;
}

@Component({
  selector: 'app-grafica-barras',
  imports: [DecimalPipe],
  templateUrl: './grafica-barras.html',
  styleUrl: './grafica-barras.css',
})
export class GraficaBarras {
  // Las barras, en el orden en que se dibujan
  readonly datos = input.required<Barra[]>();
  // Lo que va antes de cada número, por ejemplo '$'
  readonly prefijo = input ('');
  // Avisa al padre qué barra tocaron: su posición (0, 1, 2...)
  readonly elegir = output<number>();

  // La barra mas alta mide 100%; las demas, en proporción
  protected readonly alturas = computed(() => {
    const maximo = Math.max(0, ...this.datos().map(b => b.valor));
    return this.datos().map(b => (maximo === 0 ? 0 : Math.round((b.valor / maximo) * 100)));
  });
}