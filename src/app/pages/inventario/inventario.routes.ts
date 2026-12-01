import { Routes } from '@angular/router';
import { Inventario } from './inventario';
import { ArticuloDetalle } from './articulo-detalle/articulo-detalle';
import { ArticuloForm } from './articulo-form/articulo-form';
import { sinGuardarGuard } from './sin-guardar-guard';

// Las rutas del inventario viven con el inventario
// Los paths son relativos a 'inventario' (lo pone app.routes.ts):
// '' => Inventario
// 'nuevo' /inventario/nuevo
//':id' /inventario/abc
// ':id/editar' /inventario/abc/editar
// Igual que antes: 'nuevo' va antes que ':id'
export const INVENTARIO_ROUTES: Routes = [
    { path: '', component: Inventario, title: 'Inventario * Mi Hub' },
    {
        path: 'nuevo',
        component: ArticuloForm,
        title: 'Nuevo artículo * Mi Hub',
        canDeactivate: [sinGuardarGuard],
    },
    { path: ':id', component: ArticuloDetalle, title: 'Articulo * Mi Hub' },
    {
        path: ':id/editar',
        component: ArticuloForm,
        title: 'Editar artículo * Mi Hub',
        canDeactivate: [sinGuardarGuard],
    },
];