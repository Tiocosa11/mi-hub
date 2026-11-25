import { AbstractControl, ValidationErrors } from '@angular/forms';
import { claveFecha } from '..//habitos/fechas';

// Un validador es una función: recibe el control y regresa
// null si está bien, o un objeto con el nombre del error si está mal.
export function noFutura(control: AbstractControl<string>): ValidationErrors | null {
    const hoy = claveFecha(new Date());
    return control.value > hoy ? { futura: true } : null;
}