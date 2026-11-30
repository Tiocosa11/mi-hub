import { LOCALE_ID, Pipe, PipeTransform, inject } from '@angular/core';
import { formatDate } from '@angular/common';
import { claveFecha, desdeClave, sumarDias } from '../pages/habitos/fechas';

@Pipe({
  name: 'fechaRelativa',
})
export class FechaRelativaPipe implements PipeTransform {
  // Los pipes también pueden pedir cosas con inject()
  private readonly locale = inject(LOCALE_ID);

  // Recibe 'YYYY-MM-DD' y regresa 'Hoy', 'Ayer', 'Hace 3 días' o '12 oct'
  transform(clave: string): string {
    const hoy = new Date();
    if (clave === claveFecha(hoy)) return 'Hoy';
    if (clave === claveFecha(sumarDias(hoy, -1))) return 'Ayer';

    // Se cuenta desde la medianoche de hoy, no desde la hora actual (si no, en la tarde sale un día de más)
    const dias = Math.round((desdeClave(claveFecha(hoy)).getTime() - desdeClave(clave).getTime()) / 86_400_000);
    if (dias > 1 && dias < 7) return `Hace ${dias} días`;

    return formatDate(clave, 'd MMM', this.locale);
  }
}