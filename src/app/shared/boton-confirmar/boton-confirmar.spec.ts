import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BotonConfirmar } from './boton-confirmar';

describe('BotonConfirmar', () => {
  let fixture: ComponentFixture<BotonConfirmar>;
  let pantalla: HTMLElement;
  let veces: number; // cuántas veces avisó "confirmado"

  function boton(texto: string): HTMLButtonElement {
    return [...pantalla.querySelectorAll('button')].find(b => b.textContent?.trim() === texto)!;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(BotonConfirmar);
    veces = 0;
    // Escucha el output, como haría el padre con (confirmado)="..."
    fixture.componentInstance.confirmado.subscribe(() => veces++);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('el primer clic solo pregunta', async () => {
    boton('Eliminar').click();
    await fixture.whenStable();

    expect(pantalla.textContent).toContain('¿Seguro?');
    expect(veces).toBe(0);
  });

  it('"No" regresa al boton original sin avisar', async () => {
    boton('Eliminar').click();
    await fixture.whenStable();
    boton('No').click();
    await fixture.whenStable();

    expect(boton('Eliminar')).toBeTruthy();
    expect(veces).toBe(0);
  });

  it('"Si, eliminar" avisa una vez', async () => {
    boton('Eliminar').click();
    await fixture.whenStable();
    boton('Si, eliminar').click();

    expect(veces).toBe(1);
  });

  it('acepta otros textos', async () => {
    fixture.componentRef.setInput('texto', 'Vaciar');
    await fixture.whenStable();

    expect(boton('Vaciar')).toBeTruthy();
  });
});