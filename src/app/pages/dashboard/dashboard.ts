import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core'; // E2: inject · E3: signal
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http'; // E4: HttpClient
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { GastosStore } from '../gastos/gastos-store'; // E2
import {
  CIUDADES, // E3
  HERMOSILLO,
  RespuestaCambio,
  RespuestaClima,
  URL_CAMBIO,
  descripcionClima,
  urlClima,
} from './apis';

@Component({
  selector: 'app-dashboard',
  imports: [Tarjeta, DecimalPipe, DatePipe],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.css',
})
export class Dashboard {
  // E3: la ciudad ahora es un signal, y la lista sale de apis.ts
  protected readonly ciudades = CIUDADES;
  protected readonly ciudad = signal(HERMOSILLO);

  // Cada httpResource hace la petición solo, y nos da 3 signals:
  // isLoading(), error() y value()
  protected readonly clima = httpResource<RespuestaClima>(() => urlClima(this.ciudad())); // E3: ciudad()

  // E4: el tipo de cambio "a mano", con HttpClient + subscribe
  private readonly http = inject(HttpClient);
  protected readonly cambioCargando = signal(false);
  protected readonly cambioError = signal(false);
  protected readonly cambioDatos = signal<RespuestaCambio | null>(null);

  protected readonly descripcion = computed(() => {
    const c = this.clima.value();
    return c ? descripcionClima(c.current.weather_code) : '';
  });

  // E2: tus gastos del mes, convertidos a dólares con el tipo de cambio de hoy
  private readonly gastos = inject(GastosStore);
  protected readonly gastosEnDolares = computed(() => {
    const t = this.cambioDatos(); // E4: antes era this.cambio.value()
    return t ? this.gastos.totalDelMes() / t.rates.MXN : null;
  });

  // E4: pide el tipo de cambio en cuanto se abre la página
  constructor() {
    this.cargarCambio();
  }

  // E4: lo llaman el constructor y los botones Reintentar y Actualizar
  protected cargarCambio(): void {
    this.cambioCargando.set(true);
    this.cambioError.set(false);
    this.http.get<RespuestaCambio>(URL_CAMBIO).subscribe({
      next: (datos) => {
        this.cambioDatos.set(datos);
        this.cambioCargando.set(false);
      },
      error: () => {
        this.cambioError.set(true);
        this.cambioCargando.set(false);
      },
    });
  }
}
