import { CanDeactivateFn } from '@angular/router';

// Lo que tiene que tener un componente para usar este guard
export interface ConCambios {
  hayCambios(): boolean;
}

// Antes de salir de la página: si hay cambios sin guardar, pregunta
export const sinGuardarGuard: CanDeactivateFn<ConCambios> = componente => 
  !componente.hayCambios() || confirm('Tienes cambios sin guardar. ¿Salir de todos modos?');