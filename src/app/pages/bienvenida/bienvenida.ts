import {
  Component,
  computed,
  signal,
  effect,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { claveFecha } from '../../core/fechas';
import { BarraProgreso } from '../../shared/barra-progreso/barra-progreso';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { PendientesStore } from '../pendientes/pendientes-store';
import { Almacenamiento } from '../../core/almacenamiento';
import { HabitosStore } from '../habitos/habitos-store';
import { GastosStore } from '../gastos/gastos-store';
import { InventarioStore } from '../inventario/inventario-store'; // E2

@Component({
  selector: 'app-bienvenida',
  imports: [DatePipe, BarraProgreso, Tarjeta, RouterLink, CurrencyPipe],
  templateUrl: './bienvenida.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './bienvenida.css',
})
export class Bienvenida {
  protected readonly nombre = 'Federico';
  protected readonly pendientes = inject(PendientesStore);
  protected readonly habitos = inject(HabitosStore);
  protected readonly gastos = inject(GastosStore);
  protected readonly inventario = inject(InventarioStore); // E2
  private readonly almacenamiento = inject(Almacenamiento);
  protected readonly hoy = new Date();
  private readonly claveVasos = `vasos:${claveFecha(this.hoy)}`;
  protected readonly vasos = signal(this.almacenamiento.leer(this.claveVasos, 0));

  constructor() {
    effect(() => this.almacenamiento.guardar(this.claveVasos, this.vasos()));
  }

  protected readonly saludo = this.obtenerSaludo();

  // Mini habito: preview de lo que construimos en el módulo 2
  //protected readonly vasos = signal(0);
  protected readonly meta = 8;
  protected readonly metaCumplida = computed(() => this.vasos() >= this.meta);
  protected readonly porcentajeVasos = computed(() =>
    Math.min(100, Math.round((this.vasos() / this.meta) * 100)),
  );

  protected tomarAgua(): void {
    this.vasos.update((n) => n + 1);
  }

  protected reiniciar(): void {
    this.vasos.set(0);
  }

  protected obtenerSaludo(): string {
    const hora = this.hoy.getHours();
    if (hora < 12) return 'Buenos días';
    if (hora < 17) return 'Buenas tardes';
    return 'Buenas noches';
  }
}
