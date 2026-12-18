# 23: la receta para armar la imagen de tu API. Cada instrucción es una "capa"

#1. La base: un Linux pequeño (Debian) con Python 3.13 ya instalado
FROM python:3.13-slim

# 2. uv, copiado de su imagen oficial. Con versión fija: hoy y en un año arma lo mismo
COPY --from=ghcr.io/astral-sh/uv:0.11.32 /uv /uvx /bin/

# 3. Dentro de la imagen, todo pasa en la carpeta /app
WORKDIR /app

# 4. Primero SOLO la lista de dependencias, y se instalan (sin las de desarrollo: pytest, ruff).
#   Si no cambiaron, Docker reusa esta capa y no vuelve a descargar nada
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

# 5. Luego tu código, que es lo que cambia seguido
COPY . .

# 6. Los comandos del entorno virtual (fastapi, alembic) sin escribir "uv run"
ENV PATH="/app/.venv/bin:$PATH"

# we E3: un usuario sin permisos de administrado. Si alguien lograra meterse a tu API,
# no sería "root" (el dueño de todo) dentro del contenedor
RUN useradd --create-home hub
USER hub

# 7. Lo que corre al prender el contenedor. 0.0.0.0: que acepte conexiones de fuera del contenedor
CMD ["fastapi", "run", "--host", "0.0.0.0", "--port", "8000"]