import {
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Filtro, Habito, HabitoVista } from './habito';
import { claveFecha, desdeClave, mejorRacha, rachaActual, ultimosDias } from '../../core/fechas';
import { HabitosStore } from './habitos-store';

// Los componentes hijos
import { HabitoItem } from './habito-item/habito-item';
import { HabitoDetalle } from './habito-detalle/habito-detalle';
import { FiltroHabitos } from './filtro-habitos/filtro-habitos';
import { BarraProgreso } from '../../shared/barra-progreso/barra-progreso';
import { Tarjeta } from '../../shared/tarjeta/tarjeta'; // 14·E4
import { Barra, GraficaBarras } from '../../shared/grafica-barras/grafica-barras'; // 14·E4

@Component({
  selector: 'app-habitos',
  imports: [HabitoItem, HabitoDetalle, FiltroHabitos, BarraProgreso, Tarjeta, GraficaBarras],
  templateUrl: './habitos.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './habitos.css',
})
export class Habitos {
  // ======= DEPENDENCIAS =======
  private readonly store = inject(HabitosStore);

  // Fechas que usa el template
  protected readonly hoy = claveFecha(new Date());
  protected readonly semana = ultimosDias(7);
  protected readonly mes = ultimosDias(28);

  // DATOS (vienen del servicio, solo lectura)
  protected readonly habitos = this.store.habitos;
  protected readonly error = this.store.error; // 21

  // ESTADO DE PANTALLA (solo le importa a esta página)
  protected readonly filtro = signal<Filtro>('todos');

  // ESTADO DERIVADO
  protected readonly vista = computed<HabitoVista[]>(() =>
    this.habitos().map((h) => ({
      ...h,
      hechoHoy: h.completados.includes(this.hoy),
      racha: rachaActual(h.completados),
    })),
  );

  protected readonly visibles = computed(() => {
    const f = this.filtro();
    return this.vista().filter((h) =>
      f === 'todos' ? true : f === 'hechos' ? h.hechoHoy : !h.hechoHoy,
    );
  });

  protected readonly completadosHoy = computed(() => this.vista().filter((h) => h.hechoHoy).length);

  protected readonly porcentajeHoy = computed(() => {
    const total = this.habitos().length;
    return total === 0 ? 0 : Math.round((this.completadosHoy() / total) * 100);
  });

  // 14·E4: qué porcentaje de tus hábitos cumpliste cada uno de los últimos 7 días
  protected readonly barrasSemana = computed<Barra[]>(() => {
    const total = this.habitos().length;
    return this.semana.map((dia) => {
      const hechos = this.habitos().filter((h) => h.completados.includes(dia)).length;
      return {
        etiqueta: desdeClave(dia).toLocaleDateString('es-MX', { weekday: 'short' }), // 'lun', 'mar'…
        valor: total === 0 ? 0 : Math.round((hechos / total) * 100),
      };
    });
  });

  // SELECCIÓN (también es estado de pantalla)
  protected readonly seleccionadoId = linkedSignal<Habito[], string | null>({
    source: this.habitos,
    computation: (lista, anterior) => {
      const idAnterior = anterior?.value;
      if (idAnterior && lista.some((h) => h.id === idAnterior)) return idAnterior;
      return lista[0]?.id ?? null;
    },
  });

  protected readonly detalle = computed(() => {
    const h = this.habitos().find((x) => x.id === this.seleccionadoId());
    if (!h) return null;
    return { ...h, racha: rachaActual(h.completados), mejor: mejorRacha(h.completados) };
  });

  // ======= MÉTODOS: solo le pasan el trabajo al servicio =======
  protected agregar(input: HTMLInputElement): void {
    this.store.agregar(input.value);
    input.value = '';
  }

  protected alternar(id: string, dia: string): void {
    this.store.alternar(id, dia);
  }

  protected eliminar(id: string): void {
    this.store.eliminar(id);
  }

  protected renombrar(id: string, nombre: string): void {
    this.store.renombrar(id, nombre);
  }
}
