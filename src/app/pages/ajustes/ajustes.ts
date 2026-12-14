import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router'; // 20 E4
import { Almacenamiento } from '../../core/almacenamiento';
import { claveFecha } from '../../core/fechas';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { PendientesStore } from '../pendientes/pendientes-store'; // 17·E4
import { Pendiente } from '../pendientes/pendiente'; // 17·E4
import { GastosStore } from '../gastos/gastos-store'; // 19 E3
import { Gasto } from '../gastos/gasto'; // 19 E3
import { Sesion } from '../../core/sesion'; // 20 E4
import { BotonConfirmar } from '../../shared/boton-confirmar/boton-confirmar'; // 20 E4

@Component({
  selector: 'app-ajustes',
  imports: [Tarjeta, BotonConfirmar],
  templateUrl: './ajustes.html',
  styleUrl: './ajustes.css',
})
export class Ajustes {
  private readonly almacenamiento = inject(Almacenamiento);
  private readonly pendientes = inject(PendientesStore); // 17E4
  protected readonly mensaje = signal('');

  // 17 E4: los pendientes que quedaron en localStorage de antes del Módulo 17
  protected readonly viejos = signal(this.almacenamiento.leer<Pendiente[]>('pendientes', []));

  // 17 E4: sube los que faltan a la API (los hechos no) y los quita de localStorage
  protected subirViejos(): void {
    const porSubir = this.viejos().filter(p => !p.hecho);
    porSubir.forEach(p => this.pendientes.agregar(p.texto));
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
    this.gastosViejos().forEach(g =>
      this.gastos.agregar({ concepto: g.concepto, monto: g.monto, categoria: g.categoria, fecha: g.fecha }),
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

  // 20 E4: borrar tu cuenta. Si la API dice que sí, cierras sesión y te vas a /entrar
  private readonly sesion = inject(Sesion);
  private readonly router =inject(Router);

  protected borrarCuenta(): void {
    this.sesion.borrarCuenta().subscribe({
      next: () => {
        this.sesion.salir();
        this.router.navigate(['/entrar']);
      },
      error: () => this.mensaje.set('No se pudo borrar tu cuenta.'),
    });
  }

  // Descarga un archivo .json con todos tus datos
  protected exportar(): void {
    const datos = this.almacenamiento.exportarTodo();
    const archivo = new Blob([JSON.stringify(datos,null, 2)], { type: 'application/json' });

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
    if(!archivo) return;

    try{
      const datos: unknown = JSON.parse(await archivo.text());
      if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
        throw new Error('no es una copia del hub');
      }
      this. almacenamiento.importarTodo(datos as Record<string, unknown>);
      // Los store leen localSotrage al arrancar: recargamos para que vean lo nuevo
      location.reload();
    } catch {
      this.mensaje.set('Ese archivo no es una copia del Hub.');
      caja.value = '';
    }
  }
} 