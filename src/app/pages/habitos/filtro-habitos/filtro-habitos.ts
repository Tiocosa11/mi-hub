import { Component, model, ChangeDetectionStrategy } from '@angular/core';
import { Filtro } from '../habito';

@Component({
  selector: 'app-filtro-habitos',
  templateUrl: './filtro-habitos.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './filtro-habitos.css',
})
export class FiltroHabitos {
  // Entra del padre y el hijo lo puede cambiar
  readonly valor = model<Filtro>('todos');

  // Las opciones que se dibujan como botones
  protected readonly opciones: { id: Filtro; texto: string }[] = [
    { id: 'todos', texto: 'Todos' },
    { id: 'pendientes', texto: 'Pendientes hoy' },
    { id: 'hechos', texto: 'Hechos Hoy' },
  ];
}
