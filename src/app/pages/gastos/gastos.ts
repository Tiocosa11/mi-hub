import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals'; // 27 E2
import { Router } from '@angular/router';
import { claveFecha, desdeClave } from '../../core/fechas';
import { CATEGORIAS, Categoria, Gasto } from './gasto';
import { GastosStore } from './gastos-store';
import { noFutura } from './validadores'; // 27 E2: ahora es una regla de Signal Forms
import { mensajeError } from '../../shared/mensaje-error'; // 27 E2
import { NombreCategoriaPipe } from './nombre-categoria-pipe';
import { MontoAlto } from '../../shared/monto-alto';
import { FechaRelativaPipe } from '../../shared/fecha-relativa-pipe';
import { Tarjeta } from '../../shared/tarjeta/tarjeta';
import { BarraProgreso } from '../../shared/barra-progreso/barra-progreso';
import { Barra, GraficaBarras } from '../../shared/grafica-barras/grafica-barras'; // 14

@Component({
  selector: 'app-gastos',
  imports: [
    FormField, // 27 E2
    FormRoot, // 27 E2
    CurrencyPipe,
    PercentPipe,
    DatePipe,
    NombreCategoriaPipe,
    MontoAlto,
    Tarjeta,
    BarraProgreso,
    FechaRelativaPipe,
    GraficaBarras,
  ],
  templateUrl: './gastos.html',
  styleUrl: './gastos.css',
})
export class Gastos {
  // =============== Dependencias ===============
  protected readonly store = inject(GastosStore);

  protected readonly categorias = CATEGORIAS;

  // 27 E2: el formulario vacío. Es función para que la fecha sea la de HOY cada vez que se llama
  private vacio() {
    return {
      concepto: '',
      monto: null as number | null,
      categoria: 'comida' as Categoria,
      fecha: claveFecha(new Date()),
    };
  }
  protected readonly gasto = signal(this.vacio());
  protected readonly form = form(
    this.gasto,
    (g) => {
      required(g.concepto, { message: 'Escribe en qué gastaste.' });
      maxLength(g.concepto, 60, { message: 'Máximo 60 caracteres.' });
      required(g.monto, { message: 'Escribe cuánto gastaste.' });
      min(g.monto, 0.01, { message: 'Tiene que ser mayor que 0.' });
      required(g.fecha, { message: 'Elige una fecha.' });
      noFutura(g.fecha); // 27 E2: tu regla
    },
    { name: 'gasto', submission: { action: async () => this.guardar() } },
  );
  protected readonly mensajeError = mensajeError;
  // Si estamos editando, el id del gasto, si no, null
  protected readonly editandoId = signal<string | null>(null);

  // ============= Filtros (estado de pantalla) ==========
  // Llega de la URL: /gastos?mes=2026-10 (gracias a withComponentInputBiding)
  readonly mes = input<string>();
  private readonly router = inject(Router);

  // Si la URL trae mes, ese; sino, el actual. Se recalcula cada ve que cambia la URL.
  protected readonly mesSeleccionado = linkedSignal(
    () => this.mes() ?? claveFecha(new Date()).slice(0, 7),
  );

  // Cambiar de mes = cambiar la URL (y asi funciona el botón Atrás)
  protected cambiarMes(nuevoMes: string): void {
    this.router.navigate([], { queryParams: { mes: nuevoMes } });
  }
  protected readonly categoriaSeleccionada = signal('todas');

  // Los gastos del mes elegido (todas las categorias)
  protected readonly delMes = computed(() =>
    this.store.gastos().filter((g) => g.fecha.startsWith(this.mesSeleccionado())),
  );

  // lo que se ve en la lista: el mes y, si eligió una, la categoria
  protected readonly filtrados = computed(() => {
    const cat = this.categoriaSeleccionada();
    return cat === 'todas' ? this.delMes() : this.delMes().filter((g) => g.categoria === cat);
  });

  // ¿Hay algún filtro distinto al de inicio?
  protected readonly hayFiltros = computed(
    () =>
      this.mesSeleccionado() !== claveFecha(new Date()).slice(0, 7) ||
      this.categoriaSeleccionada() !== 'todas',
  );

  protected quitarFiltros(): void {
    this.cambiarMes(claveFecha(new Date()).slice(0, 7));
    this.categoriaSeleccionada.set('todas');
  }
  protected readonly totalFiltrado = computed(() =>
    this.filtrados().reduce((suma, g) => suma + g.monto, 0),
  );

  // ========== Resumen por Categoría (del mes elegido) ========
  protected readonly resumen = computed(() => {
    const gastos = this.delMes();
    const total = gastos.reduce((suma, g) => suma + g.monto, 0);
    return this.categorias
      .map((c) => {
        const suma = gastos.filter((g) => g.categoria === c.id).reduce((s, g) => s + g.monto, 0);
        const porcentaje = total === 0 ? 0 : Math.round((suma / total) * 100);
        return { id: c.id, nombre: c.nombre, total: suma, porcentaje };
      })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);
  });

  // ==================== 14: Gráfica de los últimos 6 meses ============
  // De { mes: '2026-12', total: 850 } a { etiqueta: 'dic', valor: 850 }
  protected readonly barrasMeses = computed<Barra[]>(() =>
    this.store.ultimosSeisMeses().map((m) => ({
      etiqueta: desdeClave(m.mes + '-01').toLocaleDateString('es-MX', { month: 'short' }),
      valor: m.total,
    })),
  );

  // 14E1: el promedio de los 6 meses
  protected readonly promedioMeses = computed(() => {
    const meses = this.store.ultimosSeisMeses();
    return meses.reduce((suma, m) => suma + m.total, 0) / meses.length;
  });

  // Tocaron la barra i: si ese mes tiene gastos, lo mostramos abajo
  protected elegirMes(i: number): void {
    const m = this.store.ultimosSeisMeses()[i];
    if (m.total > 0) this.cambiarMes(m.mes);
  }

  // Guardar (27 E2: solo llega aquí si todo es válido)
  private guardar(): void {
    const { concepto, monto, categoria, fecha } = this.gasto();
    const datos = { concepto: concepto.trim(), monto: monto ?? 0, categoria, fecha };

    const id = this.editandoId();
    if (id) {
      this.store.actualizar(id, datos);
    } else {
      this.store.agregar(datos);
    }
    this.cancelar();
  }

  // Llena el formulario con un gasto existente
  protected editar(g: Gasto): void {
    this.editandoId.set(g.id);
    this.gasto.set({
      concepto: g.concepto,
      monto: g.monto,
      categoria: g.categoria,
      fecha: g.fecha,
    });
  }

  // Llena el formulario con un gasto existente
  protected cancelar(): void {
    this.editandoId.set(null);
    this.form().reset(this.vacio()); // 27 E2: limpia los campos y olvida que los tocaste
  }
}