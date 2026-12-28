import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { Entrar } from './entrar';

describe('Entrar', () => {
  let fixture: ComponentFixture<Entrar>;
  let pantalla: HTMLElement;
  let api: HttpTestingController;

  // 27 E3: al crear cuenta hay una tercera caja (repetir). Si no le dices otra cosa, repite la misma
  async function escribir(correo: string, contrasena: string, repetir = contrasena) {
    const [caja1, caja2, caja3] = pantalla.querySelectorAll('input');
    caja1.value = correo;
    caja1.dispatchEvent(new Event('input'));
    caja2.value = contrasena;
    caja2.dispatchEvent(new Event('input'));
    if (caja3) {
      caja3.value = repetir;
      caja3.dispatchEvent(new Event('input'));
    }
    (pantalla.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  // 27 E1: enviar() es async: cuando la API contesta (flush), sigue "en el siguiente turno".
  // Esto espera ese turno, y luego a que Angular pinte la pantalla
  async function esperarRespuesta() {
    await new Promise((listo) => setTimeout(listo));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Entrar],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Entrar);
    pantalla = fixture.nativeElement as HTMLElement;
    api = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('con datos inválidos no manda nada y dice por qué', async () => {
    await escribir('no-es-correo', 'corta');
    api.expectNone('http://localhost:8000/token');
    expect(pantalla.textContent).toContain('Escribe un correo válido.');
    expect(pantalla.textContent).toContain('Mínimo 8 caracteres.');
  });

  it('con la contraseña incorrecta, lo dice', async () => {
    await escribir('fede@ejemplo.com', 'contrasena-mala');
    api.expectOne('http://localhost:8000/token').flush({}, { status: 401, statusText: 'Unauthorized' });
    await esperarRespuesta(); // 27 E1
    expect(pantalla.textContent).toContain('Correo o contraseña incorrectos.');
  });

  it('al entrar, vuelve a pedir pendientes y gastos, y te lleva a Inicio', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true); // 20 E2
    await escribir('fede@ejemplo.com', 'contrasena123');
    api.expectOne('http://localhost:8000/token').flush({ access_token: 'abc', token_type: 'bearer' });
    await esperarRespuesta(); // 27 E1

    // Una vez al nacer los stores (sin token) y otra después de entrar
    expect(api.match('http://localhost:8000/pendientes').length).toBe(2);
    expect(api.match('http://localhost:8000/gastos').length).toBe(2);
    expect(navegar).toHaveBeenCalledWith('/');
  });

  // 20 E2
  async function entrarCon(volver: string) {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('volver', volver);
    await escribir('fede@ejemplo.com', 'contrasena123');
    api.expectOne('http://localhost:8000/token').flush({ access_token: 'abc', token_type: 'bearer' });
    await esperarRespuesta(); // 27 E1
    return navegar;
  }

  it('al entrar, te regresa a donde ibas', async () => {
    expect(await entrarCon('/gastos')).toHaveBeenCalledWith('/gastos');
  });

  it('pero nunca a otro sitio', async () => {
    expect(await entrarCon('//sitio-malo.com')).toHaveBeenCalledWith('/');
  });

  // 20 E3
  it('si la API lo frena (429), dice que espere', async () => {
    await escribir('fede@ejemplo.com', 'contrasena-mala');
    api.expectOne('http://localhost:8000/token').flush({}, { status: 429, statusText: 'Too Many Requests' });
    await esperarRespuesta(); // 27 E1
    expect(pantalla.textContent).toContain('Demasiados intentos. Espera unos minutos.');
  });
  // 24 E2: la API no acepta contraseñas fáciles (422), y el Hub lo dice
  it('al crear cuenta con una contraseña fácil, lo dice', async () => {
    (pantalla.querySelector('button.cambiar') as HTMLButtonElement).click();
    await fixture.whenStable();
    await escribir('nuevo@ejemplo.com', '12345678');
    const registro = api.expectOne('http://localhost:8000/registro');
    registro.flush({}, { status: 422, statusText: 'Unprocessable Entity' });
    await esperarRespuesta(); // 27 E1
    expect(pantalla.textContent).toContain('Esa contraseña es muy fácil de adivinar. Usa otra.');
  });

  // 27 E1: mientras action no termina, form().submitting() es true
  it('mientras espera a la API, el botón dice Un momento... y no se puede volver a picar', async () => {
    await escribir('fede@ejemplo.com', 'contrasena-mala');
    const boton = pantalla.querySelector('button[type=submit]') as HTMLButtonElement;
    expect(boton.textContent).toContain('Un momento...');
    expect(boton.disabled).toBe(true);

    api.expectOne('http://localhost:8000/token').flush({}, { status: 401, statusText: 'Unauthorized' });
    await esperarRespuesta();
    expect(boton.textContent).toContain('Entrar');
    expect(boton.disabled).toBe(false);
  });
  // 27 E3
  it('al entrar no pide repetir la contraseña', () => {
    expect(pantalla.querySelectorAll('input').length).toBe(2);
    expect(pantalla.textContent).not.toContain('Repite la contraseña');
  });

  it('al crear cuenta, si no la repites igual, no manda nada y lo dice', async () => {
    (pantalla.querySelector('button.cambiar') as HTMLButtonElement).click();
    await fixture.whenStable();
    await escribir('nuevo@ejemplo.com', 'una-buena-clave', 'otra-clave-distinta');
    api.expectNone('http://localhost:8000/registro');
    expect(pantalla.textContent).toContain('No es igual a la contraseña.');
  });
  // 27 E4: los errores de la API salen junto al campo que hay que corregir
  it('si el correo ya tiene cuenta, lo dice junto al correo, y se quita al cambiarlo', async () => {
    (pantalla.querySelector('button.cambiar') as HTMLButtonElement).click();
    await fixture.whenStable();
    await escribir('fede@ejemplo.com', 'una-buena-clave');
    api.expectOne('http://localhost:8000/registro').flush({}, { status: 409, statusText: 'Conflict' });
    await esperarRespuesta();


    const campoCorreo = pantalla.querySelectorAll('label')[0];
    expect(campoCorreo.textContent).toContain('Ya hay una cuenta con ese correo.');
    expect(pantalla.querySelector('[role=alert]')).toBeNull();

    const caja = campoCorreo.querySelector('input') as HTMLInputElement;
    caja.value = 'otro@ejemplo.com';
    caja.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(campoCorreo.textContent).not.toContain('Ya hay una cuenta con ese correo.');
  });
  // 29 E1
  it('con errores, el cursor va al primer campo malo, y su error queda ligado a la caja', async () =>{
    await escribir('', 'corta');
    const correo = pantalla.querySelector('input[type=email]') as HTMLInputElement;
    expect(document.activeElement).toBe(correo);
    expect(correo.getAttribute('aria-invalid')).toBe('true');
    const id = correo.getAttribute('aria-describedby') as string;
    expect(pantalla.querySelector('#' + id)?.textContent).toContain('Escribe un correo válido.');
  });
});