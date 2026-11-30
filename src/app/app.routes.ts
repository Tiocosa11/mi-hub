import { Routes } from '@angular/router';
import { Bienvenida } from './pages/bienvenida/bienvenida';
import { Pendientes } from './pages/pendientes/pendientes';
import { Proximamente } from './shared/proximamente/proximamente';
import { NoEncontrado } from './pages/no-encontrado/no-encontrado';
import { PendienteDetalle } from './pages/pendientes/pendiente-detalle/pendiente-detalle';
import { Gastos } from './pages/gastos/gastos';
import { Dashboard } from './pages/dashboard/dashboard';
import { Inventario } from './pages/inventario/inventario';
import { ArticuloDetalle } from './pages/inventario/articulo-detalle/articulo-detalle';
import { ArticuloForm } from './pages/inventario/articulo-form/articulo-form';
import { sinGuardarGuard } from './pages/inventario/sin-guardar-guard'; // E4

export const routes: Routes = [
  { path: '', component: Bienvenida, title: 'Inicio · Mi Hub' },
  {
    path: 'habitos',
    // Se descarga solo la primera vez que entras a /habitos
    loadComponent: () =>import ('./pages/habitos/habitos').then(m => m.Habitos),
    title: 'Habitos · Mi Hub',
  },
  { path: 'pendientes', component: Pendientes, title: 'Pendientes · Mi Hub' },
  { path: 'pendientes/:id', component: PendienteDetalle, title: 'Pendiente · Mi Hub' },
  { path: 'gastos', component: Gastos, title: 'Gastos · Mi Hub' },
  { path: 'dashboard', component: Dashboard, title: 'Dashboard · Mi Hub' },

  // Inventario: lista, nuevo, detalle, editar
  // 'nuevo' va ANTES que ':id0, si no Angular cree que "nuevo" es un id
  { path: 'inventario', component: Inventario, title: 'Inventario · Mi Hub' },
  {
    path: 'inventario/nuevo',
    component: ArticuloForm,
    title: 'Nuevo artículo · Mi Hub',
    canDeactivate: [sinGuardarGuard], // E4: pregunta antes de salir sin guardar
  },
  { path: 'inventario/:id', component: ArticuloDetalle, title: 'Artículo · Mi Hub' },
  {
    path: 'inventario/:id/editar',
    component: ArticuloForm,
    title: 'Editar artículo · Mi Hub',
    canDeactivate: [sinGuardarGuard], // E4
  },

  // Secciones que todavía no construimos
  {
    path: 'ajustes',
    component: Proximamente,
    title: 'Ajustes · Mi Hub',
    data: { nombre: 'Ajustes', descripcion: 'Próximamente.' },
  },

  // Cualquier otra dirección: página 404
  { path: '**', component: NoEncontrado, title: 'No encontrado · Mi Hub' },
];