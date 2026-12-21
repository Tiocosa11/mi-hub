import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  templateUrl: './no-encontrado.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './no-encontrado.css',
})
export class NoEncontrado {}
