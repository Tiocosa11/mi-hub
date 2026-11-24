import { Routes } from '@angular/router';
import { Bienvenida } from './pages/bienvenida/bienvenida';
import { Habitos } from './pages/habitos/habitos';
import { Pendientes } from './pages/pendientes/pendientes';
import { Proximamente } from './shared/proximamente/proximamente';

export const routes: Routes = [
  { path: '', component: Bienvenida, title: 'Inicio · Mi Hub' },
  { path: 'habitos', component: Habitos, title: 'Hábitos · Mi Hub' },
  { path: 'pendientes', component: Pendientes, title: 'Pendientes · Mi Hub' },

  // Secciones que todavía no construimos: todas usan el mismo componente
  {
    path: 'gastos',
    component: Proximamente,
    title: 'Gastos · Mi Hub',
    data: { nombre: 'Gastos', descripcion: 'Registra y analiza en qué se va tu dinero.' },
  },
  {
    path: 'dashboard',
    component: Proximamente,
    title: 'Dashboard · Mi Hub',
    data: { nombre: 'Dashboard', descripcion: 'Clima, tipo de cambio y más, en vivo.' },
  },
  {
    path: 'inventario',
    component: Proximamente,
    title: 'Inventario · Mi Hub',
    data: { nombre: 'Inventario', descripcion: 'Lleva el control de tus cosas.' },
  },
  {
    path: 'ajustes',
    component: Proximamente,
    title: 'Ajustes · Mi Hub',
    data: { nombre: 'Ajustes', descripcion: 'Próximamente.' },
  },

  // Cualquier otra dirección: regresa a Inicio
  { path: '**', redirectTo: '' },
];