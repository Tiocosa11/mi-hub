import { Component, VERSION, inject, signal } from '@angular/core';
import { version } from '../../../../package.json'; // 26 E4: solo la versión, no todo el archivo
import { Router } from '@angular/router'; // 20 E4
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../../core/fechas';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { PendientesStore } from '../pendientes/pendientes-store'; // 17·E4
import { Pendiente } from '../pendientes/pendiente'; // 17·E4
import { GastosStore } from '../gastos/gastos-store'; // 19 E3
import { Gasto } from '../gastos/gasto'; // 19 E3
import { HabitosStore } from '../habitos/habitos-store'; // 21·E3
import { Habito } from '../habitos/habito'; // 21·E3
import { InventarioStore } from '../inventario/inventario-store'; // 21·E3
import { Articulo } from '../inventario/articulo'; // 21·E3
import { Sesion } from '../../core/sesion'; // 20 E4
import { BotonConfirmar } from '../../shared/boton-confirmar/boton-confirmar'; // 20 E4
import { TarjetaAvisos } from './tarjeta-avisos/tarjeta-avisos'; // 30

@Component({
  selector: 'app-ajustes',
  imports: [Tarjeta, BotonConfirmar, TarjetaAvisos],
  templateUrl: './ajustes.html',
  styleUrl: './ajustes.css',
})
export class Ajustes {
  private readonly almacenamiento = inject(Almacenamiento);
  private readonly pendientes = inject(PendientesStore); // 17E4
  protected readonly mensaje = signal('');
  // 26 E4: "Acerca de": la versión de tu Hub (package.json) y la de Angular
  protected readonly versionHub = version;
  protected readonly versionAngular = VERSION.full;

  // 17 E4: los pendientes que quedaron en localStorage de antes del Módulo 17
  protected readonly viejos = signal(this.almacenamiento.leer<Pendiente[]>('pendientes', []));

  // 17 E4: sube los que faltan a la API (los hechos no) y los quita de localStorage
  protected subirViejos(): void {
    const porSubir = this.viejos().filter((p) => !p.hecho);
    porSubir.forEach((p) => this.pendientes.agregar(p.texto));
    this.almacenamiento.borrar('pendientes');
    this.viejos.set([]);
    this.mensaje.set(`Listo: subiste ${porSubir.length} pendienetes a tu API.`);
  }

  // 19 E3: los gastos que quedaron en localStorage de antes del Módulo 19
  private readonly gastos = inject(GastosStore);
  protected readonly gastosViejos = signal(this.almacenamiento.leer<Gasto[]>('gastos', []));
  protected readonly gastosSubidos = signal(false);

  // Primero los sube (sin el id: la API le pone uno nuevo)...
  protected subirGastosViejos(): void {
    this.gastosViejos().forEach((g) =>
      this.gastos.agregar({
        concepto: g.concepto,
        monto: g.monto,
        categoria: g.categoria,
        fecha: g.fecha,
      }),
    );
    this.gastosSubidos.set(true);
    this.mensaje.set(`Mandaste ${this.gastosViejos().length} gastos a tu API.`);
  }

  // ... y solo cuando tu ya los viste en Gastos, los borra de este navegador
  protected borrarGastosViejos(): void {
    this.almacenamiento.borrar('gastos');
    this.gastosViejos.set([]);
    this.mensaje.set('Listo: tus gastos de antes ya solo viven en tu API.');
  }

  //21 E3 Hábitos e inventario que quedaron en localStore de antes del Módulo 21
  // 21·E3: hábitos e inventario que quedaron en localStorage de antes del Módulo 21
  private readonly habitos = inject(HabitosStore);
  private readonly inventario = inject(InventarioStore);
  protected readonly habitosViejos = signal(this.almacenamiento.leer<Habito[]>('habitos', []));
  protected readonly articulosViejos = signal(
    this.almacenamiento.leer<Articulo[]>('inventario', []),
  );
  protected readonly restoSubido = signal(false);

  // Igual que con los gastos: primero los sube...
  protected subirResto(): void {
    const habitos = this.habitosViejos().map((h) => ({
      nombre: h.nombre,
      creado: h.creado,
      completados: h.completados,
    }));
    if (habitos.length > 0) this.habitos.importar(habitos).subscribe();
    this.articulosViejos().forEach((a) =>
      this.inventario
        .agregar({
          nombre: a.nombre,
          categoria: a.categoria,
          cantidad: a.cantidad,
          minimo: a.minimo,
          ubicacion: a.ubicacion,
        })
        .subscribe(),
    );
    this.restoSubido.set(true);
    this.mensaje.set(
      `Mandaste ${habitos.length} hábitos y ${this.articulosViejos().length} artículos a tu API.`,
    );
  }

  // ...y solo cuando tú ya los viste, los borra de este navegador
  protected borrarResto(): void {
    this.almacenamiento.borrar('habitos');
    this.almacenamiento.borrar('inventario');
    this.habitosViejos.set([]);
    this.articulosViejos.set([]);
    this.mensaje.set('Listo: tus hábitos e inventario de antes ya solo viven en tu API.');
  }

  // 20 E4: borrar tu cuenta. Si la API dice que sí, cierras sesión y te vas a /entrar
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected borrarCuenta(): void {
    this.sesion.borrarCuenta().subscribe({
      next: () => {
        this.sesion.salir();
        this.router.navigate(['/entrar']);
      },
      error: () => this.mensaje.set('No se pudo borrar tu cuenta.'),
    });
  }

  // 25 E4: cerrar sesión en todos lados. Aquí también: este token ya no sirve
  protected cerrarSesiones(): void {
    this.sesion.cerrarSesiones().subscribe({
      next: () => {
        this.sesion.salir();
        this.router.navigate(['/entrar']);
      },
      error: () => this.mensaje.set('No se pudieron cerrar tus sesiones.'),
    });
  }

  // Descarga un archivo .json con todos tus datos
  protected exportar(): void {
    const datos = this.almacenamiento.exportarTodo();
    const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });

    // Truco del Navegador para descarga; un enlace invisible al que le damos click
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = `mi-hub-${claveFecha(new Date())}.json`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    this.mensaje.set(`Listo: descargaste ${Object.keys(datos).length} secciones de datos.`);
  }

  // Lee el archivo que elegiste y reemplaza los datos de este navegador
  protected async importar(caja: HTMLInputElement): Promise<void> {
    const archivo = caja.files?.[0];
    if (!archivo) return;

    try {
      const datos: unknown = JSON.parse(await archivo.text());
      if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
        throw new Error('no es una copia del hub');
      }
      this.almacenamiento.importarTodo(datos as Record<string, unknown>);
      // Los store leen localSotrage al arrancar: recargamos para que vean lo nuevo
      location.reload();
    } catch {
      this.mensaje.set('Ese archivo no es una copia del Hub.');
      caja.value = '';
    }
  }
}
