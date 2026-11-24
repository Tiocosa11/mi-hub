import { Component, computed, signal, inject } from '@angular/core';
import {Bienvenida} from './pages/bienvenida/bienvenida';
import {Habitos} from './pages/habitos/habitos';
import {Pendientes} from './pages/pendientes/pendientes';
import { PendientesStore } from './pages/pendientes/pendientes-store';
type SeccionId = 'inicio' | 'gastos' | 'habitos' | 'pendientes' | 'dashboard' | 'inventario' | 'ajustes';

interface Seccion{
  id: SeccionId;
  nombre: string;
  descripcion: string;
}

@Component({
  selector: 'app-root',
  imports: [Bienvenida, Habitos, Pendientes],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly pendientes = inject(PendientesStore);
  protected readonly secciones: Seccion[]=[
  {id: 'inicio', nombre: 'Inicio', descripcion: 'Tu resumen del dia.'},
  {id: 'gastos', nombre: 'Gastos', descripcion: 'Registra y analiza en que se va tu dinero.'},
  {id: 'habitos', nombre: 'Habitos', descripcion: 'Habitos diarios con rachas.'},
  {id: 'pendientes', nombre: 'Pendientes', descripcion: 'Tu lista de cosas por hacer.'},
  {id: 'dashboard', nombre: 'Dashboard', descripcion: 'Clima, tipo de cambio y mas, en vivo.'},
  {id: 'inventario', nombre: 'Inventario', descripcion: 'Lleva el control de tus cosas.'},
  {id: 'ajustes', nombre: 'Ajustes', descripcion: 'Proximamente.'}
  ];

  // Cambia con cada clic, por eso es signal
  protected readonly seccionActual = signal<SeccionId>('inicio');

  // Se recalcula solo cuando cambia seccionActual
  protected readonly seccionSeleccionada = computed(
    () => this.secciones.find(s => s.id === this.seccionActual())!
  );
  
  protected cambiarSeccion(id: SeccionId): void {
    this.seccionActual.set(id);
  }
  protected readonly colapsado = signal(false);
  protected alternarMenu(): void {
    this.colapsado.update(v=>!v);

  }

}
