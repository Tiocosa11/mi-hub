import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GraficaBarras } from './grafica-barras';

describe('GraficaBarras', () => {
  let fixture: ComponentFixture<GraficaBarras>;
  let pantalla: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraficaBarras],
    }).compileComponents();

    fixture = TestBed.createComponent(GraficaBarras);
    // datos es obligatorio (input.required): hay que dárselo antes de mostrarla
    fixture.componentRef.setInput('datos', [
      { etiqueta: 'oct', valor: 500 },
      { etiqueta: 'nov', valor: 1000 },
      { etiqueta: 'dic', valor: 0 },
    ]);
    await fixture.whenStable();
    pantalla = fixture.nativeElement as HTMLElement;
  });

  it('la barra más alta mide 100% y las demás en proporción', () => {
    const barras = [...pantalla.querySelectorAll('.barra')] as HTMLElement[];
    expect(barras.map(b => b.style.height)).toEqual(['50%', '100%', '0%']);
  });

  it('al tocar una barra avisa su posición', () => {
    let elegida = -1;
    fixture.componentInstance.elegir.subscribe(i => (elegida = i));
    (pantalla.querySelectorAll('button')[1] as HTMLButtonElement).click();
    expect(elegida).toBe(1);
  });

  // 14·E4
  it('pone el prefijo y el sufijo alrededor de cada número', async () => {
    fixture.componentRef.setInput('sufijo', '%');
    await fixture.whenStable();
    expect(pantalla.querySelector('.valor')?.textContent).toBe('500%');
  });
});