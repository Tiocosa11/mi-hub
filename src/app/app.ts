import { Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop'; // 28 E2
import { SwUpdate } from '@angular/service-worker';
import { filter, map } from 'rxjs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
