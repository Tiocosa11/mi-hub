import { Component, computed } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import {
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
    styleUrl: './dashboard.css',
})
export class Dashboard {
    protected readonly ciudad = HERMOSILLO;

    // Cada httpResouce hace la peticion solo, y nos da 3 signals:
    // isLoading(), error() y value()
    protected readonly clima = httpResource<RespuestaClima>(() => urlClima(this.ciudad));
    protected readonly cambio = httpResource<RespuestaCambio>(() => URL_CAMBIO);
    protected readonly descripcion = computed(() => {
        const c = this.clima.value();
        return c ? descripcionClima(c.current.weather_code) : '';
    });
}