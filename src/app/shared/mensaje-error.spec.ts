import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, minLength, required } from '@angular/forms/signals';
import { mensajeError } from './mensaje-error';

describe('mensajeError', () => {
    // Un formulatio chiquito, sin pantalla: form() solo necesita el "contexto" de Angular
    function crear() {
        return TestBed.runInInjectionContext(() =>
        form(signal({ nombre: '' }), (p) => {
            required(p.nombre, { message: 'Escribe el nombre.' });
            minLength(p.nombre, 3, { message: 'Mínimo 3 letras.' });
        }),
    );
  }
  it('si no lo has tocado, no dice nada aunque esté mal', () => {
    const f = crear();
    expect(f.nombre().invalid()).toBe(true);
    expect(mensajeError(f.nombre)).toBe('');
  });

  it('ya tocado, dice el primer error, y nada cuando está bien', () => {
    const f = crear();
    f.nombre().markAsTouched();
    expect(mensajeError(f.nombre)).toBe('Escribe el nombre.');

    f.nombre().value.set('ab');
    expect(mensajeError(f.nombre)).toBe('Mínimo 3 letras.');

    f.nombre().value.set('café');
    expect(mensajeError(f.nombre)).toBe('');
  });
});