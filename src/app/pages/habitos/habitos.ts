import { Component, computed, effect, linkedSignal, signal } from '@angular/core';
import { Filtro, Habito, HabitoVista } from './habito';
import { claveFecha, mejorRacha, rachaActual, ultimosDias } from './fechas';

// Los componentes hijos
import { HabitoItem } from './habito-item/habito-item';
import {HabitoDetalle} from './habito-detalle/habito-detalle';
import {FiltroHabitos} from './filtro-habitos/filtro-habitos';
import { BarraProgreso } from '../../shared/barra-progreso/barra-progreso';

const CLAVE_STORAGE = 'mi-hub:habitos';

@Component({
  selector: 'app-habitos',
  imports: [HabitoItem, HabitoDetalle, FiltroHabitos, BarraProgreso],
  templateUrl: './habitos.html',
  styleUrl: './habitos.css'
})
export class Habitos {
  // ======= Campos =======


  // Fechas que usa el template
  protected readonly hoy = claveFecha(new Date());
  protected readonly semana = ultimosDias(7);
  protected readonly mes = ultimosDias(28);

  // ESTADO FUENTE
  protected readonly habitos = signal<Habito[]>(this.cargar());
  protected readonly filtro = signal<Filtro>('todos');

  // ESTADO DERIVADO
  protected readonly vista = computed<HabitoVista[]>(() =>
  this.habitos().map(h => ({
    ...h,
    hechoHoy: h.completados.includes(this.hoy),
    racha: rachaActual(h.completados)
  }))
);

protected readonly visibles = computed(() =>{
  const f = this.filtro();
  return this.vista().filter(h =>
    f === 'todos' ? true : f === 'hechos' ? h.hechoHoy : !h.hechoHoy
  );
});

protected readonly completadosHoy = computed (
  () => this.vista().filter(h => h.hechoHoy).length
);

protected readonly porcentajeHoy = computed (() => {
  const total = this.habitos().length;
  return total === 0 ? 0 : Math.round((this.completadosHoy() / total) * 100);
});

// SELECCION

protected readonly seleccionadoId = linkedSignal<Habito[], string | null>({
  source: this.habitos,
  computation: (lista, anterior) => {
    const idAnterior = anterior?.value;
    if (idAnterior && lista.some(h => h.id === idAnterior)) return idAnterior;
    return lista[0]?.id ?? null;
  }
});

protected readonly detalle = computed (() => {
  const h = this.habitos().find(x => x.id === this.seleccionadoId());
  if(!h) return null;
  return { ...h, racha: rachaActual(h.completados), mejor: mejorRacha(h.completados) };
});

//  ========= CONSTRUCTOR ========
constructor (){
  effect(() => {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(this.habitos()));
  });
  effect(() => {
    document.title = `(${this.completadosHoy()}/${this.habitos().length}) Mi Hub`;
  });
}

  // ========= METODOS ========
  protected agregar(input: HTMLInputElement): void{
    const nombre = input.value.trim();
    if (!nombre) return;
    const nuevo: Habito = { id: crypto.randomUUID(), nombre, completados: [], creado: this.hoy};
    this.habitos.update(lista =>[...lista, nuevo]);
      input.value = '';
  }

  protected alternar (id: string, dia: string): void {
    this.habitos.update(lista =>
      lista. map(h => {
        if (h.id !== id) return h;
        const yaEstaba = h.completados.includes(dia);
        return{
          ...h,
          completados: yaEstaba ? h.completados.filter(d => d !== dia) : [...h.completados, dia]
        };
      })
    );
  }
  protected eliminar(id: string): void{
    this.habitos.update(lista => lista.filter(h => h.id !== id));
  }
  protected renombrar (id: string, nombre: string): void{
    this.habitos.update(lista =>
      lista.map(h => (h.id === id ? {...h, nombre} : h))
    );
  }
  private cargar(): Habito[] {
    try {
      const guardado = localStorage.getItem(CLAVE_STORAGE);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  }
}