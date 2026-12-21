# Mi Hub

Mi tablero personal: un frontend en **Angular 21** y una API en **Python (FastAPI)**, con hábitos, pendientes, gastos, inventario y un dashboard con el clima y el tipo de cambio en vivo.

**Ábrelo aquí:** https://tiocosa11.github.io/mi-hub/

## Qué tiene

- **Cuentas:** cada quien entra con su correo y contraseña, y ve solo sus datos.
- **Hábitos** con rachas y calendario.
- **Pendientes** con su página de detalle.
- **Gastos** con formulario validado, filtros por mes y resumen por categoría.
- **Inventario** completo: crear, ver, editar, borrar y avisos de lo que se acaba.
- **Dashboard** con datos en vivo de Open-Meteo y Frankfurter.
- **Buscador** que encuentra cualquier cosa del Hub.
- **Gráfica** de tus gastos de los últimos 6 meses.
- Los datos viven en la API (Postgres en Neon). En tu Mac, la API usa `api/pendientes.db` (SQLite).

## Cómo correrlo en tu Mac

Necesitas **Node 22.22** o más nuevo (lo pide Angular 22) o más nuevo y **uv** (para Python). Se usan **dos terminales**, una para cada parte.

### Terminal 1: la API (dentro de `mi-hub/api`)

```bash
cd api
uv run fastapi dev
```

- Queda en http://localhost:8000. La documentación para probar las rutas: http://localhost:8000/docs (con el botón **Authorize** para entrar).
- Al arrancar, aplica sola las migraciones que falten a `pendientes.db`.
- Se reinicia sola cuando guardas un cambio en cualquier archivo de `api`.
- Para apagarla: `Ctrl + C`.
- Si dice `Address already in use`, ya hay otra API prendida en otra terminal: apágala con `Ctrl + C` allá.

### Terminal 2: el Hub (dentro de `mi-hub`)

```bash
npm install   # solo la primera vez, o si cambió package.json
ng serve
```

Y abre http://localhost:4200/. En tu Mac, el Hub le habla a la API de tu Mac (`src/environments/environment.development.ts`); el sitio publicado, a la de internet (`environment.ts`).

## Con Docker: la API y Postgres sin instalar Python

Necesitas **Docker Desktop** prendid. Dentro de `mi-hub`:
```bash
docker compose up --build   # arma la imagen y prende la API (localhost:8000) y Postgres
docker compose down         # apaga todo (tus datos se quedan en el volumen "datos")
docker compose down -v      # apaga y BORRA los datos de ese Postgres
```

- Es otra base de datos (un Postgres dentro de Docker), no tu `pendientes.db`: ahí creas tu cuenta otra vez.
- El Hub se prende igual, con `ng serve`, y le habla a `localhost:8000`.
- Si dice `port is already allocated`, tienes `uv run fastapi dev` prendida en otra terminal: apágala.

## Cómo está organizada la API (`api/`)

| Archivo | Qué tiene |
|---|---|
| `main.py` | Arma la API: CORS y los routers |
| `modelos.py` | Las tablas y lo que llega o sale de la API |
| `base_de_datos.py` | La conexión, la sesión de cada petición y `migrar()` |
| `sesiones.py` | Contraseñas, tokens y `UsuarioDep` |
| `routers/` | Las rutas, un archivo por sección |
| `migraciones/` | Los cambios a la base de datos (Alembic) |

## Pruebas

```bash
# Angular (dentro de mi-hub). No necesitan la API prendida
ng test --watch=false

# Python (dentro de mi-hub/api). Usan una base de datos en memoria, no tocan la tuya
uv run pytest
```
## Pruebas de punta a punta (Playwright)

Un robot usa tu Hub en un navegador de verdad, contra tu API de verdad. Con la API prendida (`docker compose up -d -- wait`), dentro de `mi-hub`:

```bash
npx playwright test        # corre todas (prende ng serve solo si no está prendido)
npx playwright test --ui   # las ves correr, paso por paso
npx playwright show-report # el reporte de la última vez
```

## Atacar tu propia API (hacking ético)

Con la API prendida en tu Mac (mejor con `docker compose up`), dentro de `mi-hub/api`:

```bash
uv run python ataques.py
```

Prueba los ataques más comunes contra tu API y dice que resistió (✅) y qué no (X). Solo funciona contra `localhost`.

## Migraciones (dentro de `mi-hub/api`)

```bash
uv run alembic upgrade head                        # aplica las que falten
uv run alembic current                             # en cuál va tu base
uv run alembic revision --autogenerate -m "..."    # crea una nueva desde tus modelos (revísala antes del commit)
uv run alembic check                               # ¿tus modelos y tus migraciones coinciden?
```

## Cómo se publica

Todo va por rama + PR. Al hacer merge a `main`:

- **El Hub:** `.github/workflows/deploy.yml` corre las pruebas de Angular y lo publica en GitHub Pages.
- **La API:** `.github/workflows/api.yml` corre `pytest` y la publica en FastAPI Cloud (al arrancar, migra Neon).
