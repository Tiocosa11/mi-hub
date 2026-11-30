import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MontoAlto } from './monto-alto';

// Una directiva no se puede probar sola: no necesita un elemento donde ponerse
// Este componente de mentiras existe solo para la prueba
@Component({
  imports: [MontoAlto],
  template: `
  <p id="bajo" [appMontoAlto]="500">Bajo</p>
  <p id="alto" [appMontoAlto]="1500">Alto</p>
  <p id= "umbral" [appMontoAlto]="500" [umbral] ="300"> Con umbral </p>
  `,
})
class Anfitrion {}

describe('MontoAlto', () =>{
  let pantalla: HTMLElement;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('no marca montos menos a 1000', () =>{
    expect(pantalla.querySelector('#bajo')?.classList.contains('monto-alto')).toBe(false);
  });

  it('marca montos de 1000 o mas', () => {
    expect(pantalla.querySelector('#alto')?.classList.contains('monto-alto')).toBe(true);
  });

  it('respeta el umbral que le pases', () => {
    expect(pantalla.querySelector('#umbral')?.classList.contains('monto-alto')).toBe(true);
  });
});