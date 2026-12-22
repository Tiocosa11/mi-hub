import { SchemaPath, validate } from '@angular/forms/signals';
import { claveFecha } from '../../core/fechas';

// 27 E2: una regla tuya, igual que required() o min(): le pasas al campo y ella le pone el validador.
// validate() recibe una función que regresa el error (con kind y message), o null si está bien
export function noFutura(
    fecha: SchemaPath<string>,
    message = 'No puede ser una fecha futura.',
): void {
    validate(fecha, ({ value }) =>
        value() > claveFecha(new Date()) ? { kind: 'futura', message } : null,
    );
}