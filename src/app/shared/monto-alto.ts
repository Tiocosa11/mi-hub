import { Directive, computed, input } from '@angular/core';

@Directive({
  selector: '[appMontoAlto]',
  // Le pone la clase "monto-alto" al elemento cuando el monto pasa el umbral 
  host: { '[class.monto-alto]': 'esAlto()' },
})
export class MontoAlto {
  // El valor que le das en [appMontoAlto]="..."
  readonly appMontoAlto = input.required<number>();
  // Opcional: a partir de cuánto se considera alto
  readonly umbral = input(1000);

  
  protected readonly esAlto = computed(() => this.appMontoAlto() >= this.umbral());
}