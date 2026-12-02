import { Routes } from '@angular/router';
import { Bienvenida } from './pages/bienvenida/bienvenida';
import { Pendientes } from './pages/pendientes/pendientes';
import { NoEncontrado } from './pages/no-encontrado/no-encontrado';
import { PendienteDetalle } from './pages/pendientes/pendiente-detalle/pendiente-detalle';

export const routes: Routes = [
  { path: '', component: Bienvenida, title: 'Inicio · Mi Hub' },
  {
    path: 'habitos',
    //Se descarga solo la primera vez que entras a /habitos
    loadComponent: () => import('./pages/habitos/habitos').then(m => m.Habitos),
    title: 'Habitos · Mi Hub',
  },
  { path: 'pendientes', component: Pendientes, title: 'Pendientes · Mi Hub' },
  { path: 'pendientes/:id', component: PendienteDetalle, title: 'Pendiente · Mi Hub' },
  // E1: Gastos y Dashboard también se descargar hasta que entras
  {
    path: 'gastos',
    loadComponent: () => import('./pages/gastos/gastos').then(m => m.Gastos),
    title: 'Gastos · Mi Hub',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
    title: 'Dashboard · Mi Hub',
  },

  // Inventario: sus 4 rutas viven en pages/inventario/inventario.routes.ts
  // y su código se descarga la primera vez que entras a /inventario
  {
    path: 'inventario',
    loadChildren: () => import('./pages/inventario/inventario.routes').then(m => m.INVENTARIO_ROUTES),
  },

  // 14: buscador en todo el Hub
  {
    path: 'buscar',
    loadComponent: () => import('./pages/buscar/buscar').then(m => m.Buscar),
    title: 'Buscar · Mi Hub',
  },

  // E4: Ajustes ya existe: respaldo y restauracion de tus datos
  {
    path: 'ajustes',
    loadComponent: () => import('./pages/ajustes/ajustes').then(m => m.Ajustes),
    title: 'Ajustes · Mi Hub',
  },

  // Cualquier otra dirección: página 404
  { path: '**', component: NoEncontrado, title: 'No encontrado · Mi Hub'},
];