import { Component, inject, signal } from '@angular/core';
import { Avisos } from '../../../core/avisos';
import { Tarjeta } from '../../../shared/tarjeta/tarjeta';

// 30: la tarjeta de Ajustes para prender, probar y apagar los avisos en este dispositivo
@Component({
  selector: 'app-tarjeta-avisos',
  imports: [Tarjeta],
  templateUrl: './tarjeta-avisos.html',
  styleUrl: './tarjeta-avisos.css',
})
export class TarjetaAvisos {
  protected readonly avisos = inject(Avisos);
  protected readonly mensaje = signal('');
  protected readonly ocupado = signal(false);

  constructor() {
    if (this.avisos.disponibles) {
      this.hacer(async () => {
        await this.avisos.cargarClave();
        await this.avisos.cargarHora(); // 30 E4
      }, 'Tu API todavía no puede mandar avisos.');
    }
  }

  // 30 E4: de 6 de la mañana a 10 de la noche, lo mismo que acepta tu API
  protected readonly horas = Array.from({ length: 17 }, (_, i) => {
    const hora = i + 6;
    return { hora, texto: `${hora % 12 || 12} ${hora < 12 ? 'a.m.' : 'p.m.'}` };
  });

  protected cambiarHora(evento: Event): Promise<void> {
    const caja = evento.target as HTMLSelectElement;
    return this.hacer(async () => {
      try {
        await this.avisos.cambiarHora(Number(caja.value));
      } catch (error) {
        caja.value = String(this.avisos.hora()); // no se guardó: regresa a la de antes
        throw error;
      }
      this.mensaje.set('Hora guardada.');
    }, 'No se pudo cambiar la hora.');
  }

  protected prender(): Promise<void> {
    return this.hacer(async () => {
      const si = await this.avisos.prender();
      this.mensaje.set(
        si
          ? 'Listo. Mándate uno de prueba.'
          : 'No diste permiso. Si cambias de opinión, actívalo en los ajustes de tu navegador.',
      );
    }, 'No se pudieron prender los avisos.');
  }

  protected probar(): Promise<void> {
    return this.hacer(async () => {
      const cuantos = await this.avisos.probar();
      this.mensaje.set(
        cuantos > 0
          ? `Va en camino a ${cuantos} ${cuantos === 1 ? 'dispositivo' : 'dispositivos'}.`
          : 'No se pudo mandar a ningún dispositivo. Apágalos y préndelos otra vez.',
      );
    }, 'No se pudo mandar el aviso.');
  }

  protected apagar(): Promise<void> {
    return this.hacer(async () => {
      await this.avisos.apagar();
      this.mensaje.set('Este dispositivo ya no recibe avisos.');
    }, 'No se pudieron apagar los avisos.');
  }

  // Lo que comparten las tres: deshabilitar los botones mientras, y decirlo si algo falla
  private async hacer(accion: () => Promise<void>, siFalla: string): Promise<void> {
    this.ocupado.set(true);
    this.mensaje.set('');
    try {
      await accion();
    } catch {
      this.mensaje.set(siFalla);
    } finally {
      this.ocupado.set(false);
    }
  }
}