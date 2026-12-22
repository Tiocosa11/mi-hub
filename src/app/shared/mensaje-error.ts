import { FieldTree } from '@angular/forms/signals';

// 27: el mensaje del primer error de un campo, pero solo si ya lo tocaste
// (al darle Enviar, formRoot marca todos como tocados). Si no hay que mostrar nada: ''
export function mensajeError(campo: FieldTree<unknown>): string {
    const estado = campo ();
    return estado.touched() && estado.invalid() ? (estado.errors()[0]?.message ?? '') : '';
}