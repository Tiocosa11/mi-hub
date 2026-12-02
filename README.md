# Mi Hub

Mi tablero personal hecho con Angular 21: hábitos, pendientes, gastos, inventario y un dashboard con el clima y el tipo de cambio en vivo.

**Ábrelo aquí:** https://TU-USUARIO.github.io/mi-hub/

## Qué tiene

- **Hábitos** con rachas y calendario.
- **Pendientes** con su página de detalle.
- **Gastos** con formulario validado, filtros por mes y resumen por categoría.
- **Inventario** completo: crear, ver, editar, borrar y avisos de lo que se acaba.
- **Dashboard** con datos en vivo de Open-Meteo y Frankfurter.
- **Buscador** que encuentra cualquier cosa del Hub.
- **Gráfica** de tus gastos de los últimos 6 meses.
- Todo se guarda en el navegador (localStorage), y desde Ajustes se puede respaldar.

## Cómo correrlo en tu computadora

Necesitas Node 20.19 o más nuevo.

```bash
npm install
ng serve
```

Y abre http://localhost:4200/.

## Pruebas

```bash
ng test
```

## Cómo se publica

Cada `git push` a `main` corre las pruebas y, si pasan, publica en GitHub Pages
(ver `.github/workflows/deploy.yml`).