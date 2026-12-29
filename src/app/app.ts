import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core'; // 29 E4: ElementRef, viewChild
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop'; // 28 E2, 29 E4
import { SwUpdate } from '@angular/service-worker';
import { filter, map, skip } from 'rxjs'; // 29 E4: skip
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router'; // 29 E4
import { PendientesStore } from './pages/pendientes/pendientes-store';
import { Almacenamiento } from './core/almacenamiento'; // 13·E4
import { Sesion } from './core/sesion'; // 20
import { Conexion } from  './core/conexion';

interface Seccion {
  ruta: string;
  nombre: string;
}

// 13E4: los dos temas posibles
type Tema = 'claro' | 'oscuro';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly pendientes = inject(PendientesStore);
  private readonly almacen = inject(Almacenamiento); // 13E4
  protected readonly sesion = inject(Sesion);
  protected readonly conexion = inject(Conexion);
  private readonly sw = inject(SwUpdate); // 28 E2

  protected readonly hayVersionNueva = toSignal(
    this.sw.versionUpdates.pipe(
      filter((evento) => evento.type === 'VERSION_READY'),
      map(() => true),
    ),
    { initialValue: false },
  );

  // Ya no guardamos "La seccion actual": ahora la sabe la URL
  protected readonly secciones: Seccion[] = [
    { ruta: '/', nombre: 'Inicio' },
    { ruta: '/buscar', nombre: 'Buscar' }, // 14
    { ruta: '/gastos', nombre: 'Gastos' },
    { ruta: '/habitos', nombre: 'Hábitos' },
    { ruta: '/pendientes', nombre: 'Pendientes' },
    { ruta: '/dashboard', nombre: 'Dashboard' },
    { ruta: '/inventario', nombre: 'Inventario' },
    { ruta: '/ajustes', nombre: 'Ajustes' },
  ];

  protected readonly colapsado = signal(false);
  protected alternarMenu(): void {
    this.colapsado.update((v) => !v);
  }

  //13E4: arranca con el tema que se guardó la ultima vez (o claro)
  protected readonly tema = signal<Tema>(this.almacen.leer<Tema>('tema', 'claro'));

  constructor() {
    // 13E4: cada vez que cambia el tema, lo pone en <html>y lo guarda
    effect(() => {
      document.documentElement.dataset['tema'] = this.tema();
      this.almacen.guardar('tema', this.tema());
    });
    // 30 E1: el numero en el icono de tu hub instalado: cuantos pendientes te faltan.
    // Con 0, el numero se quita. Si no has entrado, tambien es 0
    effect(() => {
      if (!('setAppBadge' in navigator)) return; // este navegador no sabe
      const { cargando, error, faltan } = this.pendientes;
      // Mientras no llegue a la lista no sabemos cuántos son: que se quede el numero de antes
      if (this.sesion.conectado() && (cargando() || error ())) return;
      navigator.setAppBadge(this.sesion.conectado() ? faltan() : 0).catch(() => {});
    });
    // 29 E4: al cambiar de página, el foco se va al contenido (si no, se queda en el menú
    // y quien usa teclado o lector de pantalla no se entera de que la página cambió).
    // skip(1): la primera vez (al abrir tu hub) no.
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.contenido().nativeElement.focus());
  }

  // 29 E4: el <main>, para poder ponerle el foco
  private readonly contenido = viewChild.required<ElementRef<HTMLElement>>('contenido');

  // 29 E4: "saltar al contenido": brinca el menú y pone el foco en el <main>
  protected saltar(evento: Event): void {
    evento.preventDefault();
    this.contenido().nativeElement.focus();
  }

  protected alternarTema(): void {
    this.tema.update((t) => (t === 'claro' ? 'oscuro' : 'claro'));
  }

  // 28 E2: recargar = abrir la versión nueva
  protected actualizar(): void {
    location.reload();
  }

  // 20: salir. Recargar la página borra de la memoria los datos de tu cuenta,
  // y el guard te lleva a /entrar
  protected async salir (): Promise<void> {
    await this.sesion.salir(); // 28 E3: espera a que se borre lo guardado, y luego recarga
    location.reload();
  }
}
