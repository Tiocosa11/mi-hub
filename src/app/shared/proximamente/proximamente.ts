import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-proximamente',
  imports: [],
  templateUrl: './proximamente.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './proximamente.css',
})
export class Proximamente {
  // Llegan desde "data" de la ruta
  readonly nombre = input('');
  readonly descripcion = input('');
}
