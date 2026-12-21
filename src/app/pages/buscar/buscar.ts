import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GastosStore } from '../gastos/gastos-store';
import { HabitosStore } from '../habitos/habitos-store';
import { PendientesStore } from '../pendientes/pendientes-store';
import { InventarioStore } from '../inventario/inventario-store';

// Un resultado: lo que se ve y a donde lleva al darle clic
interface Resultado {
  texto: string;
  detalle: string;
  ruta: string[];
  queryParams?: Record<string, string>;
}

// Los resultados de una sección del hub
interface Grupo {
  titulo: string;
  resultados: Resultado[];
}

// 'Café' -> 'cafe': sin mayúsculas ni acentos, para que "cafe" encuentre "Café"
export function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

@Component({
  selector: 'app-buscar',
  imports: [RouterLink],
  templateUrl: './buscar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './buscar.css',
})
export class Buscar {
  // Los cuatro stores: el buscador solo LEE de ellos
  private readonly gastos = inject(GastosStore);
  private readonly habitos = inject(HabitosStore);
  private readonly pendientes = inject(PendientesStore);
  private readonly inventario = inject(InventarioStore);

  // 14E2: llega de la URL, /buscar?q=cafe (gracias a withComponentInputBiding)
  readonly q = input<string>();
  private readonly router = inject(Router);

  // Lo que el usuario recibe: arranca con lo que traiga la URL
  protected readonly busqueda = linkedSignal(() => this.q() ?? '');

  // 14E2: cada letra también va a la URL, sin llenar el historial
  protected escribir(texto: string): void {
    this.busqueda.set(texto);
    this.router.navigate([], { queryParams: { q: texto || null }, replaceUrl: true });
  }

  // ¿Ya escribió lo suficiente para buscar?
  protected readonly buscando = computed(() => this.busqueda().trim().length >= 2);

  protected readonly grupos = computed<Grupo[]>(() => {
    if (!this.buscando()) return [];
    const q = normalizar(this.busqueda().trim());
    // ¿Alguno de estos textos contiene lo que buscan?
    const coincide = (...textos: string[]) => textos.some((t) => normalizar(t).includes(q));

    const grupos: Grupo[] = [
      {
        titulo: 'Gastos',
        resultados: this.gastos
          .gastos()
          .filter((g) => coincide(g.concepto))
          .map((g) => ({
            texto: g.concepto,
            detalle: `$${g.monto.toFixed(2)} · ${g.fecha}`,
            ruta: ['/gastos'],
            queryParams: { mes: g.fecha.slice(0, 7) }, // abre Gastos en el mes de ese gasto
          })),
      },
      {
        titulo: 'Hábitos',
        resultados: this.habitos
          .habitos()
          .filter((h) => coincide(h.nombre))
          .map((h) => ({
            texto: h.nombre,
            detalle: `${h.completados.length} días cumplidos`,
            ruta: ['/habitos'],
          })),
      },
      {
        titulo: 'Pendientes',
        resultados: this.pendientes
          .lista()
          .filter((p) => coincide(p.texto))
          .map((p) => ({
            texto: p.texto,
            detalle: p.hecho ? 'Hecho' : 'Por hacer',
            ruta: ['/pendientes', p.id],
          })),
      },
      {
        titulo: 'Inventario',
        resultados: this.inventario
          .articulos()
          .filter((a) => coincide(a.nombre, a.ubicacion))
          .map((a) => ({
            texto: a.nombre,
            detalle: `${a.cantidad} · ${a.ubicacion}`,
            ruta: ['/inventario', a.id],
          })),
      },
    ];
    // Solo las secciones que encontraron algo
    return grupos.filter((g) => g.resultados.length > 0);
  });

  protected readonly total = computed(() =>
    this.grupos().reduce((suma, g) => suma + g.resultados.length, 0),
  );
}
