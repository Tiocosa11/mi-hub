import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PendientesStore } from './pages/pendientes/pendientes-store';

interface Seccion {
  ruta: string;
  nombre: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly pendientes = inject(PendientesStore);

  // Ya no guardamos "la sección actual": ahora la sabe la URL
  protected readonly secciones: Seccion[] = [
    { ruta: '/', nombre: 'Inicio' },
    { ruta: '/gastos', nombre: 'Gastos' },
    { ruta: '/habitos', nombre: 'Habitos' },
    { ruta: '/pendientes', nombre: 'Pendientes' },
    { ruta: '/dashboard', nombre: 'Dashboard' },
    { ruta: '/inventario', nombre: 'Inventario' },
    { ruta: '/ajustes', nombre: 'Ajustes' },
  ];

  protected readonly colapsado = signal(false);
  protected alternarMenu(): void {
    this.colapsado.update(v => !v);
  }
}