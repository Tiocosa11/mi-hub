import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-tarjeta',
  templateUrl: './tarjeta.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tarjeta.css',
})
export class Tarjeta {
  readonly titulo = input('');
}
